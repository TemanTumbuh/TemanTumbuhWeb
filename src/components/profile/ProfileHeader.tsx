"use client";

import { motion, type Variants } from "framer-motion";
import { Pencil, ShieldCheck } from "lucide-react";
import type { User } from "@/types/feed.types";
import type { ProfileStats } from "@/lib/feedHelpers";
import UserAvatar from "@/components/UserAvatar";
import Button from "@/components/ui/Button";
import AnimatedNumber from "./AnimatedNumber";

// Kurva ease-out yang tegas di awal lalu melandai — terasa "mendarat"
// ketimbang berhenti mendadak.
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const container: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.09, delayChildren: 0.08 },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

const avatarItem: Variants = {
  hidden: { opacity: 0, scale: 0.82 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 240, damping: 20 },
  },
};

interface StatProps {
  value: number;
  label: string;
  delay: number;
}

// Didefinisikan di level modul (bukan di dalam render) — lihat aturan
// react-hooks/static-components.
function Stat({ value, label, delay }: StatProps) {
  return (
    <div className="text-center sm:text-left">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block text-lg font-bold text-brand-700 tabular-nums sm:text-xl">
          <AnimatedNumber value={value} delay={delay} />
        </span>
        <span className="text-xs text-[#657668] sm:text-sm">{label}</span>
      </dd>
    </div>
  );
}

/**
 * Pengikut/mengikuti: backend belum punya fitur follow (Fase 2), jadi angka
 * ditampilkan "—" sampai endpoint-nya ada.
 */
function PendingStat({ label }: { label: string }) {
  return (
    <div className="text-center sm:text-left" title="Fitur ikuti segera hadir">
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block text-lg font-bold text-sage-400 sm:text-xl" aria-label="belum tersedia">
          —
        </span>
        <span className="text-xs text-[#657668] sm:text-sm">{label}</span>
      </dd>
    </div>
  );
}

interface ProfileHeaderProps {
  user: User;
  /** Null = statistik belum tersedia dari server; angka disembunyikan. */
  stats: ProfileStats | null;
  /** Kosong = profil orang lain: tanpa tombol edit. */
  onEdit?: () => void;
}

export default function ProfileHeader({
  user,
  stats,
  onEdit,
}: ProfileHeaderProps) {
  const username =
    user.username || user.name.toLowerCase().replace(/\s+/g, "_");

  return (
    <motion.header
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center gap-7 sm:flex-row sm:items-start sm:gap-10 md:gap-16"
    >
      <motion.div variants={avatarItem}>
        <UserAvatar
          src={user.avatar}
          name={user.name}
          size={144}
          className="ring-4 ring-sage-100"
        />
      </motion.div>

      <div className="min-w-0 flex-1">
        {/* Baris 1 — username + aksi */}
        <motion.div
          variants={item}
          className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <h1 className="min-w-0 truncate text-xl font-semibold text-brand-700 sm:text-2xl">
            @{username}
          </h1>

          {onEdit && (
            <Button variant="secondary" size="sm" onClick={onEdit} icon={<Pencil size={15} />}>
              Edit Profil
            </Button>
          )}

          {user.role === "admin" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf6ee] px-3 py-1 text-xs font-semibold text-[#2f8f4e]">
              <ShieldCheck size={14} />
              Admin
            </span>
          )}
        </motion.div>

        {/* Baris 2 — nama lengkap. Disembunyikan bila sama dengan username
            (saat ini backend belum punya kolom nama terpisah), supaya tidak
            tampil dua kali. */}
        {user.name !== username && (
          <motion.p
            variants={item}
            className="mt-2 text-center font-semibold text-brand-700 sm:text-left"
          >
            {user.name}
          </motion.p>
        )}

        {/* Baris 3 — statistik. Angka pengikut/mengikuti menunggu fitur follow (Fase 2). */}
        <motion.dl
          variants={item}
          className="mt-6 flex items-end justify-center gap-10 sm:justify-start sm:gap-12"
        >
          {stats && <Stat value={stats.posts} label="postingan" delay={0.35} />}
          <PendingStat label="pengikut" />
          <PendingStat label="mengikuti" />
        </motion.dl>

        {/* Baris 4 — bio */}
        <motion.p
          variants={item}
          className="mt-5 max-w-prose text-center text-sm leading-relaxed text-[#657668] sm:text-left"
        >
          {user.bio ||
            (onEdit ? "Belum ada bio. Ceritakan sedikit tentang dirimu." : "Belum ada bio.")}
        </motion.p>
      </div>
    </motion.header>
  );
}
