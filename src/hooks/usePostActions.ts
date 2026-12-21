"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  createComment,
  createPost,
  deleteComment,
  deletePost,
  getLikeStatus,
  getPost,
  listComments,
  toggleLike,
  updatePost,
  MediaEditUnsupportedError,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/services/postService";
import { ApiError } from "@/lib/http";
import type {
  CommentPage,
  LikeState,
  Post,
  PostComment,
  PostPage,
} from "@/types/post.types";

// Semua feed (per kategori) berbagi prefix ini — lihat feedPostsKey.
const ALL_FEEDS = ["posts", "feed"] as const;

export const likeStatusKey = (postId: string) => ["posts", postId, "like"] as const;
export const commentsKey = (postId: string) => ["posts", postId, "comments"] as const;
export const repliesKey = (postId: string, parentId: string) =>
  ["posts", postId, "comments", { parentId }] as const;

/** Ubah satu post di semua cache feed (semua kategori) tanpa refetch. */
function patchPostInFeeds(
  qc: QueryClient,
  postId: string,
  patch: (post: Post) => Post | null,
) {
  qc.setQueriesData<InfiniteData<PostPage>>({ queryKey: ALL_FEEDS }, (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        posts: page.posts.flatMap((post) => {
          if (post.id !== postId) return [post];
          const next = patch(post);
          return next ? [next] : [];
        }),
      })),
    };
  });
}

// ============================================
// Post
// ============================================

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePostInput) => createPost(input),
    // Post baru tampil paling atas; refetch semua feed supaya urutan & cursor benar.
    // Juga saat GAGAL: backend menyimpan post SEBELUM memproses gambar dan tidak
    // membatalkannya bila upload gagal (gap N12), jadi post bisa sudah ada.
    onSettled: () => qc.invalidateQueries({ queryKey: ALL_FEEDS }),
  });
}

export function useUpdatePost(post: Post) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdatePostInput) => updatePost(post.id, input, post.media),
    onSuccess: (updated, input) => {
      // Hitungan like/komentar dari cache lebih baru dari respons PATCH.
      patchPostInFeeds(qc, post.id, (p) => ({
        ...p,
        content: updated.content,
        category: updated.category,
        media: updated.media ?? p.media,
        updatedAt: updated.updatedAt,
      }));
      // Pindah kategori: feed yang difilter per kategori perlu dimuat ulang.
      if (input.categoryId !== undefined) {
        qc.invalidateQueries({ queryKey: ALL_FEEDS });
      }
    },
    // Server lama: teks sudah tersimpan walau gambar diabaikan → muat ulang.
    onError: (err) => {
      if (err instanceof MediaEditUnsupportedError) {
        qc.invalidateQueries({ queryKey: ALL_FEEDS });
      }
    },
  });
}

/**
 * Ambil versi terbaru satu post (`GET /posts/:id`) saat dibuka di pop-up,
 * lalu salin ke cache feed supaya kartu di list ikut segar. Post yang sudah
 * dihapus (404) dibuang dari cache.
 */
export function useSyncPost(postId: string | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["posts", "detail", postId],
    enabled: !!postId,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      try {
        const fresh = await getPost(postId!, signal);
        patchPostInFeeds(qc, postId!, (p) => ({
          ...p,
          ...fresh,
          likedByMe: fresh.likedByMe ?? p.likedByMe,
        }));
        return fresh;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          patchPostInFeeds(qc, postId!, () => null);
        }
        throw err;
      }
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) => deletePost(postId),
    onSuccess: (_data, postId) => {
      patchPostInFeeds(qc, postId, () => null);
      qc.removeQueries({ queryKey: ["posts", postId] });
    },
  });
}

// ============================================
// Like
// ============================================

/**
 * Status like milik user yang login. Bila list sudah membawa `likedByMe` (G9)
 * nilainya dipakai langsung; request per post hanya untuk server lama.
 */
export function useLikeStatus(post: Post, enabled: boolean) {
  return useQuery({
    queryKey: likeStatusKey(post.id),
    queryFn: ({ signal }) => getLikeStatus(post.id, signal),
    enabled: enabled && post.likedByMe === undefined,
    staleTime: 60_000,
    placeholderData: {
      liked: post.likedByMe ?? false,
      likesCount: post.likesCount,
    },
  });
}

/** Toggle like dengan optimistic update; dibatalkan bila request gagal. */
export function useToggleLike(post: Post) {
  const qc = useQueryClient();
  const key = likeStatusKey(post.id);

  return useMutation({
    mutationFn: () => toggleLike(post.id),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<LikeState>(key) ?? {
        liked: post.likedByMe ?? false,
        likesCount: post.likesCount,
      };
      qc.setQueryData<LikeState>(key, {
        liked: !previous.liked,
        likesCount: Math.max(0, previous.likesCount + (previous.liked ? -1 : 1)),
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) qc.setQueryData(key, ctx.previous);
    },
    onSuccess: (state) => {
      qc.setQueryData(key, state);
      patchPostInFeeds(qc, post.id, (p) => ({
        ...p,
        likesCount: state.likesCount,
        likedByMe: state.liked,
      }));
    },
  });
}

// ============================================
// Komentar
// ============================================

const COMMENTS_PAGE_SIZE = 10;

export function useComments(postId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: commentsKey(postId),
    queryFn: ({ pageParam, signal }) =>
      listComments(postId, { cursor: pageParam, limit: COMMENTS_PAGE_SIZE, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });
}

/** Balasan satu komentar tingkat atas (N17). */
export function useReplies(postId: string, parentId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: repliesKey(postId, parentId),
    queryFn: ({ pageParam, signal }) =>
      listComments(postId, { cursor: pageParam, limit: COMMENTS_PAGE_SIZE, parentId, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });
}

/** Sisipkan komentar di awal halaman pertama (urutan terbaru-dulu). */
function prependComment(data: InfiniteData<CommentPage> | undefined, comment: PostComment) {
  if (!data) return data;
  const [first, ...rest] = data.pages;
  return { ...data, pages: [{ ...first, comments: [comment, ...first.comments] }, ...rest] };
}

/** Ubah satu komentar tingkat atas di cache. */
function patchTopComment(
  qc: QueryClient,
  postId: string,
  commentId: string,
  patch: (c: PostComment) => PostComment,
) {
  qc.setQueryData<InfiniteData<CommentPage>>(commentsKey(postId), (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        comments: page.comments.map((c) => (c.id === commentId ? patch(c) : c)),
      })),
    };
  });
}

/** Kirim komentar; `parentId` = balasan untuk komentar itu. */
export function useCreateComment(postId: string, parentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => createComment(postId, content, parentId),
    onSuccess: ({ comment, commentsCount }) => {
      if (parentId) {
        qc.setQueryData<InfiniteData<CommentPage>>(repliesKey(postId, parentId), (data) =>
          prependComment(data, comment),
        );
        patchTopComment(qc, postId, parentId, (c) => ({
          ...c,
          repliesCount: (c.repliesCount ?? 0) + 1,
        }));
      } else {
        qc.setQueryData<InfiniteData<CommentPage>>(commentsKey(postId), (data) =>
          prependComment(data, comment),
        );
      }
      patchPostInFeeds(qc, postId, (p) => ({ ...p, commentsCount }));
    },
  });
}

export function useDeleteComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (comment: PostComment) => deleteComment(postId, comment.id),
    onSuccess: ({ commentsCount }, comment) => {
      // Buang dari cache komentar tingkat atas maupun cache balasan.
      qc.setQueriesData<InfiniteData<CommentPage>>({ queryKey: commentsKey(postId) }, (data) => {
        if (!data) return data;
        return {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            comments: page.comments.filter((c) => c.id !== comment.id),
          })),
        };
      });
      if (comment.parentId) {
        patchTopComment(qc, postId, comment.parentId, (c) => ({
          ...c,
          repliesCount: Math.max(0, (c.repliesCount ?? 1) - 1),
        }));
      } else {
        qc.removeQueries({ queryKey: repliesKey(postId, comment.id) });
      }
      patchPostInFeeds(qc, postId, (p) => ({ ...p, commentsCount }));
    },
  });
}
