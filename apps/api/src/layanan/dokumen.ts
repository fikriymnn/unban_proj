import type {
  DokumenPerJenis, DokumenRingkas, DokumenRinci, DokumenSampah, HalamanDokumen, KegiatanRinci, KelasRinci, ModulDokumen, PilihanSaringan,
  skemaCariDokumen, skemaPutusan,
  skemaUbahDokumen, skemaUploadBaru, skemaUploadVersi, VersiRingkas,
} from "@pkim/shared";
import { labelKelas, namaLengkap } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { dokumenKelolaan, dokumenMilik, dokumenTerlihat, kegiatanKelolaan, kelasKelolaan, type Pelaku, versiTerlihat } from "./akses-dokumen.ts";
import { kataCari } from "./cari.ts";
import { bacaKegiatan } from "./kegiatan.ts";
import { type FileSementara, hapusTetap } from "./penyimpanan.ts";
import { simpanDenganFile } from "./simpan-file.ts";
import { daftarJenis, daftarKelas } from "./perkuliahan.ts";
import { catat } from "./riwayat.ts";
import { semesterRingkas } from "./semester.ts";

const namaPengguna = { select: { name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } } as const;
const lengkap = (u: { name: string; dosen: { gelarDepan: string | null; gelarBelakang: string | null } | null }) =>
  namaLengkap(u.name, u.dosen);

export const relasi = (p: Pelaku) =>
  ({
    jenis: { select: { id: true, nama: true, modul: true, selaluRahasia: true, terlihatMahasiswa: true } },
    pemilik: namaPengguna,
    kelas: { include: { kelas: { include: { mataKuliah: true, semester: { include: { tahunAkademik: true } } } } } },
    kegiatan: { include: { kegiatan: { select: { id: true, judul: true, jenis: true } } } },
    semester: { include: { tahunAkademik: true } },
    surat: { select: { id: true, nomorFakultas: true, nomor: { select: { nomor: true } } } },
    dosen: { include: { dosen: { include: { user: { select: { name: true } } } } } },
    // Versi yang tidak boleh dilihat akun ini tidak pernah ikut terambil
    versi: {
      where: versiTerlihat(p),
      orderBy: { nomor: "desc" },
      include: { pengupload: namaPengguna, pemeriksa: namaPengguna },
    },
    kriteria: { include: { kriteria: true }, orderBy: { kriteriaNomor: "asc" } },
  }) satisfies Prisma.DokumenInclude;
type Baris = Prisma.DokumenGetPayload<{ include: ReturnType<typeof relasi> }>;

const versiRingkas = (v: Baris["versi"][number]): VersiRingkas => ({
  id: v.id, nomor: v.nomor, namaAsli: v.namaAsli, mime: v.mime, ukuran: v.ukuran, status: v.status,
  catatan: v.status === "DIKEMBALIKAN" ? v.catatan : null,
  waktu: v.createdAt.toISOString(),
});
export const ringkas = (d: Baris): DokumenRingkas => ({
  id: d.id,
  judul: d.judul,
  jenis: { id: d.jenis.id, nama: d.jenis.nama, modul: d.jenis.modul },
  pemilik: lengkap(d.pemilik),
  akses: d.akses,
  kelas: d.kelas.map(({ kelas: k }) => ({
    id: k.id, label: labelKelas(k), semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai),
  })),
  kegiatan: d.kegiatan.map((k) => k.kegiatan),
  semester: d.semester && semesterRingkas(d.semester, d.semester.tahunAkademik.tahunMulai),
  versi: versiRingkas(d.versi[0]!), // dokumenTerlihat menjamin minimal satu
  versiSah: d.versi.find((v) => v.status === "TERVERIFIKASI")?.nomor ?? null,
});

// Membaca

const PER_HALAMAN = 20;

export async function cariDokumen(p: Pelaku, s: z.infer<typeof skemaCariDokumen>): Promise<HalamanDokumen> {
  const syarat: Prisma.DokumenWhereInput[] = [dokumenTerlihat(p)];
  for (const kata of kataCari(s.cari))
    syarat.push({
      OR: [
        { judul: { contains: kata } },
        { jenis: { nama: { contains: kata } } },
        { pemilik: { name: { contains: kata } } },
        { kelas: { some: { kelas: { mataKuliah: { OR: [{ nama: { contains: kata } }, { kode: { contains: kata } }] } } } } },
        { kegiatan: { some: { kegiatan: { judul: { contains: kata } } } } },
      ],
    });
  if (s.modul) syarat.push({ jenis: { modul: s.modul } });
  if (s.jenisId) syarat.push({ jenisId: s.jenisId });
  if (s.semesterId) syarat.push({ OR: [{ semesterId: s.semesterId }, { kelas: { some: { kelas: { semesterId: s.semesterId } } } }] });
  if (s.milikSaya) syarat.push(dokumenMilik(p));
  // "Terverifikasi" berarti punya bukti yang sah, walau versi barunya masih diproses
  if (s.status)
    syarat.push({
      versi: { some: { AND: [versiTerlihat(p), { status: s.status }, s.status === "TERVERIFIKASI" ? {} : { penandaTerbaru: true }] } },
    });
  const where = { AND: syarat };
  const [jumlah, daftar] = await Promise.all([
    db.dokumen.count({ where }),
    db.dokumen.findMany({
      where, include: relasi(p), orderBy: [{ updatedAt: "desc" }, { id: "asc" }], take: PER_HALAMAN, skip: (s.halaman - 1) * PER_HALAMAN,
    }),
  ]);
  return { dokumen: daftar.map(ringkas), jumlah, halaman: s.halaman, perHalaman: PER_HALAMAN };
}

/** Hanya jenis dan semester yang memang punya dokumen terlihat bagi akun ini. */
export async function pilihanSaringan(p: Pelaku): Promise<PilihanSaringan> {
  const [jenis, semester] = await Promise.all([
    db.jenisDokumen.findMany({
      where: { dokumen: { some: dokumenTerlihat(p) } }, select: { id: true, nama: true, modul: true },
      orderBy: [{ modul: "asc" }, { urutan: "asc" }, { nama: "asc" }],
    }),
    db.semester.findMany({
      where: { OR: [{ dokumen: { some: dokumenTerlihat(p) } }, { kelas: { some: { dokumen: { some: { dokumen: dokumenTerlihat(p) } } } } }] },
      include: { tahunAkademik: true }, orderBy: { tanggalMulai: "desc" },
    }),
  ]);
  return { jenis, semester: semester.map((s) => semesterRingkas(s, s.tahunAkademik.tahunMulai)) };
}

const namaElemen = { include: { elemen: { select: { nomor: true, nama: true } } } } as const;
export async function rinciDokumen(p: Pelaku, id: string): Promise<DokumenRinci> {
  const [d, kelola] = await Promise.all([
    db.dokumen.findFirst({
      where: { AND: [{ id }, dokumenTerlihat(p)] },
      include: { ...relasi(p), elemen: namaElemen, jenis: { include: { elemen: namaElemen } } },
    }),
    db.dokumen.count({ where: { AND: [{ id }, dokumenKelolaan(p)] } }),
  ]);
  if (!d) throw tidakDitemukan("Dokumen");
  return {
    ...ringkas(d),
    versiSemua: d.versi.map((v) => ({
      ...versiRingkas(v),
      catatan: kelola ? v.catatan : null, // catatan pemeriksa bukan untuk pembaca umum
      pengupload: lengkap(v.pengupload),
      pemeriksa: v.pemeriksa && lengkap(v.pemeriksa),
      diperiksaPada: v.diperiksaPada?.toISOString() ?? null,
    })),
    kriteria: d.kriteria.map((k) => k.kriteria),
    elemen: [
      ...d.jenis.elemen.map((e) => ({ ...e.elemen, tambahan: false })),
      ...d.elemen.map((e) => ({ ...e.elemen, tambahan: true })),
    ].sort((a, b) => a.nomor - b.nomor),
    publikasi: d.jenis.publikasi ? { media: d.mediaPublikasi, tahunTerbit: d.tahunTerbit } : null,
    tautan: d.tautan,
    aksesDikunci: d.jenis.selaluRahasia,
    untukMahasiswa: d.jenis.terlihatMahasiswa,
    bolehKelola: kelola > 0,
    dariSurat: d.surat && { id: d.surat.id, nomor: d.surat.nomor?.nomor ?? d.surat.nomorFakultas },
    dosenLain: d.dosen.map((x) => namaLengkap(x.dosen.user.name, x.dosen)).sort((a, b) => a.localeCompare(b)),
  };
}

/** Semua jenis di sebuah modul beserta dokumennya, termasuk jenis yang masih kosong. */
async function perJenis(p: Pelaku, modul: ModulDokumen, where: Prisma.DokumenWhereInput): Promise<DokumenPerJenis[]> {
  const [jenis, dokumen] = await Promise.all([
    daftarJenis({ modul }),
    db.dokumen.findMany({
      where: { AND: [{ jenis: { modul } }, where, dokumenTerlihat(p)] }, include: relasi(p), orderBy: { createdAt: "asc" },
    }),
  ]);
  return jenis
    .map((j) => ({ jenis: j, dokumen: dokumen.filter((d) => d.jenisId === j.id).map(ringkas) }))
    // Jenis yang sudah dinonaktifkan hanya tampil bila masih ada isinya
    .filter((d) => d.jenis.aktif || d.dokumen.length)
    .sort((a, b) => Number(b.jenis.daftarPeriksa) - Number(a.jenis.daftarPeriksa));
}

export async function rinciKelas(p: Pelaku, id: string): Promise<KelasRinci> {
  const [kelas] = await daftarKelas({ AND: [{ id }, kelasKelolaan(p)] });
  if (!kelas) throw tidakDitemukan("Kelas");
  return { kelas, daftar: await perJenis(p, "KELAS", { kelas: { some: { kelasId: id } } }) };
}
export async function rinciKegiatan(p: Pelaku, id: string): Promise<KegiatanRinci> {
  const { kegiatan, bolehHapus } = await bacaKegiatan(p, id);
  return { kegiatan, bolehHapus, daftar: await perJenis(p, kegiatan.jenis, { kegiatan: { some: { kegiatanId: id } } }) };
}
export const dokumenSaya = (p: Pelaku) => perJenis(p, "DOSEN", dokumenMilik(p));
export const dokumenProdi = (p: Pelaku) => perJenis(p, "PRODI", {});

/** Memeriksa akses, mencatat pembukaan dokumen rahasia, lalu memberi tahu lokasi filenya. */
export async function bukaFile(p: Pelaku, versiId: string) {
  const v = await db.versiDokumen.findFirst({ where: { AND: [{ id: versiId }, versiTerlihat(p)] }, include: { dokumen: true } });
  if (!v) throw tidakDitemukan("File");
  if (v.dokumen.akses === "RAHASIA") await catatDokumen(db, p, "dokumen.dibuka", v.dokumen);
  return { lokasi: v.lokasi, namaAsli: v.namaAsli, mime: v.mime };
}

// Mengubah

const catatDokumen = (
  tx: Transaksi, p: Pelaku, aksi: string, d: { id: string; judul: string }, kolom?: string[],
) => catat(tx, { pelakuId: p.id, aksi, objek: "dokumen", objekId: d.id, rincian: { nama: d.judul, ...(kolom && { kolom }) } });

/**
 * Mengunci baris dokumen selama transaksi. Upload versi, pengajuan, dan verifikasi yang
 * datang bersamaan jadi berurutan, dan masing-masing melihat keadaan terakhir.
 */
async function kunci(tx: Transaksi, p: Pelaku, id: string) {
  await tx.$queryRaw`SELECT id FROM Dokumen WHERE id = ${id} FOR UPDATE`;
  const d = await tx.dokumen.findFirst({
    where: { AND: [{ id }, dokumenKelolaan(p)] },
    include: { jenis: true, versi: { where: { penandaTerbaru: true } } },
  });
  if (!d) throw tidakDitemukan("Dokumen");
  return { ...d, terbaru: d.versi[0]! };
}

/** File salinan surat hanya berubah lewat suratnya, supaya arsip dan surat tidak pernah berbeda. */
function tolakSalinanSurat(d: { suratId: string | null }) {
  if (d.suratId) throw new GalatAplikasi(409, "DARI_SURAT", "Dokumen ini salinan surat. Ganti file atau batalkan dari halaman suratnya.");
}

/** Dipanggil sebelum menerima file, supaya upload tanpa hak ditolak sejak awal. */
export async function pastikanKelolaDokumen(p: Pelaku, id: string) {
  if (!(await db.dokumen.count({ where: { AND: [{ id }, dokumenKelolaan(p)] } }))) throw tidakDitemukan("Dokumen");
}
/** Tempat sebuah dokumen baru. Modulnya harus sama dengan modul jenis dokumennya. */
export type Tujuan =
  | { modul: "KELAS"; kelasId: string }
  | { modul: "PENELITIAN" | "PKM"; kegiatanId: string }
  | { modul: "DOSEN" | "PRODI" };
type TujuanKaitan = Exclude<Tujuan, { modul: "DOSEN" | "PRODI" }>;

export async function tujuanKelas(p: Pelaku, kelasId: string, tx: Transaksi = db): Promise<TujuanKaitan> {
  if (!(await tx.kelas.count({ where: { AND: [{ id: kelasId }, kelasKelolaan(p)] } }))) throw tidakDitemukan("Kelas");
  return { modul: "KELAS", kelasId };
}
export async function tujuanKegiatan(p: Pelaku, kegiatanId: string, tx: Transaksi = db): Promise<TujuanKaitan> {
  const k = await tx.kegiatan.findFirst({ where: { AND: [{ id: kegiatanId }, kegiatanKelolaan(p)] }, select: { jenis: true } });
  if (!k) throw tidakDitemukan("Kegiatan");
  return { modul: k.jenis, kegiatanId };
}

async function peringatkanBilaSama(p: Pelaku, file: FileSementara, tujuan?: Tujuan & { jenisId: string }) {
  // Hanya dokumen yang memang boleh dilihat, supaya peringatan ini tidak membocorkan dokumen orang lain
  const sama = await db.dokumen.findFirst({
    where: { AND: [dokumenTerlihat(p), { versi: { some: { AND: [versiTerlihat(p), { sha256: file.sha256 }] } } }] },
    include: { kelas: true, kegiatan: true },
    orderBy: { createdAt: "asc" },
  });
  if (!sama) return;
  const sudahDiSana = (t: Tujuan) =>
    "kelasId" in t ? sama.kelas.some((k) => k.kelasId === t.kelasId)
    : "kegiatanId" in t ? sama.kegiatan.some((k) => k.kegiatanId === t.kegiatanId)
    : true;
  const bisaDipakai =
    !!tujuan &&
    sama.jenisId === tujuan.jenisId &&
    !sudahDiSana(tujuan) &&
    (await db.dokumen.count({ where: { AND: [{ id: sama.id }, dokumenKelolaan(p)] } })) > 0;
  throw new GalatAplikasi(409, "FILE_SUDAH_ADA", `File yang sama persis sudah ada di “${sama.judul}”.`, undefined, {
    dokumenSama: { id: sama.id, judul: sama.judul, bisaDipakai },
  });
}

const dataVersi = (p: Pelaku, file: FileSementara, lokasi: string, ajukan: boolean) => ({
  penandaTerbaru: true,
  namaAsli: file.namaAsli, lokasi, mime: file.mime, ukuran: file.ukuran, sha256: file.sha256,
  penguploadId: p.id,
  status: ajukan ? ("DIAJUKAN" as const) : ("DRAF" as const),
  diajukanPada: ajukan ? new Date() : null,
});

async function pastikanSemester(tx: Transaksi, id: string | undefined) {
  if (!id) throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", { semesterId: "Pilih semester" });
  if (!(await tx.semester.count({ where: { id } }))) throw tidakDitemukan("Semester");
  return id;
}

export async function buatDokumen(p: Pelaku, tujuan: Tujuan, isi: z.infer<typeof skemaUploadBaru>, file: FileSementara) {
  const jenis = await db.jenisDokumen.findFirst({
    where: { id: isi.jenisId, modul: tujuan.modul, aktif: true }, include: { kriteria: true, elemen: true },
  });
  if (!jenis) throw tidakDitemukan("Jenis dokumen");
  const semesterId = jenis.perSemester ? await pastikanSemester(db, isi.semesterId) : null;
  const elemenTambahan = tujuan.modul === "PRODI" && isi.elemen && !jenis.elemen.some((e) => e.elemenNomor === isi.elemen) ? isi.elemen : null;
  if (!isi.tetapUpload) await peringatkanBilaSama(p, file, { ...tujuan, jenisId: jenis.id });
  const id = await simpanDenganFile(file, async (tx, lokasi) => {
    // Diperiksa lagi: hak mengampu atau keanggotaan tim bisa saja dicabut selama file sedang dikirim
    if ("kelasId" in tujuan) await tujuanKelas(p, tujuan.kelasId, tx);
    if ("kegiatanId" in tujuan) await tujuanKegiatan(p, tujuan.kegiatanId, tx);
    const d = await tx.dokumen.create({
      data: {
        judul: isi.judul,
        jenisId: jenis.id,
        pemilikId: p.id,
        akses: jenis.selaluRahasia ? "RAHASIA" : jenis.aksesBawaan,
        semesterId,
        tautan: isi.tautan ?? null,
        ...(jenis.publikasi && { mediaPublikasi: isi.mediaPublikasi ?? null, tahunTerbit: isi.tahunTerbit ?? null }),
        ...(elemenTambahan && { elemen: { create: { elemenNomor: elemenTambahan } } }),
        ...("kelasId" in tujuan && { kelas: { create: { kelasId: tujuan.kelasId } } }),
        ...("kegiatanId" in tujuan && { kegiatan: { create: { kegiatanId: tujuan.kegiatanId } } }),
        kriteria: { create: jenis.kriteria.map(({ kriteriaNomor }) => ({ kriteriaNomor })) },
        versi: { create: { nomor: 1, ...dataVersi(p, file, lokasi, isi.ajukan) } },
      },
    });
    await catatDokumen(tx, p, "dokumen.diupload", d);
    if (isi.ajukan) await catatDokumen(tx, p, "dokumen.diajukan", d);
    return d.id;
  });
  return rinciDokumen(p, id);
}

export async function tambahVersi(p: Pelaku, id: string, isi: z.infer<typeof skemaUploadVersi>, file: FileSementara) {
  if (!isi.tetapUpload) await peringatkanBilaSama(p, file);
  await simpanDenganFile(file, async (tx, lokasi) => {
    const d = await kunci(tx, p, id);
    tolakSalinanSurat(d);
    // Versi lama tidak pernah ditimpa. Yang masih menunggu diperiksa ditarik, karena sudah ada gantinya
    await tx.versiDokumen.update({
      where: { id: d.terbaru.id },
      data: { penandaTerbaru: null, ...(d.terbaru.status === "DIAJUKAN" && { status: "DRAF" as const }) },
    });
    await tx.versiDokumen.create({ data: { dokumenId: id, nomor: d.terbaru.nomor + 1, ...dataVersi(p, file, lokasi, isi.ajukan) } });
    await tx.dokumen.update({ where: { id }, data: { updatedAt: new Date() } });
    await catatDokumen(tx, p, "dokumen.versi_baru", d);
    if (isi.ajukan) await catatDokumen(tx, p, "dokumen.diajukan", d);
  });
  return rinciDokumen(p, id);
}

export async function ajukan(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, id);
    if (d.terbaru.status === "DIAJUKAN") return;
    if (d.terbaru.status !== "DRAF")
      throw new GalatAplikasi(409, "BUKAN_DRAF", "Upload versi baru dulu sebelum mengajukan lagi.");
    await tx.versiDokumen.update({ where: { id: d.terbaru.id }, data: { status: "DIAJUKAN", diajukanPada: new Date() } });
    await catatDokumen(tx, p, "dokumen.diajukan", d);
  });
  return rinciDokumen(p, id);
}

export async function ubahDokumen(p: Pelaku, id: string, isi: z.infer<typeof skemaUbahDokumen>) {
  const admin = p.peran.includes("ADMIN");
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, id);
    if (d.jenis.selaluRahasia && isi.akses !== "RAHASIA")
      throw new GalatAplikasi(409, "TERKUNCI_RAHASIA", `Dokumen jenis ${d.jenis.nama} selalu rahasia.`, { akses: `Jenis ${d.jenis.nama} selalu rahasia` });
    if (isi.akses === "PUBLIK" && d.suratId)
      throw new GalatAplikasi(409, "DARI_SURAT", "Salinan surat tidak bisa dibuat publik.", { akses: "Salinan surat tidak bisa dibuat publik" });
    if (isi.akses === "PUBLIK" && d.akses !== "PUBLIK" && !admin)
      throw new GalatAplikasi(403, "KHUSUS_ADMIN", "Hanya admin prodi yang bisa membuat dokumen menjadi publik.", {
        akses: "Hanya admin prodi yang bisa memilih publik",
      });
    const baru = {
      judul: isi.judul,
      akses: isi.akses,
      tautan: isi.tautan === undefined ? d.tautan : isi.tautan,
      // Hanya dokumen yang memang dicatat per semester; dokumen kelas mengikuti kelasnya
      semesterId: d.semesterId && isi.semesterId ? await pastikanSemester(tx, isi.semesterId) : d.semesterId,
      mediaPublikasi: d.jenis.publikasi && isi.mediaPublikasi !== undefined ? isi.mediaPublikasi : d.mediaPublikasi,
      tahunTerbit: d.jenis.publikasi && isi.tahunTerbit !== undefined ? isi.tahunTerbit : d.tahunTerbit,
    };
    const kolom = (Object.keys(baru) as (keyof typeof baru)[]).filter((k) => d[k] !== baru[k]) as string[];
    if (kolom.length) await tx.dokumen.update({ where: { id }, data: baru });
    if (admin && isi.kriteria) {
      const lama = await tx.dokumenKriteria.findMany({ where: { dokumenId: id }, orderBy: { kriteriaNomor: "asc" } });
      if (lama.map((k) => k.kriteriaNomor).join() !== isi.kriteria.join()) {
        await tx.dokumenKriteria.deleteMany({ where: { dokumenId: id } });
        await tx.dokumenKriteria.createMany({ data: isi.kriteria.map((kriteriaNomor) => ({ dokumenId: id, kriteriaNomor })) });
        kolom.push("kriteria");
      }
    }
    if (kolom.length) await catatDokumen(tx, p, "dokumen.diubah", { id, judul: isi.judul }, kolom);
  });
  return rinciDokumen(p, id);
}

/** Memakai satu dokumen di kelas atau kegiatan lain tanpa di-upload ulang. */
export async function kaitkan(p: Pelaku, id: string, t: TujuanKaitan) {
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, id);
    // Tanpa ini, ijazah bisa dikaitkan ke kelas lalu terbuka bagi pengampu lainnya
    if (d.jenis.modul !== t.modul)
      throw new GalatAplikasi(409, "BEDA_MODUL", `Dokumen jenis ${d.jenis.nama} tidak bisa dipakai di sini.`);
    if ("kelasId" in t) {
      const kaitan = { dokumenId: id, kelasId: t.kelasId };
      if (await tx.dokumenKelas.count({ where: kaitan })) return;
      await tx.dokumenKelas.create({ data: kaitan });
    } else {
      const kaitan = { dokumenId: id, kegiatanId: t.kegiatanId };
      if (await tx.dokumenKegiatan.count({ where: kaitan })) return;
      await tx.dokumenKegiatan.create({ data: kaitan });
    }
    await catatDokumen(tx, p, "dokumen.dikaitkan", d);
  });
  return rinciDokumen(p, id);
}

export async function lepas(p: Pelaku, id: string, t: TujuanKaitan) {
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, id);
    const kelas = "kelasId" in t;
    const dihapus = kelas
      ? await tx.dokumenKelas.deleteMany({ where: { dokumenId: id, kelasId: t.kelasId } })
      : await tx.dokumenKegiatan.deleteMany({ where: { dokumenId: id, kegiatanId: t.kegiatanId } });
    if (!dihapus.count) throw tidakDitemukan(kelas ? "Kelas" : "Kegiatan");
    const sisa = kelas
      ? await tx.dokumenKelas.count({ where: { dokumenId: id } })
      : await tx.dokumenKegiatan.count({ where: { dokumenId: id } });
    if (!sisa) // seluruh transaksi dibatalkan, jadi kaitannya tetap ada
      throw new GalatAplikasi(409, "KAITAN_TERAKHIR",
        `Dokumen ini hanya dipakai di satu ${kelas ? "kelas" : "kegiatan"}. Hapus dokumennya bila memang tidak diperlukan.`);
    await catatDokumen(tx, p, "dokumen.dilepas", d);
  });
}

export async function buangDokumen(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, id);
    await tx.dokumen.update({ where: { id }, data: { dihapusPada: new Date(), dihapusOlehId: p.id } });
    await catatDokumen(tx, p, "dokumen.dibuang", d);
  });
}

// Khusus admin (dipanggil dari rute admin)

export async function antreanPeriksa(p: Pelaku) {
  const daftar = await db.dokumen.findMany({
    where: { dihapusPada: null, versi: { some: { status: "DIAJUKAN", penandaTerbaru: true } } }, include: relasi(p),
  });
  return daftar
    .sort((a, b) => Number(a.versi[0]!.diajukanPada) - Number(b.versi[0]!.diajukanPada)) // yang paling lama menunggu di atas
    .map(ringkas);
}

export async function putuskan(p: Pelaku, versiId: string, { putusan, catatan }: z.infer<typeof skemaPutusan>) {
  const versi = await db.versiDokumen.findUnique({ where: { id: versiId }, select: { dokumenId: true } });
  if (!versi) throw tidakDitemukan("Dokumen");
  await db.$transaction(async (tx) => {
    const d = await kunci(tx, p, versi.dokumenId);
    tolakSalinanSurat(d);
    // Verifikasi yang keliru masih bisa dikembalikan, dan sebaliknya
    const boleh = putusan === "VERIFIKASI" ? ["DIAJUKAN", "DIKEMBALIKAN"] : ["DIAJUKAN", "TERVERIFIKASI"];
    if (d.terbaru.id !== versiId || !boleh.includes(d.terbaru.status))
      throw new GalatAplikasi(409, "SUDAH_BERUBAH", "Dokumen ini baru saja berubah. Muat ulang, lalu periksa versi terbarunya.");
    await tx.versiDokumen.update({
      where: { id: versiId },
      data: {
        status: putusan === "VERIFIKASI" ? "TERVERIFIKASI" : "DIKEMBALIKAN",
        catatan: catatan || null, pemeriksaId: p.id, diperiksaPada: new Date(),
      },
    });
    await tx.dokumen.update({ where: { id: d.id }, data: { updatedAt: new Date() } });
    await catatDokumen(tx, p, putusan === "VERIFIKASI" ? "dokumen.diverifikasi" : "dokumen.dikembalikan", d);
  });
  return rinciDokumen(p, versi.dokumenId);
}

export async function daftarSampah(): Promise<DokumenSampah[]> {
  const daftar = await db.dokumen.findMany({
    where: { dihapusPada: { not: null } },
    include: { jenis: true, pemilik: namaPengguna, dihapusOleh: namaPengguna, _count: { select: { versi: true } } },
    orderBy: { dihapusPada: "desc" },
  });
  return daftar.map((d) => ({
    id: d.id, judul: d.judul, jenis: d.jenis.nama, pemilik: lengkap(d.pemilik),
    dihapusOleh: d.dihapusOleh && lengkap(d.dihapusOleh), dihapusPada: d.dihapusPada!.toISOString(), jumlahVersi: d._count.versi,
  }));
}

export async function pulihkanDokumen(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    const d = await tx.dokumen.findFirst({ where: { id, dihapusPada: { not: null } }, include: { surat: { select: { status: true } } } });
    if (!d) throw tidakDitemukan("Dokumen");
    if (d.surat?.status === "BATAL") throw new GalatAplikasi(409, "SURAT_BATAL", "Suratnya sudah dibatalkan, jadi salinannya tidak bisa dipulihkan.");
    await tx.dokumen.update({ where: { id }, data: { dihapusPada: null, dihapusOlehId: null } });
    await catatDokumen(tx, p, "dokumen.dipulihkan", d);
  });
}

/** Hanya dokumen yang sudah ada di tempat sampah. File di disk dihapus setelah databasenya berhasil. */
export async function hapusPermanen(p: Pelaku, id: string) {
  const lokasi = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Dokumen WHERE id = ${id} FOR UPDATE`;
    const d = await tx.dokumen.findFirst({ where: { id, dihapusPada: { not: null } }, include: { versi: { select: { lokasi: true } } } });
    if (!d) throw tidakDitemukan("Dokumen");
    await tx.dokumen.delete({ where: { id } });
    await catatDokumen(tx, p, "dokumen.dihapus_permanen", d);
    return d.versi.map((v) => v.lokasi);
  });
  await Promise.all(lokasi.map(hapusTetap));
}
