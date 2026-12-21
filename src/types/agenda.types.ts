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
  /** Jam mulai, `HH:MM` 24 jam. */
  time: string;
  /**
   * Jam selesai `HH:MM`, deskripsi, dan link gabung (N11, BE `d032719`).
   * null = tidak diisi; tidak ada sama sekali di server lama.
   */
  endTime?: string | null;
  location: string;
  description?: string | null;
  joinUrl?: string | null;
  status: AgendaStatus;
  createdAt: string;
  updatedAt: string;
}

export type AgendaInput = {
  title: string;
  day: AgendaDay;
  time: string;
  endTime: string | null;
  location: string;
  description: string | null;
  joinUrl: string | null;
  status: AgendaStatus;
};
