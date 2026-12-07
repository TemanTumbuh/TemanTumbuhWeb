"use client";

import React from "react";
import { CloudOff, RefreshCw, Sprout } from "lucide-react";
import PostInput from "./posts/PostInput";
import PostCard from "./posts/PostCard";
import PostCardSkeleton from "./posts/PostCardSkeleton";
import type { User } from "@/types/feed.types";
import type { Category, Post } from "@/types/post.types";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { friendlyError } from "@/lib/http/friendlyError";

interface FeedContentProps {
  posts: Post[];
  isLoggedIn: boolean;
  currentUser: User | null;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  hasNextPage: boolean;
  onLoadMore: () => void;
  isLoadingMore: boolean;
  loadMoreError: boolean;
  /** Nama kategori yang sedang difilter, null = semua. */
  activeCategoryName: string | null;
  activeCategoryId: string | null;
  categories: Category[];
}

export default function FeedContent({
  posts,
  isLoggedIn,
  currentUser,
  isLoading,
  error,
  onRetry,
  hasNextPage,
  onLoadMore,
  isLoadingMore,
  loadMoreError,
  activeCategoryName,
  activeCategoryId,
  categories,
}: FeedContentProps) {
  // Gagal total hanya bila belum ada post sama sekali; kalau halaman
  // berikutnya yang gagal, post yang sudah tampil tetap dibiarkan.
  const showError = !isLoading && error && posts.length === 0;
  const showEmpty = !isLoading && !error && posts.length === 0;

  return (
    <main className="space-y-6">
      <PostInput
        currentUser={currentUser}
        isLoggedIn={isLoggedIn}
        categories={categories}
        defaultCategoryId={activeCategoryId}
      />

      {isLoading && (
        <div className="space-y-6" aria-busy="true" aria-label="Memuat postingan">
          <PostCardSkeleton />
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      )}

      {showError && (
        <EmptyState
          tone="danger"
          icon={<CloudOff size={26} />}
          title="Postingan gagal dimuat"
          description={friendlyError(error)}
          action={
            <Button variant="secondary" onClick={onRetry} icon={<RefreshCw size={16} />}>
              Coba lagi
            </Button>
          }
        />
      )}

      {showEmpty && (
        <EmptyState
          icon={<Sprout size={26} />}
          title={
            activeCategoryName
              ? `Belum ada postingan di kategori ${activeCategoryName}`
              : "Belum ada postingan"
          }
          description="Jadilah yang pertama berbagi cerita. Mulai dari hal kecil yang kamu pelajari hari ini."
        />
      )}

      {!isLoading && posts.length > 0 && (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLoggedIn={isLoggedIn}
              currentUser={currentUser}
            />
          ))}
        </div>
      )}

      {!isLoading && posts.length > 0 && (
        <div className="flex flex-col items-center gap-2 pt-6">
          {hasNextPage ? (
            <>
              <Button variant="secondary" onClick={onLoadMore} loading={isLoadingMore}>
                {isLoadingMore ? "Memuat…" : "Muat Lebih Banyak"}
              </Button>
              {loadMoreError && !isLoadingMore && (
                <p role="alert" className="text-danger text-sm">
                  Gagal memuat postingan berikutnya. Coba klik lagi.
                </p>
              )}
            </>
          ) : (
            <p className="text-sage-500 text-sm">Sudah sampai postingan terakhir</p>
          )}
        </div>
      )}
    </main>
  );
}
