import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS, LOCAL_MEDIA_ORIGIN } from "./src/lib/imageHosts";

// Supabase Storage lokal (http, IP privat) hanya diizinkan bila env-nya diisi.
const localMedia = LOCAL_MEDIA_ORIGIN ? new URL(LOCAL_MEDIA_ORIGIN) : null;

// Origin API sebenarnya yang dituju proxy `/bff`. Override via env bila perlu
// (mis. menunjuk ke API lokal saat pengembangan backend).
const API_ORIGIN =
  process.env.API_PROXY_TARGET ?? "https://dev.api.temantumbuh.czn.my.id";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    // Diturunkan dari satu sumber di src/lib/imageHosts.ts, yang juga dipakai
    // UserAvatar untuk memeriksa URL sebelum dirender — supaya daftar izin di
    // sini tidak pernah berbeda dengan daftar yang dicek di runtime.
    remotePatterns: [
      ...ALLOWED_IMAGE_HOSTS.map((hostname) => ({
        protocol: "https" as const,
        hostname,
      })),
      ...(localMedia
        ? [
            {
              protocol: localMedia.protocol.replace(":", "") as "http" | "https",
              hostname: localMedia.hostname,
              port: localMedia.port,
            },
          ]
        : []),
    ],
    // next/image menolak IP privat secara bawaan; hanya dibuka untuk BE lokal.
    dangerouslyAllowLocalIP: !!localMedia,
  },
  async redirects() {
    // Halaman admin yang disembunyikan sampai Fase 2 (lihat admin-menu.ts).
    return ["/admin/gallery", "/admin/about-us"].map((source) => ({
      source,
      destination: "/admin",
      permanent: false,
    }));
  },
  async rewrites() {
    // Proxy same-origin: browser memanggil `/bff/*`, Next server meneruskan ke
    // API dev. Menghindari blokir CORS (backend belum mengirim header CORS).
    // Hapus / sesuaikan saat backend sudah mengaktifkan CORS untuk origin FE.
    return [{ source: "/bff/:path*", destination: `${API_ORIGIN}/:path*` }];
  },
};

export default nextConfig;
