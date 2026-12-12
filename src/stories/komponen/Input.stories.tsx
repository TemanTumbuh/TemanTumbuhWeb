import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Lock, Mail, Search } from "lucide-react";
import Input from "@/components/ui/Input";

const meta = {
  title: "Komponen/Input",
  component: Input,
  tags: ["autodocs"],
  args: { label: "Email", placeholder: "nama@email.com", type: "email" },
  argTypes: { shape: { control: "inline-radio", options: ["control", "pill"] } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const DenganIkon: Story = { args: { icon: <Mail size={18} /> } };
export const Hint: Story = {
  args: {
    label: "Username",
    type: "text",
    placeholder: "teman_tumbuh",
    hint: "Huruf kecil, angka, dan garis bawah.",
  },
};
export const Error: Story = {
  args: {
    label: "Kata sandi",
    type: "password",
    icon: <Lock size={18} />,
    defaultValue: "123",
    error: "Minimal 8 karakter.",
  },
};
export const Pill: Story = {
  args: {
    shape: "pill",
    label: undefined,
    type: "search",
    placeholder: "Cari postingan…",
    icon: <Search size={18} />,
  },
};
export const Disabled: Story = {
  args: { disabled: true, defaultValue: "admin@temantumbuh.id" },
};
