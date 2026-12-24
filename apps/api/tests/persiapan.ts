import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";

export default function () {
  execFileSync("npx", ["--no-install", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
    stdio: "pipe",
  });
  return () => rmSync(process.env.STORAGE_DIR!, { recursive: true, force: true });
}
