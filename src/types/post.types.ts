// ============================================
// Tipe data feed — mengikuti bentuk response backend apa adanya
// (`GET /api/v1/posts`, `GET /api/v1/categories`). Post & kategori sudah
// camelCase dari backend, jadi tidak perlu dinormalisasi.
// ============================================

export interface PostCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PostAuthor {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface PostMedia {
  id: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  sortOrder: number;
}

export interface Post {
  id: string;
  /** Bisa null untuk post yang hanya berisi gambar. */
  content: string | null;
  isPinned: boolean;
  /** ISO 8601, mis. "2026-07-16T13:48:22.043081+00:00". */
  createdAt: string;
  /**
   * Kapan isi/kategori terakhir diubah (N18). Null bila belum pernah diedit;
   * tidak ada sama sekali di server lama.
   */
  updatedAt?: string | null;
  category: PostCategory | null;
  /** Null bila akun pembuatnya sudah tidak ada. */
  author: PostAuthor | null;
  media: PostMedia[];
  likesCount: number;
  commentsCount: number;
  /**
   * Status like milik user yang login (G9); false untuk anonim. Tidak ada di
   * server lama — FE lalu memakai `GET /:id/like/status`.
   */
  likedByMe?: boolean;
}

/** Satu halaman feed (cursor-based pagination). */
export interface PostPage {
  posts: Post[];
  /** Id post terakhir di halaman ini; null bila sudah halaman terakhir. */
  nextCursor: string | null;
  /**
   * true bila diminta per user (`userId`) tapi server mengabaikan filternya
   * (server lama, sebelum N7). FE lalu menampilkan "segera hadir".
   */
  userFilterUnsupported?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

/** Status like satu post (`POST /:id/like`, `GET /:id/like/status`). */
export interface LikeState {
  liked: boolean;
  likesCount: number;
}

/** Komentar (`GET/POST /api/v1/posts/:id/comments`), sudah camelCase dari backend. */
export interface PostComment {
  id: string;
  content: string;
  createdAt: string;
  /** Id komentar yang dibalas; null untuk komentar tingkat atas (N17). */
  parentId: string | null;
  /**
   * Jumlah balasan (hanya komentar tingkat atas). Tidak ada di server lama —
   * dipakai FE sebagai tanda backend sudah mendukung balasan.
   */
  repliesCount?: number;
  /** Null bila akun penulisnya sudah tidak ada. */
  author: PostAuthor | null;
}

/** Satu halaman komentar, terbaru lebih dulu (cursor-based). */
export interface CommentPage {
  comments: PostComment[];
  nextCursor: string | null;
}
