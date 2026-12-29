import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 60_000,
  use: { baseURL: "http://localhost:3000", trace: "off", screenshot: "only-on-failure" },
  webServer: { command: "node scripts/servir.mjs", port: 3000 },
});
