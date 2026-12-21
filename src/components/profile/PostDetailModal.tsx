"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { X } from "lucide-react";
import PostCard from "@/components/feed/posts/PostCard";
import { useAuth } from "@/hooks/useAuth";
import { useSyncPost } from "@/hooks/usePostActions";
import type { Post } from "@/types/post.types";

interface PostDetailModalProps {
  /** Post yang dibuka; null = tertutup. Diambil dari cache list supaya like/edit langsung tercermin. */
  post: Post | null;
  onClose: () => void;
}

/**
 * Pop-up satu postingan dari grid profil (seperti IG): kartu post lengkap
 * dengan like, komentar, balasan, serta ubah/hapus untuk pemiliknya.
 * Saat dibuka, versi terbaru diambil lewat `GET /api/v1/posts/:id`.
 *
 * Memakai <dialog> native: fokus terkunci, Esc dan klik backdrop menutup,
 * fokus kembali ke kotak yang diklik.
 */
export default function PostDetailModal({ post, onClose }: PostDetailModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { currentUser, isLoggedIn } = useAuth();
  const open = post !== null;
  useSyncPost(post?.id ?? null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === ref.current) onClose();
  };

  return (
    <dialog
      ref={ref}
      onClick={handleBackdrop}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-label={post ? `Postingan @${post.author?.username ?? "anggota"}` : "Postingan"}
      className="backdrop:bg-brand-900/50 m-auto w-[calc(100%-2rem)] max-w-xl overflow-visible bg-transparent p-0 backdrop:backdrop-blur-[2px]"
    >
      {post && (
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm transition hover:bg-white sm:-right-11 sm:top-0"
            aria-label="Tutup postingan"
          >
            <X size={18} />
          </button>
          <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-xl sm:max-h-[calc(100dvh-2rem)]">
            <PostCard post={post} isLoggedIn={isLoggedIn} currentUser={currentUser} />
          </div>
        </div>
      )}
    </dialog>
  );
}
