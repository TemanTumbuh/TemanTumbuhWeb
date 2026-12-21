import { API_BASE_URL } from "../http/config";
import { isTimeoutError } from "../http/timeout";
import {
  setSession,
  clearSession,
  getAccessToken,
  getRefreshToken,
  markSessionEnded,
} from "./tokenStore";
import { announceAccessToken } from "./tabSync";

/**
 * Tukar refresh token dengan pasangan access + refresh baru.
 *
 * Memakai `fetch` mentah (bukan `http` client) untuk memutus import cycle:
 * `http/client` memanggil fungsi ini ketika menangani `401`.
 *
 * **Single-flight dalam satu tab**: banyak request yang `401` berbarengan
 * hanya memicu SATU panggilan `POST /auth/refresh`.
 *
 * **Bergiliran antar-tab** (Web Locks): refresh token dirotasi setiap dipakai
 * dan disimpan bersama di localStorage. Dua tab yang refresh bersamaan dengan
 * token yang SAMA membuat salah satunya ditolak dan sesi terhapus. Tiap tab
 * menunggu giliran, lalu di dalam kunci:
 *  - bila tab lain baru saja refresh dan membagikan access token-nya
 *    (lihat ./tabSync), token itu dipakai tanpa memanggil server;
 *  - bila tidak, refresh dengan token terbaru dari localStorage.
 *
 * **Batas waktu**: fetch dan antrean kunci dibatasi, supaya request yang
 * menggantung di server tidak menahan kunci (dan semua tab) selamanya.
 */
let inFlight: Promise<string> | null = null;

const LOCK_NAME = "tt.auth-refresh";
const FETCH_TIMEOUT_MS = 15_000;
/** Menunggu tab lain selesai refresh: lebih lama dari satu fetch. */
const LOCK_WAIT_TIMEOUT_MS = 20_000;

/** Status yang berarti refresh token memang ditolak (bukan server error). */
function isRejected(status: number) {
  return status === 400 || status === 401 || status === 403;
}

async function exchange(staleAccessToken: string | null): Promise<string> {
  // Tab lain sudah refresh selagi kita menunggu giliran → pakai hasilnya.
  const current = getAccessToken();
  if (current && current !== staleAccessToken) return current;

  // Dibaca di dalam kunci: bisa saja tab lain baru saja merotasinya.
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error("Tidak ada refresh token.");

  let res: Response;
  let json: { data?: { accessToken?: string; refreshToken?: string } } | null;
  try {
    res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    json = res.ok ? await res.json() : null;
  } catch (err) {
    throw new Error(
      isTimeoutError(err)
        ? "Server terlalu lama merespons saat menyegarkan sesi."
        : "Gagal menghubungi server saat menyegarkan sesi.",
    );
  }

  if (!res.ok) {
    // Hanya hapus sesi bila token yang DITOLAK masih token yang tersimpan;
    // kalau sudah berganti, tab lain baru merotasinya dan sesi masih hidup.
    if (isRejected(res.status) && getRefreshToken() === refreshToken) {
      clearSession();
      markSessionEnded();
    }
    // 5xx / gangguan server: biarkan token supaya sesi pulih nanti.
    throw new Error(
      isRejected(res.status)
        ? "Refresh token tidak valid atau telah kedaluwarsa."
        : "Server gagal menyegarkan sesi.",
    );
  }

  const accessToken = json?.data?.accessToken;
  const newRefreshToken = json?.data?.refreshToken;
  if (!accessToken || !newRefreshToken) {
    throw new Error("Respons refresh tidak lengkap.");
  }

  setSession({ accessToken, refreshToken: newRefreshToken });
  announceAccessToken(accessToken);
  return accessToken;
}

function withCrossTabLock(fn: () => Promise<string>): Promise<string> {
  if (typeof navigator === "undefined" || !navigator.locks?.request) return fn();

  return navigator.locks
    .request(LOCK_NAME, { signal: AbortSignal.timeout(LOCK_WAIT_TIMEOUT_MS) }, fn)
    .then((token) => token) // tipe lib DOM membungkus dua kali; nilainya string
    .catch((err: unknown) => {
      if (isTimeoutError(err)) {
        throw new Error("Menunggu tab lain menyegarkan sesi terlalu lama.");
      }
      throw err;
    });
}

export function refreshAccessToken(): Promise<string> {
  if (inFlight) return inFlight;

  const stale = getAccessToken();
  const pending = withCrossTabLock(() => exchange(stale));

  inFlight = pending;
  void pending
    .catch(() => undefined)
    .finally(() => {
      if (inFlight === pending) inFlight = null;
    });

  return pending;
}
