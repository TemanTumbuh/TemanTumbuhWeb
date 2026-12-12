import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "@/lib/cx";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  /** Teks bantuan di bawah kolom. Disembunyikan saat ada `error`. */
  hint?: string;
  error?: string;
  /** Ikon di kiri (mis. <Mail size={18} />). */
  icon?: ReactNode;
  /** "control" (radius 10px, form admin) atau "pill" (form auth). */
  shape?: "control" | "pill";
};

export default function Input({
  label,
  hint,
  error,
  icon,
  shape = "control",
  id,
  className,
  disabled,
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error ?? hint;

  return (
    <div className="grid gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sage-800 text-sm font-medium">
          {label}
        </label>
      )}

      <div
        className={cx(
          "focus-within:shadow-focus flex h-11 items-center gap-2.5 bg-white px-3.5 ring-1 transition ring-inset",
          shape === "pill" ? "rounded-full px-4" : "rounded-control",
          error ? "ring-danger" : "ring-sage-200 focus-within:ring-brand-600",
          disabled && "bg-sage-50 opacity-70",
        )}
      >
        {icon && (
          <span className="text-sage-400 shrink-0" aria-hidden>
            {icon}
          </span>
        )}
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          // `auth-input` mematikan outline :focus-visible global; indikator
          // fokus ada di pembungkus (focus-within:shadow-focus).
          className={cx(
            "auth-input text-sage-800 placeholder:text-sage-400 h-full w-full min-w-0 bg-transparent text-sm outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />
      </div>

      {note && (
        <p id={noteId} className={cx("text-xs", error ? "text-danger" : "text-sage-500")}>
          {note}
        </p>
      )}
    </div>
  );
}
