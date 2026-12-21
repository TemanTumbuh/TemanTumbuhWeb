"use client";

import Link from "next/link";
import { ArrowRight, CalendarX2, RefreshCw } from "lucide-react";
import { motion, type Variants } from "framer-motion";
import AgendaCard from "./AgendaCard";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useCommunityAgendas } from "@/hooks/useAgendas";

// Variants sama dengan Beranda supaya gerak halaman terasa satu keluarga.
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.2 } },
};

/**
 * Halaman Jadwal Aktivitas. Kartu sama persis dengan bagian agenda di
 * Beranda, tanpa tombol (tombol di Beranda justru menuju ke halaman ini).
 * Ajakan daftar hanya tampil untuk pengunjung yang belum login.
 */
export default function AgendaContent() {
  const { isLoggedIn, isReady } = useAuth();
  const { agendas, isLoading, isError, refetch } = useCommunityAgendas();

  return (
    <div className="bg-sage-50 w-full pt-32 pb-24 lg:pt-40 lg:pb-28">
      <div className="mx-auto flex max-w-[1440px] flex-col px-6 md:px-12">
        {/* Animasi CSS: judul terlihat walau JavaScript belum selesai dimuat. */}
        <div className="enter enter-up mb-12">
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-[#34513a] italic lg:text-[44px]">
            Jadwal Aktivitas
          </h1>
          <p className="max-w-lg text-[15px] leading-relaxed font-medium text-[#657668] lg:text-[16px]">
            Ruang-ruang aman yang telah kami siapkan untuk perjalananmu minggu ini. Mari
            bertemu dan bertukar energi.
          </p>
        </div>

        {isLoading ? (
          <div
            aria-busy="true"
            aria-label="Memuat jadwal"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="border-sage-100 h-[260px] animate-pulse rounded-[24px] border bg-white"
              />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            tone="danger"
            icon={<CalendarX2 size={22} aria-hidden="true" />}
            title="Jadwal belum bisa dimuat"
            description="Periksa koneksimu, lalu coba lagi."
            action={
              <Button variant="ghost" onClick={() => refetch()}>
                <RefreshCw size={16} aria-hidden="true" />
                Coba lagi
              </Button>
            }
          />
        ) : agendas.length === 0 ? (
          <EmptyState
            icon={<CalendarX2 size={22} aria-hidden="true" />}
            title="Belum ada jadwal minggu ini"
            description="Sesi baru akan muncul di sini begitu diumumkan."
          />
        ) : (
          // Data datang setelah animasi induk selesai, jadi grid memulai
          // animasinya sendiri.
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
          >
            {agendas.map((agenda) => (
              <AgendaCard
                key={agenda.id}
                agenda={agenda}
                variants={fadeInUp}
                actionHref={isLoggedIn ? agenda.joinUrl : undefined}
              />
            ))}
          </motion.div>
        )}

        {isReady && !isLoggedIn && (
          <div className="enter enter-up border-sage-100 mt-12 flex flex-col justify-between gap-6 rounded-[24px] border bg-white p-7 shadow-sm md:flex-row md:items-center lg:p-8">
            <div>
              <h2 className="mb-2 text-[22px] font-semibold text-[#25362a]">
                Ingin ikut sesi?
              </h2>
              <p className="max-w-md text-[14px] leading-relaxed text-[#6c7d70]">
                Bergabung dulu dengan komunitas Teman Tumbuh, lalu temui teman baru di
                sesi minggu ini.
              </p>
            </div>
            {/* <button> di dalam <Link>: warna teks harus di elemen dalam,
                karena `a { color: inherit }` global mengalahkan kelas text-*. */}
            <Link href="/register" className="shrink-0">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-brand-600 inline-flex items-center gap-2 rounded-full px-8 py-3.5 font-semibold text-white shadow-[0_10px_30px_-10px_rgba(58,90,64,0.5)]"
              >
                Gabung Komunitas <ArrowRight size={18} />
              </motion.button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
