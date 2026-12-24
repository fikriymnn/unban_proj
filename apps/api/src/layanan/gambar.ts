import type { GambarRinci, Tulisan } from "@pkim/shared";
import { gambarDi } from "@pkim/shared";
import sharp from "sharp";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { gambarTerlihat } from "./akses-website.ts";
import { type FileSementara, hapusTetap, simpanBuffer } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";

// VPS dipakai bersama: satu foto pada satu waktu, satu inti, tanpa menyimpan sisa olahan di memori
sharp.concurrency(1);
sharp.cache(false);
const LEBAR = 1800;
const LEBAR_KECIL = 800;
const PIKSEL_MAKS = 64_000_000; // foto ponsel 50 MP masih masuk
const ANTREAN_MAKS = 10;

const tolak = (status: number, pesan: string) => new GalatAplikasi(status, "FOTO_DITOLAK", `${pesan}.`, { file: pesan });

/** Hasilnya selalu ditulis ulang sebagai WebP tanpa metadata, jadi lokasi dan data kamera tidak ikut. */
async function olah(jalur: string) {
  try {
    const asal = () => sharp(jalur, { limitInputPixels: PIKSEL_MAKS }).autoOrient();
    const besar = await asal().resize({ width: LEBAR, height: LEBAR, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const kecil = await sharp(besar.data).resize({ width: LEBAR_KECIL, height: LEBAR_KECIL, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    const pratinjau = await sharp(besar.data).resize({ width: 1200, height: 630, fit: "cover", position: "attention" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
    return { besar: besar.data, kecil, pratinjau, lebar: besar.info.width, tinggi: besar.info.height };
  } catch (e) {
    if (/pixel limit/i.test(String(e))) throw tolak(422, "Ukuran foto ini terlalu besar. Kecilkan dulu, paling besar 64 megapiksel");
    throw tolak(415, "Foto ini rusak atau tidak bisa dibaca");
  }
}

let antrean: Promise<unknown> = Promise.resolve();
let menunggu = 0;
async function bergiliran<T>(kerja: () => Promise<T>) {
  if (menunggu >= ANTREAN_MAKS) throw new GalatAplikasi(503, "SEDANG_SIBUK", "Server sedang mengolah banyak foto. Coba lagi sebentar lagi.");
  menunggu++;
  const giliran = antrean.then(kerja);
  antrean = giliran.catch(() => {});
  try {
    return await giliran;
  } finally {
    menunggu--;
  }
}

export async function simpanGambar(p: Pelaku, file: FileSementara): Promise<GambarRinci> {
  if (!["image/jpeg", "image/png"].includes(file.mime)) throw tolak(415, "Foto harus berupa JPG atau PNG");
  const { besar, kecil, pratinjau, lebar, tinggi } = await bergiliran(() => olah(file.jalur));
  const tersimpan: string[] = [];
  try {
    for (const isi of [besar, kecil, pratinjau]) tersimpan.push(await simpanBuffer(isi, "gambar"));
    return await db.$transaction(async (tx) => {
      const g = await tx.gambar.create({ data: { lokasi: tersimpan[0]!, lokasiKecil: tersimpan[1]!, lokasiPratinjau: tersimpan[2]!, lebar, tinggi, penguploadId: p.id } });
      await catat(tx, { pelakuId: p.id, aksi: "gambar.diupload", objek: "gambar", objekId: g.id });
      return { id: g.id, lebar, tinggi };
    });
  } catch (e) {
    await Promise.all(tersimpan.map(hapusTetap));
    throw e;
  }
}

export type UkuranGambar = "besar" | "kecil" | "pratinjau";
export async function bukaGambar(where: Prisma.GambarWhereInput, id: string, ukuran: UkuranGambar) {
  const g = await db.gambar.findFirst({ where: { AND: [{ id }, where] } });
  if (!g) throw tidakDitemukan("Foto");
  if (ukuran === "pratinjau" && g.lokasiPratinjau) return { lokasi: g.lokasiPratinjau, mime: "image/jpeg" };
  return { lokasi: ukuran === "kecil" ? g.lokasiKecil : g.lokasi, mime: "image/webp" };
}

/** Memastikan semua foto di tulisan boleh dipakai penulisnya, lalu mengisi ukuran aslinya. */
export async function lengkapiGambar(tx: Transaksi, p: Pelaku, t: Tulisan): Promise<Tulisan> {
  const ada = new Map((await tx.gambar.findMany({ where: { AND: [{ id: { in: gambarDi(t) } }, gambarTerlihat(p)] } })).map((g) => [g.id, g]));
  return {
    ...t,
    content: t.content.map((b) => {
      if (b.type !== "gambar") return b;
      const g = ada.get(b.attrs.id);
      if (!g) throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Ada foto di tulisan ini yang tidak ditemukan. Hapus foto itu, lalu upload lagi.");
      return { ...b, attrs: { ...b.attrs, lebar: g.lebar, tinggi: g.tinggi } };
    }),
  };
}

/** Menghapus baris foto yang sudah tidak dipakai di mana pun. Hasilnya file yang boleh dihapus setelah transaksinya berhasil. */
export async function buangGambarTakTerpakai(tx: Transaksi, id: string[]) {
  const sisa = await tx.gambar.findMany({ where: { id: { in: id }, halaman: { none: {} }, berita: { none: {} }, sampul: { none: {} }, profil: { none: {} } } });
  await tx.gambar.deleteMany({ where: { id: { in: sisa.map((g) => g.id) } } });
  return sisa.flatMap((g) => [g.lokasi, g.lokasiKecil, ...(g.lokasiPratinjau ? [g.lokasiPratinjau] : [])]);
}
