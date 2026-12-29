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
  // @example:start
  {
    files: ["apps/starter/src/**/*.{ts,tsx}"],
    ignores: [
      "apps/starter/src/examples/**",
      "apps/starter/src/app/reviews/**",
      "apps/starter/src/app/todos/**",
      "apps/starter/src/app/components/**",
      "apps/starter/src/app/standards/**",
      "apps/starter/src/offline/**",
      "apps/starter/src/core/extensions/builtin-modules.ts",
      "apps/starter/src/core/app-providers.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/examples", "@/examples/*", "**/examples/**"],
              message: "底座核心与业务模块不得反向依赖示例目录 apps/starter/src/examples/。",
            },
          ],
        },
      ],
    },
  },
  // @example:end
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
