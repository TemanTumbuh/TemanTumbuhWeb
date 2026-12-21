"use client";

import Link from "next/link";
import { Calendar } from "lucide-react";
import { motion, type Variants } from "framer-motion";
import type { AgendaTone, CommunityAgenda } from "@/config/agendaConfig";

/**
 * Kartu agenda. Kelas per gaya disalin persis dari tiga kartu agenda di
 * Beranda sebelum dijadikan komponen, supaya tampilannya tidak berubah.
 *
 * Catatan: tombol sengaja `<button>` di dalam `<Link>`. Aturan global
 * `a { color: inherit }` di globals.css berada di luar @layer, jadi selalu
 * mengalahkan kelas warna Tailwind (`text-*`) yang dipasang langsung di
 * `<a>`. Warna teks harus berada di elemen dalamnya.
 */
const TONE: Record<
  AgendaTone,
  { card: string; day: string; button: string }
> = {
  forest: {
    card: "rounded-[24px] shadow-sm hover:shadow-[0_20px_40px_-15px_rgba(52,81,58,0.2)] border border-sage-100",
    day: "bg-[#486a4e] text-white",
    button:
      "bg-[#f1f4ef] hover:bg-[#e4ebf0] hover:text-[#233326] text-[#304635]",
  },
  sun: {
    // Dulu salah ketik (#e1ebd) sehingga garis tepinya jadi gelap.
    card: "rounded-[24px] shadow-sm hover:shadow-[0_20px_40px_-15px_rgba(251,229,126,0.3)] border border-[#e1ebdc]",
    day: "bg-accent-sun text-on-accent",
    button: "bg-[#fde272] hover:bg-[#f6d75c] text-on-accent",
  },
  mint: {
    card: "rounded-3xl hover:shadow-md border border-sage-100",
    day: "bg-brand-200 text-[#2b4c34]",
    button:
      "bg-[#f1f4ef] hover:bg-[#e4ebf0] hover:text-[#233326] text-[#304635]",
  },
};

interface AgendaCardProps {
  agenda: CommunityAgenda;
  /** Variants animasi dari induk (stagger). */
  variants?: Variants;
  /** Tujuan tombol. Tanpa href, tombol tidak ditampilkan. */
  actionHref?: string;
}

export default function AgendaCard({
  agenda,
  variants,
  actionHref,
}: AgendaCardProps) {
  const tone = TONE[agenda.tone];

  return (
    <motion.div
      variants={variants}
      whileHover={{ y: -12, scale: 1.02 }}
      className={`bg-white p-7 flex flex-col relative overflow-hidden transition ${tone.card}`}
    >
      <div className="flex justify-between items-start mb-6 w-full">
        <span
          className={`${tone.day} px-5 py-2 rounded-full text-[14px] font-bold shadow-sm`}
        >
          {agenda.day}
        </span>
        {agenda.popular ? (
          <motion.span
            animate={{ scale: [1, 1.05, 1], rotate: [-2, 2, -2] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="bg-[#754f30] text-[#f2e6db] px-3 py-1 rounded-[6px] text-[10px] font-extrabold tracking-wider mt-1 mr-[-5px]"
          >
            TERPOPULER
          </motion.span>
        ) : (
          <Calendar size={22} className="text-[#a1afa4]" />
        )}
      </div>
      <h4 className="text-[22px] font-semibold text-[#25362a] mb-3">
        {agenda.title}
      </h4>
      {agenda.description ? (
        <p className="text-[#6c7d70] text-[13px] leading-relaxed mb-6 flex-1">
          {agenda.description}
        </p>
      ) : (
        // Tanpa deskripsi, info jam & tempat tetap menempel di bawah kartu.
        <div className="flex-1 mb-3" />
      )}
      <div
        className={`flex flex-col gap-2 text-[12px] font-semibold text-[#546859] ${actionHref ? "mb-8" : ""}`}
      >
        <div className="flex items-center gap-2">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          {agenda.time}
        </div>
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.118.098.246.2.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
          </svg>
          {agenda.place}
        </div>
      </div>
      {actionHref && (
        <Link
          href={actionHref}
          className="w-full relative z-10 block"
          // Link gabung (Discord, Meet, dll.) dibuka di tab baru.
          {...(/^https?:\/\//i.test(actionHref)
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          <motion.button
            whileTap={{ scale: 0.95 }}
            className={`w-full ${tone.button} py-3.5 rounded-full font-bold text-[14px] shadow-sm transition`}
          >
            {agenda.actionLabel}
          </motion.button>
        </Link>
      )}
    </motion.div>
  );
}
