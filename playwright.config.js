import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  // The extension fixture launches its own persistent context per test,
  // so parallel workers would each spawn a full Chromium. Keep it modest.
  workers: 2,
  reporter: "list",
});
