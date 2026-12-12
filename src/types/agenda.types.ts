/** Hari agenda rutin, sesuai enum backend (urutan = urutan tampil). */
export const AGENDA_DAYS = [
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
  "minggu",
] as const;

export type AgendaDay = (typeof AGENDA_DAYS)[number];
export type AgendaStatus = "draft" | "published";

/** Bentuk agenda dari `GET /api/v1/agendas`. */
export interface Agenda {
  id: string;
  title: string;
  day: AgendaDay;
  /** Jam mulai, `HH:MM` 24 jam. Backend belum punya jam selesai (N11). */
  time: string;
  location: string;
  status: AgendaStatus;
  createdAt: string;
  updatedAt: string;
}

export type AgendaInput = Pick<Agenda, "title" | "day" | "time" | "location" | "status">;
