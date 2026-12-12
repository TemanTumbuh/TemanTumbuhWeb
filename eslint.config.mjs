import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Hasil build Storybook (npm run build-storybook).
    "storybook-static/**",
  ]),
  {
    rules: {
      // Kode ini memakai konvensi prefix "_" untuk nilai yang sengaja belum
      // dipakai (mis. `_token` di reset-password yang menunggu endpoint backend).
      // Tanpa aturan ini, konvensi tersebut tetap dilaporkan sebagai warning.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
    },
  },
]);

export default eslintConfig;
