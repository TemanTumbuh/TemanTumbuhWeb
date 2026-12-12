import type { Preview } from "@storybook/nextjs-vite";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "../src/app/globals.css";

// Font yang sama dengan app (src/app/layout.tsx) supaya preview identik.
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

const preview: Preview = {
  parameters: {
    layout: "padded",
    controls: { matchers: { color: /(background|color)$/i } },
    options: {
      storySort: {
        order: [
          "Pengantar",
          "Fondasi",
          ["Warna", "Tipografi", "Radius & Bayangan"],
          "Komponen",
        ],
      },
    },
  },
  decorators: [
    (Story) => (
      <div
        className={`${outfit.variable} ${jakarta.variable}`}
        style={{ fontFamily: "var(--font-body)" }}
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;
