import type { Agenda, AgendaDay } from "@/types/agenda.types";

/**
 * Bentuk tampilan agenda rutin komunitas, dipakai kartu di halaman Jadwal
 * Aktivitas dan daftar agenda di sidebar feed. Datanya dari
 * `GET /api/v1/agendas` (lihat `toCommunityAgenda`).
 */

/** Gaya kartu, sesuai tiga kartu agenda di Beranda. */
export type AgendaTone = "forest" | "sun" | "mint";

export interface CommunityAgenda {
  id: string;
  /** Hari pelaksanaan rutin. */
  day: string;
  /** Singkatan 3 huruf untuk tampilan ringkas (sidebar feed). */
  dayShort: string;
  title: string;
  /** Backend belum punya deskripsi (N11); kosong = paragraf tidak tampil. */
  description?: string;
  time: string;
  place: string;
  tone: AgendaTone;
  /** Menampilkan label TERPOPULER. */
  popular?: boolean;
  /** Teks tombol di kartu. */
  actionLabel: string;
}

export const AGENDA_DAY_LABEL: Record<AgendaDay, string> = {
  senin: "Senin",
  selasa: "Selasa",
  rabu: "Rabu",
  kamis: "Kamis",
  jumat: "Jumat",
  sabtu: "Sabtu",
  minggu: "Minggu",
};

const TONES: AgendaTone[] = ["forest", "sun", "mint"];

/** "20:00" → "20.00 WIB" (format jam Indonesia, seperti kartu lama). */
export function formatAgendaTime(time: string) {
  return `${time.replace(":", ".")} WIB`;
}

/** Agenda API → bentuk tampilan. Gaya kartu bergiliran sesuai urutan. */
export function toCommunityAgenda(agenda: Agenda, index: number): CommunityAgenda {
  const day = AGENDA_DAY_LABEL[agenda.day] ?? agenda.day;
  return {
    id: agenda.id,
    day,
    dayShort: day.slice(0, 3).toUpperCase(),
    title: agenda.title,
    time: formatAgendaTime(agenda.time),
    place: agenda.location,
    tone: TONES[index % TONES.length],
    actionLabel: "Join Sesi",
  };
}
