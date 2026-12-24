/** Mengosongkan database uji, lalu mengisinya dengan data contoh. */
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { basename } from "node:path";

if (!process.env.DATABASE_URL?.endsWith("_test")) throw new Error("Hanya boleh dijalankan pada database berakhiran _test");
if (basename(process.env.STORAGE_DIR ?? "") !== "pkim-e2e") throw new Error("Folder file uji tidak dikenali");
rmSync(process.env.STORAGE_DIR, { recursive: true, force: true });
const jalan = (...argumen) => execFileSync("npx", ["--no-install", ...argumen], { cwd: "apps/api", stdio: "inherit" });
jalan("tsx", "../../e2e/kosongkan.ts");
jalan("tsx", "prisma/seed.ts");
