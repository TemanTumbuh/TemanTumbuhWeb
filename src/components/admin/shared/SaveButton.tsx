import { Save } from "lucide-react";
import Button from "@/components/ui/Button";

interface SaveButtonProps {
  /** Ada perubahan yang belum disimpan → tombol menyala kuning. */
  dirty: boolean;
  saving: boolean;
  onClick: () => void;
}

/** Tombol "Simpan Perubahan" di halaman yang diedit langsung (FAQ, Agenda). */
export default function SaveButton({ dirty, saving, onClick }: SaveButtonProps) {
  return (
    <Button
      variant="secondary"
      icon={<Save size={16} aria-hidden="true" />}
      onClick={onClick}
      disabled={!dirty}
      loading={saving}
      className={
        dirty
          ? "bg-accent-sun! text-on-accent! ring-0! hover:-translate-y-0.5 hover:shadow-raised hover:brightness-95"
          : undefined
      }
    >
      {saving ? "Menyimpan…" : "Simpan Perubahan"}
    </Button>
  );
}
