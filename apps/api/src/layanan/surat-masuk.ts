import type { HalamanSuratMasuk, skemaCariMasuk, skemaSuratMasuk, skemaTindakLanjut, StatusMasuk, SuratMasukRinci, SuratMasukRingkas } from "@pkim/shared";
import { namaLengkap } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { kataCari } from "./cari.ts";
import type { FileSementara } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { simpanDenganFile } from "./simpan-file.ts";

/* Seluruhnya khusus admin, dan hanya dipanggil dari rute admin. */

const PER_HALAMAN = 30;
const tanggal = (d: Date) => d.toISOString().slice(0, 10);
const ringkas = (s: Prisma.SuratMasukGetPayload<object>): SuratMasukRingkas => ({
  id: s.id, tanggalTerima: tanggal(s.tanggalTerima), asal: s.asal, nomor: s.nomor, tanggalSurat: s.tanggalSurat && tanggal(s.tanggalSurat), perihal: s.perihal,
  status: s.dihapusPada ? "SAMPAH" : s.selesaiPada ? "SELESAI" : "BELUM",
});
const SARING: Record<StatusMasuk, Prisma.SuratMasukWhereInput> = {
  BELUM: { dihapusPada: null, selesaiPada: null },
  SELESAI: { dihapusPada: null, selesaiPada: { not: null } },
  SAMPAH: { dihapusPada: { not: null } },
};
/** Perihal bisa memuat nama orang, jadi riwayat hanya mencatat asal suratnya. */
const catatMasuk = (tx: Transaksi, pelakuId: string, aksi: string, s: { id: string; asal: string }, kolom?: string[]) =>
  catat(tx, { pelakuId, aksi: `surat_masuk.${aksi}`, objek: "surat_masuk", objekId: s.id, rincian: { nama: s.asal, ...(kolom && { kolom }) } });

export async function daftarSuratMasuk(s: z.output<typeof skemaCariMasuk>): Promise<HalamanSuratMasuk> {
  const where: Prisma.SuratMasukWhereInput = {
    ...(s.status ? SARING[s.status] : { dihapusPada: null }),
    AND: kataCari(s.cari).map((k) => ({ OR: [{ asal: { contains: k } }, { nomor: { contains: k } }, { perihal: { contains: k } }] })),
  };
  const [jumlah, surat, belum] = await Promise.all([
    db.suratMasuk.count({ where }),
    db.suratMasuk.findMany({
      where, orderBy: [{ tanggalTerima: "desc" }, { createdAt: "desc" }, { id: "asc" }], take: PER_HALAMAN, skip: (s.halaman - 1) * PER_HALAMAN,
    }),
    db.suratMasuk.count({ where: SARING.BELUM }),
  ]);
  return { surat: surat.map(ringkas), jumlah, halaman: s.halaman, perHalaman: PER_HALAMAN, belum };
}

export async function bacaSuratMasuk(id: string): Promise<SuratMasukRinci> {
  const s = await db.suratMasuk.findUnique({ where: { id }, include: { file: { orderBy: { versi: "desc" } }, pencatat: { include: { dosen: true } } } });
  if (!s) throw tidakDitemukan("Surat masuk");
  return {
    ...ringkas(s), tindakLanjut: s.tindakLanjut, selesaiPada: s.selesaiPada?.toISOString() ?? null,
    pencatat: namaLengkap(s.pencatat.name, s.pencatat.dosen), dicatatPada: s.createdAt.toISOString(),
    file: s.file.map((f) => ({ id: f.id, versi: f.versi, namaAsli: f.namaAsli, mime: f.mime, ukuran: f.ukuran, waktu: f.createdAt.toISOString() })),
  };
}

const salahFile = (pesan: string) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { file: pesan });
const TIPE_SCAN = new Set(["application/pdf", "image/jpeg", "image/png"]);
async function periksaFile(file: FileSementara) {
  if (!TIPE_SCAN.has(file.mime)) throw salahFile("Surat masuk harus berupa PDF, JPG, atau PNG");
  const sama = await db.suratMasuk.findFirst({ where: { file: { some: { sha256: file.sha256 } } } });
  if (sama) throw salahFile(`File ini sudah tercatat sebagai surat dari ${sama.asal}${sama.dihapusPada ? ", ada di tempat sampah" : ""}`);
}
const dataFile = (pelakuId: string, { namaAsli, mime, ukuran, sha256 }: FileSementara, lokasi: string) => ({ namaAsli, mime, ukuran, sha256, lokasi, penguploadId: pelakuId });
const kolomSurat = (d: z.output<typeof skemaSuratMasuk>) => ({
  asal: d.asal, nomor: d.nomor, perihal: d.perihal, tanggalTerima: new Date(d.tanggalTerima), tanggalSurat: d.tanggalSurat ? new Date(d.tanggalSurat) : null,
});

export async function catatSuratMasuk(pelakuId: string, data: z.output<typeof skemaSuratMasuk>, file: FileSementara) {
  await periksaFile(file);
  const id = await simpanDenganFile(file, async (tx, lokasi) => {
    const s = await tx.suratMasuk.create({ data: { ...kolomSurat(data), pencatatId: pelakuId, file: { create: { versi: 1, ...dataFile(pelakuId, file, lokasi) } } } });
    await catatMasuk(tx, pelakuId, "dicatat", s);
    return s.id;
  }, "surat-masuk");
  return bacaSuratMasuk(id);
}

async function kunci(tx: Transaksi, id: string, diSampah = false) {
  await tx.$queryRaw`SELECT id FROM SuratMasuk WHERE id = ${id} FOR UPDATE`;
  const s = await tx.suratMasuk.findUnique({ where: { id } });
  if (!s || (s.dihapusPada !== null) !== diSampah) throw tidakDitemukan("Surat masuk");
  return s;
}

export async function ubahSuratMasuk(pelakuId: string, id: string, data: z.output<typeof skemaSuratMasuk>) {
  await db.$transaction(async (tx) => {
    const lama = await kunci(tx, id);
    const baru = kolomSurat(data);
    const kolom = (Object.keys(baru) as (keyof typeof baru)[]).filter((k) => lama[k]?.valueOf() !== baru[k]?.valueOf());
    if (!kolom.length) return;
    await tx.suratMasuk.update({ where: { id }, data: baru });
    await catatMasuk(tx, pelakuId, "diubah", { id, asal: data.asal }, kolom);
  });
  return bacaSuratMasuk(id);
}

export async function gantiFileMasuk(pelakuId: string, id: string, file: FileSementara) {
  await periksaFile(file);
  await simpanDenganFile(file, async (tx, lokasi) => {
    const s = await kunci(tx, id);
    const { _max } = await tx.fileSuratMasuk.aggregate({ where: { suratMasukId: id }, _max: { versi: true } });
    await tx.fileSuratMasuk.create({ data: { suratMasukId: id, versi: (_max.versi ?? 0) + 1, ...dataFile(pelakuId, file, lokasi) } });
    await catatMasuk(tx, pelakuId, "file_diganti", s);
  }, "surat-masuk");
  return bacaSuratMasuk(id);
}

export async function tindakLanjuti(pelakuId: string, id: string, { tindakLanjut, selesai }: z.output<typeof skemaTindakLanjut>) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, id);
    const berubah = selesai !== (s.selesaiPada !== null);
    if (!berubah && tindakLanjut === s.tindakLanjut) return;
    await tx.suratMasuk.update({ where: { id }, data: { tindakLanjut, ...(berubah && { selesaiPada: selesai ? new Date() : null }) } });
    await catatMasuk(tx, pelakuId, !berubah ? "ditindaklanjuti" : selesai ? "diselesaikan" : "dibuka_lagi", s);
  });
  return bacaSuratMasuk(id);
}

export async function pindahSampah(pelakuId: string, id: string, buang: boolean) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, id, !buang);
    await tx.suratMasuk.update({ where: { id }, data: buang ? { dihapusPada: new Date(), dihapusOlehId: pelakuId } : { dihapusPada: null, dihapusOlehId: null } });
    await catatMasuk(tx, pelakuId, buang ? "dibuang" : "dipulihkan", s);
  });
}

export async function bukaFileMasuk(pelakuId: string, fileId: string) {
  const f = await db.fileSuratMasuk.findUnique({ where: { id: fileId }, include: { suratMasuk: true } });
  if (!f) throw tidakDitemukan("File");
  await catatMasuk(db, pelakuId, "dibuka", f.suratMasuk);
  return { lokasi: f.lokasi, namaAsli: f.namaAsli, mime: f.mime };
}
