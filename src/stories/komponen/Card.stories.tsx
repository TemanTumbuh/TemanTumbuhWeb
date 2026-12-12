import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

const meta = {
  title: "Komponen/Card",
  component: Card,
  tags: ["autodocs"],
  argTypes: {
    radius: { control: "inline-radio", options: ["card", "panel"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
  },
  args: {
    children: (
      <div className="grid gap-2">
        <div>
          <Badge tone="brand">Self-care</Badge>
        </div>
        <h3 className="text-brand-900 text-lg font-semibold">Ruang aman bersama</h3>
        <p className="text-sage-600 text-sm leading-relaxed">
          Saling dukung, tanpa menghakimi. Baca pedoman komunitas sebelum mulai berbagi.
        </p>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div
        style={{ maxWidth: 380, background: "#f6f9f5", padding: 24, borderRadius: 24 }}
      >
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Panel: Story = { args: { radius: "panel", padding: "lg" } };
export const Interaktif: Story = { args: { interactive: true } };
