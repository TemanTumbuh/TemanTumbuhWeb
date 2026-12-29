import { ApiError, http, unwrapData } from "@/lib/http";
import type { UserDto } from "@/lib/normalize/user";

export interface AuthResult {
  user: UserDto;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterInput {
  username: string;
  /** Opsional, maks 100 karakter. */
  fullName?: string;
  email: string;
  password: string;
  confirmPassword: string;
}

/**
 * Backend membuat refresh token sebagai JWT `{ id, type }` dengan `iat` per
 * detik, tanpa id unik. Dua token untuk user yang sama dalam detik yang sama
 * jadi identik dan insert-nya bentrok di unique index → 500 "duplicate key"
 * (lihat Gap Backend N19). Mengulang sekali setelah detik berganti pasti
 * menghasilkan token baru. Aman untuk login/register karena tidak ada
 * state yang berubah saat insert gagal.
 */
const TOKEN_COLLISION_RETRY_MS = 1100;

function isTokenCollision(err: unknown): boolean {
  return (
    err instanceof ApiError && err.status === 500 && /duplicate key/i.test(err.message)
  );
}

async function withTokenCollisionRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!isTokenCollision(err)) throw err;
    await new Promise((r) => setTimeout(r, TOKEN_COLLISION_RETRY_MS));
    return fn();
  }
}

/** `POST /auth/register` — langsung login (backend mengembalikan token). */
export async function register({ fullName, ...input }: RegisterInput): Promise<AuthResult> {
  const body = await withTokenCollisionRetry(() =>
    http.post("/auth/register", {
      ...input,
      ...(fullName ? { full_name: fullName } : {}),
    }),
  );
  return unwrapData<AuthResult>(body);
}

/** `POST /auth/login` */
export async function login(email: string, password: string): Promise<AuthResult> {
  const body = await withTokenCollisionRetry(() =>
    http.post("/auth/login", { email, password }),
  );
  return unwrapData<AuthResult>(body);
}

/** `POST /auth/logout` — mencabut refresh token di server. */
export async function logout(refreshToken: string): Promise<void> {
  await http.post("/auth/logout", { refreshToken });
}

/** `GET /auth/me` — user yang sedang login. */
export async function me(signal?: AbortSignal): Promise<UserDto> {
  const body = await http.get("/auth/me", { auth: true, signal });
  return unwrapData<UserDto>(body);
}
