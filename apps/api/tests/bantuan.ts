import type { DataPengguna } from "@pkim/shared";
import { skemaPengguna } from "@pkim/shared";
import request from "supertest";
import { buatApp } from "../src/app.ts";
import { db } from "../src/db.ts";
import { Prisma } from "../src/generated/prisma/client.ts";
import { buatPengguna } from "../src/layanan/pengguna.ts";

export const app = buatApp();
export const SANDI = "sandi-untuk-uji";
let ip = 1;
/** Alamat berbeda tiap klien, supaya pembatas percobaan masuk tidak saling memengaruhi. */
export const klien = () => request.agent(app).set("X-Forwarded-For", `10.0.${ip >> 8}.${ip++ & 255}`);

export async function kosongkan() {
  await db.riwayatAktivitas.deleteMany();
  await db.fileSuratMasuk.deleteMany();
  await db.suratMasuk.deleteMany();
  await db.dokumen.deleteMany(); // versi dan kaitannya ikut terhapus; mendahului surat, karena salinan surat menunjuk ke sana
  await db.nomorSurat.deleteMany();
  await db.urutanNomor.deleteMany();
  await db.fileSurat.deleteMany();
  await db.surat.deleteMany();
  await db.templateSurat.deleteMany();
  await db.jenisSurat.deleteMany();
  await db.pengaturanNomor.updateMany({
    data: { format: "{urut}/{jenis}/{prodi}/{bulan}/{tahun}", kodeProdi: "PKIM", ulang: "TAHUN", perJenis: false, digit: 3, diaturPada: null },
  });
  await db.kegiatan.deleteMany();
  await db.jawabanKuesioner.deleteMany();
  await db.periodeKuesioner.deleteMany();
  await db.kelas.deleteMany();
  await db.mataKuliah.deleteMany();
  await db.jenisDokumen.deleteMany({ where: { NOT: { id: { startsWith: "jenis-" } } } }); // jenis bawaan berasal dari migrasi
  await db.elemenAkreditasi.updateMany({ data: { penilaian: null, catatan: null, dinilaiDari: Prisma.DbNull } });
  await db.pengaturanAkreditasi.updateMany({ data: { tanggalPengajuan: new Date("2028-04-19"), targetBukti: new Date("2028-02-29"), tsMulai: null } });
  await db.halamanWebsite.updateMany({ data: { isi: Prisma.DbNull, draf: Prisma.DbNull, terbitPada: null, diubahPada: null } });
  await db.gambarHalaman.deleteMany();
  await db.berita.deleteMany();
  await db.agenda.deleteMany();
  await db.profilPublik.deleteMany();
  await db.gambar.deleteMany();
  await db.pengaturanWebsite.updateMany({
    data: {
      pengantar: null, alamat: null, email: null, telepon: null, jamLayanan: null, peta: null, instagram: null, youtube: null,
      tampilKurikulum: false, pengantarKurikulum: null, tampilDokumen: false, tampilKepuasan: false,
    },
  });
  await db.verification.deleteMany();
  await db.peranPengguna.deleteMany();
  await db.dosen.deleteMany();
  await db.mahasiswa.deleteMany();
  await db.semester.deleteMany();
  await db.tahunAkademik.deleteMany();
  await db.user.deleteMany();
}

export const token = (tautan: string) => new URL(tautan).hash.slice(1);
export const aturSandi = (t: string, sandi = SANDI) =>
  klien().post("/api/v1/auth/reset-password").send({ token: t, newPassword: sandi });
export const masuk = async (email: string, sandi = SANDI) => {
  const k = klien();
  const res = await k.post("/api/v1/auth/sign-in/email").send({ email, password: sandi });
  return { k, res };
};

type Isian = Partial<Omit<DataPengguna, "dosen" | "mahasiswa">> & { dosen?: object; mahasiswa?: object };
export async function akun(email: string, isi: Isian) {
  const { id, tautan } = await buatPengguna(null, skemaPengguna.parse({ nama: "Akun Uji", email, ...isi }));
  const res = await aturSandi(token(tautan));
  if (res.status !== 200) throw new Error(`Gagal mengatur sandi: ${res.status} ${res.text}`);
  const { k } = await masuk(email);
  return { id, k, email };
}
export const kaprodi = () => akun("kaprodi@uji.test", { peran: ["ADMIN", "DOSEN"], dosen: { nidn: "0000000001" } });
export const dosen = () => akun("dosen@uji.test", { peran: ["DOSEN"], dosen: { nidn: "0000000002" } });
export const mahasiswa = () =>
  akun("mhs@uji.test", { peran: ["MAHASISWA"], mahasiswa: { nim: "UJI-001", angkatan: 2026 } });
