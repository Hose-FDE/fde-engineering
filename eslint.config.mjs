import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  { settings: { next: { rootDir: "apps/starter/" } } },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
    },
    settings: { next: { rootDir: "apps/starter/" } },
  },
  {
    files: ["packages/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "next", "next/*", "**/apps/**"],
              message: "共享 UI 通过 props 接收数据与动作，应用适配留在 apps/。",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/.cache/**",
    "**/dist/**",
    "**/next-env.d.ts",
    "**/test-results/**",
    "**/playwright-report/**",
  ]),
]);
