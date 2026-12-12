"use client";

import React, { useState } from "react";

import CategorySidebar, { ALL_CATEGORIES } from "./CategorySidebar";
import FeedContent from "./FeedContent";
import CommunitySidebar from "./CommunitySidebar";

import { useAuth } from "@/hooks/useAuth";
import { useFeedPosts } from "@/hooks/useFeedPosts";
import { useCategories } from "@/hooks/useCategories";

export default function FeedLayout() {
  const { currentUser, isLoggedIn } = useAuth();

  // UI memakai slug (stabil & mudah dibaca); API butuh UUID kategori.
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const { categories, isLoading: categoriesLoading } = useCategories();
  const activeCategoryObj =
    categories.find((category) => category.slug === activeCategory) ?? null;

  const feed = useFeedPosts(activeCategoryObj?.id ?? null);

  return (
    // Animasi CSS (.enter di globals.css), bukan framer initial: feed tetap
    // terlihat walau JavaScript belum selesai dimuat.
    <div className="enter enter-up-sm pt-24 pb-12 [--enter-duration:0.45s]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr_320px]">
          {/* LEFT */}
          <div className="enter enter-left [--enter-delay:0.08s] [--enter-duration:0.45s]">
            <CategorySidebar
              categories={categories}
              isLoading={categoriesLoading}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
            />
          </div>

          {/* CENTER */}
          <div className="enter enter-up-sm min-w-0 [--enter-delay:0.12s] [--enter-duration:0.45s]">
            <FeedContent
              posts={feed.posts}
              isLoggedIn={isLoggedIn}
              currentUser={currentUser}
              isLoading={feed.isLoading}
              error={feed.error}
              onRetry={() => feed.retry()}
              hasNextPage={feed.hasNextPage}
              onLoadMore={() => feed.loadMore()}
              isLoadingMore={feed.isLoadingMore}
              loadMoreError={feed.loadMoreError}
              activeCategoryName={activeCategoryObj?.name ?? null}
              activeCategoryId={activeCategoryObj?.id ?? null}
              categories={categories}
            />
          </div>

          {/* RIGHT */}
          <div className="enter enter-right hidden [--enter-delay:0.16s] [--enter-duration:0.45s] lg:block">
            <CommunitySidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
