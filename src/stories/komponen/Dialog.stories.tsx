import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Dialog from "@/components/ui/Dialog";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

const meta = {
  title: "Komponen/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Modal di atas `<dialog>` native: fokus terkunci, Esc dan klik latar menutup, fokus kembali ke pemicu. " +
          "Pakai `dismissible={false}` saat proses simpan berjalan.",
      },
    },
  },
  args: { open: false, onClose: () => {}, title: "" },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function KonfirmasiHapusDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Hapus postingan
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Hapus postingan?"
        description="Postingan yang dihapus tidak bisa dikembalikan."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button variant="danger" onClick={() => setOpen(false)}>
              Hapus
            </Button>
          </>
        }
      />
    </>
  );
}

function FormulirDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit Profil
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Edit Profil"
        description="Perubahan akan terlihat oleh anggota lain."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={() => setOpen(false)}>Simpan</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input label="Nama" defaultValue="Teman Tumbuh" />
          <Input
            label="Username"
            defaultValue="teman_tumbuh"
            hint="Huruf kecil, angka, dan garis bawah."
          />
        </div>
      </Dialog>
    </>
  );
}

export const KonfirmasiHapus: Story = { render: () => <KonfirmasiHapusDemo /> };
export const Formulir: Story = { render: () => <FormulirDemo /> };
