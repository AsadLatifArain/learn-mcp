import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learn-mcp-step-02",
    // Set to today's date in UTC (a local date ahead of UTC is rejected).
    compatibilityDate: "2026-12-11",
    entrypoint: "src/index.ts",
    env: {
      // Notes must outlive one request and one Worker copy, so they live in KV.
      // Local `cf dev` and tests use a simulated namespace by default: no
      // `dev.remote`, so they never read or write the deployed namespace.
      NOTES: bindings.kv({ id: "d3118856466640ee9dbb32383840a74d" }),
    },
  },
});
