"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Sprout, UserX } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getUser } from "@/services/adminUserService";
import { getUserStats } from "@/services/userService";
import { normalizeUser } from "@/lib/normalize/user";
import { ApiError } from "@/lib/http";
import { friendlyError } from "@/lib/http/friendlyError";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import ProfileHeader from "./ProfileHeader";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Profil anggota lain (dibuka dari nama/avatar di feed). Hanya baca.
 * Profil sendiri diarahkan ke /profile yang punya tombol edit.
 */
export default function PublicProfile({ userId }: { userId: string }) {
  const router = useRouter();
  const { currentUser } = useAuth();
  const validId = UUID.test(userId);

  useEffect(() => {
    if (currentUser?.id === userId) router.replace("/profile");
  }, [currentUser?.id, userId, router]);

  const userQuery = useQuery({
    queryKey: ["users", userId],
    queryFn: ({ signal }) => getUser(userId, signal),
    enabled: validId,
  });
  const statsQuery = useQuery({
    queryKey: ["users", userId, "stats"],
    queryFn: ({ signal }) => getUserStats(userId, signal),
    enabled: validId,
    retry: false,
  });

  const notFound =
    !validId ||
    (userQuery.error instanceof ApiError &&
      (userQuery.error.status === 404 || userQuery.error.status === 400));

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-28 pb-20 sm:px-8 lg:pt-36">
      {notFound ? (
        <EmptyState
          icon={<UserX size={26} />}
          title="Anggota tidak ditemukan"
          description="Akun ini mungkin sudah dihapus."
          action={
            <Link href="/feed" className="text-sm font-semibold text-brand-600 hover:underline">
              Kembali ke Feed
            </Link>
          }
        />
      ) : userQuery.isError ? (
        <EmptyState
          tone="danger"
          icon={<UserX size={26} />}
          title="Profil belum bisa dimuat"
          description={friendlyError(userQuery.error)}
          action={
            <Button variant="ghost" onClick={() => userQuery.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : !userQuery.data ? (
        <div className="animate-pulse">
          <div className="flex flex-col items-center gap-7 sm:flex-row sm:items-start sm:gap-16">
            <div className="h-36 w-36 rounded-full bg-sage-100" />
            <div className="w-full flex-1 space-y-4">
              <div className="h-7 w-48 rounded bg-sage-100" />
              <div className="h-5 w-64 rounded bg-[#eef2ec]" />
            </div>
          </div>
        </div>
      ) : (
        <>
          <ProfileHeader
            user={normalizeUser(userQuery.data)}
            stats={statsQuery.data ? { posts: statsQuery.data.postsCount } : null}
          />
          <div className="mt-12 border-t border-sage-100 pt-6">
            {/* Riwayat postingan menunggu filter per user di backend (gap N7). */}
            <EmptyState
              icon={<Sprout size={26} />}
              title="Riwayat postingan segera hadir"
              description="Untuk sementara, postingan anggota ini bisa dilihat di Feed."
            />
          </div>
        </>
      )}
    </div>
  );
}
