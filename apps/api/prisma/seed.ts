/** Mengisi database pengembangan dengan data contoh. Semua nama, NIM, dan nomor di sini fiktif. */
import { randomUUID } from "node:crypto";
import { skemaPengguna, skemaSandi, skemaTahunAkademik } from "@pkim/shared";
import { auth } from "../src/auth.ts";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import { buatPengguna } from "../src/layanan/pengguna.ts";
import { aktifkanSemester, buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";

const DOMAIN = "@contoh.test";

async function isi() {
  if (konfigurasi.NODE_ENV === "production") throw new Error("Data contoh tidak boleh diisi di produksi.");
  if (await db.user.count({ where: { NOT: { email: { endsWith: DOMAIN } } } }))
    throw new Error("Database ini berisi akun selain akun contoh. Pengisian dibatalkan.");
  if (await db.user.count()) return console.log("Data contoh sudah ada, tidak ada yang diubah.");

  const sandi = await (await auth.$context).password.hash(skemaSandi.parse(process.env.CONTOH_SANDI));
  const dosen = (n: number, gelarBelakang: string, gelarDepan = "") => ({
    nidn: `00000000${String(n).padStart(2, "0")}`, gelarDepan, gelarBelakang,
  });
  const akun = [
    { nama: "Ratna Wulandari", email: "kaprodi", peran: ["ADMIN", "DOSEN"], dosen: dosen(1, "M.Pd.", "Dr.") },
    { nama: "Bagus Prasetyo", email: "bagus", peran: ["DOSEN"], dosen: dosen(2, "M.Si.") },
    { nama: "Laila Kusuma", email: "laila", peran: ["DOSEN"], dosen: dosen(3, "M.Pd.") },
    { nama: "Hendra Saputra", email: "hendra", peran: ["DOSEN"], dosen: dosen(4, "M.Sc.") },
    { nama: "Nurul Aini", email: "nurul", peran: ["DOSEN"], dosen: dosen(5, "M.Pd.") },
    { nama: "Dimas Arya", email: "dimas", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-001", angkatan: 2026 } },
    { nama: "Salsa Maharani", email: "salsa", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-002", angkatan: 2026 } },
    { nama: "Yoga Pranata", email: "yoga", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-003", angkatan: 2026 } },
  ];
  const idAkun: string[] = [];
  for (const a of akun) {
    const { id } = await buatPengguna(null, skemaPengguna.parse({ ...a, email: a.email + DOMAIN }));
    idAkun.push(id);
    await db.account.create({
      data: { id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: sandi },
    });
  }
  await db.verification.deleteMany(); // tautan aktivasi tidak diperlukan, sandinya sudah diisi

  await buatTahunAkademik(idAkun[0]!, skemaTahunAkademik.parse({
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" },
    genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  const [tahun] = await daftarTahunAkademik();
  await aktifkanSemester(idAkun[0]!, tahun!.semester[0]!.id);
  console.log(`8 akun contoh dibuat (kaprodi${DOMAIN}, bagus${DOMAIN}, dimas${DOMAIN}, ...). Sandinya ada di CONTOH_SANDI pada .env.`);
}

await isi()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
