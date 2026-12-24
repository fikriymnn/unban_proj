import { z } from "zod";
import type { DokumenPerJenis } from "./arsip.ts";

/** Kolom dan pengelompokannya mengikuti Tabel 27, 28, 32, dan 33 DKPS LAMDIK (IAPSK 3.0, program sarjana). */
export const DAFTAR_JENIS_KEGIATAN = ["PENELITIAN", "PKM"] as const;
export type JenisKegiatan = (typeof DAFTAR_JENIS_KEGIATAN)[number];
export const LABEL_KEGIATAN: Record<JenisKegiatan, string> = { PENELITIAN: "Penelitian", PKM: "PkM" };

export const DAFTAR_SUMBER_DANA = ["PERGURUAN_TINGGI", "MANDIRI", "DALAM_NEGERI", "LUAR_NEGERI"] as const;
export type SumberDana = (typeof DAFTAR_SUMBER_DANA)[number];
export const LABEL_SUMBER_DANA: Record<SumberDana, string> = {
  PERGURUAN_TINGGI: "Perguruan tinggi",
  MANDIRI: "Mandiri (biaya dosen)",
  DALAM_NEGERI: "Lembaga dalam negeri",
  LUAR_NEGERI: "Lembaga luar negeri",
};
/** Untuk dua sumber ini nama lembaganya wajib diisi. */
export const dariLembagaLain = (s: SumberDana) => s === "DALAM_NEGERI" || s === "LUAR_NEGERI";

export const DAFTAR_STATUS_KEGIATAN = ["DIUSULKAN", "BERJALAN", "SELESAI"] as const;
export type StatusKegiatan = (typeof DAFTAR_STATUS_KEGIATAN)[number];
export const LABEL_STATUS_KEGIATAN: Record<StatusKegiatan, string> = { DIUSULKAN: "Diusulkan", BERJALAN: "Berjalan", SELESAI: "Selesai" };

const id = z.string().min(1).max(64);
const kosongJadiNull = (v: string) => v || null;
/** "Rp 15.000.000" dan "15000000" sama-sama diterima. Kosong tidak dianggap nol, supaya tidak ada yang terlewat. */
const rupiah = z.preprocess(
  (v) => {
    if (typeof v !== "string") return v;
    const angka = v.replace(/^\s*rp/i, "").replace(/[.\s]/g, "");
    return /^\d+$/.test(angka) ? Number(angka) : undefined;
  },
  z.number("Tulis jumlah dana dalam rupiah, atau 0 bila tidak ada").int("Tulis tanpa sen").min(0, "Dana tidak bisa minus").max(1e12, "Jumlah dana terlalu besar"),
);

export const skemaKegiatan = z
  .object({
    jenis: z.enum(DAFTAR_JENIS_KEGIATAN),
    judul: z.string().trim().min(5, "Judul minimal 5 huruf").max(300, "Judul terlalu panjang"),
    tahunMulai: z.coerce.number("Pilih tahun akademik").int().min(2000, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai"),
    sumberDana: z.enum(DAFTAR_SUMBER_DANA, "Pilih sumber dana"),
    namaPendana: z.string().trim().max(150, "Nama terlalu panjang").default("").transform(kosongJadiNull),
    dana: rupiah,
    status: z.enum(DAFTAR_STATUS_KEGIATAN, "Pilih status"),
    /** null bila ketuanya bukan dosen prodi ini. */
    ketuaId: id.nullable(),
    anggota: z.array(id).max(50),
    mahasiswa: z
      .array(z.object({ mahasiswaId: id, peran: z.string().trim().max(300, "Terlalu panjang").default("").transform(kosongJadiNull) }))
      .max(100)
      .refine((m) => new Set(m.map((x) => x.mahasiswaId)).size === m.length, "Ada mahasiswa yang tertulis dua kali"),
  })
  .transform((v) => ({ ...v, anggota: [...new Set(v.anggota)].filter((d) => d !== v.ketuaId), namaPendana: dariLembagaLain(v.sumberDana) ? v.namaPendana : null }))
  .superRefine((v, ctx) => {
    if (dariLembagaLain(v.sumberDana) && !v.namaPendana)
      ctx.addIssue({ code: "custom", path: ["namaPendana"], message: "Tulis nama lembaganya" });
    if (!v.ketuaId && !v.anggota.length)
      ctx.addIssue({ code: "custom", path: ["anggota"], message: "Pilih minimal satu dosen prodi" });
  });
export type DataKegiatan = z.output<typeof skemaKegiatan>;

// Bentuk jawaban API

export interface KegiatanRingkas {
  id: string;
  jenis: JenisKegiatan;
  judul: string;
  tahunMulai: number;
  sumberDana: SumberDana;
  namaPendana: string | null;
  /** Rupiah. */
  dana: number;
  status: StatusKegiatan;
  /** Ketua di urutan pertama. */
  dosen: { dosenId: string; nama: string; ketua: boolean }[];
  mahasiswa: { mahasiswaId: string; nama: string; nim: string; peran: string | null }[];
  jumlahDokumen: number;
}
export interface KegiatanRinci {
  kegiatan: KegiatanRingkas;
  daftar: DokumenPerJenis[];
  bolehHapus: boolean;
}
export interface PilihanAnggota {
  dosen: { dosenId: string; nama: string }[];
  mahasiswa: { mahasiswaId: string; nama: string; nim: string }[];
  /** Data dosen milik akun ini, bila ada. */
  saya: string | null;
}
