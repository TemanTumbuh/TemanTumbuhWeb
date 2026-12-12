"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/context/AuthContext";
import { ApiError } from "@/lib/http";

/**
 * Ulangi sekali hanya untuk gangguan sesaat (jaringan putus, 5xx). Timeout
 * tidak diulang: server sedang kewalahan dan retry hanya menambah antrean.
 * 4xx juga tidak: hasilnya akan sama.
 */
function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= 1) return false;
  if (error instanceof ApiError) {
    if (error.code === "TIMEOUT") return false;
    if (error.status >= 400 && error.status < 500) return false;
  }
  return true;
}

/**
 * Provider global aplikasi. Dirender oleh `app/layout.tsx` menggantikan
 * `<AuthProvider>` telanjang.
 */
export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: shouldRetry,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/*
        reducedMotion="user": semua animasi framer-motion di aplikasi otomatis
        dilucuti (hanya opacity, tanpa transform/scale/posisi) saat OS/browser
        pengguna mengaktifkan "Reduce motion". Satu baris ini menutup semua
        animasi initial/whileHover di seluruh app (audit A5) tanpa menyentuh
        tiap komponen satu per satu.
      */}
      <MotionConfig reducedMotion="user">
        <AuthProvider>{children}</AuthProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
