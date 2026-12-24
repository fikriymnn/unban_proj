import type {
  JenisDokumenRinci, KelasRingkas, Kriteria, MataKuliahRinci, skemaJenisDokumen, skemaKelas, skemaMataKuliah, skemaUbahKelas,
} from "@pkim/shared";
import { namaLengkap, SIFAT_MODUL } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { catat } from "./riwayat.ts";
import { semesterRingkas } from "./semester.ts";

// Mata kuliah

export async function daftarMataKuliah(): Promise<MataKuliahRinci[]> {
  const daftar = await db.mataKuliah.findMany({
    orderBy: [{ semesterKe: "asc" }, { nama: "asc" }],
    include: { _count: { select: { kelas: true } } },
  });
  return daftar.map(({ _count, ...m }) => ({ ...m, jumlahKelas: _count.kelas }));
}

export async function simpanMataKuliah(pelakuId: string, id: string | null, data: z.infer<typeof skemaMataKuliah>) {
  await db.$transaction(async (tx) => {
    if (id && !(await tx.mataKuliah.findUnique({ where: { id } }))) throw tidakDitemukan("Mata kuliah");
    const m = id ? await tx.mataKuliah.update({ where: { id }, data }) : await tx.mataKuliah.create({ data });
    await catat(tx, {
      pelakuId, aksi: id ? "mata_kuliah.diubah" : "mata_kuliah.dibuat", objek: "mata_kuliah", objekId: m.id, rincian: { nama: m.nama },
    });
  });
}

export async function hapusMataKuliah(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const m = await tx.mataKuliah.findUnique({ where: { id }, include: { _count: { select: { kelas: true } } } });
    if (!m) throw tidakDitemukan("Mata kuliah");
    if (m._count.kelas) throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Mata kuliah ini sudah punya kelas, jadi tidak bisa dihapus.");
    await tx.mataKuliah.delete({ where: { id } });
    await catat(tx, { pelakuId, aksi: "mata_kuliah.dihapus", objek: "mata_kuliah", objekId: id, rincian: { nama: m.nama } });
  });
}

// Kelas

const relasiKelas = {
  mataKuliah: { select: { id: true, kode: true, nama: true, sks: true } },
  semester: { include: { tahunAkademik: true } },
  pengampu: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  dokumen: {
    where: { dokumen: { dihapusPada: null } },
    select: { dokumen: { select: { jenisId: true, versi: { select: { status: true, penandaTerbaru: true } } } } },
  },
} satisfies Prisma.KelasInclude;

/** Kelas beserta kelengkapan daftar periksanya. */
export async function daftarKelas(where: Prisma.KelasWhereInput): Promise<KelasRingkas[]> {
  const [daftar, wajib] = await Promise.all([
    db.kelas.findMany({
      where,
      include: relasiKelas,
      orderBy: [{ mataKuliah: { semesterKe: "asc" } }, { mataKuliah: { nama: "asc" } }, { nama: "asc" }],
    }),
    db.jenisDokumen.findMany({ where: { modul: "KELAS", aktif: true, daftarPeriksa: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] }),
  ]);
  return daftar.map((k) => {
    const punya = (jenisId: string, ...status: string[]) =>
      k.dokumen.some((d) => d.dokumen.jenisId === jenisId && d.dokumen.versi.some((v) => status.includes(v.status)));
    const belum = wajib.filter((j) => !punya(j.id, "DIAJUKAN", "TERVERIFIKASI"));
    return {
      id: k.id,
      nama: k.nama,
      mataKuliah: k.mataKuliah,
      semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai),
      pengampu: k.pengampu
        .map((p) => ({ dosenId: p.dosenId, nama: namaLengkap(p.dosen.user.name, p.dosen) }))
        .sort((a, b) => a.nama.localeCompare(b.nama)),
      wajib: wajib.length,
      masuk: wajib.length - belum.length,
      terverifikasi: wajib.filter((j) => punya(j.id, "TERVERIFIKASI")).length,
      belum: belum.map((j) => j.nama),
    };
  });
}

/** Dosen yang bisa dipilih sebagai pengampu atau anggota tim. */
export async function daftarDosenAktif() {
  const dosen = await db.dosen.findMany({
    where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } },
    include: { user: { select: { name: true } } },
    orderBy: { user: { name: "asc" } },
  });
  return dosen.map((d) => ({ dosenId: d.id, nama: namaLengkap(d.user.name, d) }));
}

export async function pastikanDosen(tx: Transaksi, ids: string[]) {
  const ada = await tx.dosen.count({ where: { id: { in: ids }, user: { peran: { some: { peran: "DOSEN" } } } } });
  if (ada !== ids.length)
    throw new GalatAplikasi(422, "DOSEN_TIDAK_ADA", "Ada dosen pilihan yang tidak terdaftar. Muat ulang halaman ini.");
}

export async function buatKelas(pelakuId: string, data: z.infer<typeof skemaKelas>) {
  return db.$transaction(async (tx) => {
    const [mk, semester] = await Promise.all([
      tx.mataKuliah.findUnique({ where: { id: data.mataKuliahId } }),
      tx.semester.findUnique({ where: { id: data.semesterId } }),
    ]);
    if (!mk) throw tidakDitemukan("Mata kuliah");
    if (!semester) throw tidakDitemukan("Semester");
    await pastikanDosen(tx, data.pengampu);
    const k = await tx.kelas.create({
      data: {
        mataKuliahId: mk.id, semesterId: semester.id, nama: data.nama,
        pengampu: { create: data.pengampu.map((dosenId) => ({ dosenId })) },
      },
    });
    await catat(tx, { pelakuId, aksi: "kelas.dibuat", objek: "kelas", objekId: k.id, rincian: { nama: `${mk.nama} (${k.nama})` } });
    return { id: k.id };
  });
}

export async function ubahKelas(pelakuId: string, id: string, data: z.infer<typeof skemaUbahKelas>) {
  await db.$transaction(async (tx) => {
    const lama = await tx.kelas.findUnique({ where: { id }, include: { mataKuliah: true, pengampu: true } });
    if (!lama) throw tidakDitemukan("Kelas");
    const idLama = lama.pengampu.map((p) => p.dosenId);
    // Pengampu lama yang kini nonaktif boleh dipertahankan; hanya tambahan baru yang diperiksa
    const baru = data.pengampu.filter((d) => !idLama.includes(d));
    await pastikanDosen(tx, baru);
    const kolom = [
      ...(lama.nama !== data.nama ? ["nama"] : []),
      ...(baru.length || idLama.length !== data.pengampu.length ? ["pengampu"] : []),
    ];
    if (!kolom.length) return;
    await tx.kelas.update({ where: { id }, data: { nama: data.nama } });
    await tx.pengampuKelas.deleteMany({ where: { kelasId: id, dosenId: { notIn: data.pengampu } } });
    await tx.pengampuKelas.createMany({ data: baru.map((dosenId) => ({ kelasId: id, dosenId })) });
    await catat(tx, {
      pelakuId, aksi: "kelas.diubah", objek: "kelas", objekId: id, rincian: { nama: `${lama.mataKuliah.nama} (${data.nama})`, kolom },
    });
  });
}

export async function hapusKelas(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const k = await tx.kelas.findUnique({ where: { id }, include: { mataKuliah: true, _count: { select: { dokumen: true, jawaban: true } } } });
    if (!k) throw tidakDitemukan("Kelas");
    if (k._count.dokumen)
      throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Kelas ini punya dokumen, termasuk yang ada di tempat sampah, jadi tidak bisa dihapus.");
    if (k._count.jawaban) throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Kelas ini sudah dinilai di kuesioner, jadi tidak bisa dihapus.");
    await tx.kelas.delete({ where: { id } });
    await catat(tx, { pelakuId, aksi: "kelas.dihapus", objek: "kelas", objekId: id, rincian: { nama: `${k.mataKuliah.nama} (${k.nama})` } });
  });
}

// Jenis dokumen

export async function daftarJenis(where: Prisma.JenisDokumenWhereInput = {}): Promise<JenisDokumenRinci[]> {
  const daftar = await db.jenisDokumen.findMany({
    where,
    include: { kriteria: { orderBy: { kriteriaNomor: "asc" } } },
    orderBy: [{ modul: "asc" }, { urutan: "asc" }, { nama: "asc" }],
  });
  return daftar.map(({ urutan: _u, kriteria, ...j }) => ({ ...j, kriteria: kriteria.map((k) => k.kriteriaNomor) }));
}
export const daftarKriteria = (): Promise<Kriteria[]> => db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" } });

export async function simpanJenis(pelakuId: string, id: string | null, data: z.infer<typeof skemaJenisDokumen>) {
  await db.$transaction(async (tx) => {
    const lama = id ? await tx.jenisDokumen.findUnique({ where: { id } }) : null;
    if (id && !lama) throw tidakDitemukan("Jenis dokumen");
    if (lama?.selaluRahasia && !data.selaluRahasia)
      throw new GalatAplikasi(409, "TERKUNCI_RAHASIA", "Jenis ini sudah dikunci rahasia dan tidak bisa dibuka lagi.");
    // Memindahkan modul akan mengubah siapa yang bisa membuka dokumen lamanya
    if (lama && lama.modul !== data.modul)
      throw new GalatAplikasi(409, "MODUL_TETAP", "Jenis dokumen tidak bisa dipindah ke bagian lain. Buat jenis baru di bagian itu.");
    const { kriteria, ...isi } = data;
    for (const sifat of ["daftarPeriksa", "perSemester", "terlihatMahasiswa"] as const) isi[sifat] &&= SIFAT_MODUL[sifat](isi.modul);
    if (isi.selaluRahasia) {
      isi.aksesBawaan = "RAHASIA";
      isi.terlihatMahasiswa = false;
    }
    const j = lama
      ? await tx.jenisDokumen.update({ where: { id: lama.id }, data: isi })
      : await tx.jenisDokumen.create({ data: isi });
    await tx.jenisKriteria.deleteMany({ where: { jenisId: j.id } });
    await tx.jenisKriteria.createMany({ data: kriteria.map((kriteriaNomor) => ({ jenisId: j.id, kriteriaNomor })) });
    // Dokumen yang sudah ada ikut terkunci
    if (j.selaluRahasia && lama && !lama.selaluRahasia)
      await tx.dokumen.updateMany({ where: { jenisId: j.id }, data: { akses: "RAHASIA" } });
    await catat(tx, {
      pelakuId, aksi: lama ? "jenis_dokumen.diubah" : "jenis_dokumen.dibuat", objek: "jenis_dokumen", objekId: j.id, rincian: { nama: j.nama },
    });
  });
}
