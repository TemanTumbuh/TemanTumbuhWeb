"use client";

import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Default "Delete" — cocok untuk pemakaian saat ini (semua caller adalah konfirmasi hapus). */
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" (merah, default) untuk aksi destruktif, "neutral" untuk konfirmasi non-destruktif. */
  variant?: "danger" | "neutral";
  /** Nonaktifkan tombol + tampilkan status memproses saat konfirmasi sedang berjalan (async). */
  loading?: boolean;
}

/**
 * Konfirmasi singkat di atas komponen `Dialog` (src/components/ui), yang
 * menangani focus trap, Esc, klik latar, dan pengembalian fokus.
 * Selama `loading`, dialog tidak bisa ditutup.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={message}
      size="sm"
      dismissible={!loading}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
          >
            {loading ? "Memproses…" : confirmLabel}
          </Button>
        </>
      }
    />
  );
}
