import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Eye, Pencil, Star, Trash2 } from "lucide-react";
import { cx } from "@/lib/cx";

/** Jenis aksi menentukan ikon sekaligus warnanya, supaya sama di semua menu admin. */
export type ActionKind = "view" | "edit" | "default" | "delete";

const KIND: Record<ActionKind, { icon: LucideIcon; tone: string }> = {
  view: {
    icon: Eye,
    tone: "bg-blue-100 text-info hover:bg-info focus-visible:ring-info/40",
  },
  edit: {
    icon: Pencil,
    tone: "bg-brand-100 text-brand-600 hover:bg-brand-600 focus-visible:ring-brand-600/40",
  },
  default: {
    icon: Star,
    tone: "bg-amber-100 text-warning hover:bg-warning focus-visible:ring-warning/40",
  },
  delete: {
    icon: Trash2,
    tone: "bg-red-100 text-danger hover:bg-danger focus-visible:ring-danger/40",
  },
};

const BASE =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition duration-200 " +
  "hover:-translate-y-0.5 hover:text-white hover:shadow-raised active:translate-y-0 active:scale-95 " +
  "focus-visible:outline-none focus-visible:ring-3 " +
  "disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none motion-reduce:transition-none";

interface ActionButtonProps {
  kind: ActionKind;
  /** Dibaca pembaca layar, mis. "Hapus kategori Tips". */
  label: string;
  /** Tooltip saat disorot. Default: sama dengan `label`. */
  title?: string;
  /** Diisi = tombol menjadi link. */
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

/** Tombol ikon untuk aksi per baris/kartu di halaman admin. */
export default function ActionButton({
  kind,
  label,
  title = label,
  href,
  onClick,
  disabled,
}: ActionButtonProps) {
  const { icon: Icon, tone } = KIND[kind];
  const className = cx(BASE, tone);
  const icon = <Icon size={16} aria-hidden="true" />;

  if (href) {
    return (
      <Link href={href} aria-label={label} title={title} className={className}>
        {icon}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={title}
      className={className}
    >
      {icon}
    </button>
  );
}
