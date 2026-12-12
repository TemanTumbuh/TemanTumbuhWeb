import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";

const meta = {
  title: "Komponen/Textarea & Select",
  parameters: {
    docs: {
      description: {
        component:
          "Pasangan `Input` untuk teks panjang dan pilihan. Gaya, label, hint, dan error sama dengan `Input`.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function TextareaDemo() {
  const [bio, setBio] = useState("Suka baca buku dan jalan pagi.");
  return (
    <Textarea
      label="Bio"
      value={bio}
      onChange={(e) => setBio(e.target.value)}
      maxLength={200}
      showCount
      placeholder="Ceritakan sedikit tentang dirimu"
    />
  );
}

export const TextareaDenganHitungan: Story = { render: () => <TextareaDemo /> };

export const TextareaError: Story = {
  render: () => (
    <Textarea label="Deskripsi" defaultValue="" error="Deskripsi wajib diisi." />
  ),
};

export const SelectDefault: Story = {
  render: () => (
    <Select
      label="Status"
      defaultValue="draft"
      hint="Draft tidak tampil di feed."
      options={[
        { value: "draft", label: "Draft" },
        { value: "active", label: "Active" },
      ]}
    />
  ),
};
