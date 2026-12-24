import { z } from "zod";
import type { DokumenSama } from "./arsip.ts";

export * from "./arsip.ts";
export * from "./evaluasi.ts";
export * from "./akreditasi.ts";
export * from "./kegiatan.ts";
export * from "./surat.ts";
export * from "./website.ts";

export const DAFTAR_PERAN = ["ADMIN", "DOSEN", "MAHASISWA"] as const;
export type Peran = (typeof DAFTAR_PERAN)[number];
export const LABEL_PERAN: Record<Peran, string> = {
  ADMIN: "Admin prodi",
  DOSEN: "Dosen",
  MAHASISWA: "Mahasiswa",
};

export const DAFTAR_STATUS_MAHASISWA = ["AKTIF", "CUTI", "LULUS", "KELUAR"] as const;
export type StatusMahasiswa = (typeof DAFTAR_STATUS_MAHASISWA)[number];
export const LABEL_STATUS_MAHASISWA: Record<StatusMahasiswa, string> = {
  AKTIF: "Aktif",
  CUTI: "Cuti",
  LULUS: "Lulus",
  KELUAR: "Keluar",
};

export type JenisSemester = "GANJIL" | "GENAP";
export const LABEL_SEMESTER: Record<JenisSemester, string> = { GANJIL: "Ganjil", GENAP: "Genap" };
export const namaTahunAkademik = (tahunMulai: number) => `${tahunMulai}/${tahunMulai + 1}`;

export const PANJANG_SANDI_MIN = 10;
export const PANJANG_SANDI_MAKS = 128;

/** Isian kosong dari formulir disimpan sebagai null, supaya kolom unik tidak bentrok. */
const opsional = <T extends z.ZodType<string, string>>(skema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), skema.nullable().default(null));

const nama = z.string().trim().min(2, "Nama minimal 2 huruf").max(150, "Nama terlalu panjang");
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(190, "Email terlalu panjang")
  .pipe(z.email("Tulis alamat email yang lengkap, misalnya nama@kampus.ac.id"));
export const skemaSandi = z
  .string()
  .min(PANJANG_SANDI_MIN, `Password minimal ${PANJANG_SANDI_MIN} karakter`)
  .max(PANJANG_SANDI_MAKS, "Password terlalu panjang");

const telepon = opsional(z.string().trim().regex(/^[+\d][\d\s-]{7,19}$/, "Nomor telepon berisi 8–20 angka"));
const nomorInduk = (label: string, panjang: number) =>
  opsional(z.string().trim().regex(new RegExp(`^\\d{${panjang}}$`), `${label} terdiri dari ${panjang} angka`));
const gelar = opsional(z.string().trim().max(60, "Gelar terlalu panjang"));

export const skemaDosen = z.object({
  nip: nomorInduk("NIP", 18),
  nidn: nomorInduk("NIDN", 10),
  nuptk: nomorInduk("NUPTK", 16),
  gelarDepan: gelar,
  gelarBelakang: gelar,
  telepon,
});
export type DataDosen = z.infer<typeof skemaDosen>;

export const skemaMahasiswa = z.object({
  nim: z.string().trim().min(3, "NIM wajib diisi").max(30, "NIM terlalu panjang"),
  angkatan: z.coerce.number("Tulis tahun angkatan").int().min(2000, "Tahun angkatan tidak sesuai").max(2100, "Tahun angkatan tidak sesuai"),
  status: z.enum(DAFTAR_STATUS_MAHASISWA).default("AKTIF"),
  telepon,
});
export type DataMahasiswa = z.infer<typeof skemaMahasiswa>;

export const skemaPengguna = z
  .object({
    nama,
    email,
    peran: z
      .array(z.enum(DAFTAR_PERAN))
      .min(1, "Pilih minimal satu peran")
      .transform((p) => [...new Set(p)]),
    dosen: skemaDosen.optional(),
    mahasiswa: skemaMahasiswa.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.peran.includes("DOSEN") && !v.dosen)
      ctx.addIssue({ code: "custom", path: ["dosen"], message: "Lengkapi data dosen" });
    if (v.peran.includes("MAHASISWA") && !v.mahasiswa)
      ctx.addIssue({ code: "custom", path: ["mahasiswa"], message: "Lengkapi data mahasiswa" });
  });
export type DataPengguna = z.infer<typeof skemaPengguna>;

/** Yang boleh diubah sendiri. Nama, email, dan NIM hanya diubah admin karena dipakai di surat. */
export const skemaProfilSendiri = z.object({
  dosen: skemaDosen.optional(),
  mahasiswa: z.object({ telepon }).optional(),
});
export type DataProfilSendiri = z.infer<typeof skemaProfilSendiri>;

export const skemaStatusAkun = z.object({ aktif: z.boolean() });

export const skemaGantiSandi = z.object({
  sandiLama: z.string().min(1, "Tulis password yang sekarang").max(PANJANG_SANDI_MAKS),
  sandiBaru: skemaSandi,
});

export const skemaRentang = z
  .object({ tanggalMulai: z.iso.date("Isi tanggal mulai"), tanggalSelesai: z.iso.date("Isi tanggal selesai") })
  .refine((v) => v.tanggalMulai < v.tanggalSelesai, {
    path: ["tanggalSelesai"],
    message: "Tanggal selesai harus setelah tanggal mulai",
  });

export const skemaTahunAkademik = z
  .object({
    tahunMulai: z.coerce.number("Tulis tahun mulai").int().min(2000, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai"),
    ganjil: skemaRentang,
    genap: skemaRentang,
  })
  .refine((v) => v.ganjil.tanggalSelesai < v.genap.tanggalMulai, {
    path: ["genap", "tanggalMulai"],
    message: "Semester genap harus dimulai setelah semester ganjil selesai",
  });

// Bentuk jawaban API

export interface SemesterRingkas {
  id: string;
  jenis: JenisSemester;
  tahunMulai: number;
  tanggalMulai: string;
  tanggalSelesai: string;
  aktif: boolean;
}
export interface TahunAkademikRinci {
  id: string;
  tahunMulai: number;
  semester: SemesterRingkas[];
}
export interface PenggunaRinci {
  id: string;
  nama: string;
  email: string;
  aktif: boolean;
  /** Pengguna sudah pernah membuat sandi. */
  sudahAktivasi: boolean;
  peran: Peran[];
  dosen: DataDosen | null;
  mahasiswa: DataMahasiswa | null;
}
export interface Saya {
  id: string;
  nama: string;
  email: string;
  peran: Peran[];
  dosen: DataDosen | null;
  mahasiswa: DataMahasiswa | null;
  semesterAktif: SemesterRingkas | null;
}
export interface TautanSandi {
  tautan: string;
  berlakuSampai: string;
}
/** `terlambat` bila yang terakhir berhasil sudah lebih dari 26 jam. */
export interface KeadaanCadangan { terakhir: string | null; luar: string | null; terlambat: boolean; luarTerlambat: boolean }
export interface CatatanRiwayat {
  id: string;
  aksi: string;
  pelaku: string | null;
  objek: string;
  namaObjek: string | null;
  rincian: { kolom?: string[]; peran?: Peran[]; aktif?: boolean; nama?: string } | null;
  waktu: string;
}
export interface GalatApi {
  kode: string;
  pesan: string;
  /** Pesan per isian, kuncinya jalur seperti "mahasiswa.nim". */
  isian?: Record<string, string>;
  dokumenSama?: DokumenSama;
}

export const namaLengkap = (nama: string, dosen: Pick<DataDosen, "gelarDepan" | "gelarBelakang"> | null) =>
  [[dosen?.gelarDepan, nama].filter(Boolean).join(" "), dosen?.gelarBelakang].filter(Boolean).join(", ");
