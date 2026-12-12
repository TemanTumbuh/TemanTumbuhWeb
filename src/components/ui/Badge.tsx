import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export type BadgeTone =
  "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "accent";

const TONE: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: "bg-sage-50 text-sage-600", dot: "bg-sage-400" },
  brand: { box: "bg-brand-50 text-brand-700", dot: "bg-brand-600" },
  success: { box: "bg-brand-50 text-success", dot: "bg-success" },
  warning: { box: "bg-warning-bg text-warning", dot: "bg-warning" },
  danger: { box: "bg-danger-bg text-danger", dot: "bg-danger" },
  info: { box: "bg-info-bg text-info", dot: "bg-info" },
  accent: { box: "bg-accent-peach text-on-accent", dot: "bg-on-accent" },
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  /** Titik kecil di kiri, untuk status. */
  dot?: boolean;
};

export default function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  const t = TONE[tone];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-current/15 ring-inset",
        t.box,
        className,
      )}
      {...props}
    >
      {dot && <span className={cx("size-1.5 rounded-full", t.dot)} aria-hidden />}
      {children}
    </span>
  );
}
