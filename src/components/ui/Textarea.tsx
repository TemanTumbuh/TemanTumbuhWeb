import { useId, type TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
  /** Tampilkan penghitung "n/maxLength" di kanan bawah. Butuh `maxLength`. */
  showCount?: boolean;
};

export default function Textarea({
  label,
  hint,
  error,
  showCount = false,
  id,
  className,
  rows = 3,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error ?? hint;
  const length = String(props.value ?? props.defaultValue ?? "").length;

  return (
    <div className="grid gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sage-800 text-sm font-medium">
          {label}
        </label>
      )}

      <textarea
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={cx(
          "auth-input rounded-control text-sage-800 placeholder:text-sage-400 focus:shadow-focus w-full resize-none bg-white px-3.5 py-2.5 text-sm ring-1 transition outline-none ring-inset",
          error ? "ring-danger" : "ring-sage-200 focus:ring-brand-600",
          className,
        )}
        {...props}
      />

      {(note || (showCount && props.maxLength)) && (
        <div className="flex justify-between gap-3 text-xs">
          <p id={noteId} className={error ? "text-danger" : "text-sage-500"}>
            {note}
          </p>
          {showCount && props.maxLength && (
            <span className="text-sage-500 shrink-0 tabular-nums">
              {length}/{props.maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
