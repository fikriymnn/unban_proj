/**
 * Membuat admin pertama, atau membuat tautan sandi baru bila admin itu sudah ada.
 * Pemakaian: npm run admin:buat -- --nama "Nama Lengkap" --email nama@kampus.ac.id [--dosen]
 */
import { parseArgs } from "node:util";
import { skemaPengguna } from "@pkim/shared";
import { db } from "../db.ts";
import { buatPengguna, tautanSandiBaru } from "../layanan/pengguna.ts";

const { values } = parseArgs({
  options: { nama: { type: "string" }, email: { type: "string" }, dosen: { type: "boolean", default: false } },
});

try {
  const data = skemaPengguna.parse({
    nama: values.nama ?? "",
    email: values.email ?? "",
    peran: values.dosen ? ["ADMIN", "DOSEN"] : ["ADMIN"],
    dosen: values.dosen ? {} : undefined,
  });
  const ada = await db.user.findUnique({ where: { email: data.email }, include: { peran: true } });
  if (ada && !ada.peran.some((p) => p.peran === "ADMIN"))
    throw new Error("Email ini milik akun yang bukan admin. Ubah perannya lewat portal.");
  const hasil = ada ? await tautanSandiBaru(null, ada.id) : await buatPengguna(null, data);
  console.log(`Buka link ini untuk membuat password (berlaku 24 jam, sekali pakai):\n${hasil.tautan}`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
