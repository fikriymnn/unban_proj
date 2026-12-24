import { z } from "zod";
import type { DokumenRingkas, Kriteria } from "./arsip.ts";
import type { SemesterRingkas } from "./index.ts";

/* Bukti akreditasi. Elemennya mengikuti LED, tabelnya mengikuti DKPS LAMDIK IAPSK 3.0 program sarjana. */

/** Baris Tabel 29 DKPS, urut dari atas. */
export const DAFTAR_MEDIA = [
  "JURNAL_NASIONAL", "JURNAL_TERAKREDITASI", "JURNAL_INTERNASIONAL", "JURNAL_BEREPUTASI", "SEMINAR_WILAYAH", "SEMINAR_NASIONAL",
  "SEMINAR_INTERNASIONAL", "MEDIA_WILAYAH", "MEDIA_NASIONAL", "MEDIA_INTERNASIONAL",
] as const;
export type MediaPublikasi = (typeof DAFTAR_MEDIA)[number];
export const LABEL_MEDIA: Record<MediaPublikasi, string> = {
  JURNAL_NASIONAL: "Jurnal nasional tidak terakreditasi",
  JURNAL_TERAKREDITASI: "Jurnal nasional terakreditasi atau karya monumental nasional",
  JURNAL_INTERNASIONAL: "Jurnal internasional",
  JURNAL_BEREPUTASI: "Jurnal internasional bereputasi atau karya monumental internasional",
  SEMINAR_WILAYAH: "Seminar wilayah, lokal, atau perguruan tinggi",
  SEMINAR_NASIONAL: "Seminar nasional",
  SEMINAR_INTERNASIONAL: "Seminar internasional",
  MEDIA_WILAYAH: "Tulisan di media massa wilayah",
  MEDIA_NASIONAL: "Tulisan di media massa nasional",
  MEDIA_INTERNASIONAL: "Tulisan di media massa internasional",
};

export const DAFTAR_STATUS_ELEMEN = ["KOSONG", "ADA_BUKTI", "CUKUP", "BELUM_BERLAKU"] as const;
export type StatusElemen = (typeof DAFTAR_STATUS_ELEMEN)[number];
export const LABEL_STATUS_ELEMEN: Record<StatusElemen, string> = {
  KOSONG: "Kosong", ADA_BUKTI: "Ada bukti", CUKUP: "Cukup", BELUM_BERLAKU: "Belum berlaku",
};

export const nomorElemen = z.coerce.number().int().min(1).max(65);
/** penilaian null berarti statusnya kembali dihitung dari dokumennya. */
export const skemaNilaiElemen = z
  .object({
    penilaian: z.enum(["CUKUP", "BELUM_BERLAKU"]).nullable(),
    catatan: z.string().trim().max(1000, "Paling panjang 1.000 huruf").default("").transform((v) => v || null),
  })
  .refine((v) => v.penilaian !== "BELUM_BERLAKU" || (v.catatan?.length ?? 0) >= 5, { path: ["catatan"], message: "Tulis alasannya, misalnya belum ada lulusan" });
export const skemaBuktiTambahan = z.object({ dokumenId: z.string().min(1).max(64) });

const tanggal = z.union([z.literal(""), z.iso.date("Pilih tanggal")]).nullable().transform((v) => v || null);
export const skemaPengaturanAkreditasi = z
  .object({
    tanggalPengajuan: tanggal,
    targetBukti: tanggal,
    /** null berarti mengikuti tanggal pengajuan. */
    tsMulai: z.coerce.number().int().min(2000, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai").nullable(),
  })
  .refine((v) => !v.targetBukti || !v.tanggalPengajuan || v.targetBukti <= v.tanggalPengajuan, {
    path: ["targetBukti"], message: "Target bukti lengkap harus sebelum tanggal pengajuan",
  });

/** TS adalah tahun akademik penuh terakhir saat pengajuan. Tahun akademik dianggap berakhir 31 Agustus. */
export const usulanTs = (tanggalPengajuan: string) => {
  const [tahun, bulan] = tanggalPengajuan.split("-").map(Number) as [number, number];
  return bulan >= 9 ? tahun - 1 : tahun - 2;
};

export const skemaEksporDkps = z.object({ ts: z.coerce.number().int().min(2000).max(2100).optional() });
export const skemaEksporZip = z.object({
  kriteria: z.coerce.number().int().min(1).max(9).optional(),
  rahasia: z.enum(["ya"]).optional(),
});

// Bentuk jawaban API

export interface PengaturanAkreditasi {
  tanggalPengajuan: string | null;
  targetBukti: string | null;
  /** Pilihan kaprodi; null berarti memakai usulan. */
  tsMulai: number | null;
  /** Yang berlaku sekarang. */
  ts: number;
}
export interface ElemenRingkas {
  nomor: number;
  nama: string;
  bukti: string;
  /** Nomor halaman tercetak di Buku 3. */
  halaman: number;
  status: StatusElemen;
  catatan: string | null;
  /** Pernah ditandai cukup, tetapi semua bukti yang dinilai waktu itu sudah tidak berlaku. */
  perluDinilaiUlang: boolean;
  /** Dokumen terverifikasi, ditambah hasil kuesioner yang sudah terbit untuk elemen 16. */
  terverifikasi: number;
  /** Dokumen yang ada tetapi belum terverifikasi. */
  belum: number;
}
export interface PetaBukti {
  pengaturan: PengaturanAkreditasi;
  kriteria: (Kriteria & { elemen: ElemenRingkas[] })[];
}
export interface BuktiElemen {
  dokumen: DokumenRingkas;
  /** Ditambahkan kaprodi, jadi bisa dilepas. Selain itu mengikuti jenis dokumennya. */
  tambahan: boolean;
}
export interface ElemenRinci extends ElemenRingkas {
  kriteria: Kriteria;
  dokumen: BuktiElemen[];
  kuesioner: { id: string; semester: SemesterRingkas }[];
  /** Jenis dokumen prodi yang cocok untuk elemen ini. Kosong berarti semua jenis boleh. */
  jenisProdi: string[];
}

export interface TabelDkps {
  nomor: number;
  nama: string;
  jumlah: number;
  /** Yang masih perlu dilengkapi di Excel. Kosong bila sudah terisi penuh. */
  lengkapi: string | null;
}
export interface JumlahFile { jumlah: number; ukuran: number; rahasia: number; ukuranRahasia: number }
export interface IsiEkspor {
  ts: number;
  tabel: TabelDkps[];
  /** Publikasi terverifikasi yang jenis medianya belum diisi, jadi belum masuk Tabel 29. */
  publikasiTanpaMedia: { id: string; judul: string }[];
  /** `jumlah` dan `ukuran` tidak termasuk dokumen rahasia. Satu dokumen bisa muncul di beberapa kriteria, tetapi sekali di `semua`. */
  zip: { semua: JumlahFile; kriteria: (Kriteria & JumlahFile)[]; sedangDibuat: boolean };
}
