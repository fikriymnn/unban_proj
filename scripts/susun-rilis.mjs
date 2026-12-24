/**
 * Menyusun isi yang dipasang di VPS: hasil build, migrasi, dan skrip, tanpa kode sumber dan data contoh.
 * Dijalankan GitHub Actions setelah `npm run build`. Pemakaian: node scripts/susun-rilis.mjs <folder_kosong> <tanda_rilis>
 */
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const [tujuan, tanda] = process.argv.slice(2);
if (!tujuan || !tanda) throw new Error("Tulis folder tujuan dan tanda rilis");
const ke = resolve(tujuan);
await mkdir(ke, { recursive: true });
if ((await readdir(ke)).length) throw new Error(`${ke} tidak kosong`);

const ISI = [
  "package.json", "package-lock.json", "pasang", "scripts/bersama.mjs", "scripts/cadangkan.mjs", "scripts/pulihkan.mjs",
  "apps/api/package.json", "apps/api/prisma.config.ts", "apps/api/prisma/schema.prisma", "apps/api/prisma/migrations", "apps/api/dist",
  "apps/web/package.json", "apps/web/dist", "packages/shared/package.json",
];
for (const nama of ISI) await cp(nama, join(ke, nama), { recursive: true, filter: (f) => !/(^|\/)(\._|\.DS_Store)/.test(f) });
// Gagal di sini lebih baik daripada gagal di VPS
for (const f of ["apps/api/dist/server.mjs", "apps/api/dist/perintah/buat-admin.mjs", "apps/web/dist/index.html"]) await readFile(join(ke, f));
await writeFile(join(ke, "RILIS"), `${tanda}\n`);
