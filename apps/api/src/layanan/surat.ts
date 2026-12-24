import type {
  FileSuratRingkas, FormulirSurat, HasilCekSurat, NilaiIsian, PerbaikanSurat, PilihanJenisSurat, skemaAjukanSurat, skemaTerbitkanSurat, StatusSurat, SuratRingkas,
  SuratRinci,
} from "@pkim/shared";
import { berisiOrang, inisial, KODE_TUJUAN, LABEL_SEMESTER, namaLengkap, namaTahunAkademik, skemaIsianSurat } from "@pkim/shared";
import { createHash, randomInt } from "node:crypto";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { konfigurasi } from "../konfigurasi.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { buangArsip, gantiFileArsip, keteranganArsip, masukkanArsip } from "./arsip-surat.ts";
import { fileSuratTerlihat, jenisSuratDitawarkan, suratTerlihat } from "./akses-surat.ts";
import { bisaKePdf, kePdf } from "./konversi.ts";
import { ambilNomor, tanggalWib } from "./nomor-surat.ts";
import { bacaTetap, buangSementara, dariBuffer, type FileSementara, hapusTetap, salinTetap } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { semesterAktif } from "./semester.ts";
import { simpanDenganFile } from "./simpan-file.ts";
import { definisi, isiTemplate, type IsiCetakan } from "./template-surat.ts";

const fTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const tulisTanggal = (iso: string) => fTanggal.format(new Date(iso));
const TITIK = "……………………";

const orang = { select: { id: true, name: true, dosen: true, mahasiswa: true } } as const;
const lengkap = (u: { name: string; dosen: { gelarDepan: string | null; gelarBelakang: string | null } | null }) => namaLengkap(u.name, u.dosen);
const relasi = {
  jenis: { include: { template: { orderBy: { nomor: "desc" }, take: 1 } } },
  pemohon: orang,
  penyetuju: orang,
  template: true,
  nomor: true,
  file: { orderBy: { versi: "desc" } },
} satisfies Prisma.SuratInclude;
type Baris = Prisma.SuratGetPayload<{ include: typeof relasi }>;

const ringkas = (p: Pelaku, s: Pick<Baris, "id" | "pemohonId" | "status" | "berubahPada" | "catatan" | "nomorFakultas" | "nomor" | "pemohon"> & { jenis: { nama: string; jalur: SuratRingkas["jalur"] } }): SuratRingkas => ({
  id: s.id, jenis: s.jenis.nama, jalur: s.jenis.jalur, status: s.status, pemohon: lengkap(s.pemohon),
  milikSaya: s.pemohonId === p.id, nomor: s.nomor?.nomor ?? s.nomorFakultas, waktu: s.berubahPada.toISOString(), catatan: s.catatan,
});
const fileRingkas = (f: Baris["file"][number]): FileSuratRingkas => ({
  id: f.id, versi: f.versi, namaAsli: f.namaAsli, mime: f.mime, ukuran: f.ukuran, waktu: f.createdAt.toISOString(),
});

export async function daftarSurat(p: Pelaku, saring: { status?: StatusSurat[]; semua: boolean }): Promise<SuratRingkas[]> {
  const daftar = await db.surat.findMany({
    where: {
      AND: [
        suratTerlihat(p),
        // Di luar ruang admin, kaprodi hanya melihat suratnya sendiri
        saring.semua ? {} : suratTerlihat({ id: p.id, peran: [] }),
        saring.status ? { status: { in: saring.status } } : {},
      ],
    },
    include: { jenis: true, pemohon: orang, nomor: true },
    orderBy: { berubahPada: "desc" },
    take: 300,
  });
  // Alasan pengembalian dan pembatalan hanya untuk pemohon dan admin
  return daftar.map((s) => ({ ...ringkas(p, s), catatan: saring.semua || s.pemohonId === p.id ? s.catatan : null }));
}

export function pilihanJenis(p: Pelaku): Promise<PilihanJenisSurat[]> {
  return db.jenisSurat.findMany({ where: jenisSuratDitawarkan(p), select: { id: true, nama: true, keterangan: true }, orderBy: { nama: "asc" } });
}

/** Hanya penelitian dan PkM yang diikuti pemohon sendiri. */
const kegiatanPemohon = (userId: string): Prisma.KegiatanWhereInput => ({
  OR: [{ dosen: { some: { dosen: { userId } } } }, { mahasiswa: { some: { mahasiswa: { userId } } } }],
});

async function susunFormulir(jenis: Prisma.JenisSuratGetPayload<{ include: { template: true } }>, pemohonId: string): Promise<FormulirSurat> {
  const isian = definisi(jenis.template[0]!);
  const ada = (tipe: string) => isian.some((d) => d.tipe === tipe);
  const [dosen, mahasiswa, kegiatan] = await Promise.all([
    ada("DOSEN") ? db.dosen.findMany({ where: { user: { aktif: true } }, include: { user: true }, orderBy: { user: { name: "asc" } } }) : [],
    ada("MAHASISWA") ? db.mahasiswa.findMany({ where: { user: { aktif: true } }, include: { user: true }, orderBy: { user: { name: "asc" } } }) : [],
    ada("KEGIATAN") ? db.kegiatan.findMany({ where: kegiatanPemohon(pemohonId), orderBy: [{ tahunMulai: "desc" }, { judul: "asc" }] }) : [],
  ]);
  return {
    jenis: { id: jenis.id, nama: jenis.nama, keterangan: jenis.keterangan },
    isian,
    dosen: dosen.map((d) => ({ id: d.id, nama: namaLengkap(d.user.name, d), saya: d.userId === pemohonId })),
    mahasiswa: mahasiswa.map((m) => ({ id: m.id, nama: m.user.name, saya: m.userId === pemohonId })), // tanpa NIM, karena mahasiswa lain juga melihat pilihan ini
    kegiatan: kegiatan.map((k) => ({ id: k.id, judul: k.judul })),
  };
}
const denganTemplate = { template: { orderBy: { nomor: "desc" }, take: 1 } } satisfies Prisma.JenisSuratInclude;
export async function formulir(p: Pelaku, jenisId: string) {
  const jenis = await db.jenisSurat.findFirst({ where: { AND: [{ id: jenisId }, jenisSuratDitawarkan(p)] }, include: denganTemplate });
  if (!jenis) throw tidakDitemukan("Jenis surat");
  return susunFormulir(jenis, p.id);
}
/** Untuk memperbaiki surat yang dikembalikan, walaupun jenisnya kini sudah tidak ditawarkan. */
export async function formulirPerbaikan(p: Pelaku, id: string): Promise<PerbaikanSurat> {
  const s = await db.surat.findFirst({ where: { id, pemohonId: p.id, status: "DIKEMBALIKAN" }, include: { jenis: { include: denganTemplate } } });
  if (!s) throw tidakDitemukan("Surat yang perlu diperbaiki");
  return { ...(await susunFormulir(s.jenis, p.id)), nilai: s.isian as Record<string, NilaiIsian>, catatan: s.catatan };
}

const belumBenar = (isian: Record<string, string>) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", isian);

/**
 * Menyusun semua yang akan tercetak dari isian pemohon. Dipakai saat mengajukan, melihat pratinjau,
 * dan menyetujui, sehingga ketiganya selalu memakai aturan yang sama.
 */
async function susunIsi(
  tx: Transaksi, template: { id: string; isian: Prisma.JsonValue }, mentah: unknown, pemohonId: string, kaprodiId: string | null,
) {
  const daftar = definisi(template);
  const hasil = skemaIsianSurat(daftar).safeParse(mentah);
  if (!hasil.success) throw belumBenar(Object.fromEntries(hasil.error.issues.map((i) => [`isian.${i.path.join(".")}`, i.message]).reverse()));
  const nilai = hasil.data;
  const semuaId = (tipe: string) => daftar.filter((d) => d.tipe === tipe).flatMap((d) => nilai[d.kode] as string[]);
  const [pemohon, kaprodi, dosen, mahasiswa, kegiatan, semester] = await Promise.all([
    tx.user.findUniqueOrThrow({ where: { id: pemohonId }, ...orang }),
    kaprodiId ? tx.user.findUniqueOrThrow({ where: { id: kaprodiId }, ...orang }) : null,
    tx.dosen.findMany({ where: { id: { in: semuaId("DOSEN") } }, include: { user: true } }),
    tx.mahasiswa.findMany({ where: { id: { in: semuaId("MAHASISWA") } }, include: { user: true } }),
    tx.kegiatan.findMany({ where: { AND: [{ id: { in: semuaId("KEGIATAN") } }, kegiatanPemohon(pemohonId)] } }),
    semesterAktif(tx),
  ]);

  const untuk = new Set<string>();
  const cetak: IsiCetakan = {};
  const isi: { label: string; teks: string }[] = [];
  for (const d of daftar) {
    const v = nilai[d.kode]!;
    let teks: string;
    if (berisiOrang(d.tipe)) {
      const baris = (v as string[]).map((id, i) => {
        const o = d.tipe === "DOSEN" ? dosen.find((x) => x.id === id) : undefined;
        const m = d.tipe === "MAHASISWA" ? mahasiswa.find((x) => x.id === id) : undefined;
        const orangnya = o ?? m;
        if (!orangnya) throw belumBenar({ [`isian.${d.kode}`]: "Ada pilihan yang sudah tidak terdaftar. Pilih lagi" });
        untuk.add(orangnya.userId);
        return {
          no: String(i + 1), nama: o ? namaLengkap(o.user.name, o) : orangnya.user.name,
          nidn: o?.nidn ?? "-", nip: o?.nip ?? "-", nim: m?.nim ?? "-", angkatan: m ? String(m.angkatan) : "-",
        };
      });
      teks = baris.map((b) => b.nama).join("; ");
      cetak[d.kode] = d.berulang ? baris : teks;
    } else {
      teks = v as string;
      if (teks && d.tipe === "TANGGAL") teks = tulisTanggal(teks);
      if (teks && d.tipe === "KEGIATAN") {
        const k = kegiatan.find((x) => x.id === teks);
        if (!k) throw belumBenar({ [`isian.${d.kode}`]: "Pilih penelitian atau PkM yang Anda ikuti" });
        teks = k.judul;
      }
      cetak[d.kode] = teks;
    }
    if (teks) isi.push({ label: d.label, teks });
  }
  Object.assign(cetak, {
    nama: lengkap(pemohon), nim: pemohon.mahasiswa?.nim ?? "-", angkatan: pemohon.mahasiswa ? String(pemohon.mahasiswa.angkatan) : "-",
    nidn: pemohon.dosen?.nidn ?? "-", nip: pemohon.dosen?.nip ?? "-",
    semester: semester ? `${LABEL_SEMESTER[semester.jenis]} ${namaTahunAkademik(semester.tahunMulai)}` : "-",
    tahun_akademik: semester ? namaTahunAkademik(semester.tahunMulai) : "-",
    ...(kaprodi && { kaprodi: lengkap(kaprodi), nidn_kaprodi: kaprodi.dosen?.nidn ?? "-", nip_kaprodi: kaprodi.dosen?.nip ?? "-" }),
  });
  return {
    nilai, cetak, isi, untuk: [...untuk],
    sidik: createHash("sha256").update(JSON.stringify([template.id, cetak])).digest("hex"),
  };
}

const catatSurat = (tx: Transaksi, p: Pelaku, aksi: string, s: { id: string }, nama: string) =>
  catat(tx, { pelakuId: p.id, aksi, objek: "surat", objekId: s.id, rincian: { nama } });
const namaSurat = (s: { jenis: { nama: string }; nomor?: { nomor: string } | null }) => (s.nomor ? `${s.jenis.nama} ${s.nomor.nomor}` : s.jenis.nama);
const suratUntuk = (untuk: string[], pemohonId: string) => untuk.filter((u) => u !== pemohonId).map((userId) => ({ userId }));

export async function ajukanSurat(p: Pelaku, { jenisId, isian }: z.output<typeof skemaAjukanSurat>) {
  const id = await db.$transaction(async (tx) => {
    const jenis = await tx.jenisSurat.findFirst({ where: { AND: [{ id: jenisId }, jenisSuratDitawarkan(p)] }, include: denganTemplate });
    if (!jenis) throw tidakDitemukan("Jenis surat");
    const { nilai, untuk } = await susunIsi(tx, jenis.template[0]!, isian, p.id, null);
    const s = await tx.surat.create({ data: { jenisId, pemohonId: p.id, isian: nilai, untuk: { create: suratUntuk(untuk, p.id) } } });
    await catatSurat(tx, p, "surat.diajukan", s, jenis.nama);
    return s.id;
  });
  return rinciSurat(p, id);
}

/** Mengunci baris surat, sehingga penarikan, persetujuan, dan pengembalian yang datang bersamaan jadi berurutan. */
async function kunci(tx: Transaksi, p: Pelaku, id: string, boleh: StatusSurat[], saring: Prisma.SuratWhereInput = {}) {
  await tx.$queryRaw`SELECT id FROM Surat WHERE id = ${id} FOR UPDATE`;
  const s = await tx.surat.findFirst({ where: { AND: [{ id }, suratTerlihat(p), saring] }, include: relasi });
  if (!s) throw tidakDitemukan("Surat");
  if (!boleh.includes(s.status)) throw new GalatAplikasi(409, "STATUS_BERUBAH", "Status surat ini sudah berubah. Muat ulang halaman ini.");
  return s;
}
const ubahStatus = (tx: Transaksi, id: string, status: StatusSurat, data: Prisma.SuratUncheckedUpdateInput = {}) =>
  tx.surat.update({ where: { id }, data: { status, berubahPada: new Date(), ...data } });

export async function perbaikiSurat(p: Pelaku, id: string, isian: Record<string, NilaiIsian>) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, p, id, ["DIKEMBALIKAN"], { pemohonId: p.id });
    const { nilai, untuk } = await susunIsi(tx, s.jenis.template[0]!, isian, p.id, null);
    await tx.suratUntuk.deleteMany({ where: { suratId: id } });
    await ubahStatus(tx, id, "DIAJUKAN", { isian: nilai, catatan: null, diajukanPada: new Date(), untuk: { create: suratUntuk(untuk, p.id) } });
    await catatSurat(tx, p, "surat.diajukan_lagi", s, s.jenis.nama);
  });
  return rinciSurat(p, id);
}

export async function tarikSurat(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, p, id, ["DIAJUKAN", "DIKEMBALIKAN"], { pemohonId: p.id });
    await ubahStatus(tx, id, "DITARIK");
    await catatSurat(tx, p, "surat.ditarik", s, s.jenis.nama);
  });
  return rinciSurat(p, id);
}

export async function rinciSurat(p: Pelaku, id: string): Promise<SuratRinci> {
  const s = await db.surat.findFirst({ where: { AND: [{ id }, suratTerlihat(p)] }, include: relasi });
  if (!s) throw tidakDitemukan("Surat");
  const admin = p.peran.includes("ADMIN");
  const milikSaya = s.pemohonId === p.id;
  let isi: SuratRinci["isi"], sidik: string | null = null, masalah: string | null = null;
  if (s.cetakan) isi = (s.cetakan as unknown as Cetakan).isi;
  else
    try {
      const hasil = await susunIsi(db, s.jenis.template[0]!, s.isian, s.pemohonId, admin ? p.id : null);
      isi = hasil.isi;
      if (admin && s.status === "DIAJUKAN") sidik = hasil.sidik;
    } catch (e) {
      if (!(e instanceof GalatAplikasi)) throw e;
      // Template atau data orangnya berubah setelah surat diajukan
      isi = definisi(s.jenis.template[0]!).flatMap((d) => {
        const v = (s.isian as Record<string, NilaiIsian>)[d.kode];
        return typeof v === "string" && v && d.tipe !== "KEGIATAN" ? [{ label: d.label, teks: v }] : [];
      });
      masalah = "Isian surat ini tidak lagi cocok dengan template. Kembalikan ke pemohon supaya dilengkapi.";
    }
  const bertanda = s.file.filter((f) => f.sumber === "BERTANDA_TANGAN");
  return {
    ...ringkas(p, s),
    jenisId: s.jenisId, isi,
    // Alasan pengembalian hanya untuk pemohon dan admin
    catatan: admin || milikSaya ? s.catatan : null,
    tanggalSurat: s.disetujuiPada && tanggalWib(s.disetujuiPada).iso,
    diajukanPada: s.diajukanPada.toISOString(),
    penyetuju: s.penyetuju && lengkap(s.penyetuju),
    isian: milikSaya ? (s.isian as Record<string, NilaiIsian>) : null,
    file: admin ? bertanda.map(fileRingkas) : s.status === "TERBIT" ? bertanda.slice(0, 1).map(fileRingkas) : [],
    fileSistem: admin ? (s.file.filter((f) => f.sumber === "SISTEM").map(fileRingkas)[0] ?? null) : null,
    sidik: masalah ? null : sidik,
    masalah: admin ? masalah : null,
    bisaPratinjau: admin && bisaKePdf(),
    tautanCek: admin && s.kodeCek ? tautanCek(s.kodeCek) : null,
    arsip: admin ? await keteranganArsip(s, s.template ?? s.jenis.template[0]!) : null,
  };
}

// Persetujuan. Semua fungsi berikut hanya dipanggil dari rute admin

interface Cetakan { cetak: IsiCetakan; isi: { label: string; teks: string }[] }
const tautanCek = (kode: string) => `${konfigurasi.APP_URL}/cek/${kode}`;
const HURUF_KODE = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa i, l, o, 0, dan 1 yang mudah tertukar
const kodeAcak = () => Array.from({ length: 20 }, () => HURUF_KODE[randomInt(HURUF_KODE.length)]).join("");

const pratinjauTerakhir = new Map<string, Buffer>();
export async function pratinjau(p: Pelaku, id: string) {
  if (!bisaKePdf()) throw new GalatAplikasi(409, "TANPA_LIBREOFFICE", "Pratinjau tidak tersedia karena LibreOffice belum dipasang di server.");
  const s = await db.surat.findFirst({ where: { AND: [{ id, status: "DIAJUKAN" }, suratTerlihat(p)] }, include: relasi });
  if (!s) throw tidakDitemukan("Surat");
  const template = s.jenis.template[0]!;
  const { cetak, sidik } = await susunIsi(db, template, s.isian, s.pemohonId, p.id);
  const kunciPratinjau = `${sidik}:${tanggalWib().iso}`;
  let pdf = pratinjauTerakhir.get(kunciPratinjau);
  if (!pdf) {
    const nomor = s.jenis.jalur === "PRODI" ? "(terbit setelah disetujui)" : TITIK;
    pdf = await kePdf(await isiTemplate(await bacaTetap(template.lokasi), { ...cetak, nomor, tanggal: tulisTanggal(tanggalWib().iso) }, "PRATINJAU, BELUM DISETUJUI"));
    pratinjauTerakhir.set(kunciPratinjau, pdf);
    if (pratinjauTerakhir.size > 5) pratinjauTerakhir.delete(pratinjauTerakhir.keys().next().value!);
  }
  return pdf;
}

const tujuanSurat = (cetak: IsiCetakan) => (typeof cetak[KODE_TUJUAN] === "string" ? cetak[KODE_TUJUAN].replaceAll("\n", " ") : null);

export async function setujuiSurat(p: Pelaku, id: string, sidik: string) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, p, id, ["DIAJUKAN"]);
    const template = s.jenis.template[0]!;
    const hasil = await susunIsi(tx, template, s.isian, s.pemohonId, p.id);
    if (hasil.sidik !== sidik)
      throw new GalatAplikasi(409, "ISI_BERUBAH", "Isi surat berubah sejak Anda membukanya. Periksa lagi sebelum menyetujui.");
    const waktu = new Date();
    const nomor =
      s.jenis.jalur === "PRODI"
        ? (await ambilNomor(tx, { suratId: id, kodeJenis: s.jenis.kode, perihal: `${s.jenis.nama}, ${lengkap(s.pemohon)}`, tujuan: tujuanSurat(hasil.cetak) }, waktu)).nomor
        : null;
    const cetakan: Cetakan = { cetak: { ...hasil.cetak, nomor: nomor ?? TITIK, tanggal: tulisTanggal(tanggalWib(waktu).iso) }, isi: hasil.isi };
    await ubahStatus(tx, id, "DISETUJUI", {
      templateId: template.id, cetakan: cetakan as unknown as Prisma.InputJsonValue, kodeCek: kodeAcak(), penyetujuId: p.id, disetujuiPada: waktu, catatan: null,
    });
    await catatSurat(tx, p, "surat.disetujui", s, namaSurat({ jenis: s.jenis, nomor: nomor ? { nomor } : null }));
  }, { maxWait: 15_000, timeout: 15_000 }); // persetujuan yang bersamaan menunggu giliran nomor
  // Nomor sudah tersimpan. Kegagalan di sini tidak membatalkannya; file bisa dibuat lagi dari halaman surat
  await buatFile(id).catch((e: unknown) => console.error(`File surat ${id} gagal dibuat:`, e));
  return rinciSurat(p, id);
}

async function buatFile(id: string) {
  const s = await db.surat.findUniqueOrThrow({ where: { id }, include: { template: true, jenis: true, nomor: true } });
  const { cetak } = s.cetakan as unknown as Cetakan;
  const docx = await isiTemplate(await bacaTetap(s.template!.lokasi), cetak, tautanCek(s.kodeCek!));
  const isi = bisaKePdf() ? await kePdf(docx) : docx;
  const nama = `${namaSurat(s).replaceAll("/", "-")}.${bisaKePdf() ? "pdf" : "docx"}`;
  await simpanFile(id, "SISTEM", await dariBuffer(isi, nama), null);
}

async function simpanFile(
  suratId: string, sumber: "SISTEM" | "BERTANDA_TANGAN", file: FileSementara, penguploadId: string | null,
  lanjut?: (tx: Transaksi, lokasi: string) => Promise<unknown>,
) {
  try {
    await simpanDenganFile(file, async (tx, lokasi) => {
      await tx.$queryRaw`SELECT id FROM Surat WHERE id = ${suratId} FOR UPDATE`;
      await lanjut?.(tx, lokasi);
      const { _max } = await tx.fileSurat.aggregate({ where: { suratId, sumber }, _max: { versi: true } });
      const { namaAsli, mime, ukuran, sha256 } = file;
      await tx.fileSurat.create({ data: { suratId, sumber, versi: (_max.versi ?? 0) + 1, namaAsli, lokasi, mime, ukuran, sha256, penguploadId } });
    }, "surat");
  } finally {
    await buangSementara(file);
  }
}

export async function buatUlangFile(p: Pelaku, id: string) {
  const s = await db.surat.findUnique({ where: { id }, include: { jenis: true, nomor: true } });
  if (s?.status !== "DISETUJUI") throw new GalatAplikasi(409, "STATUS_BERUBAH", "File hanya bisa dibuat untuk surat yang menunggu tanda tangan.");
  await buatFile(id);
  await catatSurat(db, p, "surat.file_dibuat_ulang", s, namaSurat(s));
  return rinciSurat(p, id);
}

export async function kembalikanSurat(p: Pelaku, id: string, catatan: string) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, p, id, ["DIAJUKAN"]);
    await ubahStatus(tx, id, "DIKEMBALIKAN", { catatan });
    await catatSurat(tx, p, "surat.dikembalikan", s, s.jenis.nama);
  });
  return rinciSurat(p, id);
}

const TIPE_BERTANDA_TANGAN = new Set(["application/pdf", "image/jpeg", "image/png"]);
export async function terbitkanSurat(p: Pelaku, id: string, { nomorFakultas }: z.output<typeof skemaTerbitkanSurat>, file: FileSementara) {
  const salah = (pesan: string, isian = "file") => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { [isian]: pesan });
  if (!TIPE_BERTANDA_TANGAN.has(file.mime)) throw salah("Surat bertanda tangan harus berupa PDF, JPG, atau PNG");
  let salinan: string | undefined;
  await simpanFile(id, "BERTANDA_TANGAN", file, p.id, async (tx, lokasi) => {
    const s = await kunci(tx, p, id, ["DISETUJUI", "TERBIT"]);
    if (s.file.some((f) => f.sumber === "SISTEM" && f.sha256 === file.sha256)) throw salah("File ini belum ditandatangani, sama persis dengan yang dibuat sistem");
    const nomor = s.jenis.jalur === "FAKULTAS" ? (nomorFakultas ?? s.nomorFakultas) : null;
    if (s.jenis.jalur === "FAKULTAS" && !nomor) throw salah("Tulis nomor surat dari fakultas", "nomorFakultas");
    await ubahStatus(tx, id, "TERBIT", { terbitPada: s.terbitPada ?? new Date(), nomorFakultas: nomor });
    await catatSurat(tx, p, s.status === "TERBIT" ? "surat.file_diganti" : "surat.terbit", s, namaSurat(s));
    const salin = async () => (salinan = await salinTetap(lokasi));
    if (s.status === "TERBIT") await gantiFileArsip(tx, p, id, file, salin);
    else await masukkanArsip(tx, p, { ...s, judul: nomor ? `${s.jenis.nama} ${nomor}` : namaSurat(s) }, s.template!, file, salin);
  }).catch(async (e: unknown) => {
    if (salinan) await hapusTetap(salinan);
    throw e;
  });
  return rinciSurat(p, id);
}

export async function batalkanSurat(p: Pelaku, id: string, alasan: string) {
  await db.$transaction(async (tx) => {
    const s = await kunci(tx, p, id, ["DISETUJUI", "TERBIT"]);
    await ubahStatus(tx, id, "BATAL", { catatan: alasan });
    // Barisnya tetap ada di buku nomor, jadi nomornya tidak akan dipakai lagi
    if (s.nomor) await tx.nomorSurat.update({ where: { id: s.nomor.id }, data: { batalPada: new Date(), alasanBatal: alasan } });
    await buangArsip(tx, p, id);
    await catatSurat(tx, p, "surat.dibatalkan", s, namaSurat(s));
  });
  return rinciSurat(p, id);
}

export async function bukaFileSurat(p: Pelaku, fileId: string) {
  const f = await db.fileSurat.findFirst({
    where: { AND: [{ id: fileId }, fileSuratTerlihat(p)] }, include: { surat: { include: { jenis: true, nomor: true } } },
  });
  if (!f) throw tidakDitemukan("File");
  await catatSurat(db, p, "surat.dibuka", f.surat, namaSurat(f.surat));
  return { lokasi: f.lokasi, namaAsli: f.namaAsli, mime: f.mime };
}

/** Terbuka tanpa login, jadi hanya memuat yang diperlukan untuk mencocokkan surat di tangan. */
export async function cekSurat(kode: string): Promise<HasilCekSurat> {
  const s = await db.surat.findUnique({
    where: { kodeCek: kode }, include: { jenis: true, nomor: true, pemohon: orang, untuk: { include: { user: { select: { name: true } } } } },
  });
  if (!s) throw tidakDitemukan("Surat dengan kode ini");
  return {
    status: s.status === "TERBIT" ? "BERLAKU" : s.status === "BATAL" ? "BATAL" : "MENUNGGU",
    nomor: s.nomor?.nomor ?? s.nomorFakultas,
    tanggal: s.disetujuiPada && tanggalWib(s.disetujuiPada).iso,
    jenis: s.jenis.nama,
    inisial: [s.pemohon.name, ...s.untuk.map((u) => u.user.name)].map(inisial),
  };
}
