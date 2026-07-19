import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    includeSource: ["src/**/*.{js,ts}"],
    globals: true,
    setupFiles: ["./specs/vitest.setup.ts"],
    coverage: {
      exclude: ["*.vue"],
    },
  },
  define: {
    "import.meta.vitest": "undefined",
  },
  resolve: {
    alias: {
      "@/assets/data/en": "./src/parser/en",
      "@": path.resolve(__dirname, "./src"),
      "@ipc": path.resolve(__dirname, "../ipc"),
      "@specs": path.resolve(__dirname, "./specs"),
    },
  },
});
