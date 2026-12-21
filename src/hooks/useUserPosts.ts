"use client";

import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { listPosts } from "@/services/postService";
import { useAuth } from "@/hooks/useAuth";
import type { Post } from "@/types/post.types";

const PAGE_SIZE = 12;

/**
 * Riwayat postingan satu user (`GET /api/v1/posts?userId=`, N7). Key diawali
 * `["posts", "feed", …]` supaya ikut diperbarui saat post dibuat/diedit/dihapus.
 */
export function useUserPosts(userId: string | undefined) {
  const { currentUser, isReady } = useAuth();
  const query = useInfiniteQuery({
    queryKey: ["posts", "feed", { userId, viewerId: currentUser?.id ?? null }],
    queryFn: ({ pageParam, signal }) =>
      listPosts({ limit: PAGE_SIZE, cursor: pageParam, userId, signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: isReady && !!userId,
  });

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
    unsupported: query.data?.pages[0]?.userFilterUnsupported ?? false,
    isLoading: query.isPending,
    error: query.error,
    retry: query.refetch,
    hasNextPage: query.hasNextPage,
    loadMore: query.fetchNextPage,
    isLoadingMore: query.isFetchingNextPage,
  };
}
