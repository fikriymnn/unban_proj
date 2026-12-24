import { z } from "zod";
import type { SemesterRingkas } from "./index.ts";

/* Kuesioner akhir semester. Aspeknya mengikuti Tabel 5 DKPS, bagiannya mengikuti elemen 16 LED LAMDIK IAPSK 3.0. */

export const DAFTAR_BAGIAN = ["DOSEN", "LAYANAN", "FASILITAS"] as const;
export type BagianKuesioner = (typeof DAFTAR_BAGIAN)[number];
export const LABEL_BAGIAN: Record<BagianKuesioner, string> = { DOSEN: "Dosen", LAYANAN: "Layanan administrasi", FASILITAS: "Fasilitas" };

export const DAFTAR_ASPEK = ["KEANDALAN", "DAYA_TANGGAP", "KEPASTIAN", "EMPATI", "SARANA"] as const;
export type AspekKepuasan = (typeof DAFTAR_ASPEK)[number];
export const LABEL_ASPEK: Record<AspekKepuasan, string> = {
  KEANDALAN: "Keandalan", DAYA_TANGGAP: "Daya tanggap", KEPASTIAN: "Kepastian", EMPATI: "Empati", SARANA: "Sarana dan prasarana",
};
export const URAIAN_ASPEK: Record<AspekKepuasan, string> = {
  KEANDALAN: "Dosen, staf, dan pengelola mampu memberi pelayanan yang baik",
  DAYA_TANGGAP: "Mahasiswa dibantu dengan cepat",
  KEPASTIAN: "Pelayanan sesuai dengan ketentuan",
  EMPATI: "Mahasiswa diperhatikan dan dihargai",
  SARANA: "Sarana dan prasarana cukup, mudah diakses, dan layak",
};

/** Nilai 1 sampai 4, dari yang terendah. */
export const SKALA = ["Kurang", "Cukup", "Baik", "Sangat baik"] as const;
/** Hasil satu kelas baru ditampilkan bila minimal sebanyak ini yang mengisi. */
export const MIN_PENGISI = 3;

const id = z.string().min(1).max(64);
const tanggalTutup = z.string("Pilih tanggal").regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal")
  .refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "Pilih tanggal");
const opsional = (maks: number, pesan: string) => z.string().trim().max(maks, pesan).nullish().transform((v) => v || null);

export const skemaPesertaKelas = z.object({ mahasiswaId: z.array(id).max(300).transform((v) => [...new Set(v)]) });
export const skemaNilaiDiumumkan = z.object({ diumumkan: z.boolean() });

export const skemaPertanyaan = z.object({
  pertanyaan: z.array(z.object({
    bagian: z.enum(DAFTAR_BAGIAN),
    aspek: z.enum(DAFTAR_ASPEK),
    teks: z.string().trim().min(10, "Pertanyaan minimal 10 huruf").max(250, "Paling panjang 250 huruf"),
  })).min(1).max(60, "Paling banyak 60 pertanyaan"),
}).superRefine(({ pertanyaan }, ctx) => {
  for (const b of DAFTAR_BAGIAN)
    if (!pertanyaan.some((p) => p.bagian === b)) ctx.addIssue({ code: "custom", path: ["pertanyaan"], message: `Bagian ${LABEL_BAGIAN[b]} perlu minimal satu pertanyaan` });
});
export type DataPertanyaan = z.output<typeof skemaPertanyaan>["pertanyaan"][number];

export const skemaBukaKuesioner = z.object({ semesterId: id, tutup: tanggalTutup });
export const skemaTutupKuesioner = z.object({ tutup: tanggalTutup });

/** Kode pertanyaan dan jawabannya. Kelengkapannya diperiksa server menurut pertanyaan periode itu. */
export const skemaJawaban = z.object({
  kunci: z.string().min(1).max(100),
  nilai: z.record(z.string().max(10), z.number().int().min(1).max(4)),
  komentar: opsional(1000, "Paling panjang 1.000 huruf"),
});

export const DAFTAR_STATUS_RENCANA = ["DIRENCANAKAN", "BERJALAN", "SELESAI"] as const;
export type StatusRencana = (typeof DAFTAR_STATUS_RENCANA)[number];
export const LABEL_STATUS_RENCANA: Record<StatusRencana, string> = { DIRENCANAKAN: "Direncanakan", BERJALAN: "Sedang berjalan", SELESAI: "Selesai" };
export const skemaRencanaKepuasan = z.object({
  rencana: z.string().trim().min(10, "Tulis rencananya, minimal 10 huruf").max(600, "Paling panjang 600 huruf"),
  penanggungJawab: opsional(150, "Terlalu panjang"),
  status: z.enum(DAFTAR_STATUS_RENCANA),
  pelaksanaan: opsional(1000, "Paling panjang 1.000 huruf"),
}).refine((r) => r.status !== "SELESAI" || r.pelaksanaan, { path: ["pelaksanaan"], message: "Tulis apa yang sudah dilakukan" });
export type RencanaKepuasan = z.output<typeof skemaRencanaKepuasan>;

// Bentuk jawaban API

/** Pertanyaan yang sudah disalin ke satu periode. */
export interface PertanyaanPeriode extends DataPertanyaan { kode: string }
export interface PesertaRinci { mahasiswaId: string; nama: string; nim: string; angkatan: number; ikut: boolean }

export interface FormulirKuesioner { kunci: string; bagian: BagianKuesioner; /** Mata kuliah dan kelasnya. */ kelas: string | null; dosen: string | null; sudah: boolean }
export interface KuesionerSaya { id: string; semester: SemesterRingkas; tutup: string; formulir: FormulirKuesioner[]; pertanyaan: PertanyaanPeriode[] }

/** Jumlah dan persentase jawaban, urut dari Kurang sampai Sangat baik. */
export interface Sebaran { jumlah: number[]; persen: number[] }
export interface RekapPertanyaan extends Sebaran { teks: string }
export interface RekapAspek extends Sebaran { aspek: AspekKepuasan; tindakLanjut: RencanaKepuasan | null }
export interface HasilProdi {
  periodeId: string; semester: SemesterRingkas; terbitPada: string;
  pengisi: number; peserta: number;
  /** Penilaian dosen yang tidak dihitung karena pengisinya terlalu sedikit. */
  tidakDihitung: number;
  aspek: RekapAspek[]; layanan: RekapPertanyaan[]; fasilitas: RekapPertanyaan[];
}
/** `pertanyaan` null bila pengisinya kurang dari MIN_PENGISI. */
export interface HasilKelas { kelasId: string; kelas: string; dosen: string; pengisi: number; peserta: number; pertanyaan: RekapPertanyaan[] | null }
export interface EvaluasiSaya { semester: SemesterRingkas; kelas: HasilKelas[] }

export type StatusKuesioner = "TERBUKA" | "DITUTUP" | "TERBIT";
export interface PeriodeRingkas { id: string; semester: SemesterRingkas; tutup: string; status: StatusKuesioner; terisi: number; total: number }
export interface KelasKuesioner { id: string; nama: string; pengampu: number; peserta: number }
export interface KuesionerAdmin {
  periode: PeriodeRingkas[];
  /** Semester yang belum punya kuesioner, beserta kelasnya. */
  persiapan: { semester: SemesterRingkas; kelas: KelasKuesioner[] }[];
}
export interface PeriodeRinci extends PeriodeRingkas {
  mahasiswa: { nama: string; nim: string; terisi: number; total: number }[];
  syarat: { ditutup: boolean; semesterBerakhir: boolean; kelas: { id: string; nama: string; nilai: "TERVERIFIKASI" | "DIUMUMKAN" | null }[] };
  bolehTerbit: boolean;
  hasil: (HasilProdi & { kelas: HasilKelas[]; komentar: { bagian: BagianKuesioner; isi: string }[] }) | null;
}

/** Yang tampil di website: tingkat prodi saja, tanpa penanggung jawab. */
export interface KepuasanPublik {
  semester: string; pengisi: number; peserta: number;
  aspek: { nama: string; uraian: string; persen: number[]; rencana: string | null }[];
}
