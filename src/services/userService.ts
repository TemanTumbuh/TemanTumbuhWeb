import { http, unwrapData } from "@/lib/http";
import type { UserDto } from "@/lib/normalize/user";

/** Field profil yang boleh diubah pemilik akun (`SELF_PATCHABLE_FIELDS` backend). */
export interface UpdateProfileInput {
  username?: string;
  bio?: string | null;
}

/** Batas dari `updateUserSchema` backend. */
export const PROFILE_RULES = {
  usernameMin: 3,
  usernameMax: 50,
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
