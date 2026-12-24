import type { DataJenisSurat, DefinisiIsian, JenisSuratRinci, ModulArsipSurat, skemaArsipSurat, skemaDefinisiIsian } from "@pkim/shared";
import { berisiOrang, KODE_ORANG, KODE_OTOMATIS, MODUL_ARSIP_SURAT } from "@pkim/shared";
import { MimeType, TemplateHandler } from "easy-template-x";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";
import QRCode from "qrcode";
import type { z } from "zod";
import { db } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { bisaKePdf, kePdf } from "./konversi.ts";
import type { FileSementara } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { simpanDenganFile } from "./simpan-file.ts";

const UKURAN_TEMPLATE_MAKS = 5 * 1024 * 1024;
const JUMLAH_ISIAN_MAKS = 40;
const POLA_KODE = /^[a-z][a-z0-9_]{0,49}$/;
const tolak = (pesan: string) => new GalatAplikasi(422, "TEMPLATE_DITOLAK", `${pesan}.`, { file: pesan });
const pengisi = () => new TemplateHandler({ preferParagraphLoops: true });

/** Pustaka template membiarkan kurung kurawal yang lupa ditutup, jadi diperiksa di sini per paragraf. */
function periksaKurung(xml: string) {
  for (const paragraf of xml.split("</w:p>")) {
    const teks = [...paragraf.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    const sisa = teks.replace(/\{[^{}]*\}/g, "").match(/.{0,20}[{}].{0,20}/);
    if (sisa) throw tolak(`Ada kurung kurawal yang tidak berpasangan di dekat "${sisa[0].trim()}"`);
  }
}

/** Template tidak boleh mengambil apa pun dari luar saat dibuka LibreOffice. */
async function periksaIsi(docx: Buffer) {
  const zip = await JSZip.loadAsync(docx);
  for (const [nama, entri] of Object.entries(zip.files)) {
    if (nama.endsWith(".rels")) {
      for (const [kaitan] of (await entri.async("text")).matchAll(/<(?:\w+:)?Relationship\b[^>]*>/g))
        if (/TargetMode\s*=\s*["']External["']/i.test(kaitan) && !/Type\s*=\s*["'][^"']*\/hyperlink["']/i.test(kaitan))
          throw tolak("Template mengambil gambar atau isi dari luar file. Sisipkan gambarnya langsung di Word, bukan sebagai link");
    } else if (/^word\/[^/]+\.xml$/.test(nama)) {
      const isi = await entri.async("text");
      const perintah = [...isi.matchAll(/<w:instrText\b[^>]*>([^<]*)|w:instr="([^"]*)"/g)].map((m) => m[1] ?? ` ${m[2]} `).join("");
      if (/\b(INCLUDEPICTURE|INCLUDETEXT|DDE|DDEAUTO|LINK)\b/i.test(perintah))
        throw tolak("Template memuat isi yang terhubung ke file lain. Putuskan hubungannya di Word, lalu simpan lagi");
      periksaKurung(isi);
    }
  }
}

/** Membaca semua kode, termasuk yang ada di kop dan kaki halaman. */
export async function bacaKode(docx: Buffer) {
  await periksaIsi(docx);
  const tag = await pengisi().parseTags(docx).catch((e: unknown) => {
    console.error("Template tidak terbaca:", (e as Error).message);
    throw tolak("Ada kode yang kurung kurawalnya tidak lengkap. Periksa lagi setiap { dan } di template");
  });
  const isian = new Map<string, boolean>(); // kode → berulang per orang
  const otomatis = new Set<string>();
  let daftar: string | null = null;
  for (const t of tag) {
    if (t.disposition === "Close") {
      if (daftar === null) throw tolak(`Kode ${t.rawText} menutup daftar yang belum dibuka`);
      daftar = null;
      continue;
    }
    if (!POLA_KODE.test(t.name)) throw tolak(`Kode ${t.rawText.slice(0, 60)} tidak bisa dipakai. Pakai huruf kecil, angka, dan garis bawah, misalnya {tempat_penelitian}`);
    const pembuka = t.disposition === "Open";
    if (pembuka && daftar !== null) throw tolak(`Daftar {#${t.name}} tidak bisa berada di dalam daftar {#${daftar}}`);
    if (pembuka && t.name in KODE_OTOMATIS) throw tolak(`Kode {#${t.name}} sudah dipakai sistem. Beri nama lain untuk daftar ini`);
    if (!pembuka && daftar !== null && t.name in KODE_ORANG) continue;
    if (t.name in KODE_OTOMATIS) {
      otomatis.add(t.name);
      continue;
    }
    if (isian.has(t.name) && isian.get(t.name) !== pembuka) throw tolak(`Kode {${t.name}} dipakai sebagai daftar dan sebagai teks biasa. Pakai dua nama yang berbeda`);
    isian.set(t.name, pembuka);
    if (pembuka) daftar = t.name;
  }
  if (daftar !== null) throw tolak(`Daftar {#${daftar}} belum ditutup dengan {/${daftar}}`);
  if (isian.size > JUMLAH_ISIAN_MAKS) throw tolak(`Paling banyak ${JUMLAH_ISIAN_MAKS} isian dalam satu surat`);
  return { isian: [...isian].map(([kode, berulang]) => ({ kode, berulang })), otomatis: [...otomatis] };
}

const label = (kode: string) => (kode.charAt(0).toUpperCase() + kode.slice(1)).replaceAll("_", " ");
/** Isian yang sudah pernah diatur dipertahankan; kode baru mendapat tebakan yang bisa diubah kaprodi. */
const gabung = (kode: { kode: string; berulang: boolean }[], lama: DefinisiIsian[]): DefinisiIsian[] =>
  kode.map((k) => {
    const ada = lama.find((l) => l.kode === k.kode);
    if (ada && (!k.berulang || berisiOrang(ada.tipe))) return { ...ada, berulang: k.berulang };
    const tipe = k.berulang ? (k.kode.includes("mahasiswa") ? "MAHASISWA" : "DOSEN") : k.kode.startsWith("tanggal") ? "TANGGAL" : "TEKS";
    return { ...k, label: label(k.kode), tipe, wajib: true, petunjuk: null, pilihan: [] };
  });

export type IsiCetakan = Record<string, string | Record<string, string>[]>;
export async function isiTemplate(docx: Buffer, isi: IsiCetakan, isiQr: string) {
  const gambar = await QRCode.toBuffer(isiQr, { type: "png", errorCorrectionLevel: "M", margin: 1, width: 480 });
  const qr = { _type: "image", source: gambar, format: MimeType.Png, width: 92, height: 92, altText: "Kode QR untuk mengecek keaslian surat" };
  // Tab sebelum pindah baris menahan baris itu supaya tidak ditarik melebar di paragraf rata kiri-kanan
  const teks = Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, typeof v === "string" ? v.replaceAll("\n", "\t\n") : v]));
  return pengisi().process(await lengkapiAwalan(docx), { ...teks, qr });
}

/** Gambar QR memakai awalan XML `wp`. Word selalu menyertakannya, aplikasi lain belum tentu, dan tanpa itu filenya rusak. */
async function lengkapiAwalan(docx: Buffer) {
  const zip = await JSZip.loadAsync(docx);
  for (const nama of Object.keys(zip.files).filter((n) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n))) {
    const isi = await zip.file(nama)!.async("text");
    if (/\sxmlns:wp=/.test(isi)) continue;
    zip.file(nama, isi.replace(/<w:(document|hdr|ftr)\b/, '$& xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"'));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

/** Dicoba cetak saat di-upload, supaya template yang bermasalah ketahuan kaprodi, bukan saat ada surat yang menunggu. */
async function cobaCetak(docx: Buffer, kode: Awaited<ReturnType<typeof bacaKode>>) {
  const orang = Object.fromEntries(Object.keys(KODE_ORANG).map((k) => [k, "Contoh"]));
  const isi: IsiCetakan = Object.fromEntries([
    ...kode.otomatis.map((k) => [k, "Contoh"]), ...kode.isian.map((i) => [i.kode, i.berulang ? [orang, orang] : "Contoh"]),
  ]);
  try {
    const jadi = await isiTemplate(docx, isi, "CONTOH");
    if (bisaKePdf()) await kePdf(jadi);
  } catch (e) {
    if (e instanceof GalatAplikasi) throw e;
    console.error("Template gagal dicoba:", (e as Error).message);
    throw tolak("Template tidak bisa diubah menjadi PDF. Buka dan simpan lagi di Word sebagai .docx, lalu coba upload lagi");
  }
}

// Jenis surat

const relasi = {
  template: { orderBy: { nomor: "desc" }, take: 1 }, arsip: true, _count: { select: { surat: true } },
} satisfies Prisma.JenisSuratInclude;
/** Kolom Json hanya ditulis dari sini, jadi bentuknya selalu DefinisiIsian[]. */
export const definisi = (t: { isian: Prisma.JsonValue }) => t.isian as unknown as DefinisiIsian[];
const rinci = ({ template: [t], arsip, _count, ...j }: Prisma.JenisSuratGetPayload<{ include: typeof relasi }>): JenisSuratRinci => ({
  ...j,
  template: t ? { nomor: t.nomor, namaAsli: t.namaAsli, waktu: t.createdAt.toISOString() } : null,
  isian: t ? definisi(t) : [],
  arsip: arsip.map((a) => a.jenisDokumenId),
  otomatis: t ? (t.otomatis as string[]) : [],
  jumlahSurat: _count.surat,
});

export const daftarJenisSurat = async () => (await db.jenisSurat.findMany({ include: relasi, orderBy: [{ aktif: "desc" }, { nama: "asc" }] })).map(rinci);
export async function bacaJenisSurat(id: string) {
  const j = await db.jenisSurat.findUnique({ where: { id }, include: relasi });
  if (!j) throw tidakDitemukan("Jenis surat");
  return rinci(j);
}

export async function simpanJenisSurat(pelakuId: string, id: string | null, data: DataJenisSurat) {
  const baris = await db.$transaction(async (tx) => {
    if (!id) {
      const j = await tx.jenisSurat.create({ data });
      await catat(tx, { pelakuId, aksi: "jenis_surat.dibuat", objek: "jenis_surat", objekId: j.id, rincian: { nama: j.nama } });
      return j;
    }
    const lama = await tx.jenisSurat.findUnique({ where: { id } });
    if (!lama) throw tidakDitemukan("Jenis surat");
    const kolom = (Object.keys(data) as (keyof DataJenisSurat)[]).filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return lama;
    await catat(tx, { pelakuId, aksi: "jenis_surat.diubah", objek: "jenis_surat", objekId: id, rincian: { nama: data.nama, kolom } });
    return tx.jenisSurat.update({ where: { id }, data });
  });
  return bacaJenisSurat(baris.id);
}

const kunci = (tx: Prisma.TransactionClient, id: string) => tx.$queryRaw`SELECT id FROM JenisSurat WHERE id = ${id} FOR UPDATE`;

export async function gantiTemplate(pelakuId: string, id: string, file: FileSementara) {
  if (!file.namaAsli.toLowerCase().endsWith(".docx")) throw tolak("Template harus berupa file Word (.docx)");
  if (file.ukuran > UKURAN_TEMPLATE_MAKS) throw tolak("Ukuran template paling besar 5 MB");
  const docx = await readFile(file.jalur);
  const kode = await bacaKode(docx);
  await cobaCetak(docx, kode);
  await simpanDenganFile(file, async (tx, lokasi) => {
    await kunci(tx, id);
    const j = await tx.jenisSurat.findUnique({ where: { id }, include: relasi });
    if (!j) throw tidakDitemukan("Jenis surat");
    const lama = j.template[0];
    await tx.templateSurat.create({
      data: {
        jenisId: id, nomor: (lama?.nomor ?? 0) + 1, namaAsli: file.namaAsli, lokasi, sha256: file.sha256, penguploadId: pelakuId,
        isian: gabung(kode.isian, lama ? definisi(lama) : []) as unknown as Prisma.InputJsonValue, otomatis: kode.otomatis,
      },
    });
    await catat(tx, { pelakuId, aksi: "jenis_surat.template", objek: "jenis_surat", objekId: id, rincian: { nama: j.nama } });
  }, "template");
  return bacaJenisSurat(id);
}

/** Label, tipe, dan pilihan bisa diatur; daftar kodenya sendiri mengikuti template. */
export async function aturIsian(pelakuId: string, id: string, { isian }: z.output<typeof skemaDefinisiIsian>) {
  await db.$transaction(async (tx) => {
    await kunci(tx, id);
    const t = await tx.templateSurat.findFirst({ where: { jenisId: id }, orderBy: { nomor: "desc" }, include: { jenis: true } });
    if (!t) throw tidakDitemukan("Template");
    const lama = definisi(t);
    if (lama.length !== isian.length || lama.some((l) => !isian.some((i) => i.kode === l.kode)))
      throw new GalatAplikasi(409, "TEMPLATE_BERUBAH", "Template baru saja diganti. Muat ulang halaman ini.");
    const baru = isian.map((i, n) => {
      const { berulang } = lama.find((l) => l.kode === i.kode)!;
      if (berulang && !berisiOrang(i.tipe)) {
        const pesan = "Kode ini diulang di template, jadi tipenya harus beberapa dosen atau mahasiswa";
        throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", { [`isian.${n}.tipe`]: pesan });
      }
      return { ...i, berulang };
    });
    await tx.templateSurat.update({ where: { id: t.id }, data: { isian: baru as unknown as Prisma.InputJsonValue } });
    await catat(tx, { pelakuId, aksi: "jenis_surat.isian", objek: "jenis_surat", objekId: id, rincian: { nama: t.jenis.nama } });
  });
  return bacaJenisSurat(id);
}

export async function fileTemplate(id: string) {
  const t = await db.templateSurat.findFirst({ where: { jenisId: id }, orderBy: { nomor: "desc" } });
  if (!t) throw tidakDitemukan("Template");
  return { lokasi: t.lokasi, namaAsli: t.namaAsli, mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
}

/** Ke mana surat jenis ini disimpan setelah terbit. Surat yang sudah terbit tidak ikut berpindah. */
export async function aturArsip(pelakuId: string, id: string, { arsip }: z.output<typeof skemaArsipSurat>) {
  await db.$transaction(async (tx) => {
    await kunci(tx, id);
    const j = await tx.jenisSurat.findUnique({ where: { id }, include: { arsip: true } });
    if (!j) throw tidakDitemukan("Jenis surat");
    const tujuan = await tx.jenisDokumen.findMany({ where: { id: { in: arsip }, aktif: true, modul: { in: [...MODUL_ARSIP_SURAT] } } });
    if (tujuan.length !== arsip.length) throw tidakDitemukan("Jenis dokumen");
    if (new Set(tujuan.map((t) => t.modul as ModulArsipSurat)).size !== tujuan.length)
      throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Pilih paling banyak satu jenis dokumen di tiap bagian.");
    if (j.arsip.map((a) => a.jenisDokumenId).sort().join() === [...arsip].sort().join()) return;
    await tx.arsipSurat.deleteMany({ where: { jenisSuratId: id } });
    await tx.arsipSurat.createMany({ data: arsip.map((jenisDokumenId) => ({ jenisSuratId: id, jenisDokumenId })) });
    await catat(tx, { pelakuId, aksi: "jenis_surat.arsip", objek: "jenis_surat", objekId: id, rincian: { nama: j.nama } });
  });
  return bacaJenisSurat(id);
}
