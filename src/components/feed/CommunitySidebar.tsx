"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useCommunityAgendas } from "@/hooks/useAgendas";

/**
 * Kolom kanan feed: agenda komunitas dan pengingat pedoman.
 *
 * Menggantikan "Siapa yang Tumbuh" (tombol Ikuti) dan "Topik Populer":
 * keduanya bergantung pada fitur follow dan pencarian yang masuk Fase 2,
 * jadi tombolnya tidak melakukan apa pun.
 */
export default function CommunitySidebar() {
  const { agendas, isLoading, isError } = useCommunityAgendas();

  return (
    <aside className="sticky top-24 h-fit space-y-6">
      <section
        aria-labelledby="agenda-komunitas"
        className="rounded-xl border border-gray-200 bg-white p-5"
      >
        <h2 id="agenda-komunitas" className="mb-4 text-sm font-bold text-gray-900">
          Agenda komunitas
        </h2>
        {isLoading ? (
          <ul aria-busy="true" aria-label="Memuat agenda" className="space-y-4">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex animate-pulse items-center gap-3">
                <span className="h-11 w-11 shrink-0 rounded-lg bg-gray-100" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-3/4 rounded bg-gray-100" />
                  <span className="block h-2.5 w-1/2 rounded bg-gray-100" />
                </span>
              </li>
            ))}
          </ul>
        ) : isError || agendas.length === 0 ? (
          <p className="text-xs text-gray-600">
            {isError ? "Agenda belum bisa dimuat." : "Belum ada agenda minggu ini."}
          </p>
        ) : (
          <ul className="space-y-4">
            {agendas.slice(0, 3).map((agenda) => (
              <li key={agenda.id} className="flex items-center gap-3">
                <span className="bg-accent-peach flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg text-[#523824]">
                  <span className="text-[11px] font-bold tracking-wider">
                    {agenda.dayShort}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {agenda.title}
                  </p>
                  <p className="text-xs text-gray-600">
                    {agenda.time} · {agenda.place}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {/* Warna di <span>: `a { color: inherit }` global (di luar @layer)
            mengalahkan kelas text-* yang dipasang langsung di <a>. */}
        <Link href="/jadwal-aktivitas" className="group mt-4 inline-flex">
          <span className="text-brand-600 group-hover:text-brand-700 inline-flex items-center gap-1.5 text-xs font-semibold">
            Lihat jadwal lengkap
            <ArrowRight
              size={14}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </span>
        </Link>
      </section>

      <section className="bg-brand-600 rounded-xl p-5 text-white">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck size={16} aria-hidden="true" />
          Ruang aman bersama
        </h2>
        <p className="text-brand-100 mt-2 text-xs leading-relaxed">
          Saling dukung, kritik karyanya bukan orangnya, dan jaga cerita teman tetap di
          sini.
        </p>
        <Link href="/community-guidelines" className="group mt-3 inline-block">
          <span className="group-hover:text-brand-100 text-xs font-semibold text-white underline underline-offset-4">
            Baca pedoman komunitas
          </span>
        </Link>
      </section>
    </aside>
  );
}
