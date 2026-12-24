import type { BukuNomor, DataPengaturanNomor, FormatNomor, NomorRingkas, PengaturanNomor, skemaCariNomor, skemaCatatNomor, skemaNomorTerakhir, skemaUbahNomor, UlangNomor } from "@pkim/shared";
import { susunNomor } from "@pkim/shared";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { kataCari } from "./cari.ts";
import { buatExcel } from "./excel.ts";
import { catat } from "./riwayat.ts";

/** Tanggal di Indonesia Barat. WIB selalu UTC+7, jadi tidak bergantung pada zona waktu server. */
export function tanggalWib(d = new Date()) {
  const w = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return { tahun: w.getUTCFullYear(), bulan: w.getUTCMonth() + 1, iso: w.toISOString().slice(0, 10) };
}
type TanggalWib = ReturnType<typeof tanggalWib>;

interface Aturan extends FormatNomor { ulang: UlangNomor; perJenis: boolean; diaturPada: Date | null }

/**
 * Mengunci baris pengaturan sampai transaksi selesai. Semua pengambilan nomor dan perubahan format
 * jadi berurutan. Penghitung setelahnya juga dibaca dengan kunci, karena pembacaan biasa di dalam
 * transaksi bisa mendapat angka lama.
 */
async function kunciAturan(tx: Transaksi): Promise<Aturan> {
  const [a] = await tx.$queryRaw<Aturan[]>`
    SELECT format, kodeProdi, ulang, perJenis, digit, diaturPada FROM PengaturanNomor WHERE id = 1 FOR UPDATE`;
  return { ...a!, perJenis: Boolean(a!.perJenis) };
}

const kunciUrutan = (a: Aturan, kodeJenis: string, t: TanggalWib) =>
  (a.ulang === "TIDAK" ? "semua" : a.ulang === "TAHUN" ? String(t.tahun) : t.iso.slice(0, 7)) + (a.perJenis ? `|${kodeJenis}` : "");

/** Nomor tertinggi di buku nomor pada periode ini, apa pun pengaturan yang dipakai saat nomor itu dibuat. */
async function tertinggi(tx: Transaksi, a: Aturan, kodeJenis: string, t: TanggalWib) {
  const [awal, akhir] =
    a.ulang === "TIDAK" ? ["1000-01-01", "9999-12-31"]
    : a.ulang === "TAHUN" ? [`${t.tahun}-01-01`, `${t.tahun}-12-31`]
    : [`${t.iso.slice(0, 7)}-01`, new Date(Date.UTC(t.tahun, t.bulan, 0)).toISOString().slice(0, 10)];
  const [baris] = await tx.$queryRaw<{ maks: number | null }[]>`
    SELECT MAX(urut) AS maks FROM NomorSurat
    WHERE tanggal BETWEEN ${awal} AND ${akhir} AND (${a.perJenis ? 0 : 1} = 1 OR kodeJenis = ${kodeJenis}) LOCK IN SHARE MODE`;
  return Number(baris?.maks ?? 0);
}

/**
 * Yang lebih besar antara penghitung dan buku nomor. Penghitung bisa lebih besar bila disambung dari
 * buku manual, dan bisa tertinggal bila pengaturannya sempat diubah lalu dikembalikan.
 */
async function terakhir(tx: Transaksi, a: Aturan, kodeJenis: string, t: TanggalWib) {
  const [baris] = await tx.$queryRaw<{ terakhir: number }[]>`
    SELECT terakhir FROM UrutanNomor WHERE kunci = ${kunciUrutan(a, kodeJenis, t)} FOR UPDATE`;
  return Math.max(Number(baris?.terakhir ?? 0), await tertinggi(tx, a, kodeJenis, t));
}

/** Satu perintah SQL, karena upsert Prisma membaca dulu dan bisa mendapat keadaan lama. */
const simpanTerakhir = (tx: Transaksi, kunci: string, terakhir: number) => tx.$executeRaw`
  INSERT INTO UrutanNomor (kunci, terakhir) VALUES (${kunci}, ${terakhir}) ON DUPLICATE KEY UPDATE terakhir = VALUES(terakhir)`;

interface IsiNomor { suratId: string | null; kodeJenis: string; perihal: string; tujuan?: string | null }
/** Dipanggil di dalam transaksi persetujuan atau pencatatan. Bila transaksinya batal, nomornya juga tidak terpakai. */
export async function ambilNomor(tx: Transaksi, isi: IsiNomor, waktu = new Date()) {
  const a = await kunciAturan(tx);
  if (!a.diaturPada)
    throw new GalatAplikasi(409, "NOMOR_BELUM_DIATUR", "Format nomor surat belum diatur. Simpan dulu di Pengaturan, bagian Nomor surat.");
  const t = tanggalWib(waktu);
  const urutan = kunciUrutan(a, isi.kodeJenis, t);
  const urut = (await terakhir(tx, a, isi.kodeJenis, t)) + 1;
  const nomor = susunNomor(a, { urut, jenis: isi.kodeJenis, ...t });
  const [kembar] = await tx.$queryRaw<unknown[]>`SELECT id FROM NomorSurat WHERE nomor = ${nomor} LOCK IN SHARE MODE`;
  if (kembar)
    throw new GalatAplikasi(409, "NOMOR_SUDAH_ADA", `Nomor ${nomor} sudah pernah dipakai. Periksa nomor terakhir di Pengaturan, bagian Nomor surat.`);
  await simpanTerakhir(tx, urutan, urut);
  const { id } = await tx.nomorSurat.create({
    data: {
      urutan, urut, nomor, kodeJenis: isi.kodeJenis, tanggal: new Date(t.iso), perihal: isi.perihal.slice(0, 300), tujuan: isi.tujuan?.slice(0, 250) || null,
      suratId: isi.suratId,
    },
  });
  return { id, nomor, tanggal: t.iso };
}

export async function bacaPengaturanNomor(): Promise<PengaturanNomor> {
  return db.$transaction(async (tx) => {
    const { diaturPada, ...a } = await kunciAturan(tx);
    const jenis = await tx.jenisSurat.findMany({ where: { jalur: "PRODI", aktif: true }, orderBy: { nama: "asc" } });
    const t = tanggalWib();
    const baris = async (jenisId: string | null, nama: string, kode: string) => {
      const n = await terakhir(tx, { ...a, diaturPada }, kode, t);
      return { jenisId, nama, terakhir: n, berikutnya: susunNomor(a, { urut: n + 1, jenis: kode, ...t }) };
    };
    const urutan: PengaturanNomor["urutan"] = [];
    if (a.perJenis) for (const j of jenis) urutan.push(await baris(j.id, j.nama, j.kode));
    else urutan.push(await baris(null, "Semua surat", jenis[0]?.kode ?? "ST"));
    return { ...a, sudahDiatur: diaturPada !== null, urutan };
  });
}

export async function aturFormatNomor(pelakuId: string, data: DataPengaturanNomor) {
  await db.$transaction(async (tx) => {
    const lama = await kunciAturan(tx);
    const kolom = (Object.keys(data) as (keyof DataPengaturanNomor)[]).filter((k) => lama[k] !== data[k]);
    if (!kolom.length && lama.diaturPada) return;
    await tx.pengaturanNomor.update({ where: { id: 1 }, data: { ...data, diaturPada: new Date() } });
    await catat(tx, { pelakuId, aksi: "nomor_surat.diatur", objek: "nomor_surat", objekId: "format", rincian: { kolom } });
  });
  return bacaPengaturanNomor();
}

/** Menyambung urutan dari buku manual. Tidak bisa mundur melewati nomor yang sudah tercatat di sini. */
export async function aturNomorTerakhir(pelakuId: string, isi: z.output<typeof skemaNomorTerakhir>) {
  await db.$transaction(async (tx) => {
    const a = await kunciAturan(tx);
    if (a.perJenis !== (isi.jenisId !== null))
      throw new GalatAplikasi(409, "PENGATURAN_BERUBAH", "Pengaturan nomor baru saja berubah. Muat ulang halaman ini.");
    const jenis = isi.jenisId ? await tx.jenisSurat.findUnique({ where: { id: isi.jenisId } }) : null;
    if (isi.jenisId && !jenis) throw tidakDitemukan("Jenis surat");
    const t = tanggalWib();
    const kunci = kunciUrutan(a, jenis?.kode ?? "", t);
    const maks = await tertinggi(tx, a, jenis?.kode ?? "", t);
    if (isi.terakhir < maks) {
      const pesan = `Nomor ${maks} sudah dipakai, jadi tidak bisa kurang dari itu`;
      throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { terakhir: pesan });
    }
    await simpanTerakhir(tx, kunci, isi.terakhir);
    await catat(tx, { pelakuId, aksi: "nomor_surat.disambung", objek: "nomor_surat", objekId: kunci, rincian: { nama: jenis?.nama ?? "semua surat" } });
  });
  return bacaPengaturanNomor();
}

// Buku nomor

const PER_HALAMAN = 50;
const catatBuku = (tx: Transaksi, pelakuId: string, aksi: string, id: string, nama: string, kolom?: string[]) =>
  catat(tx, { pelakuId, aksi: `buku_nomor.${aksi}`, objek: "buku_nomor", objekId: id, rincian: { nama, ...(kolom && { kolom }) } });

const nomorRingkas = (n: Prisma.NomorSuratGetPayload<object>): NomorRingkas => ({
  id: n.id, nomor: n.nomor, urut: n.urut, kode: n.kodeJenis, tanggal: n.tanggal.toISOString().slice(0, 10), perihal: n.perihal, tujuan: n.tujuan, suratId: n.suratId,
  batal: n.batalPada && { waktu: n.batalPada.toISOString(), alasan: n.alasanBatal },
});

type Saringan = z.output<typeof skemaCariNomor>;
const saringNomor = (s: Saringan): Prisma.NomorSuratWhereInput => ({
  AND: kataCari(s.cari).map((k) => ({ OR: [{ nomor: { contains: k } }, { perihal: { contains: k } }, { tujuan: { contains: k } }] })),
  ...(s.tahun && { tanggal: { gte: new Date(Date.UTC(s.tahun, 0, 1)), lte: new Date(Date.UTC(s.tahun, 11, 31)) } }),
  ...(s.kode && { kodeJenis: s.kode }),
  ...(s.status && { batalPada: s.status === "BATAL" ? { not: null } : null }),
});
const TERBARU = [{ tanggal: "desc" }, { urut: "desc" }, { id: "asc" }] satisfies Prisma.NomorSuratOrderByWithRelationInput[];

export async function bukuNomor(s: Saringan): Promise<BukuNomor> {
  const where = saringNomor(s);
  const [jumlah, baris, tahun, kode] = await Promise.all([
    db.nomorSurat.count({ where }),
    db.nomorSurat.findMany({ where, orderBy: TERBARU, take: PER_HALAMAN, skip: (s.halaman - 1) * PER_HALAMAN }),
    db.$queryRaw<{ tahun: number | bigint }[]>`SELECT DISTINCT YEAR(tanggal) AS tahun FROM NomorSurat ORDER BY tahun DESC`,
    db.nomorSurat.findMany({ distinct: ["kodeJenis"], select: { kodeJenis: true }, orderBy: { kodeJenis: "asc" } }),
  ]);
  return {
    baris: baris.map(nomorRingkas), jumlah, halaman: s.halaman, perHalaman: PER_HALAMAN,
    tahun: tahun.map((t) => Number(t.tahun)), kode: kode.map((k) => k.kodeJenis),
  };
}

/** Semua baris yang cocok dengan saringan, dari yang terlama seperti di buku. */
export async function eksporBuku(pelakuId: string, s: Saringan) {
  const baris = await db.nomorSurat.findMany({ where: saringNomor(s), orderBy: [{ tanggal: "asc" }, { urut: "asc" }, { id: "asc" }] });
  const isi = await buatExcel("Buku nomor surat", [
    ["No. urut", 9], ["Nomor surat", 30], ["Tanggal", 14], ["Kode", 9], ["Perihal", 55], ["Tujuan", 40], ["Asal catatan", 16], ["Status", 11], ["Alasan batal", 40],
  ], baris.map((n) => [
    n.urut, n.nomor, n.tanggal, n.kodeJenis, n.perihal, n.tujuan, n.suratId ? "Portal" : "Luar portal", n.batalPada ? "Batal" : "Berlaku", n.alasanBatal,
  ]));
  const nama = ["Buku nomor surat", s.tahun, s.kode].filter(Boolean).join(" ");
  await catatBuku(db, pelakuId, "diekspor", "ekspor", nama);
  return { isi, nama: `${nama}.xlsx` };
}

const salahIsi = (isian: string, pesan: string) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { [isian]: pesan });

export async function catatNomor(pelakuId: string, data: z.output<typeof skemaCatatNomor>): Promise<NomorRingkas> {
  const id = await db.$transaction(async (tx) => {
    const baru = data.cara === "BERIKUTNYA"
      ? await ambilNomor(tx, { suratId: null, kodeJenis: data.kode, perihal: data.perihal, tujuan: data.tujuan })
      : await salinNomor(tx, data);
    await catatBuku(tx, pelakuId, "dicatat", baru.id, baru.nomor);
    return baru.id;
  }, { maxWait: 15_000, timeout: 15_000 });
  return nomorRingkas(await db.nomorSurat.findUniqueOrThrow({ where: { id } }));
}

/** Menyalin nomor dari buku lama. Tidak pernah memajukan urutan, supaya salah ketik tidak melompati nomor. */
async function salinNomor(tx: Transaksi, data: Extract<z.output<typeof skemaCatatNomor>, { cara: "SUDAH_ADA" }>) {
  const a = await kunciAturan(tx);
  const [kembar] = await tx.$queryRaw<unknown[]>`SELECT id FROM NomorSurat WHERE nomor = ${data.nomor} LOCK IN SHARE MODE`;
  if (kembar) throw salahIsi("nomor", "Nomor ini sudah ada di buku");
  const tanggal = new Date(data.tanggal);
  const t: TanggalWib = { tahun: tanggal.getUTCFullYear(), bulan: tanggal.getUTCMonth() + 1, iso: data.tanggal };
  let urutan = kunciUrutan(a, data.kode, t);
  if (urutan === kunciUrutan(a, data.kode, tanggalWib())) {
    const batas = await terakhir(tx, a, data.kode, t);
    if (data.urut > batas)
      throw salahIsi("urut", batas
        ? `Nomor urut terakhir baru ${batas}. Naikkan dulu di Pengaturan, bagian Nomor surat, supaya nomor berikutnya tidak bentrok`
        : "Nomor terakhir belum diisi. Isi dulu di Pengaturan, bagian Nomor surat, supaya nomor berikutnya tidak bentrok");
    const [ada] = await tx.$queryRaw<{ nomor: string }[]>`
      SELECT nomor FROM NomorSurat WHERE urutan = ${urutan} AND urut = ${data.urut} LOCK IN SHARE MODE`;
    if (ada) throw salahIsi("urut", `Nomor urut ${data.urut} sudah dipakai ${ada.nomor}`);
  } else {
    // Aturan buku lama belum tentu sama dengan sekarang, jadi yang dijaga hanya nomor lengkapnya
    urutan = `lama|${randomUUID()}`;
  }
  return tx.nomorSurat.create({
    data: { urutan, urut: data.urut, nomor: data.nomor, kodeJenis: data.kode, tanggal, perihal: data.perihal, tujuan: data.tujuan },
  });
}

/** Nomor dari portal mengikuti suratnya, jadi yang bisa diubah di sini hanya yang dicatat manual. */
async function kunciNomorManual(tx: Transaksi, id: string) {
  await tx.$queryRaw`SELECT id FROM NomorSurat WHERE id = ${id} FOR UPDATE`;
  const n = await tx.nomorSurat.findUnique({ where: { id } });
  if (!n) throw tidakDitemukan("Nomor surat");
  if (n.suratId) throw new GalatAplikasi(409, "DARI_PORTAL", "Nomor ini milik surat di portal. Buka suratnya untuk mengubah atau membatalkan.");
  if (n.batalPada) throw new GalatAplikasi(409, "SUDAH_BATAL", "Nomor ini sudah dibatalkan.");
  return n;
}

export async function ubahNomor(pelakuId: string, id: string, data: z.output<typeof skemaUbahNomor>) {
  return db.$transaction(async (tx) => {
    const lama = await kunciNomorManual(tx, id);
    const kolom = (["perihal", "tujuan"] as const).filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return nomorRingkas(lama);
    await catatBuku(tx, pelakuId, "diubah", id, lama.nomor, kolom);
    return nomorRingkas(await tx.nomorSurat.update({ where: { id }, data }));
  });
}

export async function batalkanNomor(pelakuId: string, id: string, alasan: string) {
  return db.$transaction(async (tx) => {
    const lama = await kunciNomorManual(tx, id);
    await catatBuku(tx, pelakuId, "dibatalkan", id, lama.nomor);
    return nomorRingkas(await tx.nomorSurat.update({ where: { id }, data: { batalPada: new Date(), alasanBatal: alasan } }));
  });
}
