/** Mengosongkan database uji, lalu mengisinya dengan data contoh. */
import { execFileSync } from "node:child_process";

if (!process.env.DATABASE_URL?.endsWith("_test")) throw new Error("Hanya boleh dijalankan pada database berakhiran _test");
const jalan = (...argumen) => execFileSync("npx", ["--no-install", ...argumen], { cwd: "apps/api", stdio: "inherit" });
jalan("tsx", "../../e2e/kosongkan.ts");
jalan("tsx", "prisma/seed.ts");
