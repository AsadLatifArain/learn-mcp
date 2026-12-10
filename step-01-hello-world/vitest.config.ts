import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      config: true,
    }),
  ],
  test: {
    // MCP SDK responses can be slow under the Workers test pool.
    testTimeout: 30_000,
  },
});
