import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cx } from "@/lib/cx";

/*
 * Catatan CSS: globals.css punya aturan `button {}` dan `a {}` di luar
 * @layer, yang selalu menang melawan utility Tailwind. Karena itu:
 * - ketebalan font memakai modifier `!` (font: inherit menimpa font-*),
 * - garis tepi varian secondary memakai `ring` (box-shadow), bukan `border`,
 * - warna teks ButtonLink ditaruh di <span> dalam, bukan di <a>.
 */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, { box: string; text: string }> = {
  primary: {
    box: "bg-brand-600 hover:bg-brand-700 hover:-translate-y-0.5 hover:shadow-raised",
    text: "text-white",
  },
  secondary: {
    box: "bg-white ring-1 ring-inset ring-sage-200 hover:bg-brand-50 hover:ring-brand-200",
    text: "text-brand-700",
  },
  ghost: {
    box: "bg-transparent hover:bg-sage-50",
    text: "text-sage-600 hover:text-brand-700",
  },
  danger: {
    box: "bg-danger hover:brightness-90",
    text: "text-white",
  },
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 gap-1.5 px-4 text-sm",
  md: "h-11 gap-2 px-6 text-sm",
  lg: "h-13 gap-2 px-8 text-base",
};

const BASE =
  "inline-flex shrink-0 items-center justify-center rounded-full font-semibold! whitespace-nowrap transition disabled:pointer-events-none disabled:opacity-50";

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
} = {}): { box: string; text: string } {
  return {
    box: cx(BASE, SIZE[size], VARIANT[variant].box, fullWidth && "w-full"),
    text: VARIANT[variant].text,
  };
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Ikon di kiri teks (mis. <Plus size={16} />). */
  icon?: ReactNode;
}

export type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    /** Tampilkan spinner dan nonaktifkan tombol. */
    loading?: boolean;
  };

export default function Button({
  variant,
  size,
  fullWidth,
  icon,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const c = buttonClasses({ variant, size, fullWidth });
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(c.box, c.text, className)}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export type ButtonLinkProps = CommonProps & ComponentProps<typeof Link>;

/** Link yang tampil seperti tombol. Aman dari aturan `a { color: inherit }`. */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  const c = buttonClasses({ variant, size, fullWidth });
  return (
    <Link className={cx(c.box, className)} {...props}>
      <span className={cx("inline-flex items-center gap-[inherit]", c.text)}>
        {icon}
        {children}
      </span>
    </Link>
  );
}
