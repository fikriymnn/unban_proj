import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

process.loadEnvFile(".env");
const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test")) throw new Error("TEST_DATABASE_URL harus menunjuk database berakhiran _test");

// Folder file uji selalu baru dan terpisah dari file pengembangan
process.env.STORAGE_DIR = mkdtempSync(join(tmpdir(), "pkim-uji-"));

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/persiapan.ts",
    fileParallelism: false, // semua berkas uji memakai satu database
    env: { NODE_ENV: "test", DATABASE_URL: url, APP_URL: "http://localhost:5173", STORAGE_DIR: process.env.STORAGE_DIR },
  },
});
