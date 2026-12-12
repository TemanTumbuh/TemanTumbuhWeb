import { http, unwrapData } from "@/lib/http";
import type {
  CommentPage,
  LikeState,
  Post,
  PostComment,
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
  signal?: AbortSignal;
}

/** `GET /api/v1/posts` — publik, terbaru lebih dulu. */
export async function listPosts({
  limit,
  cursor,
  categoryId,
  signal,
}: ListPostsParams = {}): Promise<PostPage> {
  const body = await http.get("/api/v1/posts", {
    query: { limit, cursor, categoryId },
    signal,
  });
  const page = unwrapData<PostPage>(body);

  // Jaga-jaga bila bentuk response berubah: jangan biarkan UI crash karena
  // `posts` undefined.
  return {
    posts: page?.posts ?? [],
    nextCursor: page?.nextCursor ?? null,
  };
}

// ============================================
// Tulis: post, like, komentar (butuh login)
// ============================================

/** Aturan upload dari `middlewares/upload.js` backend. */
export const POST_IMAGE_RULES = {
  maxFiles: 3,
  maxBytes: 5 * 1024 * 1024,
  mimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
} as const;

export interface CreatePostInput {
  content?: string;
  categoryId?: string | null;
  images?: File[];
}

/**
 * `POST /api/v1/posts` — multipart. Minimal salah satu: `content` atau `images`.
 * Backend mengonversi gambar ke WebP lalu mengunggahnya ke R2.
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

export interface UpdatePostInput {
  content?: string;
  /** `null` = lepaskan kategori. */
  categoryId?: string | null;
}

/**
 * `PATCH /api/v1/posts/:id` — hanya pemilik post. Isi tidak boleh kosong
 * bila post tidak punya gambar. Balikan post terbaru.
 */
export async function updatePost(postId: string, input: UpdatePostInput): Promise<Post> {
  const body: Record<string, unknown> = {};
  if (input.content !== undefined) body.content = input.content;
  // Backend menerima string kosong sebagai "tanpa kategori".
  if (input.categoryId !== undefined) body.categoryId = input.categoryId ?? "";
  return unwrapData<Post>(await http.patch(`/api/v1/posts/${postId}`, body, { auth: true }));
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
 * `GET /api/v1/posts/:id/like/status`. Dipanggil per post karena list belum
 * membawa `likedByMe` (gap G9).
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

/** `GET /api/v1/posts/:id/comments` — publik, terbaru lebih dulu. */
export async function listComments(
  postId: string,
  { cursor, limit, signal }: { cursor?: string; limit?: number; signal?: AbortSignal } = {},
): Promise<CommentPage> {
  const body = await http.get(`/api/v1/posts/${postId}/comments`, {
    query: { cursor, limit },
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

/** `POST /api/v1/posts/:id/comments`. */
export async function createComment(
  postId: string,
  content: string,
): Promise<{ comment: PostComment; commentsCount: number }> {
  const body = await http.post(
    `/api/v1/posts/${postId}/comments`,
    { content },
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
