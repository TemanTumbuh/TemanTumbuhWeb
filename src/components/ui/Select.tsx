import { useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/cx";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
};

export default function Select({
  label,
  hint,
  options,
  id,
  className,
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const noteId = `${selectId}-note`;

  return (
    <div className="grid gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sage-800 text-sm font-medium">
          {label}
        </label>
      )}

      <div className="relative">
        <select
          id={selectId}
          aria-describedby={hint ? noteId : undefined}
          className={cx(
            "auth-input rounded-control text-sage-800 ring-sage-200 focus:shadow-focus focus:ring-brand-600 h-11 w-full cursor-pointer appearance-none bg-white pr-10 pl-3.5 text-sm ring-1 transition outline-none ring-inset",
            className,
          )}
          {...props}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden
          className="text-sage-500 pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
        />
      </div>

      {hint && (
        <p id={noteId} className="text-sage-500 text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
