import { z } from "zod";

export const DAFTAR_STATUS_SURAT = ["DIAJUKAN", "DIKEMBALIKAN", "DISETUJUI", "TERBIT", "BATAL", "DITARIK"] as const;
export type StatusSurat = (typeof DAFTAR_STATUS_SURAT)[number];
export const LABEL_STATUS_SURAT: Record<StatusSurat, string> = {
  DIAJUKAN: "Menunggu diperiksa",
  DIKEMBALIKAN: "Perlu diperbaiki",
  DISETUJUI: "Menunggu tanda tangan",
  TERBIT: "Terbit",
  BATAL: "Dibatalkan",
  DITARIK: "Ditarik pemohon",
};

export const DAFTAR_JALUR_SURAT = ["PRODI", "FAKULTAS"] as const;
export type JalurSurat = (typeof DAFTAR_JALUR_SURAT)[number];
export const LABEL_JALUR_SURAT: Record<JalurSurat, string> = { PRODI: "Prodi", FAKULTAS: "Fakultas" };

export const DAFTAR_TIPE_ISIAN = ["TEKS", "PARAGRAF", "TANGGAL", "ANGKA", "PILIHAN", "DOSEN", "MAHASISWA", "KEGIATAN"] as const;
export type TipeIsian = (typeof DAFTAR_TIPE_ISIAN)[number];
export const LABEL_TIPE_ISIAN: Record<TipeIsian, string> = {
  TEKS: "Teks pendek",
  PARAGRAF: "Teks panjang",
  TANGGAL: "Tanggal",
  ANGKA: "Angka",
  PILIHAN: "Pilihan",
  DOSEN: "Beberapa dosen",
  MAHASISWA: "Beberapa mahasiswa",
  KEGIATAN: "Penelitian atau PkM pemohon",
};
/** Tipe yang nilainya daftar orang, jadi bisa diulang per baris di template. */
export const berisiOrang = (t: TipeIsian): t is "DOSEN" | "MAHASISWA" => t === "DOSEN" || t === "MAHASISWA";

/** Diisi sistem, jadi tidak ditanyakan ke pemohon. */
export const KODE_OTOMATIS: Record<string, string> = {
  nomor: "Nomor surat",
  tanggal: "Tanggal surat disetujui",
  qr: "Kode QR untuk mengecek keaslian",
  nama: "Nama pemohon",
  nim: "NIM pemohon",
  angkatan: "Angkatan pemohon",
  nidn: "NIDN pemohon",
  nip: "NIP pemohon",
  semester: "Semester berjalan, misalnya Ganjil 2026/2027",
  tahun_akademik: "Tahun akademik berjalan",
  kaprodi: "Nama kaprodi yang menyetujui",
  nidn_kaprodi: "NIDN kaprodi",
  nip_kaprodi: "NIP kaprodi",
};
/** Kode di dalam daftar orang, diisi per orang. */
export const KODE_ORANG: Record<string, string> = {
  no: "Nomor baris", nama: "Nama", nidn: "NIDN (dosen)", nip: "NIP (dosen)", nim: "NIM (mahasiswa)", angkatan: "Angkatan (mahasiswa)",
};

const id = z.string().min(1).max(64);
const kosongJadiNull = (v: string) => v || null;

/** Tanggal hari ini di Indonesia Barat, apa pun zona waktu server dan perangkatnya. */
export const hariIni = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
/** Isian dengan kode ini ikut dicatat sebagai tujuan di buku nomor. */
export const KODE_TUJUAN = "tujuan_surat";

export interface DefinisiIsian {
  kode: string;
  label: string;
  tipe: TipeIsian;
  wajib: boolean;
  petunjuk: string | null;
  /** Hanya untuk tipe PILIHAN. */
  pilihan: string[];
  /** Diulang per orang di template, jadi tipenya harus DOSEN atau MAHASISWA. */
  berulang: boolean;
}

export const skemaJenisSurat = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 huruf").max(120, "Nama terlalu panjang"),
  /** Masuk ke nomor surat, jadi hanya huruf besar dan angka. */
  kode: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9.-]{0,14}$/, "Kode berisi huruf, angka, titik, atau strip, misalnya ST"),
  jalur: z.enum(DAFTAR_JALUR_SURAT, "Pilih jalur"),
  untukMahasiswa: z.boolean(),
  untukDosen: z.boolean(),
  keterangan: z.string().trim().max(300, "Keterangan terlalu panjang").default("").transform(kosongJadiNull),
  aktif: z.boolean(),
});
export type DataJenisSurat = z.output<typeof skemaJenisSurat>;

export const skemaDefinisiIsian = z.object({
  isian: z
    .array(
      z
        .object({
          kode: z.string().max(60),
          label: z.string().trim().min(2, "Label minimal 2 huruf").max(100, "Label terlalu panjang"),
          tipe: z.enum(DAFTAR_TIPE_ISIAN, "Pilih tipe"),
          wajib: z.boolean(),
          petunjuk: z.string().trim().max(200, "Petunjuk terlalu panjang").default("").transform(kosongJadiNull),
          pilihan: z.array(z.string().trim().min(1).max(150, "Pilihan terlalu panjang")).max(30, "Paling banyak 30 pilihan").default([]),
        })
        .superRefine((v, ctx) => {
          if (v.tipe === "PILIHAN" && new Set(v.pilihan).size < 2)
            ctx.addIssue({ code: "custom", path: ["pilihan"], message: "Tulis minimal dua pilihan yang berbeda, satu per baris" });
        })
        .transform((v) => ({ ...v, pilihan: v.tipe === "PILIHAN" ? [...new Set(v.pilihan)] : [] })),
    )
    .max(40),
});

export type NilaiIsian = string | string[];
const tanggalAda = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** Aturan untuk satu jenis surat, disusun dari isian yang ditentukan kaprodi. Kode di luar daftar dibuang. */
export function skemaIsianSurat(definisi: DefinisiIsian[]) {
  const bentuk = definisi.map((d) => {
    if (berisiOrang(d.tipe)) {
      const daftar = z.array(id).max(60, "Terlalu banyak orang").default([]).transform((v) => [...new Set(v)]);
      return [d.kode, d.wajib ? daftar.refine((v) => v.length > 0, "Pilih minimal satu orang") : daftar] as const;
    }
    const maks = d.tipe === "PARAGRAF" ? 2000 : d.tipe === "TEKS" ? 250 : 150;
    const teks = z
      .string("Wajib diisi")
      // Baris baru hanya untuk teks panjang; karakter kontrol lain merusak file Word
      .transform((v) => (d.tipe === "PARAGRAF" ? v.replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n]/gu, "") : v.replace(/\p{Cc}+/gu, " ")).replace(/[\p{Cs}\uFFFE\uFFFF]/gu, "").trim())
      .pipe(z.string().max(maks, `Paling panjang ${maks} huruf`))
      .superRefine((v, ctx) => {
        const salah = (message: string) => ctx.addIssue({ code: "custom", message });
        if (!v) return d.wajib ? salah(d.tipe === "TANGGAL" ? "Pilih tanggal" : d.tipe === "PILIHAN" || d.tipe === "KEGIATAN" ? "Pilih salah satu" : "Wajib diisi") : undefined;
        if (d.tipe === "TANGGAL" && !tanggalAda(v)) salah("Tanggal tidak sesuai");
        if (d.tipe === "ANGKA" && !/^\d+([.,]\d+)?$/.test(v)) salah("Tulis angka saja");
        if (d.tipe === "PILIHAN" && !d.pilihan.includes(v)) salah("Pilih salah satu dari daftar");
      });
    return [d.kode, d.wajib ? teks : teks.or(z.undefined().transform(() => ""))] as const;
  });
  return z.object(Object.fromEntries(bentuk) as Record<string, z.ZodType<NilaiIsian>>);
}

const isian = z.record(z.string().max(60), z.union([z.string().max(5000), z.array(z.string().max(64)).max(100)]));
export const skemaAjukanSurat = z.object({ jenisId: id, isian });
export const skemaPerbaikiSurat = z.object({ isian });
/** Sidik isi yang tampil di pratinjau. Bila isinya sudah berubah, persetujuan ditolak. */
export const skemaSetujuiSurat = z.object({ sidik: z.string().length(64) });
export const skemaKembalikanSurat = z.object({ catatan: z.string().trim().min(5, "Tulis apa yang perlu diperbaiki").max(1000, "Catatan terlalu panjang") });
export const skemaBatalkanSurat = z.object({ alasan: z.string().trim().min(5, "Tulis alasan pembatalan").max(500, "Alasan terlalu panjang") });
export const skemaTerbitkanSurat = z.object({
  nomorFakultas: z.string().trim().max(100, "Nomor terlalu panjang").default("").transform(kosongJadiNull),
});

// Penomoran

export const DAFTAR_ULANG_NOMOR = ["TAHUN", "BULAN", "TIDAK"] as const;
export type UlangNomor = (typeof DAFTAR_ULANG_NOMOR)[number];
export const LABEL_ULANG_NOMOR: Record<UlangNomor, string> = { TAHUN: "Setiap tahun", BULAN: "Setiap bulan", TIDAK: "Tidak pernah" };

export const KODE_NOMOR: Record<string, string> = {
  urut: "Nomor urut", jenis: "Kode jenis surat", prodi: "Kode prodi", bulan: "Bulan dalam angka Romawi", bulan_angka: "Bulan, 01 sampai 12", tahun: "Tahun",
};
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export interface FormatNomor { format: string; kodeProdi: string; digit: number }
export function susunNomor(f: FormatNomor, isi: { urut: number; jenis: string; tahun: number; bulan: number }) {
  const nilai: Record<string, string> = {
    urut: String(isi.urut).padStart(f.digit, "0"), jenis: isi.jenis, prodi: f.kodeProdi,
    bulan: ROMAWI[isi.bulan - 1]!, bulan_angka: String(isi.bulan).padStart(2, "0"), tahun: String(isi.tahun),
  };
  return f.format.replace(/\{(\w+)\}/g, (_, kode: string) => nilai[kode] ?? "");
}

export const skemaPengaturanNomor = z
  .object({
    format: z.string().trim().min(1, "Tulis format nomor").max(80, "Format terlalu panjang"),
    kodeProdi: z.string().trim().max(20, "Kode terlalu panjang").regex(/^[A-Za-z0-9.-]*$/, "Kode berisi huruf, angka, titik, atau strip"),
    ulang: z.enum(DAFTAR_ULANG_NOMOR, "Pilih kapan nomor kembali ke 1"),
    perJenis: z.boolean(),
    digit: z.coerce.number("Pilih jumlah digit").int().min(1).max(6),
  })
  .superRefine((v, ctx) => {
    const salah = (message: string, path = "format") => ctx.addIssue({ code: "custom", path: [path], message });
    const kode = [...v.format.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!);
    const asing = kode.find((k) => !(k in KODE_NOMOR));
    if (asing !== undefined) return salah(`Kode {${asing}} tidak dikenal`);
    if (/[{}]/.test(v.format.replace(/\{\w+\}/g, ""))) return salah("Ada kurung kurawal yang tidak berpasangan");
    if (!kode.includes("urut")) return salah("Format harus memuat {urut}");
    if (/\}\{/.test(v.format)) return salah("Beri pemisah di antara dua kode, misalnya garis miring");
    if (kode.includes("prodi") && !v.kodeProdi) return salah("Isi kode prodi, karena dipakai di format", "kodeProdi");
    // Tanpa syarat berikut, dua surat bisa mendapat nomor yang sama
    if (v.ulang !== "TIDAK" && !kode.includes("tahun")) return salah("Tambahkan {tahun}, karena nomor urutnya kembali ke 1");
    if (v.ulang === "BULAN" && !kode.includes("bulan") && !kode.includes("bulan_angka")) return salah("Tambahkan {bulan}, karena nomor urutnya kembali ke 1 setiap bulan");
    if (v.perJenis && !kode.includes("jenis")) return salah("Tambahkan {jenis}, karena tiap jenis punya urutan sendiri");
  });
export type DataPengaturanNomor = z.output<typeof skemaPengaturanNomor>;
export const skemaNomorTerakhir = z.object({
  jenisId: id.nullable(),
  terakhir: z.coerce.number("Tulis nomor terakhir").int("Tulis angka bulat").min(0, "Paling kecil 0").max(999_999, "Terlalu besar"),
});

// Buku nomor, surat masuk, dan arsip

const satuBaris = (v: string) => v.replace(/\p{Cc}+/gu, " ").trim();
const teksWajib = (pesan: string, maks: number) => z.string(pesan).transform(satuBaris).pipe(z.string().min(3, pesan).max(maks, `Paling panjang ${maks} huruf`));
const teksOpsional = (maks: number) => z.string().default("").transform(satuBaris).pipe(z.string().max(maks, `Paling panjang ${maks} huruf`)).transform(kosongJadiNull);
const tanggalLalu = z.string("Pilih tanggal").refine(tanggalAda, "Pilih tanggal").refine((v) => v <= hariIni(), "Tanggal tidak bisa setelah hari ini");
const halaman = z.coerce.number().int().min(1).max(10_000).default(1);
const cari = z.string().trim().max(100).default("");

const infoNomor = { perihal: teksWajib("Tulis perihal surat", 300), tujuan: teksOpsional(250) };
export const skemaUbahNomor = z.object(infoNomor);
/** Surat yang dibuat di luar portal: mengambil nomor berikutnya, atau menyalin nomor dari buku lama. */
export const skemaCatatNomor = z.discriminatedUnion("cara", [
  z.object({ cara: z.literal("BERIKUTNYA"), kode: skemaJenisSurat.shape.kode, ...infoNomor }),
  z.object({
    cara: z.literal("SUDAH_ADA"), kode: skemaJenisSurat.shape.kode, ...infoNomor,
    nomor: teksWajib("Tulis nomor surat lengkap", 120),
    urut: z.coerce.number("Tulis nomor urut").int("Tulis angka bulat").min(1, "Paling kecil 1").max(999_999, "Terlalu besar"),
    tanggal: tanggalLalu,
  }),
]);
export const skemaCariNomor = z.object({
  cari, halaman, tahun: z.coerce.number().int().min(1900).max(9999).optional(), kode: z.string().max(20).optional(), status: z.enum(["BERLAKU", "BATAL"]).optional(),
});

export const skemaSuratMasuk = z
  .object({
    tanggalTerima: tanggalLalu, asal: teksWajib("Tulis asal surat", 200), nomor: teksOpsional(120),
    tanggalSurat: z.string().default("").refine((v) => !v || tanggalAda(v), "Tanggal tidak sesuai").transform(kosongJadiNull),
    perihal: teksWajib("Tulis perihal surat", 300),
  })
  .refine((v) => !v.tanggalSurat || v.tanggalSurat <= v.tanggalTerima, { path: ["tanggalSurat"], message: "Tanggal surat tidak bisa setelah tanggal diterima" });
export const skemaTindakLanjut = z.object({
  tindakLanjut: z.string().trim().max(1000, "Paling panjang 1000 huruf").default("").transform(kosongJadiNull), selesai: z.boolean(),
});
export const DAFTAR_STATUS_MASUK = ["BELUM", "SELESAI", "SAMPAH"] as const;
export type StatusMasuk = (typeof DAFTAR_STATUS_MASUK)[number];
export const LABEL_STATUS_MASUK: Record<StatusMasuk, string> = { BELUM: "Perlu ditindaklanjuti", SELESAI: "Selesai", SAMPAH: "Tempat sampah" };
export const skemaCariMasuk = z.object({ cari, halaman, status: z.enum(DAFTAR_STATUS_MASUK).optional() });

/** Surat yang menyebut PkM atau penelitian masuk ke sana. Sisanya masuk ke dokumen dosen. */
export const MODUL_ARSIP_SURAT = ["PKM", "PENELITIAN", "DOSEN"] as const;
export type ModulArsipSurat = (typeof MODUL_ARSIP_SURAT)[number];
export const skemaArsipSurat = z.object({ arsip: z.array(id).max(MODUL_ARSIP_SURAT.length).transform((v) => [...new Set(v)]) });

// Bentuk jawaban API

export interface NomorRingkas {
  id: string;
  nomor: string;
  urut: number;
  kode: string;
  tanggal: string;
  perihal: string;
  tujuan: string | null;
  /** Kosong bila suratnya dibuat di luar portal. */
  suratId: string | null;
  batal: { waktu: string; alasan: string | null } | null;
}
export interface BukuNomor {
  baris: NomorRingkas[];
  jumlah: number;
  halaman: number;
  perHalaman: number;
  /** Pilihan saringan, hanya yang memang ada isinya. */
  tahun: number[];
  kode: string[];
}
export interface SuratMasukRingkas {
  id: string;
  tanggalTerima: string;
  asal: string;
  nomor: string | null;
  tanggalSurat: string | null;
  perihal: string;
  status: StatusMasuk;
}
export interface SuratMasukRinci extends SuratMasukRingkas {
  tindakLanjut: string | null;
  selesaiPada: string | null;
  pencatat: string;
  dicatatPada: string;
  /** Terbaru di urutan pertama. */
  file: FileSuratRingkas[];
}
export interface HalamanSuratMasuk {
  surat: SuratMasukRingkas[];
  jumlah: number;
  halaman: number;
  perHalaman: number;
  /** Dari semua surat, tanpa melihat saringan. */
  belum: number;
}
/** Tempat surat ini di arsip, atau alasan mengapa tidak masuk. */
export interface KeteranganArsip {
  dokumenId: string | null;
  tujuan: string | null;
  masalah: string | null;
}

export interface TemplateRingkas {
  nomor: number;
  namaAsli: string;
  waktu: string;
}
export interface JenisSuratRinci {
  id: string;
  nama: string;
  kode: string;
  jalur: JalurSurat;
  untukMahasiswa: boolean;
  untukDosen: boolean;
  keterangan: string | null;
  aktif: boolean;
  template: TemplateRingkas | null;
  isian: DefinisiIsian[];
  /** Id jenis dokumen tujuan arsip otomatis, paling banyak satu per modul. */
  arsip: string[];
  /** Kode bawaan yang dipakai template, supaya kaprodi tahu bila nomor atau QR terlewat. */
  otomatis: string[];
  jumlahSurat: number;
}
export interface PilihanJenisSurat {
  id: string;
  nama: string;
  keterangan: string | null;
}
export interface FormulirSurat {
  jenis: PilihanJenisSurat;
  isian: DefinisiIsian[];
  /** `saya` menandai pemohon sendiri, supaya langsung terpilih di formulir. */
  dosen: { id: string; nama: string; saya: boolean }[];
  mahasiswa: { id: string; nama: string; saya: boolean }[];
  kegiatan: { id: string; judul: string }[];
}
export interface PerbaikanSurat extends FormulirSurat {
  nilai: Record<string, NilaiIsian>;
  catatan: string | null;
}
export interface SuratRingkas {
  id: string;
  jenis: string;
  jalur: JalurSurat;
  status: StatusSurat;
  pemohon: string;
  milikSaya: boolean;
  nomor: string | null;
  /** Waktu perubahan status terakhir. */
  waktu: string;
  catatan: string | null;
}
export interface FileSuratRingkas {
  id: string;
  versi: number;
  namaAsli: string;
  mime: string;
  ukuran: number;
  waktu: string;
}
export interface SuratRinci extends SuratRingkas {
  jenisId: string;
  tanggalSurat: string | null;
  diajukanPada: string;
  penyetuju: string | null;
  isi: { label: string; teks: string }[];
  /** Nilai mentah, hanya untuk pemohon yang perlu memperbaiki. */
  isian: Record<string, NilaiIsian> | null;
  /** File bertanda tangan terbaru di urutan pertama. */
  file: FileSuratRingkas[];
  /** Yang berikut hanya terisi untuk admin. */
  fileSistem: FileSuratRingkas | null;
  sidik: string | null;
  masalah: string | null;
  bisaPratinjau: boolean;
  tautanCek: string | null;
  arsip: KeteranganArsip | null;
}
export interface PengaturanNomor extends DataPengaturanNomor {
  /** Sebelum disimpan sekali oleh admin, surat belum bisa disetujui. */
  sudahDiatur: boolean;
  urutan: { jenisId: string | null; nama: string; terakhir: number; berikutnya: string }[];
}
export interface HasilCekSurat {
  status: "BERLAKU" | "MENUNGGU" | "BATAL";
  nomor: string | null;
  tanggal: string | null;
  jenis: string;
  inisial: string[];
}

/** "Dimas Arya" menjadi "D. A." */
export const inisial = (nama: string) => nama.split(/\s+/).filter(Boolean).map((k) => `${[...k][0]!.toUpperCase()}.`).join(" ");
