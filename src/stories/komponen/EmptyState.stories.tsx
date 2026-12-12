import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CloudOff, RefreshCw, Sprout } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";

const meta = {
  title: "Komponen/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Tampilan saat data kosong (`neutral`) atau gagal dimuat (`danger`). " +
          "Untuk pesan error, pakai `friendlyError(err)` dari `@/lib/http/friendlyError` " +
          "supaya detail teknis server tidak tampil ke pengguna.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 520 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    icon: <Sprout size={26} />,
    title: "Belum ada postingan",
    description:
      "Jadilah yang pertama berbagi cerita. Mulai dari hal kecil yang kamu pelajari hari ini.",
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Kosong: Story = {};

export const GagalDimuat: Story = {
  args: {
    tone: "danger",
    icon: <CloudOff size={26} />,
    title: "Postingan gagal dimuat",
    description: "Server sedang bermasalah. Coba lagi dalam beberapa saat.",
    action: (
      <Button variant="secondary" icon={<RefreshCw size={16} />}>
        Coba lagi
      </Button>
    ),
  },
};

export const Ringkas: Story = { args: { compact: true } };
