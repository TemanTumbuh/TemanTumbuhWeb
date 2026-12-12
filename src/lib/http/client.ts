import { API_BASE_URL } from "./config";
import { ApiError } from "./ApiError";
import { getAccessToken } from "../auth/tokenStore";
import { refreshAccessToken } from "../auth/refresh";
import {
  isTimeoutError,
  REQUEST_TIMEOUT_MS,
  UPLOAD_TIMEOUT_MS,
  withTimeout,
} from "./timeout";

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /**
   * Objek biasa → dikirim sebagai JSON.
   * `FormData` → dikirim apa adanya (browser yang menetapkan `Content-Type`
   * multipart + boundary).
   */
  body?: Record<string, unknown> | FormData | null;
  /** Sertakan header `Authorization: Bearer <accessToken>`. */
  auth?: boolean;
  /** Query string; entri bernilai `null` / `undefined` dilewati. */
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;

  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) qs.append(key, String(value));
  }
  const serialized = qs.toString();
  return serialized ? `${url}?${serialized}` : url;
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Apakah response berarti access token perlu diperbarui.
 *
 * Standarnya cukup `401`. SEMENTARA (gap N1): middleware `authenticate`
 * backend membalas `403` + "Token tidak valid atau sudah kedaluwarsa." untuk
 * token kedaluwarsa. `403` karena izin kurang (`authorize`) pesannya lain dan
 * tetap diteruskan sebagai error biasa. Hapus cabang 403 setelah backend
 * membalas 401.
 */
function isExpiredSession(status: number, body: unknown): boolean {
  if (status === 401) return true;
  if (status !== 403) return false;
  const message = (body as { message?: unknown } | null)?.message;
  return typeof message === "string" && /token/i.test(message);
}

async function doRequest<T>(
  path: string,
  opts: RequestOptions,
  isRetry: boolean,
): Promise<T> {
  const {
    method = "GET",
    body,
    auth = false,
    query,
    signal,
    headers = {},
  } = opts;

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body != null) {
    finalHeaders["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  if (auth) {
    const token = getAccessToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  // Batas waktu mencakup menunggu header DAN membaca body.
  const requestSignal = withTimeout(
    signal,
    body instanceof FormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS,
  );

  let res: Response;
  let parsed: unknown;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers: finalHeaders,
      body: payload,
      signal: requestSignal,
    });
    parsed = await parseBody(res);
  } catch (err) {
    if (isTimeoutError(err)) throw ApiError.timeout();
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw ApiError.network();
  }

  // Access token kedaluwarsa → refresh sekali (single-flight), lalu ulangi.
  if (auth && !isRetry && isExpiredSession(res.status, parsed)) {
    try {
      await refreshAccessToken();
    } catch {
      throw new ApiError({
        message: "Sesi Anda telah berakhir. Silakan masuk kembali.",
        status: 401,
        code: "SESSION_EXPIRED",
      });
    }
    return doRequest<T>(path, opts, true);
  }

  if (!res.ok) throw ApiError.fromResponse(res.status, parsed);
  return parsed as T;
}

function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  return doRequest<T>(path, opts, false);
}

type BodylessOptions = Omit<RequestOptions, "method" | "body">;

/**
 * Semua metode mengembalikan **body JSON mentah** (belum di-unwrap). Panggil
 * `unwrapData` / `unwrapOffsetList` dari `./envelope` di lapisan service.
 */
export const http = {
  get: <T>(path: string, opts?: BodylessOptions) =>
    request<T>(path, { ...opts, method: "GET" }),
  post: <T>(path: string, body?: RequestOptions["body"], opts?: BodylessOptions) =>
    request<T>(path, { ...opts, method: "POST", body }),
  patch: <T>(path: string, body?: RequestOptions["body"], opts?: BodylessOptions) =>
    request<T>(path, { ...opts, method: "PATCH", body }),
  put: <T>(path: string, body?: RequestOptions["body"], opts?: BodylessOptions) =>
    request<T>(path, { ...opts, method: "PUT", body }),
  del: <T>(path: string, opts?: BodylessOptions) =>
    request<T>(path, { ...opts, method: "DELETE" }),
};
