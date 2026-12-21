import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: [
      "data/**",
      "test-results/**",
      "vendor/**",
      "dist/**",
      "build/**",
      "coverage/**",
      "apps/web/public/app.js",
      "apps/web/public/segment-worker.js",
    ],
  },
  js.configs.recommended,
  {
    files: ["apps/web/src/**/*.js", "apps/web/public/join.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["**/*.mjs", "**/*.cjs"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["tests/e2e/**"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
