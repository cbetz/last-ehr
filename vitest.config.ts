import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // tsconfig keeps jsx: "preserve" for Next's own compiler, which vitest
  // cannot execute. Transform JSX here so component markup can be asserted on
  // (see components/demo/assistant-markdown.test.tsx) without adding jsdom:
  // those tests render to static markup, so the node environment still fits.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
    exclude: [...configDefaults.exclude, "bench/.cache/**"],
  },
});
