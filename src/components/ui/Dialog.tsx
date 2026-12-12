"use client";

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/cx";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Area tombol di bawah (rata kanan). */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Cegah menutup lewat Esc/backdrop, mis. saat proses simpan berjalan. */
  dismissible?: boolean;
}

const SIZE = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-xl" };

/**
 * Dibangun di atas <dialog> native: fokus terkunci di dalam, Esc menutup,
 * klik backdrop menutup, dan fokus kembali ke pemicu setelah ditutup.
 */
export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  dismissible = true,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleCancel = (e: Event) => {
      e.preventDefault(); // state dikendalikan lewat prop `open`
      if (dismissible) onClose();
    };
    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [onClose, dismissible]);

  const handleBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === ref.current && dismissible) onClose();
  };

  return (
    <dialog
      ref={ref}
      onClick={handleBackdrop}
      onClose={() => open && onClose()}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className={cx(
        "rounded-panel shadow-overlay backdrop:bg-brand-900/40 m-auto w-[calc(100%-2rem)] bg-white p-0 backdrop:backdrop-blur-[2px]",
        SIZE[size],
      )}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-brand-900 text-lg font-bold">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sage-500 mt-1.5 text-sm leading-relaxed">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="text-sage-500 hover:bg-sage-50 hover:text-brand-700 -mt-1 -mr-2 grid size-9 shrink-0 place-items-center"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {children && <div className="mt-5">{children}</div>}

        {footer && <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </dialog>
  );
}
