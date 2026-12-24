import type {
  DataPertanyaan, FormulirKuesioner, KuesionerAdmin, KuesionerSaya, PeriodeRingkas, PeriodeRinci, PertanyaanPeriode, PesertaRinci, RencanaKepuasan, AspekKepuasan, skemaJawaban,
} from "@pkim/shared";
import { DAFTAR_BAGIAN, hariIni, labelKelas, namaLengkap } from "@pkim/shared";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { dokumenNilai, masihTerbuka } from "./akses-evaluasi.ts";
import { hasilLengkap } from "./hasil-kuesioner.ts";
import { catat } from "./riwayat.ts";
import { namaSemester, semesterRingkas } from "./semester.ts";

/*
 * Menyiapkan, mengisi, dan menerbitkan kuesioner. Jawaban disimpan tanpa nama: jangan mencatat pengisian di
 * riwayat, dan jangan menambah waktu atau ID mahasiswa ke jawabannya.
 */

const keTanggal = (s: string) => new Date(`${s}T00:00:00Z`);
const hari = (d: Date) => d.toISOString().slice(0, 10);

const relasi = {
  semester: { include: { tahunAkademik: true } },
  pengisian: { select: { mahasiswaId: true, kunci: true } },
} satisfies Prisma.PeriodeKuesionerInclude;
type Periode = Prisma.PeriodeKuesionerGetPayload<{ include: typeof relasi }>;

const relasiKelas = {
  mataKuliah: { select: { nama: true } },
  pengampu: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  peserta: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } },
} satisfies Prisma.KelasInclude;
const kelasSemester = (tx: Transaksi, semesterId: string) =>
  tx.kelas.findMany({ where: { semesterId }, include: relasiKelas, orderBy: [{ mataKuliah: { semesterKe: "asc" } }, { mataKuliah: { nama: "asc" } }, { nama: "asc" }] });
type KelasPeriode = Awaited<ReturnType<typeof kelasSemester>>[number];

/** Yang harus diisi seorang mahasiswa: setiap dosen di setiap kelasnya, lalu layanan dan fasilitas. */
function formulirUntuk(mahasiswaId: string, kelas: KelasPeriode[]): Omit<FormulirKuesioner, "sudah">[] {
  const ikut = kelas.filter((k) => k.peserta.some((p) => p.mahasiswaId === mahasiswaId));
  if (!ikut.length) return [];
  return [
    ...ikut.flatMap((k) =>
      k.pengampu
        .map((p) => ({ kunci: `DOSEN:${k.id}:${p.dosenId}`, bagian: "DOSEN" as const, kelas: labelKelas(k), dosen: namaLengkap(p.dosen.user.name, p.dosen) }))
        .sort((a, b) => a.dosen.localeCompare(b.dosen))),
    { kunci: "LAYANAN", bagian: "LAYANAN", kelas: null, dosen: null },
    { kunci: "FASILITAS", bagian: "FASILITAS", kelas: null, dosen: null },
  ];
}
const status = (p: Periode) => (p.hasilPada ? "TERBIT" : masihTerbuka(p) ? "TERBUKA" : "DITUTUP");
const pertanyaanDari = (p: { pertanyaan: Prisma.JsonValue }) => p.pertanyaan as unknown as PertanyaanPeriode[];
const semesterDari = (p: Pick<Periode, "semester">) => semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai);

/**
 * Harus menjadi query pertama di transaksinya. Setelah query lain, database memakai potret data lama, sehingga
 * perubahan yang ditunggu lewat kunci ini tidak terbaca.
 * SHARE untuk pengisian, supaya beberapa orang bisa mengirim bersamaan. UPDATE menunggu semuanya selesai.
 */
async function kunciPeriode(tx: Transaksi, id: string, cara: "SHARE" | "UPDATE") {
  await (cara === "UPDATE" ? tx.$queryRaw`SELECT id FROM PeriodeKuesioner WHERE id = ${id} FOR UPDATE` : tx.$queryRaw`SELECT id FROM PeriodeKuesioner WHERE id = ${id} LOCK IN SHARE MODE`);
  const p = await tx.periodeKuesioner.findUnique({ where: { id }, include: relasi });
  if (!p) throw tidakDitemukan("Kuesioner");
  return p;
}
const catatPeriode = (tx: Transaksi, pelakuId: string, aksi: string, p: Pick<Periode, "id" | "semester">) =>
  catat(tx, { pelakuId, aksi: `kuesioner.${aksi}`, objek: "kuesioner", objekId: p.id, rincian: { nama: namaSemester(p.semester) } });

// Peserta kelas

export async function pesertaKelas(kelasId: string): Promise<PesertaRinci[]> {
  const kelas = await db.kelas.findUnique({ where: { id: kelasId }, include: { peserta: true } });
  if (!kelas) throw tidakDitemukan("Kelas");
  const ikut = new Set(kelas.peserta.map((p) => p.mahasiswaId));
  const daftar = await db.mahasiswa.findMany({
    where: { OR: [{ status: "AKTIF", user: { aktif: true } }, { id: { in: [...ikut] } }] },
    include: { user: { select: { name: true } } }, orderBy: [{ angkatan: "desc" }, { nim: "asc" }],
  });
  return daftar.map((m) => ({ mahasiswaId: m.id, nama: m.user.name, nim: m.nim, angkatan: m.angkatan, ikut: ikut.has(m.id) }));
}

export async function aturPeserta(pelakuId: string, kelasId: string, baru: string[]) {
  const periodeId = (await db.kelas.findUnique({ where: { id: kelasId }, select: { semester: { select: { kuesioner: { select: { id: true } } } } } }))?.semester.kuesioner?.id;
  await db.$transaction(async (tx) => {
    const p = periodeId ? await kunciPeriode(tx, periodeId, "UPDATE") : null;
    const kelas = await tx.kelas.findUnique({ where: { id: kelasId }, include: { mataKuliah: true, peserta: true } });
    if (!kelas) throw tidakDitemukan("Kelas");
    const lama = kelas.peserta.map((p) => p.mahasiswaId);
    const tambah = baru.filter((m) => !lama.includes(m));
    const lepas = lama.filter((m) => !baru.includes(m));
    if (!tambah.length && !lepas.length) return;
    if (p?.hasilPada) throw new GalatAplikasi(409, "SUDAH_TERBIT", "Hasil kuesioner semester ini sudah terbit, jadi pesertanya tidak bisa diubah.");
    if (p?.pengisian.some((x) => lepas.includes(x.mahasiswaId) && x.kunci.startsWith(`DOSEN:${kelasId}:`)))
      throw new GalatAplikasi(409, "SUDAH_MENGISI", "Ada peserta yang sudah mengisi kuesioner kelas ini, jadi tidak bisa dikeluarkan.");
    if ((await tx.mahasiswa.count({ where: { id: { in: tambah } } })) !== tambah.length)
      throw new GalatAplikasi(422, "MAHASISWA_TIDAK_ADA", "Ada mahasiswa pilihan yang tidak terdaftar. Muat ulang halaman ini.");
    await tx.pesertaKelas.deleteMany({ where: { kelasId, mahasiswaId: { in: lepas } } });
    await tx.pesertaKelas.createMany({ data: tambah.map((mahasiswaId) => ({ kelasId, mahasiswaId })) });
    await catat(tx, { pelakuId, aksi: "kelas.peserta_diubah", objek: "kelas", objekId: kelasId, rincian: { nama: labelKelas(kelas) } });
  });
  return pesertaKelas(kelasId);
}

export async function tandaiNilai(pelakuId: string, kelasId: string, diumumkan: boolean) {
  await db.$transaction(async (tx) => {
    const kelas = await tx.kelas.findUnique({ where: { id: kelasId }, include: { mataKuliah: true } });
    if (!kelas) throw tidakDitemukan("Kelas");
    if (!!kelas.nilaiDiumumkanPada === diumumkan) return;
    await tx.kelas.update({ where: { id: kelasId }, data: { nilaiDiumumkanPada: diumumkan ? new Date() : null } });
    await catat(tx, { pelakuId, aksi: diumumkan ? "kelas.nilai_ditandai" : "kelas.nilai_batal_ditandai", objek: "kelas", objekId: kelasId, rincian: { nama: labelKelas(kelas) } });
  });
}

// Pertanyaan untuk periode berikutnya

export const daftarPertanyaan = (tx: Transaksi = db): Promise<DataPertanyaan[]> =>
  tx.pertanyaanKuesioner.findMany({ select: { bagian: true, aspek: true, teks: true }, orderBy: { urutan: "asc" } });

export async function simpanPertanyaan(pelakuId: string, baru: DataPertanyaan[]) {
  await db.$transaction(async (tx) => {
    await tx.pertanyaanKuesioner.deleteMany();
    await tx.pertanyaanKuesioner.createMany({ data: baru.map((p, urutan) => ({ ...p, urutan })) });
    await catat(tx, { pelakuId, aksi: "kuesioner.pertanyaan_diubah", objek: "kuesioner", objekId: "pertanyaan" });
  });
  return daftarPertanyaan();
}

// Pengelolaan oleh kaprodi

/** Progres per orang. Hanya jumlahnya, supaya kaprodi bisa mengingatkan yang belum mengisi. */
function progres(p: Periode, kelas: KelasPeriode[]) {
  const orang = new Map(kelas.flatMap((k) => k.peserta).map((x) => [x.mahasiswaId, x.mahasiswa]));
  return [...orang.values()].sort((a, b) => a.nim.localeCompare(b.nim)).map((m) => {
    const wajib = formulirUntuk(m.id, kelas).map((f) => f.kunci);
    const sudah = new Set(p.pengisian.filter((x) => x.mahasiswaId === m.id).map((x) => x.kunci));
    return { nama: m.user.name, nim: m.nim, terisi: wajib.filter((k) => sudah.has(k)).length, total: wajib.length };
  });
}
const ringkas = (p: Periode, orang: ReturnType<typeof progres>): PeriodeRingkas => ({
  id: p.id, semester: semesterDari(p), tutup: hari(p.tutup), status: status(p),
  terisi: orang.reduce((n, m) => n + m.terisi, 0), total: orang.reduce((n, m) => n + m.total, 0),
});

export async function daftarKuesioner(): Promise<KuesionerAdmin> {
  const [periode, semester] = await Promise.all([
    db.periodeKuesioner.findMany({ include: relasi, orderBy: { semester: { tanggalMulai: "desc" } } }),
    db.semester.findMany({ where: { kuesioner: null }, include: { tahunAkademik: true, kelas: { include: relasiKelas, orderBy: { mataKuliah: { nama: "asc" } } } }, orderBy: { tanggalMulai: "desc" } }),
  ]);
  return {
    periode: await Promise.all(periode.map(async (p) => ringkas(p, progres(p, await kelasSemester(db, p.semesterId))))),
    persiapan: semester.map((s) => ({
      semester: semesterRingkas(s, s.tahunAkademik.tahunMulai),
      kelas: s.kelas.map((k) => ({ id: k.id, nama: labelKelas(k), pengampu: k.pengampu.length, peserta: k.peserta.length })),
    })),
  };
}

/** Yang harus terpenuhi sebelum siapa pun boleh melihat hasil. */
async function periksaSyarat(tx: Transaksi, p: Periode): Promise<PeriodeRinci["syarat"]> {
  const kelas = await tx.kelas.findMany({
    where: { semesterId: p.semesterId, OR: [{ peserta: { some: {} }, pengampu: { some: {} } }, { jawaban: { some: { periodeId: p.id } } }] },
    include: { mataKuliah: { select: { nama: true } }, dokumen: { where: dokumenNilai, select: { dokumenId: true } } },
    orderBy: [{ mataKuliah: { nama: "asc" } }, { nama: "asc" }],
  });
  return {
    ditutup: !masihTerbuka(p),
    semesterBerakhir: hariIni() > hari(p.semester.tanggalSelesai),
    kelas: kelas.map((k) => ({ id: k.id, nama: labelKelas(k), nilai: k.dokumen.length ? "TERVERIFIKASI" : k.nilaiDiumumkanPada ? "DIUMUMKAN" : null })),
  };
}
const syaratTerpenuhi = (s: PeriodeRinci["syarat"], p: Periode) => s.ditutup && s.semesterBerakhir && s.kelas.every((k) => k.nilai) && p.pengisian.length > 0;

export async function rinciPeriode(id: string): Promise<PeriodeRinci> {
  const p = await db.periodeKuesioner.findUnique({ where: { id }, include: relasi });
  if (!p) throw tidakDitemukan("Kuesioner");
  const [kelas, syarat] = await Promise.all([kelasSemester(db, p.semesterId), periksaSyarat(db, p)]);
  const mahasiswa = progres(p, kelas);
  return { ...ringkas(p, mahasiswa), mahasiswa, syarat, bolehTerbit: !p.hasilPada && syaratTerpenuhi(syarat, p), hasil: p.hasilPada && (await hasilLengkap(id)) };
}

const pastikanTutup = (tutup: string) => {
  if (tutup < hariIni()) throw new GalatAplikasi(422, "TANGGAL_LEWAT", "Tanggal tutup sudah lewat.", { tutup: "Pilih hari ini atau setelahnya" });
  return keTanggal(tutup);
};

export async function bukaKuesioner(pelakuId: string, { semesterId, tutup }: { semesterId: string; tutup: string }) {
  return db.$transaction(async (tx) => {
    const semester = await tx.semester.findUnique({ where: { id: semesterId }, include: { tahunAkademik: true, kuesioner: true } });
    if (!semester) throw tidakDitemukan("Semester");
    if (semester.kuesioner) throw new GalatAplikasi(409, "SUDAH_ADA", "Kuesioner semester ini sudah pernah dibuka. Muat ulang halaman ini.");
    if (!(await tx.kelas.count({ where: { semesterId, peserta: { some: {} }, pengampu: { some: {} } } })))
      throw new GalatAplikasi(409, "BELUM_ADA_PESERTA", "Belum ada kelas yang pesertanya diisi, jadi belum ada yang bisa mengisi kuesioner.");
    const pertanyaan = await daftarPertanyaan(tx);
    const salinan: PertanyaanPeriode[] = DAFTAR_BAGIAN.flatMap((b) => pertanyaan.filter((x) => x.bagian === b)).map((x, i) => ({ kode: `p${i + 1}`, ...x }));
    const p = await tx.periodeKuesioner.create({ data: { semesterId, tutup: pastikanTutup(tutup), pertanyaan: salinan as unknown as Prisma.InputJsonValue } });
    await catatPeriode(tx, pelakuId, "dibuka", { id: p.id, semester });
    return { id: p.id };
  });
}

/** Mengubah tanggal tutup, termasuk membuka lagi yang sudah ditutup selama hasilnya belum terbit. */
export async function ubahTutup(pelakuId: string, id: string, tutup: string) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id, "UPDATE");
    if (p.hasilPada) throw new GalatAplikasi(409, "SUDAH_TERBIT", "Hasilnya sudah terbit, jadi kuesioner tidak bisa dibuka lagi.");
    await tx.periodeKuesioner.update({ where: { id }, data: { tutup: pastikanTutup(tutup), ditutupPada: null } });
    await catatPeriode(tx, pelakuId, "tanggal_diubah", p);
  });
  return rinciPeriode(id);
}
export async function tutupSekarang(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id, "UPDATE");
    if (!masihTerbuka(p)) return;
    await tx.periodeKuesioner.update({ where: { id }, data: { ditutupPada: new Date() } });
    await catatPeriode(tx, pelakuId, "ditutup", p);
  });
  return rinciPeriode(id);
}
export async function batalkanKuesioner(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id, "UPDATE");
    if (p.pengisian.length) throw new GalatAplikasi(409, "SUDAH_DIISI", "Sudah ada yang mengisi, jadi kuesioner ini tidak bisa dibatalkan. Tutup saja lebih awal.");
    await tx.periodeKuesioner.delete({ where: { id } });
    await catatPeriode(tx, pelakuId, "dibatalkan", p);
  });
}
export async function terbitkanHasil(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id, "UPDATE");
    if (p.hasilPada) return;
    if (!syaratTerpenuhi(await periksaSyarat(tx, p), p))
      throw new GalatAplikasi(409, "SYARAT_BELUM_TERPENUHI", "Hasil belum bisa dibuka. Kuesioner harus sudah ditutup, semester berakhir, dan nilai semua kelas keluar.");
    await tx.periodeKuesioner.update({ where: { id }, data: { hasilPada: new Date() } });
    await catatPeriode(tx, pelakuId, "diterbitkan", p);
  });
  return rinciPeriode(id);
}

export async function simpanRencana(pelakuId: string, id: string, aspek: AspekKepuasan, isi: RencanaKepuasan) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id, "UPDATE");
    if (!p.hasilPada) throw new GalatAplikasi(409, "BELUM_TERBIT", "Rencana tindak lanjut ditulis setelah hasilnya terbit.");
    await tx.tindakLanjutKepuasan.upsert({ where: { periodeId_aspek: { periodeId: id, aspek } }, create: { periodeId: id, aspek, ...isi }, update: isi });
    await catatPeriode(tx, pelakuId, "tindak_lanjut", p);
  });
  return rinciPeriode(id);
}

// Pengisian oleh mahasiswa

const mahasiswaDari = async (tx: Transaksi, p: Pelaku) => {
  const m = await tx.mahasiswa.findUnique({ where: { userId: p.id }, select: { id: true } });
  if (!m) throw tidakDitemukan("Data mahasiswa");
  return m.id;
};

/** Semua kuesioner yang sedang terbuka untuk mahasiswa ini. */
export async function kuesionerSaya(p: Pelaku): Promise<KuesionerSaya[]> {
  const mahasiswaId = await mahasiswaDari(db, p);
  const terbuka = (await db.periodeKuesioner.findMany({ where: { hasilPada: null, ditutupPada: null }, include: relasi, orderBy: { tutup: "asc" } })).filter(masihTerbuka);
  const daftar = await Promise.all(terbuka.map(async (x) => {
    const sudah = new Set(x.pengisian.filter((i) => i.mahasiswaId === mahasiswaId).map((i) => i.kunci));
    const formulir = formulirUntuk(mahasiswaId, await kelasSemester(db, x.semesterId)).map((f) => ({ ...f, sudah: sudah.has(f.kunci) }));
    return { id: x.id, semester: semesterDari(x), tutup: hari(x.tutup), formulir, pertanyaan: pertanyaanDari(x) };
  }));
  return daftar.filter((x) => x.formulir.length);
}

export async function kirimJawaban(p: Pelaku, periodeId: string, { kunci, nilai, komentar }: z.output<typeof skemaJawaban>) {
  await db.$transaction(async (tx) => {
    const periode = await kunciPeriode(tx, periodeId, "SHARE");
    const mahasiswaId = await mahasiswaDari(tx, p);
    if (!masihTerbuka(periode)) throw new GalatAplikasi(409, "SUDAH_DITUTUP", "Kuesioner ini sudah ditutup.");
    const formulir = formulirUntuk(mahasiswaId, await kelasSemester(tx, periode.semesterId)).find((f) => f.kunci === kunci);
    if (!formulir) throw tidakDitemukan("Formulir kuesioner");
    if (periode.pengisian.some((x) => x.mahasiswaId === mahasiswaId && x.kunci === kunci)) throw sudahDiisi();
    const kode = pertanyaanDari(periode).filter((x) => x.bagian === formulir.bagian).map((x) => x.kode);
    const kosong = kode.filter((k) => !nilai[k]);
    if (kosong.length) throw new GalatAplikasi(422, "BELUM_LENGKAP", `Masih ada ${kosong.length} pertanyaan yang belum dijawab.`, Object.fromEntries(kosong.map((k) => [k, "Pilih salah satu"])));
    const [, kelasId = null, dosenId = null] = kunci.split(":");
    await tx.pengisianKuesioner.create({ data: { periodeId, mahasiswaId, kunci } }).catch((e: { code?: string }) => {
      throw e.code === "P2002" ? sudahDiisi() : e;
    });
    await tx.jawabanKuesioner.create({
      data: {
        id: randomUUID(), periodeId, bagian: formulir.bagian, kelasId, dosenId, nilai: Object.fromEntries(kode.map((k) => [k, nilai[k]!])),
        // Gaya tulisan mudah dikenali, jadi komentar tidak diterima untuk dosen
        komentar: formulir.bagian === "DOSEN" ? null : komentar,
      },
    });
  });
}
const sudahDiisi = () => new GalatAplikasi(409, "SUDAH_DIISI", "Formulir ini sudah Anda isi. Jawaban yang sudah dikirim tidak bisa diubah.");
