import type { Metadata } from "next";
import AgendaContent from "@/components/agenda/AgendaContent";

export const metadata: Metadata = {
  title: "Jadwal Aktivitas · Teman Tumbuh",
  description:
    "Jadwal sesi rutin mingguan komunitas Teman Tumbuh.",
};

export default function JadwalAktivitasPage() {
  return <AgendaContent />;
}
