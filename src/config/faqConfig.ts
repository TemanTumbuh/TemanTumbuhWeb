/**
 * FAQ publik di Beranda.
 *
 * DRAF — isi perlu dikonfirmasi PM. Jawaban hanya memakai informasi yang
 * sudah ada di situs (Tentang Kami, alur daftar, fitur feed, agenda). Hal yang
 * belum pasti (mis. biaya) sengaja tidak ditulis.
 *
 * Masih statis: halaman FAQ di dashboard admin belum terhubung ke backend
 * (PRD pertanyaan terbuka no. 3). Saat endpoint tersedia, data ini diganti
 * hasil fetch dengan bentuk yang sama.
 */

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  /** Tautan lanjutan opsional di akhir jawaban. */
  link?: { href: string; label: string };
}

export const PUBLIC_FAQ: FaqItem[] = [
  {
    id: "apa-itu",
    question: "Apa itu Teman Tumbuh?",
    answer:
      "Teman Tumbuh adalah komunitas yang menjadi wadah pertemuan antarindividu dengan tujuan, latar belakang, atau hobi yang sama, untuk saling menguatkan dan bertumbuh bersama.",
  },
  {
    id: "cara-gabung",
    question: "Bagaimana cara bergabung?",
    answer:
      "Klik tombol Gabung Komunitas, lalu buat akun dengan username, email, dan kata sandi. Setelah akun dibuat, kamu langsung masuk dan bisa membuka feed.",
    link: { href: "/register", label: "Buat akun" },
  },
  {
    id: "isi-feed",
    question: "Apa yang bisa dilakukan di feed?",
    answer:
      "Kamu bisa berbagi cerita dan gambar sesuai kategori, lalu memberi suka dan komentar pada postingan member lain.",
    link: { href: "/feed", label: "Lihat feed" },
  },
  {
    id: "jadwal-sesi",
    question: "Kapan sesi komunitas diadakan?",
    answer:
      "Sesi rutin diadakan setiap Rabu, Jumat, dan Sabtu malam lewat Discord. Jadwal lengkapnya ada di halaman Agenda.",
    link: { href: "/jadwal-aktivitas", label: "Lihat agenda" },
  },
  {
    id: "aturan",
    question: "Apa aturan berbagi di komunitas?",
    answer:
      "Setiap member diharapkan mengikuti pedoman komunitas. Postingan dan komentar yang melanggar pedoman dapat diturunkan oleh admin.",
    link: { href: "/community-guidelines", label: "Baca pedoman komunitas" },
  },
];
