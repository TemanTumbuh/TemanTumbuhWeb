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
  listComments,
  toggleLike,
  updatePost,
  type CreatePostInput,
  type UpdatePostInput,
} from "@/services/postService";
import type { CommentPage, LikeState, Post, PostPage } from "@/types/post.types";

// Semua feed (per kategori) berbagi prefix ini — lihat feedPostsKey.
const ALL_FEEDS = ["posts", "feed"] as const;

export const likeStatusKey = (postId: string) => ["posts", postId, "like"] as const;
export const commentsKey = (postId: string) => ["posts", postId, "comments"] as const;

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
    mutationFn: (input: UpdatePostInput) => updatePost(post.id, input),
    onSuccess: (updated, input) => {
      // Hitungan like/komentar dari cache lebih baru dari respons PATCH.
      patchPostInFeeds(qc, post.id, (p) => ({
        ...p,
        content: updated.content,
        category: updated.category,
      }));
      // Pindah kategori: feed yang difilter per kategori perlu dimuat ulang.
      if (input.categoryId !== undefined) {
        qc.invalidateQueries({ queryKey: ALL_FEEDS });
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
 * Status like milik user yang login. Diambil per post karena list belum
 * membawa `likedByMe` (gap G9) — hapus query ini setelah backend mengirimnya.
 */
export function useLikeStatus(post: Post, enabled: boolean) {
  return useQuery({
    queryKey: likeStatusKey(post.id),
    queryFn: ({ signal }) => getLikeStatus(post.id, signal),
    enabled,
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
      patchPostInFeeds(qc, post.id, (p) => ({ ...p, likesCount: state.likesCount }));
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

export function useCreateComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => createComment(postId, content),
    onSuccess: ({ comment, commentsCount }) => {
      // Komentar baru diurutkan terbaru-dulu → sisipkan di awal halaman pertama.
      qc.setQueryData<InfiniteData<CommentPage>>(commentsKey(postId), (data) => {
        if (!data) return data;
        const [first, ...rest] = data.pages;
        return {
          ...data,
          pages: [{ ...first, comments: [comment, ...first.comments] }, ...rest],
        };
      });
      patchPostInFeeds(qc, postId, (p) => ({ ...p, commentsCount }));
    },
  });
}

export function useDeleteComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => deleteComment(postId, commentId),
    onSuccess: ({ commentsCount }, commentId) => {
      qc.setQueryData<InfiniteData<CommentPage>>(commentsKey(postId), (data) => {
        if (!data) return data;
        return {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            comments: page.comments.filter((c) => c.id !== commentId),
          })),
        };
      });
      patchPostInFeeds(qc, postId, (p) => ({ ...p, commentsCount }));
    },
  });
}
