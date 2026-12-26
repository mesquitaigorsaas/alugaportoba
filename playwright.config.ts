import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 60_000,
  use: { baseURL: "http://localhost:3000", trace: "off", screenshot: "only-on-failure" },
  webServer: { command: "python3 -m http.server 3000 -d out", port: 3000 },
});
