import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-03",
    // Set to today's date in UTC (a local date ahead of UTC is rejected).
    compatibilityDate: "2026-12-11",
    entrypoint: "src/index.ts",
    env: {
      // learn-mcp-step-03-notes is separate from Step 02. Local dev and
      // tests still simulate this binding without accessing remote KV.
      NOTES: bindings.kv({ id: "18e6e704506145048d85717b72ec973a" }),
    },
  },
});
