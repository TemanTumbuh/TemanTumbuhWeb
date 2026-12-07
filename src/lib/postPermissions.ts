import type { User } from "@/types/feed.types";

/**
 * Boleh menghapus konten (post / komentar) milik `authorId`?
 *
 * Pemilik selalu boleh. Admin boleh menghapus milik siapa pun — SEMENTARA
 * ditentukan dari allowlist email (`user.role`), karena backend belum mengirim
 * permission ke FE (gap N2). Backend tetap jadi penentu akhir: tombol yang
 * tampil tapi tidak diizinkan akan dibalas 403 dan pesannya ditampilkan.
 */
export function canModerate(user: User | null, authorId: string | undefined): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return !!authorId && authorId === user.id;
}
