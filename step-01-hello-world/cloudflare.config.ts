import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-01",
    // Set to today's date in UTC (a local date ahead of UTC is rejected).
    compatibilityDate: "2026-12-10",
    entrypoint: "src/index.ts",
  },
});
