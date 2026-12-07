"use client";

import React from "react";
import { Heart, MessageCircle } from "lucide-react";
import type { Post } from "@/types/post.types";
import { useLikeStatus, useToggleLike } from "@/hooks/usePostActions";

interface PostActionsProps {
  post: Post;
  isLoggedIn: boolean;
  commentsOpen: boolean;
  onToggleComments: () => void;
}

// Tombol share dihapus: backend tidak punya fitur share (Fase 2, FE-32).
export default function PostActions({
  post,
  isLoggedIn,
  commentsOpen,
  onToggleComments,
}: PostActionsProps) {
  const likeStatus = useLikeStatus(post, isLoggedIn);
  const toggleLike = useToggleLike(post);

  const liked = isLoggedIn ? (likeStatus.data?.liked ?? false) : false;
  const likesCount = likeStatus.data?.likesCount ?? post.likesCount;

  const actionButtonClass = (disabled: boolean, active = false) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
      disabled
        ? "text-gray-400 cursor-not-allowed"
        : active
          ? "text-brand-600 bg-gray-50 hover:bg-gray-100"
          : "text-gray-600 hover:bg-gray-100 hover:text-brand-600"
    }`;

  return (
    <div className="pt-3 border-t border-gray-100">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleLike.mutate()}
          disabled={!isLoggedIn}
          aria-pressed={liked}
          className={actionButtonClass(!isLoggedIn)}
          aria-label={`${liked ? "Batal suka" : "Suka"} — ${likesCount} suka`}
          title={!isLoggedIn ? "Masuk untuk menyukai" : liked ? "Batal suka" : "Suka"}
        >
          <Heart
            size={18}
            className={liked ? "fill-red-500 text-red-500" : undefined}
          />
          <span className="text-sm font-medium tabular-nums">{likesCount}</span>
        </button>

        {/* Komentar bisa dibaca tanpa login; menulis butuh login. */}
        <button
          type="button"
          onClick={onToggleComments}
          aria-expanded={commentsOpen}
          aria-controls={`comments-${post.id}`}
          className={actionButtonClass(false, commentsOpen)}
          aria-label={`Komentar — ${post.commentsCount} komentar`}
          title={commentsOpen ? "Tutup komentar" : "Lihat komentar"}
        >
          <MessageCircle size={18} />
          <span className="text-sm font-medium tabular-nums">
            {post.commentsCount}
          </span>
        </button>
      </div>

      {toggleLike.isError && (
        <p role="alert" className="text-danger mt-1 px-3 text-xs">
          Gagal menyimpan suka. Coba lagi.
        </p>
      )}
    </div>
  );
}
