import { AGENDA_DAYS, type Agenda, type AgendaDay } from "@/types/agenda.types";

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
  /** Kosong = paragraf tidak tampil. */
  description?: string;
  time: string;
  place: string;
  tone: AgendaTone;
  /** Menampilkan label TERPOPULER. */
  popular?: boolean;
  /** Teks tombol di kartu. */
  actionLabel: string;
  /** Link gabung sesi (mis. Discord). Tanpa link, tombol tidak ditampilkan. */
  joinUrl?: string;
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

/** "20:00"–"22:00" → "20.00–22.00 WIB"; tanpa jam selesai → "20.00 WIB". */
export function formatAgendaRange(time: string, endTime?: string | null) {
  return endTime
    ? `${time.replace(":", ".")}–${endTime.replace(":", ".")} WIB`
    : formatAgendaTime(time);
}

/** Agenda API → bentuk tampilan. Gaya kartu bergiliran sesuai urutan. */
export function toCommunityAgenda(agenda: Agenda, index: number): CommunityAgenda {
  const day = AGENDA_DAY_LABEL[agenda.day] ?? agenda.day;
  return {
    id: agenda.id,
    day,
    dayShort: day.slice(0, 3).toUpperCase(),
    title: agenda.title,
    description: agenda.description ?? undefined,
    joinUrl: agenda.joinUrl ?? undefined,
    time: formatAgendaRange(agenda.time, agenda.endTime),
    place: agenda.location,
    tone: TONES[index % TONES.length],
    actionLabel: "Join Sesi",
  };
}

const wibClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEK_MINUTES = 7 * 24 * 60;

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

/**
 * Urutkan agenda mingguan dari sesi terdekat (WIB). Sesi yang sedang
 * berlangsung tetap di atas; yang sudah lewat dihitung untuk minggu depan.
 */
export function sortByNextSession(agendas: Agenda[], now = new Date()): Agenda[] {
  const parts = Object.fromEntries(wibClock.formatToParts(now).map((p) => [p.type, p.value]));
  const nowMinutes =
    WEEKDAYS.indexOf(parts.weekday) * 24 * 60 + toMinutes(`${parts.hour}:${parts.minute}`);

  const minutesUntil = (agenda: Agenda) => {
    const dayStart = AGENDA_DAYS.indexOf(agenda.day) * 24 * 60;
    const start = dayStart + toMinutes(agenda.time);
    const end = dayStart + toMinutes(agenda.endTime ?? agenda.time);
    if (start <= nowMinutes && nowMinutes <= end) return 0;
    return (start - nowMinutes + WEEK_MINUTES) % WEEK_MINUTES;
  };

  return [...agendas].sort((a, b) => minutesUntil(a) - minutesUntil(b));
}
