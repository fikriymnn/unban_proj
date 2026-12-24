import type {
  DataProfilPublik, HalamanWebsiteRinci, HalamanWebsiteRingkas, PengaturanWebsite, ProfilPublikSaya, skemaDosenWebsite, skemaKurikulumWebsite, Tulisan,
  WebsiteAdmin,
} from "@pkim/shared";
import { gambarDi, namaLengkap, tulisanKosong } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { lengkapiGambar } from "./gambar.ts";
import { catat } from "./riwayat.ts";
import { daftarDokumenPublik } from "./website-publik.ts";

/* Yang diatur kaprodi dan dosen. Yang dilihat pengunjung ada di website-publik.ts. */

const ringkas = (h: Prisma.HalamanWebsiteGetPayload<object>): HalamanWebsiteRingkas => ({
  alamat: h.alamat, judul: h.judul, petunjuk: h.petunjuk, terbitPada: h.terbitPada?.toISOString() ?? null, adaDraf: h.draf !== null, diubahPada: h.diubahPada?.toISOString() ?? null,
});

export async function bacaWebsite(): Promise<WebsiteAdmin> {
  const [{ id: _, tampilKurikulum, pengantarKurikulum, tampilDokumen, tampilKepuasan, ...pengaturan }, halaman, dosen, mataKuliah, dokumen] = await Promise.all([
    db.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } }),
    db.halamanWebsite.findMany({ orderBy: { urutan: "asc" } }),
    db.dosen.findMany({ where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } }, include: { user: { select: { name: true } }, profilPublik: true } }),
    db.mataKuliah.findMany({ orderBy: [{ semesterKe: "asc" }, { kode: "asc" }] }),
    daftarDokumenPublik(),
  ]);
  return {
    pengaturan,
    halaman: halaman.map(ringkas),
    dosen: dosen.sort((a, b) => (a.profilPublik?.urutan ?? 100) - (b.profilPublik?.urutan ?? 100) || a.user.name.localeCompare(b.user.name)).map((d) => ({
      dosenId: d.id, nama: namaLengkap(d.user.name, d), alamat: d.profilPublik?.alamat ?? null, bidang: d.profilPublik?.bidang ?? null,
      tampil: d.profilPublik?.tampil ?? false, disembunyikan: d.profilPublik?.disembunyikan ?? false,
    })),
    kurikulum: { tampil: tampilKurikulum, pengantar: pengantarKurikulum, mataKuliah },
    dokumen: { tampil: tampilDokumen, daftar: dokumen },
    kepuasan: { tampil: tampilKepuasan },
  };
}

type KolomPengaturan = Partial<Omit<Prisma.PengaturanWebsiteGetPayload<object>, "id">>;
async function ubahPengaturan(tx: Transaksi, pelakuId: string, baru: KolomPengaturan) {
  const lama = await tx.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } });
  const kolom = (Object.keys(baru) as (keyof KolomPengaturan)[]).filter((k) => lama[k] !== baru[k]);
  if (!kolom.length) return;
  await tx.pengaturanWebsite.update({ where: { id: 1 }, data: baru });
  await catat(tx, { pelakuId, aksi: "website.diatur", objek: "website", objekId: "1", rincian: { kolom } });
}
export async function aturWebsite(pelakuId: string, data: PengaturanWebsite) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, data));
  return bacaWebsite();
}
export async function aturDokumenWebsite(pelakuId: string, tampil: boolean) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, { tampilDokumen: tampil }));
  return bacaWebsite();
}
export async function aturKepuasanWebsite(pelakuId: string, tampil: boolean) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, { tampilKepuasan: tampil }));
  return bacaWebsite();
}
export async function aturKurikulum(pelakuId: string, data: z.output<typeof skemaKurikulumWebsite>) {
  await db.$transaction(async (tx) => {
    await ubahPengaturan(tx, pelakuId, { tampilKurikulum: data.tampil, pengantarKurikulum: data.pengantar });
    const sembunyi = await tx.mataKuliah.updateMany({ where: { id: { in: data.disembunyikan }, disembunyikan: false }, data: { disembunyikan: true } });
    const muncul = await tx.mataKuliah.updateMany({ where: { id: { notIn: data.disembunyikan }, disembunyikan: true }, data: { disembunyikan: false } });
    if (sembunyi.count + muncul.count) await catat(tx, { pelakuId, aksi: "website.kurikulum_diatur", objek: "website", objekId: "1" });
  });
  return bacaWebsite();
}

// Halaman

export async function bacaHalaman(alamat: string): Promise<HalamanWebsiteRinci> {
  const h = await db.halamanWebsite.findUnique({ where: { alamat } });
  if (!h) throw tidakDitemukan("Halaman");
  return { ...ringkas(h), isi: (h.draf ?? h.isi) as unknown as Tulisan | null };
}

async function kunciHalaman(tx: Transaksi, alamat: string) {
  await tx.$queryRaw`SELECT alamat FROM HalamanWebsite WHERE alamat = ${alamat} FOR UPDATE`;
  const h = await tx.halamanWebsite.findUnique({ where: { alamat } });
  if (!h) throw tidakDitemukan("Halaman");
  return h;
}
const keJson = (t: Tulisan | null) => (t ? (t as unknown as Prisma.InputJsonValue) : Prisma.DbNull);

/** Kaitan foto selalu disusun ulang bersama isinya, karena dari sinilah hak melihat foto ditentukan. */
async function tulisHalaman(tx: Transaksi, alamat: string, { isi, draf, terbitPada }: { isi: Tulisan | null; draf: Tulisan | null; terbitPada: Date | null }) {
  await tx.halamanWebsite.update({ where: { alamat }, data: { isi: keJson(isi), draf: keJson(draf), terbitPada, diubahPada: new Date() } });
  const terbit = new Set(gambarDi(isi));
  await tx.gambarHalaman.deleteMany({ where: { halamanAlamat: alamat } });
  await tx.gambarHalaman.createMany({
    data: [...new Set([...terbit, ...gambarDi(draf)])].map((gambarId) => ({ halamanAlamat: alamat, gambarId, terbit: terbit.has(gambarId) })),
  });
}
const catatHalaman = (tx: Transaksi, p: Pelaku, aksi: string, h: { alamat: string; judul: string }) =>
  catat(tx, { pelakuId: p.id, aksi: `halaman.${aksi}`, objek: "halaman", objekId: h.alamat, rincian: { nama: h.judul } });

export async function simpanHalaman(p: Pelaku, alamat: string, { isi, terbitkan }: { isi: Tulisan; terbitkan: boolean }) {
  if (terbitkan && tulisanKosong(isi)) throw new GalatAplikasi(422, "TULISAN_KOSONG", "Halaman ini masih kosong. Tulis isinya dulu sebelum diterbitkan.");
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    const lengkap = await lengkapiGambar(tx, p, isi);
    await tulisHalaman(tx, alamat, terbitkan
      ? { isi: lengkap, draf: null, terbitPada: new Date() }
      : { isi: h.isi as unknown as Tulisan | null, draf: lengkap, terbitPada: h.terbitPada });
    await catatHalaman(tx, p, terbitkan ? "diterbitkan" : "draf_disimpan", h);
  });
  return bacaHalaman(alamat);
}

/** Halaman hilang dari website, tetapi isinya tetap tersimpan sebagai draf. */
export async function tarikHalaman(p: Pelaku, alamat: string) {
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    if (!h.isi) return;
    await tulisHalaman(tx, alamat, { isi: null, draf: (h.draf ?? h.isi) as unknown as Tulisan, terbitPada: null });
    await catatHalaman(tx, p, "ditarik", h);
  });
  return bacaHalaman(alamat);
}
export async function buangDraf(p: Pelaku, alamat: string) {
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    if (!h.draf) return;
    if (!h.isi) throw new GalatAplikasi(409, "BELUM_TERBIT", "Halaman ini belum pernah terbit, jadi drafnya satu-satunya isi yang ada.");
    await tulisHalaman(tx, alamat, { isi: h.isi as unknown as Tulisan, draf: null, terbitPada: h.terbitPada });
    await catatHalaman(tx, p, "draf_dibuang", h);
  });
  return bacaHalaman(alamat);
}

// Profil dosen

/** Bagian akhir URL dari sebuah nama atau judul. */
export const keAlamat = (nama: string, bawaan: string) => nama.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 90).replace(/^-|-$/g, "") || bawaan;

/** Baris profil dibuat saat pertama diperlukan. Mengunci baris dosennya supaya tidak dibuat dua kali. */
async function pastikanProfil(tx: Transaksi, dosenId: string) {
  await tx.$queryRaw`SELECT id FROM Dosen WHERE id = ${dosenId} FOR UPDATE`;
  const d = await tx.dosen.findUnique({ where: { id: dosenId }, include: { user: { select: { name: true } }, profilPublik: true } });
  if (!d) throw tidakDitemukan("Dosen");
  if (d.profilPublik) return d.profilPublik;
  const dasar = keAlamat(d.user.name, "dosen");
  const dipakai = new Set((await tx.profilPublik.findMany({ where: { alamat: { startsWith: dasar } }, select: { alamat: true } })).map((x) => x.alamat));
  let alamat = dasar;
  for (let n = 2; dipakai.has(alamat); n++) alamat = `${dasar}-${n}`;
  return tx.profilPublik.create({ data: { dosenId, alamat } });
}

const KOSONG: ProfilPublikSaya = {
  tampil: false, emailTampil: false, fotoId: null, bidang: null, riwayat: null, sinta: null, scholar: null, orcid: null, alamat: null, disembunyikan: false,
};
async function dosenSaya(p: Pelaku) {
  const d = p.peran.includes("DOSEN") ? await db.dosen.findUnique({ where: { userId: p.id }, include: { profilPublik: true } }) : null;
  if (!d) throw new GalatAplikasi(403, "TIDAK_BERHAK", "Profil di website hanya untuk dosen.");
  return d;
}
export async function profilPublikSaya(p: Pelaku): Promise<ProfilPublikSaya> {
  const { profilPublik } = await dosenSaya(p);
  if (!profilPublik) return KOSONG;
  const { dosenId: _d, urutan: _u, ...profil } = profilPublik;
  return profil;
}
export async function simpanProfilPublik(p: Pelaku, data: DataProfilPublik) {
  const d = await dosenSaya(p);
  await db.$transaction(async (tx) => {
    const lama = await pastikanProfil(tx, d.id);
    // Hanya foto yang di-upload sendiri, supaya tidak bisa menampilkan foto draf orang lain
    if (data.fotoId && data.fotoId !== lama.fotoId && !(await tx.gambar.findFirst({ where: { id: data.fotoId, penguploadId: p.id } })))
      throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Foto tidak ditemukan. Upload lagi fotonya.");
    const kolom = (Object.keys(data) as (keyof DataProfilPublik)[]).filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return;
    await tx.profilPublik.update({ where: { dosenId: d.id }, data });
    const aksi = !kolom.includes("tampil") ? "diubah" : data.tampil ? "ditampilkan" : "dimatikan";
    await catat(tx, { pelakuId: p.id, aksi: `profil_publik.${aksi}`, objek: "profil_publik", objekId: d.id, rincian: { kolom: kolom.filter((k) => k !== "tampil") } });
  });
  return profilPublikSaya(p);
}
/** Kaprodi bisa menyembunyikan, tetapi tidak bisa menyalakan profil orang lain. */
export async function aturDosen(pelakuId: string, dosenId: string, data: z.output<typeof skemaDosenWebsite>) {
  await db.$transaction(async (tx) => {
    const lama = await pastikanProfil(tx, dosenId);
    if (lama.disembunyikan === data.disembunyikan) return;
    await tx.profilPublik.update({ where: { dosenId }, data });
    const { user } = await tx.dosen.findUniqueOrThrow({ where: { id: dosenId }, include: { user: { select: { name: true } } } });
    await catat(tx, { pelakuId, aksi: `profil_publik.${data.disembunyikan ? "disembunyikan" : "dibuka"}`, objek: "profil_publik", objekId: dosenId, rincian: { nama: user.name } });
  });
  return bacaWebsite();
}
export async function urutkanDosen(pelakuId: string, dosenId: string[]) {
  await db.$transaction(async (tx) => {
    for (const [i, d] of dosenId.entries()) {
      await pastikanProfil(tx, d);
      await tx.profilPublik.update({ where: { dosenId: d }, data: { urutan: i + 1 } });
    }
    await catat(tx, { pelakuId, aksi: "website.dosen_diurutkan", objek: "website", objekId: "1" });
  });
  return bacaWebsite();
}
