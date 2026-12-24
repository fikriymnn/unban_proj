import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile("apps/api/.env");
const url = process.env.TEST_DATABASE_URL ?? "";
if (!url.endsWith("_test")) throw new Error("TEST_DATABASE_URL harus menunjuk database berakhiran _test");
const env = { DATABASE_URL: url, API_PORT: "4100", WEB_PORT: "5273", APP_URL: "http://localhost:5273", STORAGE_DIR: join(tmpdir(), "pkim-e2e"), WEB_DIST: resolve("apps/web/dist-e2e") };

/** Memakai Chrome yang sudah terpasang dan server sendiri di atas database uji. */
export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  workers: 1,
  use: { baseURL: env.APP_URL, channel: "chrome", locale: "id-ID", actionTimeout: 10_000, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "ponsel", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    { command: "node e2e/siapkan.mjs && npm run dev -w apps/api", cwd: "..", url: "http://127.0.0.1:4100/api/v1/kesehatan", env },
    // apps/api/.env memuat NODE_ENV=development; tanpa ini yang diuji bukan build yang dipasang di VPS
    { command: "npm run e2e -w apps/web", cwd: "..", url: env.APP_URL, env: { ...env, NODE_ENV: "production" } },
  ],
});
