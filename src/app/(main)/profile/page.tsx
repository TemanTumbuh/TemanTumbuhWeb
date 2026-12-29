"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Grid3x3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { normalizeUser, type UserDto } from "@/lib/normalize/user";
import { getUserStats } from "@/services/userService";
import ProfileHeader from "@/components/profile/ProfileHeader";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import UserPostHistory from "@/components/profile/UserPostHistory";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

function ProfileSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="flex flex-col items-center gap-7 sm:flex-row sm:items-start sm:gap-16">
        <div className="h-36 w-36 rounded-full bg-sage-100" />
        <div className="w-full flex-1 space-y-4">
          <div className="h-7 w-48 rounded bg-sage-100" />
          <div className="h-5 w-64 rounded bg-[#eef2ec]" />
          <div className="h-4 w-full max-w-sm rounded bg-[#eef2ec]" />
        </div>
      </div>
      <div className="mt-12 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="aspect-square rounded-2xl bg-[#eef2ec]" />
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { currentUser, isLoggedIn, isReady, hasLoggedOut, updateUser } = useAuth();
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Redirect menunggu sesi selesai dipulihkan (refresh token → /auth/me);
  // sebelum itu currentUser selalu null walau user sebenarnya login.
  useEffect(() => {
    if (isReady && !isLoggedIn) {
      // Logout dari navbar menuju Beranda; jangan ditimpa ke halaman login.
      router.replace(hasLoggedOut ? "/" : "/login");
    }
  }, [isReady, isLoggedIn, hasLoggedOut, router]);

  // Jumlah postingan dari /api/users/:id/stats. Sebelum server dev di-deploy
  // ulang endpoint ini 404 → angka disembunyikan, bukan ditampilkan palsu.
  const statsQuery = useQuery({
    queryKey: ["users", currentUser?.id, "stats"],
    queryFn: ({ signal }) => getUserStats(currentUser!.id, signal),
    enabled: !!currentUser,
    retry: false,
  });
  const stats = statsQuery.data ? { posts: statsQuery.data.postsCount } : null;

  const handleSaved = (dto: UserDto) => {
    // PATCH /api/users/:id tidak membawa role & permission: pertahankan milik sesi.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { role, permissions, isSuperadmin, ...profile } = normalizeUser(dto);
    updateUser(profile);
    setIsEditOpen(false);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-5 pt-28 pb-20 sm:px-8 lg:pt-36">
      {!isReady || !currentUser ? (
        <ProfileSkeleton />
      ) : (
        <>
          <ProfileHeader
            user={currentUser}
            stats={stats}
            onEdit={() => setIsEditOpen(true)}
          />

          {/* Pemisah + label section, meniru tab bar Instagram.
              Sengaja satu item saja: tidak ada sumber data untuk tab lain,
              jadi tidak dibuat tab palsu yang tidak berfungsi. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="mt-12 border-t border-sage-100"
          >
            <div className="flex justify-center">
              <span className="relative inline-flex items-center gap-2 px-5 py-4 text-[0.68rem] font-semibold tracking-[0.18em] text-brand-700 uppercase">
                {/* Garis aktif "digambar" dari tengah ke samping */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.5, delay: 0.62, ease: EASE_OUT }}
                  className="absolute inset-x-0 -top-px h-0.5 origin-center bg-[#2f8f4e]"
                />
                <Grid3x3 size={14} />
                Postingan
              </span>
            </div>
          </motion.div>

          <div className="mt-6">
            <UserPostHistory userId={currentUser.id} isOwn />
          </div>

          {/* Dirender hanya saat terbuka: mount/unmount yang mengurus reset
              isi form, jadi tidak perlu sinkronisasi state di effect. */}
          {isEditOpen && (
            <EditProfileDialog
              user={currentUser}
              onSaved={handleSaved}
              onAvatarSaved={(dto) => updateUser({ avatar: normalizeUser(dto).avatar })}
              onClose={() => setIsEditOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
