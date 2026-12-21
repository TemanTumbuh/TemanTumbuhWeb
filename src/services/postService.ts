import { http, unwrapData } from "@/lib/http";
import type {
  CommentPage,
  LikeState,
  Post,
  PostComment,
  PostMedia,
  PostPage,
} from "@/types/post.types";

/** Batas atas dari backend (`Math.min(limit, 50)` di postService BE). */
export const MAX_POSTS_PER_PAGE = 50;

export interface ListPostsParams {
  limit?: number;
  /** Id post terakhir dari halaman sebelumnya. */
  cursor?: string;
  /** UUID kategori; kosong = semua kategori. */
  categoryId?: string | null;
  /** Hanya post milik user ini (riwayat postingan profil, N7). */
  userId?: string;
  signal?: AbortSignal;
}

/**
 * `GET /api/v1/posts` — publik, terbaru lebih dulu. Token ikut dikirim bila ada,
 * supaya tiap post membawa `likedByMe` (G9); tanpa login tetap jalan.
 */
export async function listPosts({
  limit,
  cursor,
  categoryId,
  userId,
  signal,
}: ListPostsParams = {}): Promise<PostPage> {
  const body = await http.get("/api/v1/posts", {
    query: { limit, cursor, categoryId, userId },
    auth: true,
    signal,
  });
  const page = unwrapData<PostPage>(body);

  // Jaga-jaga bila bentuk response berubah: jangan biarkan UI crash karena
  // `posts` undefined.
  const posts = page?.posts ?? [];
  const nextCursor = page?.nextCursor ?? null;

  // Server lama mengabaikan `userId` dan mengembalikan semua post. Jangan
  // tampilkan post orang lain di riwayat profil.
  if (userId) {
    const own = posts.filter((post) => post.author?.id === userId);
    if (own.length !== posts.length) {
      return { posts: [], nextCursor: null, userFilterUnsupported: true };
    }
    return { posts: own, nextCursor };
  }

  return { posts, nextCursor };
}

// ============================================
// Tulis: post, like, komentar (butuh login)
// ============================================

/** Aturan upload dari `middlewares/upload.js` backend (2 MB per file sejak `d032719`). */
export const POST_IMAGE_RULES = {
  maxFiles: 3,
  maxBytes: 2 * 1024 * 1024,
  mimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
} as const;

export interface CreatePostInput {
  content?: string;
  categoryId?: string | null;
  images?: File[];
}

/**
 * `POST /api/v1/posts` — multipart. Minimal salah satu: `content` atau `images`.
 * Backend mengonversi gambar ke WebP lalu mengunggahnya ke Supabase Storage.
 */
export async function createPost({
  content,
  categoryId,
  images = [],
}: CreatePostInput): Promise<Post> {
  const form = new FormData();
  if (content?.trim()) form.append("content", content.trim());
  if (categoryId) form.append("categoryId", categoryId);
  for (const file of images) form.append("images", file);

  const body = await http.post("/api/v1/posts", form, { auth: true });
  return unwrapData<Post>(body);
}

/**
 * Cek file baru di sisi FE dengan aturan yang sama seperti backend.
 * `current` = jumlah gambar yang sudah ada/terlampir.
 */
export function validatePostImages(
  current: number,
  files: File[],
): { ok: File[]; error: string | null } {
  const maxMb = POST_IMAGE_RULES.maxBytes / (1024 * 1024);
  const room = POST_IMAGE_RULES.maxFiles - current;
  if (room <= 0) return { ok: [], error: `Maksimal ${POST_IMAGE_RULES.maxFiles} gambar.` };

  const ok: File[] = [];
  let error: string | null = null;
  for (const file of files) {
    if (!(POST_IMAGE_RULES.mimeTypes as readonly string[]).includes(file.type)) {
      error = "Format gambar harus JPG, PNG, GIF, atau WebP.";
    } else if (file.size > POST_IMAGE_RULES.maxBytes) {
      error = `Ukuran gambar maksimal ${maxMb} MB.`;
    } else if (ok.length >= room) {
      error = `Maksimal ${POST_IMAGE_RULES.maxFiles} gambar.`;
    } else {
      ok.push(file);
    }
  }
  return { ok, error };
}

export interface UpdatePostInput {
  content?: string;
  /** `null` = lepaskan kategori. */
  categoryId?: string | null;
  /** Id gambar lama yang dibuang. */
  removeMediaIds?: string[];
  /** Gambar baru, ditambahkan setelah gambar yang tersisa. */
  images?: File[];
}

/** Server lama mengabaikan perubahan gambar tanpa error; ditandai supaya UI jujur. */
export class MediaEditUnsupportedError extends Error {
  constructor() {
    super("Teks tersimpan, tapi server belum mendukung ubah gambar. Coba lagi nanti.");
    this.name = "MediaEditUnsupportedError";
  }
}

/**
 * `PATCH /api/v1/posts/:id` — hanya pemilik post. Teks, kategori, dan gambar
 * dalam satu request (G8). Ada gambar baru → multipart, selain itu JSON.
 * Post akhir harus punya teks atau minimal satu gambar. Balikan post terbaru.
 */
export async function updatePost(
  postId: string,
  input: UpdatePostInput,
  currentMedia: PostMedia[] = [],
): Promise<Post> {
  const removeIds = input.removeMediaIds ?? [];
  const images = input.images ?? [];
  // Backend menerima string kosong sebagai "tanpa kategori".
  const categoryId = input.categoryId === undefined ? undefined : (input.categoryId ?? "");

  let payload: FormData | Record<string, unknown>;
  if (images.length > 0) {
    const form = new FormData();
    if (input.content !== undefined) form.append("content", input.content);
    if (categoryId !== undefined) form.append("categoryId", categoryId);
    for (const id of removeIds) form.append("removeMediaIds", id);
    for (const file of images) form.append("images", file);
    payload = form;
  } else {
    payload = {
      ...(input.content !== undefined && { content: input.content }),
      ...(categoryId !== undefined && { categoryId }),
      ...(removeIds.length > 0 && { removeMediaIds: removeIds }),
    };
  }

  const updated = unwrapData<Post>(
    await http.patch(`/api/v1/posts/${postId}`, payload, { auth: true }),
  );

  // Server lama (sebelum 541e516) membuang field gambar diam-diam.
  if (removeIds.length > 0 || images.length > 0) {
    const ids = new Set((updated.media ?? []).map((m) => m.id));
    const expected = currentMedia.length - removeIds.length + images.length;
    if (removeIds.some((id) => ids.has(id)) || ids.size !== expected) {
      throw new MediaEditUnsupportedError();
    }
  }
  return updated;
}

/**
 * `GET /api/v1/posts/:id` — publik; dengan Bearer ikut membawa `likedByMe`.
 */
export async function getPost(postId: string, signal?: AbortSignal): Promise<Post> {
  return unwrapData<Post>(await http.get(`/api/v1/posts/${postId}`, { auth: true, signal }));
}

/** `DELETE /api/v1/posts/:id` — pemilik, atau pemegang `posts:delete:any`. */
export async function deletePost(postId: string): Promise<void> {
  await http.del(`/api/v1/posts/${postId}`, { auth: true });
}

/** `POST /api/v1/posts/:id/like` — toggle; balikan status terbaru. */
export async function toggleLike(postId: string): Promise<LikeState> {
  const body = await http.post(`/api/v1/posts/${postId}/like`, undefined, {
    auth: true,
  });
  return unwrapData<LikeState>(body);
}

/**
 * `GET /api/v1/posts/:id/like/status`. Hanya dipakai bila list tidak membawa
 * `likedByMe` (server lama, gap G9).
 */
export async function getLikeStatus(
  postId: string,
  signal?: AbortSignal,
): Promise<LikeState> {
  const body = await http.get(`/api/v1/posts/${postId}/like/status`, {
    auth: true,
    signal,
  });
  return unwrapData<LikeState>(body);
}

/**
 * `GET /api/v1/posts/:id/comments` — publik, terbaru lebih dulu. Tanpa
 * `parentId`: komentar tingkat atas; dengan `parentId`: balasannya (N17).
 */
export async function listComments(
  postId: string,
  {
    cursor,
    limit,
    parentId,
    signal,
  }: { cursor?: string; limit?: number; parentId?: string; signal?: AbortSignal } = {},
): Promise<CommentPage> {
  const body = await http.get(`/api/v1/posts/${postId}/comments`, {
    query: { cursor, limit, parentId },
    signal,
  });
  const page = unwrapData<CommentPage>(body);
  return {
    comments: page?.comments ?? [],
    nextCursor: page?.nextCursor ?? null,
  };
}

/** Batas panjang komentar dari `createCommentSchema` backend. */
export const MAX_COMMENT_LENGTH = 1000;

/**
 * `POST /api/v1/posts/:id/comments`. `parentId` = membalas komentar tingkat
 * atas di post yang sama (satu tingkat saja, N17).
 */
export async function createComment(
  postId: string,
  content: string,
  parentId?: string,
): Promise<{ comment: PostComment; commentsCount: number }> {
  const body = await http.post(
    `/api/v1/posts/${postId}/comments`,
    parentId ? { content, parentId } : { content },
    { auth: true },
  );
  return unwrapData(body);
}

/** `DELETE /api/v1/posts/:id/comments/:commentId` — pemilik atau `comments:delete:any`. */
export async function deleteComment(
  postId: string,
  commentId: string,
): Promise<{ commentsCount: number }> {
  const body = await http.del(`/api/v1/posts/${postId}/comments/${commentId}`, {
    auth: true,
  });
  return unwrapData(body);
}
