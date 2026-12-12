import type { MockPost } from "@/types/feed.types";
import { DUMMY_POSTS } from "@/config/feedConfig";

/**
 * Format waktu relatif ("2 jam lalu", "1 hari lalu").
 * Menerima `Date` atau string ISO dari backend (mis. `post.createdAt`).
 */
export const formatDate = (input: Date | string): string => {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 7) return `${diffDays} hari lalu`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} minggu lalu`;

  return date.toLocaleDateString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * Truncate text to specified length with ellipsis
 */
export const truncateText = (text: string, length: number): string => {
  if (text.length <= length) return text;
  return text.substring(0, length) + "...";
};

/**
 * Postingan milik satu user, terbaru lebih dulu.
 *
 * Masih dari data dummy: backend belum menyediakan filter per-user di
 * `GET /api/v1/posts` (gap N7). Diganti saat integrasi profil (PR5).
 */
export const getPostsByUser = (userId: string): MockPost[] => {
  return DUMMY_POSTS.filter((post) => post.userId === userId).sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
  );
};

export interface ProfileStats {
  posts: number;
}

/**
 * Statistik untuk header profil.
 *
 * Hanya jumlah postingan. Pengikut/mengikuti dihapus: fitur follow masuk
 * Fase 2 (FE-27) dan backend belum punya datanya, jadi angkanya selalu palsu.
 */
export const getProfileStats = (userId: string): ProfileStats => {
  return { posts: getPostsByUser(userId).length };
};

/** "November 2026" — bulan dan tahun akun dibuat, atau "" bila tidak valid. */
export const formatJoinedDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
};
