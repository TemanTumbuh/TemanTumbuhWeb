"use client";

import { useState } from "react";
import { AlertCircle, Sprout } from "lucide-react";
import { useUserPosts } from "@/hooks/useUserPosts";
import { friendlyError } from "@/lib/http/friendlyError";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import ProfilePostGrid from "./ProfilePostGrid";
import PostDetailModal from "./PostDetailModal";

interface UserPostHistoryProps {
  userId: string;
  /** Profil sendiri atau milik anggota lain (beda teks saat kosong). */
  isOwn: boolean;
}

/** Riwayat postingan di halaman profil (`GET /api/v1/posts?userId=`, N7). */
export default function UserPostHistory({ userId, isOwn }: UserPostHistoryProps) {
  const history = useUserPosts(userId);
  // Simpan id saja: post diambil dari cache list supaya like/edit/hapus di
  // pop-up langsung tercermin. Post yang dihapus → pop-up tertutup sendiri.
  const [openId, setOpenId] = useState<string | null>(null);
  const openPost = openId ? (history.posts.find((p) => p.id === openId) ?? null) : null;

  if (history.isLoading) {
    return (
      <ul aria-hidden="true" className="grid animate-pulse grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="aspect-square rounded-2xl bg-sage-100" />
        ))}
      </ul>
    );
  }

  if (history.error) {
    return (
      <EmptyState
        tone="danger"
        icon={<AlertCircle size={26} />}
        title="Riwayat postingan belum bisa dimuat"
        description={friendlyError(history.error)}
        action={
          <Button variant="ghost" onClick={() => history.retry()}>
            Coba lagi
          </Button>
        }
      />
    );
  }

  // Server lama belum mendukung filter per user.
  if (history.unsupported) {
    return (
      <EmptyState
        icon={<Sprout size={26} />}
        title="Riwayat postingan segera hadir"
        description={
          isOwn
            ? "Untuk sementara, postinganmu bisa dilihat di Feed bersama postingan teman-teman lain."
            : "Untuk sementara, postingan anggota ini bisa dilihat di Feed."
        }
      />
    );
  }

  return (
    <div>
      <ProfilePostGrid posts={history.posts} isOwn={isOwn} onOpen={(p) => setOpenId(p.id)} />
      <PostDetailModal post={openPost} onClose={() => setOpenId(null)} />
      {history.hasNextPage && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="ghost"
            onClick={() => history.loadMore()}
            disabled={history.isLoadingMore}
          >
            {history.isLoadingMore ? "Memuat…" : "Muat lebih banyak"}
          </Button>
        </div>
      )}
    </div>
  );
}
