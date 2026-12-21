"use client";

import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { listPosts } from "@/services/postService";
import { useAuth } from "@/hooks/useAuth";
import type { Post } from "@/types/post.types";

const PAGE_SIZE = 10;

/** Dipakai juga untuk invalidasi setelah membuat/menghapus post (PR4). */
// viewerId ikut di key: `likedByMe` berbeda per user yang login.
export const feedPostsKey = (categoryId: string | null, viewerId: string | null = null) =>
  ["posts", "feed", { categoryId, viewerId }] as const;

/**
 * Feed dengan cursor-based pagination (`GET /api/v1/posts`).
 *
 * Tiap kategori punya cache sendiri, jadi berpindah kembali ke kategori yang
 * sudah pernah dibuka langsung menampilkan data tanpa menunggu.
 */
export function useFeedPosts(categoryId: string | null) {
  const { currentUser, isReady } = useAuth();
  const query = useInfiniteQuery({
    queryKey: feedPostsKey(categoryId, currentUser?.id ?? null),
    queryFn: ({ pageParam, signal }) =>
      listPosts({ limit: PAGE_SIZE, cursor: pageParam, categoryId, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // Tunggu sesi dipulihkan supaya feed tidak dimuat dua kali (anonim lalu login).
    enabled: isReady,
  });

  // Gabungkan semua halaman. Dedupe per id: bila ada post baru masuk di antara
  // dua halaman, post yang sama tidak dirender dua kali (key duplikat).
  const posts = useMemo<Post[]>(() => {
    const seen = new Set<string>();
    const merged: Post[] = [];
    for (const page of query.data?.pages ?? []) {
      for (const post of page.posts) {
        if (seen.has(post.id)) continue;
        seen.add(post.id);
        merged.push(post);
      }
    }
    return merged;
  }, [query.data]);

  return {
    posts,
    /** Pemuatan pertama untuk kategori ini (belum ada data sama sekali). */
    isLoading: query.isPending,
    error: query.error,
    retry: query.refetch,
    hasNextPage: query.hasNextPage,
    loadMore: query.fetchNextPage,
    isLoadingMore: query.isFetchingNextPage,
    /** Gagal memuat halaman berikutnya (halaman sebelumnya tetap tampil). */
    loadMoreError: query.isFetchNextPageError,
  };
}
