import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ConfirmDialog from "@/components/admin/shared/ConfirmDialog";
import CategoryFormDialog from "@/components/admin/categories/CategoryFormDialog";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import Button from "@/components/ui/Button";

/**
 * Dialog yang dipakai di halaman sungguhan (admin & profil). Halaman aslinya
 * butuh login, jadi tampilannya dicek di sini.
 */
const meta = {
  title: "Terapan/Dialog",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function ConfirmDemo({ loading = false }: { loading?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <ConfirmDialog
        open={open}
        title="Delete Category"
        message="Kategori ini akan dihapus permanen. Postingan di dalamnya tidak ikut terhapus."
        onConfirm={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        loading={loading}
      />
    </>
  );
}

function CategoryDemo() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Buat Kategori</Button>
      {open && (
        <CategoryFormDialog
          onClose={() => setOpen(false)}
          onSubmit={async (data) => {
            await new Promise((r) => setTimeout(r, 800));
            if (data.slug === "self-care")
              throw new Error("Slug sudah dipakai kategori lain.");
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

// Dialog profil memakai useMutation, jadi butuh QueryClient. Tombol Simpan di
// Storybook memanggil API sungguhan dan akan menampilkan error koneksi.
const storyQueryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

function ProfileDemo() {
  const [open, setOpen] = useState(true);
  return (
    <QueryClientProvider client={storyQueryClient}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit Profil
      </Button>
      {open && (
        <EditProfileDialog
          user={{
            id: "u1",
            name: "Sari Anstari",
            email: "sari@contoh.id",
            avatar: "",
            username: "sari_anstari",
            bio: "Self-care advocate",
            role: "user",
          }}
          onSaved={() => setOpen(false)}
          onClose={() => setOpen(false)}
        />
      )}
    </QueryClientProvider>
  );
}

export const KonfirmasiHapusAdmin: Story = { render: () => <ConfirmDemo /> };
export const KonfirmasiSedangProses: Story = { render: () => <ConfirmDemo loading /> };
export const FormKategoriAdmin: Story = { render: () => <CategoryDemo /> };
export const EditProfil: Story = { render: () => <ProfileDemo /> };
