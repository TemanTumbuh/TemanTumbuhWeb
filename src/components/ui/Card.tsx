import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** "card" 16px (postingan, sidebar) atau "panel" 24px (agenda, FAQ, modal). */
  radius?: "card" | "panel";
  padding?: "none" | "sm" | "md" | "lg";
  /** Naik sedikit + bayangan saat hover (untuk kartu yang bisa diklik). */
  interactive?: boolean;
};

const PADDING = { none: "", sm: "p-4", md: "p-5 sm:p-6", lg: "p-6 sm:p-8" };

export default function Card({
  radius = "card",
  padding = "md",
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cx(
        "border-sage-100 shadow-soft border bg-white",
        radius === "panel" ? "rounded-panel" : "rounded-card",
        PADDING[padding],
        interactive && "hover:shadow-raised transition hover:-translate-y-0.5",
        className,
      )}
      {...props}
    />
  );
}
