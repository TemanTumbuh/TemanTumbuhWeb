import type { User } from "@/types/feed.types";

/**
 * Apakah user memegang permission backend tertentu (mis. `posts:delete:any`)?
 *
 * Memakai daftar permission dari `/auth/me` / login (N2). Bila backend belum
 * mengirimnya (server lama), jatuh ke `role === "admin"`. Backend tetap jadi
 * penentu akhir: tombol yang tampil tapi tidak diizinkan dibalas 403 dan
 * pesannya ditampilkan.
 */
export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false;
  if (user.isSuperadmin) return true;
  if (user.permissions) return user.permissions.includes(permission);
  return user.role === "admin";
}

/**
 * Boleh menghapus konten (post / komentar) milik `authorId`?
 * Pemilik selalu boleh; selain itu butuh permission `…:delete:any`.
 */
export function canModerate(
  user: User | null,
  authorId: string | undefined,
  anyPermission: "posts:delete:any" | "comments:delete:any" = "posts:delete:any",
): boolean {
  if (!user) return false;
  if (!!authorId && authorId === user.id) return true;
  return hasPermission(user, anyPermission);
}
