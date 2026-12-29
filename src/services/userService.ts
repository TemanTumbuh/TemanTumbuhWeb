import { http, unwrapData } from "@/lib/http";
import type { UserDto } from "@/lib/normalize/user";

/** Field profil yang boleh diubah pemilik akun (`SELF_PATCHABLE_FIELDS` backend). */
export interface UpdateProfileInput {
  username?: string;
  /** `null` = hapus nama lengkap. */
  full_name?: string | null;
  bio?: string | null;
}

/** Batas dari `updateUserSchema` backend. */
export const PROFILE_RULES = {
  usernameMin: 3,
  usernameMax: 50,
  fullNameMax: 100,
  bioMax: 200,
} as const;

/** `PATCH /api/users/:id` — pemilik akun. Username bentrok → 409. */
export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UserDto> {
  const body = await http.patch(`/api/users/${userId}`, { ...input }, { auth: true });
  return unwrapData<UserDto>(body);
}

/** Aturan `uploadAvatar` backend: 1 file, jpg/png/webp, maks 2 MB. */
export const AVATAR_RULES = {
  maxBytes: 2 * 1024 * 1024,
  mimeTypes: ["image/jpeg", "image/png", "image/webp"],
} as const;

/**
 * `POST /api/users/:id/avatar` — multipart, field `avatar` (N13). Backend
 * memotong jadi persegi 512×512 WebP lalu membalas user terbaru.
 */
export async function uploadAvatar(userId: string, file: File): Promise<UserDto> {
  const form = new FormData();
  form.append("avatar", file);
  const body = await http.post(`/api/users/${userId}/avatar`, form, { auth: true });
  return unwrapData<UserDto>(body);
}

/**
 * `DELETE /api/users/:id/avatar` — hapus foto profil (kembali ke inisial).
 * Baru ada di backend `541e516`; server lama membalas 404.
 */
export async function removeAvatar(userId: string): Promise<UserDto> {
  const body = await http.del(`/api/users/${userId}/avatar`, { auth: true });
  return unwrapData<UserDto>(body);
}

export interface UserStats {
  userId: string;
  postsCount: number;
  /** Hanya dikirim untuk pemilik akun & admin. */
  commentsCount?: number;
}

/**
 * `GET /api/users/:id/stats` — publik (Bearer opsional). Baru ada di kode
 * backend `fc5b90d`; sebelum server dev di-deploy ulang endpoint ini 404.
 */
export async function getUserStats(userId: string, signal?: AbortSignal): Promise<UserStats> {
  const body = await http.get(`/api/users/${userId}/stats`, { auth: true, signal });
  return unwrapData<UserStats>(body);
}
