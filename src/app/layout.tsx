import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

// Font isi (paragraf, tombol, form). Outfit tetap dipakai untuk judul.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Teman Tumbuh",
  description: "Lingkungan yang tepat bisa mengubah segalanya",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${outfit.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#fefefb] text-sage-800">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
