import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import Button, { ButtonLink } from "@/components/ui/Button";

const meta = {
  title: "Komponen/Button",
  component: Button,
  tags: ["autodocs"],
  args: { children: "Gabung Komunitas", variant: "primary", size: "md" },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["primary", "secondary", "ghost", "danger"],
    },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Tombol berbentuk pil. `primary` untuk satu aksi utama per layar, `secondary` untuk aksi pendamping, " +
          "`ghost` untuk aksi ringan (toolbar, ikon), `danger` hanya untuk aksi destruktif. " +
          "Untuk navigasi pakai `ButtonLink` (aman dari aturan `a { color: inherit }`).",
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = {
  args: { variant: "secondary", children: "Edit Profil" },
};
export const Ghost: Story = { args: { variant: "ghost", children: "Batal" } };
export const Danger: Story = {
  args: { variant: "danger", children: "Hapus", icon: <Trash2 size={16} /> },
};
export const Loading: Story = { args: { loading: true, children: "Menyimpan…" } };
export const Disabled: Story = { args: { disabled: true, children: "Berbagi" } };

export const Semua: Story = {
  render: () => (
    <div className="grid gap-6">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          <Button size={size}>Primary</Button>
          <Button size={size} variant="secondary">
            Secondary
          </Button>
          <Button size={size} variant="ghost">
            Ghost
          </Button>
          <Button size={size} variant="danger">
            Danger
          </Button>
          <Button size={size} icon={<Plus size={16} />}>
            Dengan ikon
          </Button>
        </div>
      ))}
    </div>
  ),
};

export const SebagaiLink: Story = {
  name: "ButtonLink",
  render: () => (
    <div className="flex flex-wrap gap-3">
      <ButtonLink href="/register">
        Gabung Komunitas <ArrowRight size={16} />
      </ButtonLink>
      <ButtonLink href="/jadwal-aktivitas" variant="secondary">
        Lihat Jadwal
      </ButtonLink>
    </div>
  ),
};
