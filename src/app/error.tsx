"use client";

import { useEffect } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import Button, { ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { friendlyError } from "@/lib/http/friendlyError";

/**
 * Error boundary tingkat root. Menangkap error yang tidak tertangani (termasuk
 * `ApiError` dari lapisan service). Pesan teknis (5xx/jaringan) diganti
 * kalimat umum lewat `friendlyError`; detail aslinya tetap di console.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-6 py-16">
      <EmptyState
        tone="danger"
        className="w-full"
        icon={<CloudOff size={26} />}
        title="Ada yang tidak beres"
        description={friendlyError(error, "Terjadi kesalahan yang tidak terduga.")}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={reset} icon={<RefreshCw size={16} />}>
              Coba lagi
            </Button>
            <ButtonLink href="/" variant="ghost">
              Ke Beranda
            </ButtonLink>
          </div>
        }
      />
    </div>
  );
}
