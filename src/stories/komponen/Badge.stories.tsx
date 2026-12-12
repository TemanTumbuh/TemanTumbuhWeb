import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Badge from "@/components/ui/Badge";

const meta = {
  title: "Komponen/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: { children: "Aktif", tone: "success", dot: true },
  argTypes: {
    tone: {
      control: "select",
      options: ["neutral", "brand", "success", "warning", "danger", "info", "accent"],
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Semua: Story = {
  render: () => (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">Netral</Badge>
        <Badge tone="brand">Self-care</Badge>
        <Badge tone="success">Terbit</Badge>
        <Badge tone="warning">Menunggu</Badge>
        <Badge tone="danger">Ditolak</Badge>
        <Badge tone="info">Draf</Badge>
        <Badge tone="accent">Terpopuler</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge tone="success" dot>
          Aktif
        </Badge>
        <Badge tone="neutral" dot>
          Nonaktif
        </Badge>
        <Badge tone="danger" dot>
          Diblokir
        </Badge>
      </div>
    </div>
  ),
};
