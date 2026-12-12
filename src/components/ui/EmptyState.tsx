import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface EmptyStateProps {
  /** Ikon lucide (mis. <Sprout size={26} />). */
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  /** Tombol aksi (mis. <Button>Coba lagi</Button>). */
  action?: ReactNode;
  /** "neutral" untuk data kosong, "danger" untuk gagal memuat. */
  tone?: "neutral" | "danger";
  /** Ukuran lebih ringkas untuk sidebar/kartu kecil. */
  compact?: boolean;
  className?: string;
}

/**
 * Tampilan saat data kosong atau gagal dimuat. Polanya diambil dari state
 * kosong di riwayat postingan profil: ikon dalam lingkaran, judul, penjelasan,
 * dan (opsional) satu aksi.
 */
export default function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "neutral",
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cx(
        "rounded-panel flex flex-col items-center gap-3 text-center",
        tone === "danger"
          ? "border-sage-100 border bg-white"
          : "border-sage-200 bg-sage-25 border border-dashed",
        compact ? "px-4 py-8" : "px-6 py-14",
        className,
      )}
    >
      <span
        aria-hidden
        className={cx(
          "flex size-14 items-center justify-center rounded-full",
          tone === "danger" ? "bg-danger-bg text-danger" : "bg-brand-50 text-brand-500",
        )}
      >
        {icon}
      </span>
      <p className="text-brand-700 font-semibold">{title}</p>
      {description && (
        <p className="text-sage-500 max-w-xs text-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
