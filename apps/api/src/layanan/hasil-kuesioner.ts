import type { EvaluasiSaya, HasilKelas, HasilProdi, KepuasanPublik, PeriodeRinci, PertanyaanPeriode, RekapPertanyaan, Sebaran } from "@pkim/shared";
import type { AspekKepuasan } from "@pkim/shared";
import { DAFTAR_ASPEK, LABEL_ASPEK, labelKelas, MIN_PENGISI, namaLengkap, SKALA, URAIAN_ASPEK } from "@pkim/shared";
import { db } from "../db.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import { hasilTerbit } from "./akses-evaluasi.ts";
import { namaSemester, semesterRingkas } from "./semester.ts";

/* Rekap kuesioner yang sudah terbit. Jawaban per orang tidak pernah keluar dari file ini. */

const relasi = {
  semester: { include: { tahunAkademik: true } },
  tindakLanjut: true,
  pengisian: { select: { mahasiswaId: true } },
  jawaban: {
    select: {
      bagian: true, nilai: true, kelasId: true, dosenId: true, komentar: true,
      kelas: { select: { nama: true, mataKuliah: { select: { nama: true } }, _count: { select: { peserta: true } } } },
      dosen: { select: { userId: true, gelarDepan: true, gelarBelakang: true, user: { select: { name: true } } } },
    },
    orderBy: { id: "asc" }, // acak, jadi urutannya tidak menceritakan siapa yang lebih dulu mengisi
  },
} satisfies Prisma.PeriodeKuesionerInclude;
type Periode = Prisma.PeriodeKuesionerGetPayload<{ include: typeof relasi }>;
type Jawaban = Periode["jawaban"][number];

const bacaTerbit = (where: Prisma.PeriodeKuesionerWhereInput = {}) =>
  db.periodeKuesioner.findMany({ where: { AND: [hasilTerbit, where] }, include: relasi, orderBy: { semester: { tanggalMulai: "desc" } } });
const pertanyaan = (p: Periode) => p.pertanyaan as unknown as PertanyaanPeriode[];

function sebaran(nilai: number[]): Sebaran {
  const jumlah = SKALA.map((_, i) => nilai.filter((n) => n === i + 1).length);
  return { jumlah, persen: jumlah.map((n) => (nilai.length ? Math.round((n / nilai.length) * 1000) / 10 : 0)) };
}
const nilaiUntuk = (jawaban: Jawaban[], kode: string) => jawaban.flatMap((j) => (j.nilai as Record<string, number>)[kode] ?? []);
const rekap = (p: Periode, bagian: PertanyaanPeriode["bagian"], jawaban: Jawaban[]): RekapPertanyaan[] =>
  pertanyaan(p).filter((x) => x.bagian === bagian).map((x) => ({ teks: x.teks, ...sebaran(nilaiUntuk(jawaban, x.kode)) }));

/** Penilaian dosen dikelompokkan per kelas dan dosennya. */
function perKelas(p: Periode) {
  const kelompok = new Map<string, Jawaban[]>();
  for (const j of p.jawaban.filter((x) => x.bagian === "DOSEN")) {
    const kunci = `${j.kelasId}:${j.dosenId}`;
    kelompok.set(kunci, [...(kelompok.get(kunci) ?? []), j]);
  }
  return [...kelompok.values()];
}
const hasilKelas = (p: Periode, jawaban: Jawaban[]): HasilKelas => {
  const { kelas, dosen, kelasId } = jawaban[0]!;
  return {
    kelasId: kelasId!, kelas: labelKelas(kelas!), dosen: namaLengkap(dosen!.user.name, dosen!), pengisi: jawaban.length, peserta: kelas!._count.peserta,
    pertanyaan: jawaban.length >= MIN_PENGISI ? rekap(p, "DOSEN", jawaban) : null,
  };
};

async function hasilProdi(p: Periode): Promise<HasilProdi> {
  const layanan = p.jawaban.filter((j) => j.bagian === "LAYANAN");
  const fasilitas = p.jawaban.filter((j) => j.bagian === "FASILITAS");
  const kelas = perKelas(p);
  const tampil = kelas.filter((k) => k.length >= MIN_PENGISI).flat();
  const ditahan = kelas.filter((k) => k.length < MIN_PENGISI).flat();
  // Satu atau dua jawaban yang ditahan bisa dihitung dari selisih rekap prodi dan rekap kelas, jadi tidak diikutkan
  const ikut = ditahan.length >= MIN_PENGISI ? ditahan : [];
  const dihitung = [...tampil, ...ikut, ...layanan, ...fasilitas];
  const peserta = await db.pesertaKelas.findMany({ where: { kelas: { semesterId: p.semesterId } }, distinct: ["mahasiswaId"], select: { mahasiswaId: true } });
  return {
    periodeId: p.id, semester: semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai), terbitPada: p.hasilPada!.toISOString(),
    pengisi: new Set(p.pengisian.map((x) => x.mahasiswaId)).size, peserta: peserta.length, tidakDihitung: ditahan.length - ikut.length,
    aspek: DAFTAR_ASPEK.map((aspek) => {
      const t = p.tindakLanjut.find((x) => x.aspek === aspek);
      return {
        aspek, ...sebaran(pertanyaan(p).filter((x) => x.aspek === aspek).flatMap((x) => nilaiUntuk(dihitung, x.kode))),
        tindakLanjut: t ? { rencana: t.rencana, penanggungJawab: t.penanggungJawab, status: t.status, pelaksanaan: t.pelaksanaan } : null,
      };
    }),
    layanan: rekap(p, "LAYANAN", layanan), fasilitas: rekap(p, "FASILITAS", fasilitas),
  };
}
/** Rekap prodi dari satu atau dua orang sama saja dengan jawaban mereka, jadi hanya dilihat kaprodi. */
const cukupPengisi = (p: Periode) => (["LAYANAN", "FASILITAS"] as const).every((b) => p.jawaban.filter((j) => j.bagian === b).length >= MIN_PENGISI);

/** Untuk kaprodi. */
export async function hasilLengkap(id: string): Promise<PeriodeRinci["hasil"]> {
  const [p] = await bacaTerbit({ id });
  if (!p) return null;
  return {
    ...(await hasilProdi(p)),
    kelas: perKelas(p).map((j) => hasilKelas(p, j)).sort((a, b) => a.kelas.localeCompare(b.kelas) || a.dosen.localeCompare(b.dosen)),
    komentar: p.jawaban.flatMap((j) => (j.komentar ? [{ bagian: j.bagian, isi: j.komentar }] : [])),
  };
}
/** Rekap prodi untuk semua yang login. */
export async function hasilUmum(): Promise<HasilProdi[]> {
  return Promise.all((await bacaTerbit()).filter(cukupPengisi).map(hasilProdi));
}
/** Hanya kelas yang diampu dosen ini sendiri. */
export async function evaluasiSaya(pelaku: Pelaku): Promise<EvaluasiSaya[]> {
  const daftar = await bacaTerbit({ jawaban: { some: { dosen: { userId: pelaku.id } } } });
  return daftar.map((p) => ({
    semester: semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai),
    kelas: perKelas(p).filter((j) => j[0]!.dosen!.userId === pelaku.id).map((j) => hasilKelas(p, j)).sort((a, b) => a.kelas.localeCompare(b.kelas)),
  }));
}

/** Untuk website: persentase tingkat prodi dan rencananya saja, tanpa nama siapa pun. */
export async function kepuasanUntukUmum(): Promise<KepuasanPublik[]> {
  const daftar = (await bacaTerbit()).filter(cukupPengisi);
  return Promise.all(daftar.map(async (p) => {
    const h = await hasilProdi(p);
    return {
      semester: namaSemester(p.semester), pengisi: h.pengisi, peserta: h.peserta,
      aspek: h.aspek.filter((a) => a.jumlah.some(Boolean)).map((a) => ({ nama: LABEL_ASPEK[a.aspek], uraian: URAIAN_ASPEK[a.aspek], persen: a.persen, rencana: a.tindakLanjut?.rencana ?? null })),
    };
  }));
}
export const adaKepuasan = async () => (await bacaTerbit()).some(cukupPengisi);

/** Tabel 5 DKPS: jawaban semua semester di satu tahun akademik digabung. null bila belum ada yang bisa dipakai. */
export async function kepuasanTahun(tahunMulai: number): Promise<{ aspek: AspekKepuasan; persen: number[]; rencana: string }[] | null> {
  const daftar = await Promise.all((await bacaTerbit({ semester: { tahunAkademik: { tahunMulai } } })).filter(cukupPengisi).map(hasilProdi));
  if (!daftar.length) return null;
  return DAFTAR_ASPEK.map((aspek) => {
    const isi = daftar.map((h) => h.aspek.find((a) => a.aspek === aspek)!);
    const jumlah = SKALA.map((_, i) => isi.reduce((n, a) => n + a.jumlah[i]!, 0));
    const semua = jumlah.reduce((a, b) => a + b, 0);
    return {
      aspek, persen: jumlah.map((n) => (semua ? Math.round((n / semua) * 1000) / 10 : 0)),
      rencana: [...new Set(isi.flatMap((a) => a.tindakLanjut?.rencana ?? []))].join("\n"),
    };
  });
}
