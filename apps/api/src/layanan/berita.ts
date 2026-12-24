import {
  type BeritaRinci, type BeritaRingkas, type BeritaSampah, type DataBerita, gambarDi, kekuranganBerita, namaLengkap, type skemaPutusanBerita, type Tulisan,
} from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { beritaTerlihat, gambarTerlihat, profilTerlihat } from "./akses-website.ts";
import { buangGambarTakTerpakai, lengkapiGambar } from "./gambar.ts";
import { hapusTetap } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { keAlamat } from "./website.ts";

export const NAMA_PRODI = "Program Studi Pendidikan Kimia";
const orang = { select: { id: true, name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } } as const;
const lengkap = (u: { name: string; dosen: { gelarDepan: string | null; gelarBelakang: string | null } | null }) => namaLengkap(u.name, u.dosen);
const kolomRingkas = {
  id: true, judul: true, ringkasan: true, status: true, catatan: true, alamat: true, terbitPada: true, updatedAt: true, diajukanPada: true, penulis: orang,
} satisfies Prisma.BeritaSelect;

const ringkas = (p: Pelaku, b: Prisma.BeritaGetPayload<{ select: typeof kolomRingkas }>): BeritaRingkas => ({
  id: b.id, judul: b.judul, ringkasan: b.ringkasan, status: b.status, catatan: b.catatan, alamat: b.alamat, penulis: lengkap(b.penulis), milikSaya: b.penulis.id === p.id,
  terbitPada: b.terbitPada?.toISOString() ?? null, diubahPada: b.updatedAt.toISOString(), diajukanPada: b.diajukanPada?.toISOString() ?? null,
});

/** Siapa boleh melakukan apa terhadap satu berita. Dipakai untuk menolak dan untuk mengisi tombol di web. */
function hak(p: Pelaku, b: { penulisId: string; status: BeritaRingkas["status"]; terbitPada: Date | null }) {
  const admin = p.peran.includes("ADMIN");
  const milik = b.penulisId === p.id;
  // Rancangan dosen yang belum diajukan boleh dilihat kaprodi, tetapi bukan untuk diubah atau diterbitkan
  const siap = admin && (milik || b.status !== "DRAF" || !!b.terbitPada);
  const sedangDitulis = b.status === "DRAF" || b.status === "DIKEMBALIKAN";
  return {
    bolehUbah: siap || (milik && sedangDitulis),
    bolehPutuskan: admin && !milik && b.status === "DIAJUKAN",
    bolehTarik: b.status === "TERBIT" ? admin : milik && b.status === "DIAJUKAN",
    bolehBuang: siap || (milik && sedangDitulis),
  };
}
const ditolak = () => new GalatAplikasi(409, "TIDAK_BISA_DIUBAH", "Berita ini tidak bisa diubah pada tahap ini. Muat ulang untuk melihat statusnya.");

export async function daftarBerita(p: Pelaku, milikSaya: boolean) {
  const daftar = await db.berita.findMany({
    where: { AND: [beritaTerlihat(p), milikSaya || !p.peran.includes("ADMIN") ? { penulisId: p.id } : {}] }, select: kolomRingkas, orderBy: { updatedAt: "desc" },
  });
  return daftar.map((b) => ringkas(p, b));
}

export async function rinciBerita(p: Pelaku, id: string): Promise<BeritaRinci> {
  const b = await db.berita.findFirst({
    where: { AND: [{ id }, beritaTerlihat(p)] },
    select: { ...kolomRingkas, penulisId: true, isi: true, sampulAlt: true, atasNamaProdi: true, revisi: true, sampul: { select: { id: true, lebar: true, tinggi: true } } },
  });
  if (!b) throw tidakDitemukan("Berita");
  const tampil = !b.atasNamaProdi && (await db.profilPublik.count({ where: { ...profilTerlihat, dosen: { ...profilTerlihat.dosen, userId: b.penulisId } } }));
  return {
    ...ringkas(p, b), ...hak(p, b), isi: b.isi as unknown as Tulisan, atasNamaProdi: b.atasNamaProdi, revisi: b.revisi,
    sampul: b.sampul && { ...b.sampul, alt: b.sampulAlt ?? "" }, tertulis: tampil ? lengkap(b.penulis) : NAMA_PRODI,
  };
}

async function kunci(tx: Transaksi, p: Pelaku, id: string, revisi?: number) {
  await tx.$queryRaw`SELECT id FROM Berita WHERE id = ${id} FOR UPDATE`;
  const b = await tx.berita.findFirst({ where: { AND: [{ id }, beritaTerlihat(p)] } });
  if (!b) throw tidakDitemukan("Berita");
  if (revisi !== undefined && b.revisi !== revisi)
    throw new GalatAplikasi(409, "SUDAH_BERUBAH", "Berita ini baru saja diubah di tempat lain. Muat ulang untuk melihat isinya yang terbaru.");
  return b;
}
const catatBerita = (tx: Transaksi, p: Pelaku, aksi: string, b: { id: string; judul: string }, kolom?: string[]) =>
  catat(tx, { pelakuId: p.id, aksi: `berita.${aksi}`, objek: "berita", objekId: b.id, rincian: { nama: b.judul, ...(kolom?.length && { kolom }) } });

async function alamatBaru(tx: Transaksi, judul: string) {
  const dasar = keAlamat(judul, "berita");
  // Berita di tempat sampah ikut dihitung, karena alamatnya masih miliknya
  const dipakai = new Set((await tx.berita.findMany({ where: { alamat: { startsWith: dasar } }, select: { alamat: true } })).map((x) => x.alamat));
  let alamat = dasar;
  for (let n = 2; dipakai.has(alamat); n++) alamat = `${dasar}-${n}`;
  return alamat;
}
const saatTerbit = async (tx: Transaksi, b: { judul: string; alamat?: string | null; terbitPada?: Date | null }) =>
  ({ status: "TERBIT", catatan: null, alamat: b.alamat ?? (await alamatBaru(tx, b.judul)), terbitPada: b.terbitPada ?? new Date() }) as const;

export async function simpanBerita(p: Pelaku, id: string | null, { lalu, revisi, ...data }: DataBerita) {
  if (lalu === "TERBITKAN" && !p.peran.includes("ADMIN")) throw new GalatAplikasi(403, "TIDAK_BERHAK", "Berita dosen diajukan dulu, lalu diterbitkan kaprodi.");
  const hasil = await db.$transaction(async (tx) => {
    const lama = id ? await kunci(tx, p, id, revisi) : null;
    if (lama && !hak(p, lama).bolehUbah) throw ditolak();
    // Berita yang sedang tampil tidak boleh disimpan dalam keadaan belum lengkap
    if (lama?.status === "TERBIT") {
      if (lalu === "AJUKAN") throw ditolak();
      const kurang = kekuranganBerita(data);
      if (Object.keys(kurang).length) throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Berita yang sudah terbit harus tetap lengkap.", kurang);
    }
    const isi = await lengkapiGambar(tx, p, data.isi);
    if (data.sampulId && data.sampulId !== lama?.sampulId && !(await tx.gambar.findFirst({ where: { AND: [{ id: data.sampulId }, gambarTerlihat(p)] } })))
      throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Foto utama tidak ditemukan. Upload lagi fotonya.", { sampulId: "Upload lagi fotonya" });
    const kolom: string[] = lama ? (["judul", "ringkasan", "sampulId", "atasNamaProdi"] as const).filter((k) => lama[k] !== data[k]) : [];
    if (lama && JSON.stringify(lama.isi) !== JSON.stringify(isi)) kolom.push("isi");
    const langkah = lalu === "TERBITKAN" ? await saatTerbit(tx, { ...lama, judul: data.judul })
      : lalu === "AJUKAN" ? { status: "DIAJUKAN" as const, diajukanPada: new Date(), catatan: null } : {};
    const isiBaris = { ...data, sampulAlt: data.sampulId ? data.sampulAlt : null, isi: isi as unknown as Prisma.InputJsonValue, ...langkah };
    const b = lama
      ? await tx.berita.update({ where: { id: lama.id }, data: { ...isiBaris, revisi: { increment: 1 } } })
      : await tx.berita.create({ data: { ...isiBaris, penulisId: p.id } });
    await tx.gambarBerita.deleteMany({ where: { beritaId: b.id } });
    await tx.gambarBerita.createMany({ data: [...new Set([...gambarDi(isi), ...(data.sampulId ? [data.sampulId] : [])])].map((gambarId) => ({ beritaId: b.id, gambarId })) });
    const aksi = lalu === "TERBITKAN" && lama?.status !== "TERBIT" ? "diterbitkan" : lalu === "AJUKAN" ? "diajukan" : lama ? "diubah" : "ditulis";
    await catatBerita(tx, p, aksi, b, kolom);
    return b.id;
  });
  return rinciBerita(p, hasil);
}

export async function putuskanBerita(p: Pelaku, id: string, putusan: z.output<typeof skemaPutusanBerita>) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id, putusan.revisi);
    if (b.status !== "DIAJUKAN") throw ditolak();
    const terbitkan = putusan.putusan === "TERBITKAN";
    await tx.berita.update({
      where: { id }, data: { ...(terbitkan ? await saatTerbit(tx, b) : { status: "DIKEMBALIKAN", catatan: putusan.catatan }), revisi: { increment: 1 } },
    });
    await catatBerita(tx, p, terbitkan ? "diterbitkan" : "dikembalikan", b);
  });
  return rinciBerita(p, id);
}

/** Dosen menarik pengajuannya, atau kaprodi menarik berita dari website. Keduanya kembali menjadi draf. */
export async function tarikBerita(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id);
    if (!hak(p, b).bolehTarik) throw ditolak();
    await tx.berita.update({ where: { id }, data: { status: "DRAF", revisi: { increment: 1 } } });
    await catatBerita(tx, p, b.status === "TERBIT" ? "ditarik" : "batal_diajukan", b);
  });
  return rinciBerita(p, id);
}

export async function buangBerita(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id);
    if (!hak(p, b).bolehBuang) throw ditolak();
    await tx.berita.update({ where: { id }, data: { dihapusPada: new Date(), dihapusOlehId: p.id, revisi: { increment: 1 } } });
    await catatBerita(tx, p, "dibuang", b);
  });
}

// Tempat sampah, khusus admin (dipanggil dari rute admin)

export async function sampahBerita(): Promise<BeritaSampah[]> {
  const daftar = await db.berita.findMany({
    where: { dihapusPada: { not: null } }, select: { id: true, judul: true, dihapusPada: true, penulis: orang, dihapusOleh: orang }, orderBy: { dihapusPada: "desc" },
  });
  return daftar.map((b) => ({ id: b.id, judul: b.judul, penulis: lengkap(b.penulis), dihapusOleh: b.dihapusOleh && lengkap(b.dihapusOleh), dihapusPada: b.dihapusPada!.toISOString() }));
}
/** Selalu kembali sebagai draf, supaya berita lama tidak tiba-tiba tampil lagi di website. */
export async function pulihkanBerita(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const b = await tx.berita.findFirst({ where: { id, dihapusPada: { not: null } } });
    if (!b) throw tidakDitemukan("Berita");
    await tx.berita.update({ where: { id }, data: { dihapusPada: null, dihapusOlehId: null, status: "DRAF", revisi: { increment: 1 } } });
    await catatBerita(tx, p, "dipulihkan", b);
  });
}
export async function hapusBerita(p: Pelaku, id: string) {
  const lokasi = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Berita WHERE id = ${id} FOR UPDATE`;
    const b = await tx.berita.findFirst({ where: { id, dihapusPada: { not: null } }, include: { gambar: true } });
    if (!b) throw tidakDitemukan("Berita");
    await tx.berita.delete({ where: { id } });
    await catatBerita(tx, p, "dihapus_permanen", b);
    return buangGambarTakTerpakai(tx, b.gambar.map((g) => g.gambarId));
  });
  await Promise.all(lokasi.map(hapusTetap));
}
