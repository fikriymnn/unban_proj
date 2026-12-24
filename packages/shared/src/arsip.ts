export { ukuranFile } from "./ukuran.ts";
import { z } from "zod";
import { DAFTAR_MEDIA, type MediaPublikasi, nomorElemen } from "./akreditasi.ts";
import type { SemesterRingkas } from "./index.ts";
import type { JenisKegiatan } from "./kegiatan.ts";

/** Menentukan di mana sebuah jenis dokumen dipakai, dan siapa yang mengelolanya. */
export const DAFTAR_MODUL = ["KELAS", "PENELITIAN", "PKM", "DOSEN", "PRODI"] as const;
export type ModulDokumen = (typeof DAFTAR_MODUL)[number];
export const LABEL_MODUL: Record<ModulDokumen, string> = {
  KELAS: "Perkuliahan",
  PENELITIAN: "Penelitian",
  PKM: "PkM",
  DOSEN: "Dokumen dosen",
  PRODI: "Dokumen prodi",
};
/** Sifat jenis dokumen yang hanya berlaku di modul tertentu. */
export const SIFAT_MODUL = {
  daftarPeriksa: (m: ModulDokumen) => m === "KELAS",
  perSemester: (m: ModulDokumen) => m === "DOSEN" || m === "PRODI",
  terlihatMahasiswa: (m: ModulDokumen) => m === "KELAS" || m === "PRODI",
};

export const DAFTAR_AKSES = ["PUBLIK", "INTERNAL", "RAHASIA"] as const;
export type TingkatAkses = (typeof DAFTAR_AKSES)[number];
export const LABEL_AKSES: Record<TingkatAkses, string> = { PUBLIK: "Publik", INTERNAL: "Internal", RAHASIA: "Rahasia" };
const PEMBUKA_RAHASIA: Record<ModulDokumen, string> = {
  KELAS: "Hanya admin prodi, pemilik, dan dosen pengampu",
  PENELITIAN: "Hanya admin prodi, pemilik, dan dosen di tim penelitiannya",
  PKM: "Hanya admin prodi, pemilik, dan dosen di tim PkM-nya",
  DOSEN: "Hanya admin prodi dan pemilik",
  PRODI: "Hanya admin prodi",
};
export function keteranganAkses(akses: TingkatAkses, modul: ModulDokumen, untukMahasiswa: boolean) {
  if (akses === "PUBLIK") return "Boleh dilihat siapa saja setelah diverifikasi";
  if (akses === "RAHASIA") return PEMBUKA_RAHASIA[modul];
  return `${modul === "PRODI" ? "Dosen" : "Dosen lain"}${untukMahasiswa ? " dan mahasiswa" : ""} bisa membuka setelah diverifikasi`;
}

export const DAFTAR_STATUS_VERSI = ["DRAF", "DIAJUKAN", "TERVERIFIKASI", "DIKEMBALIKAN"] as const;
export type StatusVersi = (typeof DAFTAR_STATUS_VERSI)[number];
export const LABEL_STATUS_VERSI: Record<StatusVersi, string> = {
  DRAF: "Draf",
  DIAJUKAN: "Menunggu diperiksa",
  TERVERIFIKASI: "Terverifikasi",
  DIKEMBALIKAN: "Perlu diperbaiki",
};

export const UKURAN_FILE_MAKS_MB = 25;
export const UKURAN_FILE_MAKS = UKURAN_FILE_MAKS_MB * 1024 * 1024;
const OOXML = "application/vnd.openxmlformats-officedocument";
/** Tipe yang diterima, menurut akhiran nama file. */
export const TIPE_FILE: Record<string, string> = {
  pdf: "application/pdf",
  docx: `${OOXML}.wordprocessingml.document`,
  xlsx: `${OOXML}.spreadsheetml.sheet`,
  pptx: `${OOXML}.presentationml.presentation`,
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};
export const LABEL_TIPE_FILE = "PDF, DOCX, XLSX, PPTX, JPG, atau PNG";
/** Bisa dibuka langsung di browser. Tipe lain selalu di-download. */
export const BISA_DITAMPILKAN = new Set(["application/pdf", "image/jpeg", "image/png"]);
export const akhiranFile = (nama: string) => /\.([a-z0-9]+)$/i.exec(nama)?.[1]?.toLowerCase() ?? "";

const id = z.string().min(1).max(64);
const judul = z.string().trim().min(3, "Judul minimal 3 huruf").max(180, "Judul terlalu panjang");
const nomorKriteria = z
  .array(z.coerce.number().int().min(1).max(9))
  .max(9)
  .transform((k) => [...new Set(k)].sort((a, b) => a - b));
/** DOI dilengkapi menjadi link. Selain http(s) ditolak, supaya link tidak bisa menjalankan skrip. */
const tautan = z
  .string()
  .trim()
  .max(480, "Link terlalu panjang")
  .transform((v) => v.replace(/^(?:doi:\s*)?(10\.\d{4,9}\/\S+)$/i, "https://doi.org/$1"))
  .refine((v) => !v || z.url({ protocol: /^https?$/ }).safeParse(v).success, "Tulis link lengkap yang diawali https://, atau nomor DOI")
  .transform((v) => v || null);
const semesterId = z.string().min(1, "Pilih semester").max(64);
/** Untuk Tabel 29 DKPS. Buku dan karya lain di luar daftar media dibiarkan kosong. */
const kosongJadiNull = (v: unknown) => (v === "" ? null : v);
const publikasi = {
  mediaPublikasi: z.preprocess(kosongJadiNull, z.enum(DAFTAR_MEDIA, "Pilih jenis media").nullable()).optional(),
  tahunTerbit: z.preprocess(kosongJadiNull, z.coerce.number().int().min(2000, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai").nullable()).optional(),
};
/** Tahunnya wajib bila jenis medianya diisi, karena Tabel 29 dihitung per tahun. */
const tahunLengkap = (v: { mediaPublikasi?: MediaPublikasi | null | undefined; tahunTerbit?: number | null | undefined }) => !v.mediaPublikasi || !!v.tahunTerbit;
const TANPA_TAHUN = { path: ["tahunTerbit"], message: "Pilih tahun akademik terbitnya" };

export const skemaMataKuliah = z.object({
  kode: z.string().trim().toUpperCase().min(2, "Kode wajib diisi").max(20, "Kode terlalu panjang"),
  nama: z.string().trim().min(3, "Nama wajib diisi").max(150, "Nama terlalu panjang"),
  sks: z.coerce.number("Tulis jumlah SKS").int().min(1, "SKS antara 1 dan 12").max(12, "SKS antara 1 dan 12"),
  semesterKe: z.coerce.number("Tulis semester").int().min(1, "Semester antara 1 dan 8").max(8, "Semester antara 1 dan 8"),
});

const namaKelas = z.string().trim().min(1, "Nama kelas wajib diisi").max(20, "Nama kelas terlalu panjang");
const pengampu = z
  .array(id)
  .min(1, "Pilih minimal satu dosen")
  .transform((p) => [...new Set(p)]);
export const skemaKelas = z.object({
  mataKuliahId: z.string().min(1, "Pilih mata kuliah").max(64),
  semesterId: z.string().min(1, "Pilih semester").max(64),
  nama: namaKelas,
  pengampu,
});
export const skemaUbahKelas = z.object({ nama: namaKelas, pengampu });

export const skemaJenisDokumen = z.object({
  modul: z.enum(DAFTAR_MODUL),
  nama: z.string().trim().min(2, "Nama wajib diisi").max(60, "Nama terlalu panjang"),
  daftarPeriksa: z.boolean(),
  perSemester: z.boolean(),
  aksesBawaan: z.enum(DAFTAR_AKSES),
  selaluRahasia: z.boolean(),
  terlihatMahasiswa: z.boolean(),
  aktif: z.boolean(),
  kriteria: nomorKriteria,
});

const centang = z.enum(["ya", "tidak"]).default("tidak").transform((v) => v === "ya");
/** Isian yang menyertai file. Semuanya teks karena dikirim sebagai multipart. */
export const skemaUploadBaru = z.object({
  jenisId: id,
  judul,
  /** Wajib untuk jenis yang dibuat per semester, seperti BKD. */
  semesterId: semesterId.optional(),
  tautan: tautan.optional(),
  ...publikasi,
  /** Elemen akreditasi tambahan. Hanya dipakai saat kaprodi meng-upload dokumen prodi. */
  elemen: nomorElemen.optional(),
  ajukan: centang,
  tetapUpload: centang,
}).refine(tahunLengkap, TANPA_TAHUN);
export const skemaUploadVersi = z.object({ ajukan: centang, tetapUpload: centang });

export const skemaUbahDokumen = z.object({
  judul,
  akses: z.enum(DAFTAR_AKSES),
  semesterId: semesterId.optional(),
  tautan: tautan.optional(),
  /** Hanya admin yang boleh mengubah kriteria; dari dosen diabaikan. */
  kriteria: nomorKriteria.optional(),
  ...publikasi,
}).refine(tahunLengkap, TANPA_TAHUN);
export const skemaKaitkanKelas = z.object({ kelasId: id });
export const skemaKaitkanKegiatan = z.object({ kegiatanId: id });

export const skemaPutusan = z
  .object({
    putusan: z.enum(["VERIFIKASI", "KEMBALIKAN"]),
    catatan: z.string().trim().max(2000, "Catatan terlalu panjang").default(""),
  })
  .refine((v) => v.putusan === "VERIFIKASI" || v.catatan.length >= 5, {
    path: ["catatan"],
    message: "Tulis apa yang perlu diperbaiki",
  });

export const skemaCariDokumen = z.object({
  cari: z.string().trim().max(100).default(""),
  modul: z.enum(DAFTAR_MODUL).optional(),
  jenisId: id.optional(),
  semesterId: id.optional(),
  status: z.enum(DAFTAR_STATUS_VERSI).optional(),
  milikSaya: z.enum(["ya"]).optional(),
  halaman: z.coerce.number().int().min(1).max(10_000).default(1),
});

// Bentuk jawaban API

export interface MataKuliahRinci {
  id: string;
  kode: string;
  nama: string;
  sks: number;
  semesterKe: number;
  jumlahKelas: number;
}
export interface Kriteria {
  nomor: number;
  nama: string;
}
export interface JenisDokumenRinci {
  id: string;
  modul: ModulDokumen;
  nama: string;
  daftarPeriksa: boolean;
  /** Semesternya wajib diisi saat upload. */
  perSemester: boolean;
  aksesBawaan: TingkatAkses;
  selaluRahasia: boolean;
  terlihatMahasiswa: boolean;
  aktif: boolean;
  /** Punya isian jenis media dan tahun terbit. */
  publikasi: boolean;
  kriteria: number[];
}
export interface KelasRingkas {
  id: string;
  nama: string;
  mataKuliah: { id: string; kode: string; nama: string; sks: number };
  semester: SemesterRingkas;
  pengampu: { dosenId: string; nama: string }[];
  /** Jumlah jenis dokumen di daftar periksa. */
  wajib: number;
  /** Yang sudah diajukan atau terverifikasi. */
  masuk: number;
  terverifikasi: number;
  /** Nama jenis dokumen yang belum diajukan. */
  belum: string[];
}
export interface VersiRingkas {
  id: string;
  nomor: number;
  namaAsli: string;
  mime: string;
  ukuran: number;
  status: StatusVersi;
  catatan: string | null;
  waktu: string;
}
export interface VersiRinci extends VersiRingkas {
  pengupload: string;
  pemeriksa: string | null;
  diperiksaPada: string | null;
}
export interface DokumenRingkas {
  id: string;
  judul: string;
  jenis: { id: string; nama: string; modul: ModulDokumen };
  pemilik: string;
  akses: TingkatAkses;
  kelas: { id: string; label: string; semester: SemesterRingkas }[];
  kegiatan: { id: string; judul: string; jenis: JenisKegiatan }[];
  /** Hanya untuk dokumen dosen dan prodi yang dibuat per semester. */
  semester: SemesterRingkas | null;
  /** Versi terbaru yang boleh dilihat akun ini. */
  versi: VersiRingkas;
  /** Nomor versi terverifikasi yang berlaku sebagai bukti, bila ada. */
  versiSah: number | null;
}
export interface DokumenRinci extends DokumenRingkas {
  versiSemua: VersiRinci[];
  kriteria: Kriteria[];
  /** Elemen akreditasi yang dibuktikan dokumen ini. */
  elemen: { nomor: number; nama: string; tambahan: boolean }[];
  /** null bila jenisnya bukan publikasi. */
  publikasi: { media: MediaPublikasi | null; tahunTerbit: number | null } | null;
  tautan: string | null;
  aksesDikunci: boolean;
  /** Jenisnya dibagikan ke mahasiswa setelah diverifikasi, selama tidak rahasia. */
  untukMahasiswa: boolean;
  bolehKelola: boolean;
  /** Terisi bila berasal dari surat yang terbit. Filenya mengikuti surat itu, jadi tidak bisa diganti dari arsip. */
  dariSurat: { id: string; nomor: string | null } | null;
  /** Dosen lain yang tercantum, selain pemilik. */
  dosenLain: string[];
}
export interface HalamanDokumen {
  dokumen: DokumenRingkas[];
  jumlah: number;
  halaman: number;
  perHalaman: number;
}
export interface PilihanSaringan {
  jenis: { id: string; nama: string; modul: ModulDokumen }[];
  semester: SemesterRingkas[];
}
export interface DokumenPerJenis {
  jenis: JenisDokumenRinci;
  dokumen: DokumenRingkas[];
}
export interface KelasRinci {
  kelas: KelasRingkas;
  daftar: DokumenPerJenis[];
}
export interface DokumenSampah {
  id: string;
  judul: string;
  jenis: string;
  pemilik: string;
  dihapusOleh: string | null;
  dihapusPada: string;
  jumlahVersi: number;
}
/** Menyertai galat FILE_SUDAH_ADA. */
export interface DokumenSama {
  id: string;
  judul: string;
  /** Dokumen itu bisa langsung dipakai di kelas atau kegiatan tujuan. */
  bisaDipakai: boolean;
}

export const labelKelas = (k: { nama: string; mataKuliah: { nama: string } }) => `${k.mataKuliah.nama} (${k.nama})`;
