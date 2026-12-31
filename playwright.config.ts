import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 120000,
  workers: 2,
  use: {
    actionTimeout: 5000,
    baseURL: "http://127.0.0.1:3186",
    launchOptions: { executablePath: process.env.CHROMIUM },
    reducedMotion: "reduce",
  },
  webServer: {
    command: "npm start -- --hostname 127.0.0.1 --port 3186",
    url: "http://127.0.0.1:3186",
    reuseExistingServer: false,
  },
});
