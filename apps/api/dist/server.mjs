var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/app.ts
import { toNodeHandler } from "better-auth/node";
import express2 from "express";
import helmet from "helmet";

// ../../packages/shared/src/index.ts
import { z as z7 } from "zod";

// ../../packages/shared/src/arsip.ts
import { z as z2 } from "zod";

// ../../packages/shared/src/akreditasi.ts
import { z } from "zod";
var DAFTAR_MEDIA = [
  "JURNAL_NASIONAL",
  "JURNAL_TERAKREDITASI",
  "JURNAL_INTERNASIONAL",
  "JURNAL_BEREPUTASI",
  "SEMINAR_WILAYAH",
  "SEMINAR_NASIONAL",
  "SEMINAR_INTERNASIONAL",
  "MEDIA_WILAYAH",
  "MEDIA_NASIONAL",
  "MEDIA_INTERNASIONAL"
];
var LABEL_MEDIA = {
  JURNAL_NASIONAL: "Jurnal nasional tidak terakreditasi",
  JURNAL_TERAKREDITASI: "Jurnal nasional terakreditasi atau karya monumental nasional",
  JURNAL_INTERNASIONAL: "Jurnal internasional",
  JURNAL_BEREPUTASI: "Jurnal internasional bereputasi atau karya monumental internasional",
  SEMINAR_WILAYAH: "Seminar wilayah, lokal, atau perguruan tinggi",
  SEMINAR_NASIONAL: "Seminar nasional",
  SEMINAR_INTERNASIONAL: "Seminar internasional",
  MEDIA_WILAYAH: "Tulisan di media massa wilayah",
  MEDIA_NASIONAL: "Tulisan di media massa nasional",
  MEDIA_INTERNASIONAL: "Tulisan di media massa internasional"
};
var LABEL_STATUS_ELEMEN = {
  KOSONG: "Kosong",
  ADA_BUKTI: "Ada bukti",
  CUKUP: "Cukup",
  BELUM_BERLAKU: "Belum berlaku"
};
var nomorElemen = z.coerce.number().int().min(1).max(65);
var skemaNilaiElemen = z.object({
  penilaian: z.enum(["CUKUP", "BELUM_BERLAKU"]).nullable(),
  catatan: z.string().trim().max(1e3, "Paling panjang 1.000 huruf").default("").transform((v) => v || null)
}).refine((v) => v.penilaian !== "BELUM_BERLAKU" || (v.catatan?.length ?? 0) >= 5, { path: ["catatan"], message: "Tulis alasannya, misalnya belum ada lulusan" });
var skemaBuktiTambahan = z.object({ dokumenId: z.string().min(1).max(64) });
var tanggal = z.union([z.literal(""), z.iso.date("Pilih tanggal")]).nullable().transform((v) => v || null);
var skemaPengaturanAkreditasi = z.object({
  tanggalPengajuan: tanggal,
  targetBukti: tanggal,
  /** null berarti mengikuti tanggal pengajuan. */
  tsMulai: z.coerce.number().int().min(2e3, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai").nullable()
}).refine((v) => !v.targetBukti || !v.tanggalPengajuan || v.targetBukti <= v.tanggalPengajuan, {
  path: ["targetBukti"],
  message: "Target bukti lengkap harus sebelum tanggal pengajuan"
});
var usulanTs = (tanggalPengajuan) => {
  const [tahun, bulan] = tanggalPengajuan.split("-").map(Number);
  return bulan >= 9 ? tahun - 1 : tahun - 2;
};
var skemaEksporDkps = z.object({ ts: z.coerce.number().int().min(2e3).max(2100).optional() });
var skemaEksporZip = z.object({
  kriteria: z.coerce.number().int().min(1).max(9).optional(),
  rahasia: z.enum(["ya"]).optional()
});

// ../../packages/shared/src/arsip.ts
var DAFTAR_MODUL = ["KELAS", "PENELITIAN", "PKM", "DOSEN", "PRODI"];
var LABEL_MODUL = {
  KELAS: "Perkuliahan",
  PENELITIAN: "Penelitian",
  PKM: "PkM",
  DOSEN: "Dokumen dosen",
  PRODI: "Dokumen prodi"
};
var SIFAT_MODUL = {
  daftarPeriksa: (m) => m === "KELAS",
  perSemester: (m) => m === "DOSEN" || m === "PRODI",
  terlihatMahasiswa: (m) => m === "KELAS" || m === "PRODI"
};
var DAFTAR_AKSES = ["PUBLIK", "INTERNAL", "RAHASIA"];
var DAFTAR_STATUS_VERSI = ["DRAF", "DIAJUKAN", "TERVERIFIKASI", "DIKEMBALIKAN"];
var UKURAN_FILE_MAKS_MB = 25;
var UKURAN_FILE_MAKS = UKURAN_FILE_MAKS_MB * 1024 * 1024;
var OOXML = "application/vnd.openxmlformats-officedocument";
var TIPE_FILE = {
  pdf: "application/pdf",
  docx: `${OOXML}.wordprocessingml.document`,
  xlsx: `${OOXML}.spreadsheetml.sheet`,
  pptx: `${OOXML}.presentationml.presentation`,
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png"
};
var LABEL_TIPE_FILE = "PDF, DOCX, XLSX, PPTX, JPG, atau PNG";
var BISA_DITAMPILKAN = /* @__PURE__ */ new Set(["application/pdf", "image/jpeg", "image/png"]);
var akhiranFile = (nama2) => /\.([a-z0-9]+)$/i.exec(nama2)?.[1]?.toLowerCase() ?? "";
var id = z2.string().min(1).max(64);
var judul = z2.string().trim().min(3, "Judul minimal 3 huruf").max(180, "Judul terlalu panjang");
var nomorKriteria = z2.array(z2.coerce.number().int().min(1).max(9)).max(9).transform((k) => [...new Set(k)].sort((a, b) => a - b));
var tautan = z2.string().trim().max(480, "Link terlalu panjang").transform((v) => v.replace(/^(?:doi:\s*)?(10\.\d{4,9}\/\S+)$/i, "https://doi.org/$1")).refine((v) => !v || z2.url({ protocol: /^https?$/ }).safeParse(v).success, "Tulis link lengkap yang diawali https://, atau nomor DOI").transform((v) => v || null);
var semesterId = z2.string().min(1, "Pilih semester").max(64);
var kosongJadiNull = (v) => v === "" ? null : v;
var publikasi = {
  mediaPublikasi: z2.preprocess(kosongJadiNull, z2.enum(DAFTAR_MEDIA, "Pilih jenis media").nullable()).optional(),
  tahunTerbit: z2.preprocess(kosongJadiNull, z2.coerce.number().int().min(2e3, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai").nullable()).optional()
};
var tahunLengkap = (v) => !v.mediaPublikasi || !!v.tahunTerbit;
var TANPA_TAHUN = { path: ["tahunTerbit"], message: "Pilih tahun akademik terbitnya" };
var skemaMataKuliah = z2.object({
  kode: z2.string().trim().toUpperCase().min(2, "Kode wajib diisi").max(20, "Kode terlalu panjang"),
  nama: z2.string().trim().min(3, "Nama wajib diisi").max(150, "Nama terlalu panjang"),
  sks: z2.coerce.number("Tulis jumlah SKS").int().min(1, "SKS antara 1 dan 12").max(12, "SKS antara 1 dan 12"),
  semesterKe: z2.coerce.number("Tulis semester").int().min(1, "Semester antara 1 dan 8").max(8, "Semester antara 1 dan 8")
});
var namaKelas = z2.string().trim().min(1, "Nama kelas wajib diisi").max(20, "Nama kelas terlalu panjang");
var pengampu = z2.array(id).min(1, "Pilih minimal satu dosen").transform((p) => [...new Set(p)]);
var skemaKelas = z2.object({
  mataKuliahId: z2.string().min(1, "Pilih mata kuliah").max(64),
  semesterId: z2.string().min(1, "Pilih semester").max(64),
  nama: namaKelas,
  pengampu
});
var skemaUbahKelas = z2.object({ nama: namaKelas, pengampu });
var skemaJenisDokumen = z2.object({
  modul: z2.enum(DAFTAR_MODUL),
  nama: z2.string().trim().min(2, "Nama wajib diisi").max(60, "Nama terlalu panjang"),
  daftarPeriksa: z2.boolean(),
  perSemester: z2.boolean(),
  aksesBawaan: z2.enum(DAFTAR_AKSES),
  selaluRahasia: z2.boolean(),
  terlihatMahasiswa: z2.boolean(),
  aktif: z2.boolean(),
  kriteria: nomorKriteria
});
var centang = z2.enum(["ya", "tidak"]).default("tidak").transform((v) => v === "ya");
var skemaUploadBaru = z2.object({
  jenisId: id,
  judul,
  /** Wajib untuk jenis yang dibuat per semester, seperti BKD. */
  semesterId: semesterId.optional(),
  tautan: tautan.optional(),
  ...publikasi,
  /** Elemen akreditasi tambahan. Hanya dipakai saat kaprodi meng-upload dokumen prodi. */
  elemen: nomorElemen.optional(),
  ajukan: centang,
  tetapUpload: centang
}).refine(tahunLengkap, TANPA_TAHUN);
var skemaUploadVersi = z2.object({ ajukan: centang, tetapUpload: centang });
var skemaUbahDokumen = z2.object({
  judul,
  akses: z2.enum(DAFTAR_AKSES),
  semesterId: semesterId.optional(),
  tautan: tautan.optional(),
  /** Hanya admin yang boleh mengubah kriteria; dari dosen diabaikan. */
  kriteria: nomorKriteria.optional(),
  ...publikasi
}).refine(tahunLengkap, TANPA_TAHUN);
var skemaKaitkanKelas = z2.object({ kelasId: id });
var skemaKaitkanKegiatan = z2.object({ kegiatanId: id });
var skemaPutusan = z2.object({
  putusan: z2.enum(["VERIFIKASI", "KEMBALIKAN"]),
  catatan: z2.string().trim().max(2e3, "Catatan terlalu panjang").default("")
}).refine((v) => v.putusan === "VERIFIKASI" || v.catatan.length >= 5, {
  path: ["catatan"],
  message: "Tulis apa yang perlu diperbaiki"
});
var skemaCariDokumen = z2.object({
  cari: z2.string().trim().max(100).default(""),
  modul: z2.enum(DAFTAR_MODUL).optional(),
  jenisId: id.optional(),
  semesterId: id.optional(),
  status: z2.enum(DAFTAR_STATUS_VERSI).optional(),
  milikSaya: z2.enum(["ya"]).optional(),
  halaman: z2.coerce.number().int().min(1).max(1e4).default(1)
});
var labelKelas = (k) => `${k.mataKuliah.nama} (${k.nama})`;

// ../../packages/shared/src/evaluasi.ts
import { z as z3 } from "zod";
var DAFTAR_BAGIAN = ["DOSEN", "LAYANAN", "FASILITAS"];
var LABEL_BAGIAN = { DOSEN: "Dosen", LAYANAN: "Layanan administrasi", FASILITAS: "Fasilitas" };
var DAFTAR_ASPEK = ["KEANDALAN", "DAYA_TANGGAP", "KEPASTIAN", "EMPATI", "SARANA"];
var LABEL_ASPEK = {
  KEANDALAN: "Keandalan",
  DAYA_TANGGAP: "Daya tanggap",
  KEPASTIAN: "Kepastian",
  EMPATI: "Empati",
  SARANA: "Sarana dan prasarana"
};
var URAIAN_ASPEK = {
  KEANDALAN: "Dosen, staf, dan pengelola mampu memberi pelayanan yang baik",
  DAYA_TANGGAP: "Mahasiswa dibantu dengan cepat",
  KEPASTIAN: "Pelayanan sesuai dengan ketentuan",
  EMPATI: "Mahasiswa diperhatikan dan dihargai",
  SARANA: "Sarana dan prasarana cukup, mudah diakses, dan layak"
};
var SKALA = ["Kurang", "Cukup", "Baik", "Sangat baik"];
var MIN_PENGISI = 3;
var id2 = z3.string().min(1).max(64);
var tanggalTutup = z3.string("Pilih tanggal").regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal").refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "Pilih tanggal");
var opsional = (maks, pesan) => z3.string().trim().max(maks, pesan).nullish().transform((v) => v || null);
var skemaPesertaKelas = z3.object({ mahasiswaId: z3.array(id2).max(300).transform((v) => [...new Set(v)]) });
var skemaNilaiDiumumkan = z3.object({ diumumkan: z3.boolean() });
var skemaPertanyaan = z3.object({
  pertanyaan: z3.array(z3.object({
    bagian: z3.enum(DAFTAR_BAGIAN),
    aspek: z3.enum(DAFTAR_ASPEK),
    teks: z3.string().trim().min(10, "Pertanyaan minimal 10 huruf").max(250, "Paling panjang 250 huruf")
  })).min(1).max(60, "Paling banyak 60 pertanyaan")
}).superRefine(({ pertanyaan: pertanyaan2 }, ctx) => {
  for (const b of DAFTAR_BAGIAN)
    if (!pertanyaan2.some((p) => p.bagian === b)) ctx.addIssue({ code: "custom", path: ["pertanyaan"], message: `Bagian ${LABEL_BAGIAN[b]} perlu minimal satu pertanyaan` });
});
var skemaBukaKuesioner = z3.object({ semesterId: id2, tutup: tanggalTutup });
var skemaTutupKuesioner = z3.object({ tutup: tanggalTutup });
var skemaJawaban = z3.object({
  kunci: z3.string().min(1).max(100),
  nilai: z3.record(z3.string().max(10), z3.number().int().min(1).max(4)),
  komentar: opsional(1e3, "Paling panjang 1.000 huruf")
});
var DAFTAR_STATUS_RENCANA = ["DIRENCANAKAN", "BERJALAN", "SELESAI"];
var skemaRencanaKepuasan = z3.object({
  rencana: z3.string().trim().min(10, "Tulis rencananya, minimal 10 huruf").max(600, "Paling panjang 600 huruf"),
  penanggungJawab: opsional(150, "Terlalu panjang"),
  status: z3.enum(DAFTAR_STATUS_RENCANA),
  pelaksanaan: opsional(1e3, "Paling panjang 1.000 huruf")
}).refine((r) => r.status !== "SELESAI" || r.pelaksanaan, { path: ["pelaksanaan"], message: "Tulis apa yang sudah dilakukan" });

// ../../packages/shared/src/kegiatan.ts
import { z as z4 } from "zod";
var DAFTAR_JENIS_KEGIATAN = ["PENELITIAN", "PKM"];
var DAFTAR_SUMBER_DANA = ["PERGURUAN_TINGGI", "MANDIRI", "DALAM_NEGERI", "LUAR_NEGERI"];
var LABEL_SUMBER_DANA = {
  PERGURUAN_TINGGI: "Perguruan tinggi",
  MANDIRI: "Mandiri (biaya dosen)",
  DALAM_NEGERI: "Lembaga dalam negeri",
  LUAR_NEGERI: "Lembaga luar negeri"
};
var dariLembagaLain = (s) => s === "DALAM_NEGERI" || s === "LUAR_NEGERI";
var DAFTAR_STATUS_KEGIATAN = ["DIUSULKAN", "BERJALAN", "SELESAI"];
var id3 = z4.string().min(1).max(64);
var kosongJadiNull2 = (v) => v || null;
var rupiah = z4.preprocess(
  (v) => {
    if (typeof v !== "string") return v;
    const angka = v.replace(/^\s*rp/i, "").replace(/[.\s]/g, "");
    return /^\d+$/.test(angka) ? Number(angka) : void 0;
  },
  z4.number("Tulis jumlah dana dalam rupiah, atau 0 bila tidak ada").int("Tulis tanpa sen").min(0, "Dana tidak bisa minus").max(1e12, "Jumlah dana terlalu besar")
);
var skemaKegiatan = z4.object({
  jenis: z4.enum(DAFTAR_JENIS_KEGIATAN),
  judul: z4.string().trim().min(5, "Judul minimal 5 huruf").max(300, "Judul terlalu panjang"),
  tahunMulai: z4.coerce.number("Pilih tahun akademik").int().min(2e3, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai"),
  sumberDana: z4.enum(DAFTAR_SUMBER_DANA, "Pilih sumber dana"),
  namaPendana: z4.string().trim().max(150, "Nama terlalu panjang").default("").transform(kosongJadiNull2),
  dana: rupiah,
  status: z4.enum(DAFTAR_STATUS_KEGIATAN, "Pilih status"),
  /** null bila ketuanya bukan dosen prodi ini. */
  ketuaId: id3.nullable(),
  anggota: z4.array(id3).max(50),
  mahasiswa: z4.array(z4.object({ mahasiswaId: id3, peran: z4.string().trim().max(300, "Terlalu panjang").default("").transform(kosongJadiNull2) })).max(100).refine((m) => new Set(m.map((x) => x.mahasiswaId)).size === m.length, "Ada mahasiswa yang tertulis dua kali")
}).transform((v) => ({ ...v, anggota: [...new Set(v.anggota)].filter((d) => d !== v.ketuaId), namaPendana: dariLembagaLain(v.sumberDana) ? v.namaPendana : null })).superRefine((v, ctx) => {
  if (dariLembagaLain(v.sumberDana) && !v.namaPendana)
    ctx.addIssue({ code: "custom", path: ["namaPendana"], message: "Tulis nama lembaganya" });
  if (!v.ketuaId && !v.anggota.length)
    ctx.addIssue({ code: "custom", path: ["anggota"], message: "Pilih minimal satu dosen prodi" });
});

// ../../packages/shared/src/surat.ts
import { z as z5 } from "zod";
var DAFTAR_STATUS_SURAT = ["DIAJUKAN", "DIKEMBALIKAN", "DISETUJUI", "TERBIT", "BATAL", "DITARIK"];
var DAFTAR_JALUR_SURAT = ["PRODI", "FAKULTAS"];
var DAFTAR_TIPE_ISIAN = ["TEKS", "PARAGRAF", "TANGGAL", "ANGKA", "PILIHAN", "DOSEN", "MAHASISWA", "KEGIATAN"];
var berisiOrang = (t) => t === "DOSEN" || t === "MAHASISWA";
var KODE_OTOMATIS = {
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
  nip_kaprodi: "NIP kaprodi"
};
var KODE_ORANG = {
  no: "Nomor baris",
  nama: "Nama",
  nidn: "NIDN (dosen)",
  nip: "NIP (dosen)",
  nim: "NIM (mahasiswa)",
  angkatan: "Angkatan (mahasiswa)"
};
var id4 = z5.string().min(1).max(64);
var kosongJadiNull3 = (v) => v || null;
var hariIni = () => new Date(Date.now() + 7 * 60 * 60 * 1e3).toISOString().slice(0, 10);
var KODE_TUJUAN = "tujuan_surat";
var skemaJenisSurat = z5.object({
  nama: z5.string().trim().min(3, "Nama minimal 3 huruf").max(120, "Nama terlalu panjang"),
  /** Masuk ke nomor surat, jadi hanya huruf besar dan angka. */
  kode: z5.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9.-]{0,14}$/, "Kode berisi huruf, angka, titik, atau strip, misalnya ST"),
  jalur: z5.enum(DAFTAR_JALUR_SURAT, "Pilih jalur"),
  untukMahasiswa: z5.boolean(),
  untukDosen: z5.boolean(),
  keterangan: z5.string().trim().max(300, "Keterangan terlalu panjang").default("").transform(kosongJadiNull3),
  aktif: z5.boolean()
});
var skemaDefinisiIsian = z5.object({
  isian: z5.array(
    z5.object({
      kode: z5.string().max(60),
      label: z5.string().trim().min(2, "Label minimal 2 huruf").max(100, "Label terlalu panjang"),
      tipe: z5.enum(DAFTAR_TIPE_ISIAN, "Pilih tipe"),
      wajib: z5.boolean(),
      petunjuk: z5.string().trim().max(200, "Petunjuk terlalu panjang").default("").transform(kosongJadiNull3),
      pilihan: z5.array(z5.string().trim().min(1).max(150, "Pilihan terlalu panjang")).max(30, "Paling banyak 30 pilihan").default([])
    }).superRefine((v, ctx) => {
      if (v.tipe === "PILIHAN" && new Set(v.pilihan).size < 2)
        ctx.addIssue({ code: "custom", path: ["pilihan"], message: "Tulis minimal dua pilihan yang berbeda, satu per baris" });
    }).transform((v) => ({ ...v, pilihan: v.tipe === "PILIHAN" ? [...new Set(v.pilihan)] : [] }))
  ).max(40)
});
var tanggalAda = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
function skemaIsianSurat(definisi2) {
  const bentuk = definisi2.map((d) => {
    if (berisiOrang(d.tipe)) {
      const daftar2 = z5.array(id4).max(60, "Terlalu banyak orang").default([]).transform((v) => [...new Set(v)]);
      return [d.kode, d.wajib ? daftar2.refine((v) => v.length > 0, "Pilih minimal satu orang") : daftar2];
    }
    const maks = d.tipe === "PARAGRAF" ? 2e3 : d.tipe === "TEKS" ? 250 : 150;
    const teks2 = z5.string("Wajib diisi").transform((v) => (d.tipe === "PARAGRAF" ? v.replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n]/gu, "") : v.replace(new RegExp("\\p{Cc}+", "gu"), " ")).replace(/[\p{Cs}\uFFFE\uFFFF]/gu, "").trim()).pipe(z5.string().max(maks, `Paling panjang ${maks} huruf`)).superRefine((v, ctx) => {
      const salah = (message) => ctx.addIssue({ code: "custom", message });
      if (!v) return d.wajib ? salah(d.tipe === "TANGGAL" ? "Pilih tanggal" : d.tipe === "PILIHAN" || d.tipe === "KEGIATAN" ? "Pilih salah satu" : "Wajib diisi") : void 0;
      if (d.tipe === "TANGGAL" && !tanggalAda(v)) salah("Tanggal tidak sesuai");
      if (d.tipe === "ANGKA" && !/^\d+([.,]\d+)?$/.test(v)) salah("Tulis angka saja");
      if (d.tipe === "PILIHAN" && !d.pilihan.includes(v)) salah("Pilih salah satu dari daftar");
    });
    return [d.kode, d.wajib ? teks2 : teks2.or(z5.undefined().transform(() => ""))];
  });
  return z5.object(Object.fromEntries(bentuk));
}
var isian = z5.record(z5.string().max(60), z5.union([z5.string().max(5e3), z5.array(z5.string().max(64)).max(100)]));
var skemaAjukanSurat = z5.object({ jenisId: id4, isian });
var skemaPerbaikiSurat = z5.object({ isian });
var skemaSetujuiSurat = z5.object({ sidik: z5.string().length(64) });
var skemaKembalikanSurat = z5.object({ catatan: z5.string().trim().min(5, "Tulis apa yang perlu diperbaiki").max(1e3, "Catatan terlalu panjang") });
var skemaBatalkanSurat = z5.object({ alasan: z5.string().trim().min(5, "Tulis alasan pembatalan").max(500, "Alasan terlalu panjang") });
var skemaTerbitkanSurat = z5.object({
  nomorFakultas: z5.string().trim().max(100, "Nomor terlalu panjang").default("").transform(kosongJadiNull3)
});
var DAFTAR_ULANG_NOMOR = ["TAHUN", "BULAN", "TIDAK"];
var KODE_NOMOR = {
  urut: "Nomor urut",
  jenis: "Kode jenis surat",
  prodi: "Kode prodi",
  bulan: "Bulan dalam angka Romawi",
  bulan_angka: "Bulan, 01 sampai 12",
  tahun: "Tahun"
};
var ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
function susunNomor(f, isi) {
  const nilai = {
    urut: String(isi.urut).padStart(f.digit, "0"),
    jenis: isi.jenis,
    prodi: f.kodeProdi,
    bulan: ROMAWI[isi.bulan - 1],
    bulan_angka: String(isi.bulan).padStart(2, "0"),
    tahun: String(isi.tahun)
  };
  return f.format.replace(/\{(\w+)\}/g, (_, kode) => nilai[kode] ?? "");
}
var skemaPengaturanNomor = z5.object({
  format: z5.string().trim().min(1, "Tulis format nomor").max(80, "Format terlalu panjang"),
  kodeProdi: z5.string().trim().max(20, "Kode terlalu panjang").regex(/^[A-Za-z0-9.-]*$/, "Kode berisi huruf, angka, titik, atau strip"),
  ulang: z5.enum(DAFTAR_ULANG_NOMOR, "Pilih kapan nomor kembali ke 1"),
  perJenis: z5.boolean(),
  digit: z5.coerce.number("Pilih jumlah digit").int().min(1).max(6)
}).superRefine((v, ctx) => {
  const salah = (message, path2 = "format") => ctx.addIssue({ code: "custom", path: [path2], message });
  const kode = [...v.format.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]);
  const asing = kode.find((k) => !(k in KODE_NOMOR));
  if (asing !== void 0) return salah(`Kode {${asing}} tidak dikenal`);
  if (/[{}]/.test(v.format.replace(/\{\w+\}/g, ""))) return salah("Ada kurung kurawal yang tidak berpasangan");
  if (!kode.includes("urut")) return salah("Format harus memuat {urut}");
  if (/\}\{/.test(v.format)) return salah("Beri pemisah di antara dua kode, misalnya garis miring");
  if (kode.includes("prodi") && !v.kodeProdi) return salah("Isi kode prodi, karena dipakai di format", "kodeProdi");
  if (v.ulang !== "TIDAK" && !kode.includes("tahun")) return salah("Tambahkan {tahun}, karena nomor urutnya kembali ke 1");
  if (v.ulang === "BULAN" && !kode.includes("bulan") && !kode.includes("bulan_angka")) return salah("Tambahkan {bulan}, karena nomor urutnya kembali ke 1 setiap bulan");
  if (v.perJenis && !kode.includes("jenis")) return salah("Tambahkan {jenis}, karena tiap jenis punya urutan sendiri");
});
var skemaNomorTerakhir = z5.object({
  jenisId: id4.nullable(),
  terakhir: z5.coerce.number("Tulis nomor terakhir").int("Tulis angka bulat").min(0, "Paling kecil 0").max(999999, "Terlalu besar")
});
var satuBaris = (v) => v.replace(new RegExp("\\p{Cc}+", "gu"), " ").trim();
var teksWajib = (pesan, maks) => z5.string(pesan).transform(satuBaris).pipe(z5.string().min(3, pesan).max(maks, `Paling panjang ${maks} huruf`));
var teksOpsional = (maks) => z5.string().default("").transform(satuBaris).pipe(z5.string().max(maks, `Paling panjang ${maks} huruf`)).transform(kosongJadiNull3);
var tanggalLalu = z5.string("Pilih tanggal").refine(tanggalAda, "Pilih tanggal").refine((v) => v <= hariIni(), "Tanggal tidak bisa setelah hari ini");
var halaman = z5.coerce.number().int().min(1).max(1e4).default(1);
var cari = z5.string().trim().max(100).default("");
var infoNomor = { perihal: teksWajib("Tulis perihal surat", 300), tujuan: teksOpsional(250) };
var skemaUbahNomor = z5.object(infoNomor);
var skemaCatatNomor = z5.discriminatedUnion("cara", [
  z5.object({ cara: z5.literal("BERIKUTNYA"), kode: skemaJenisSurat.shape.kode, ...infoNomor }),
  z5.object({
    cara: z5.literal("SUDAH_ADA"),
    kode: skemaJenisSurat.shape.kode,
    ...infoNomor,
    nomor: teksWajib("Tulis nomor surat lengkap", 120),
    urut: z5.coerce.number("Tulis nomor urut").int("Tulis angka bulat").min(1, "Paling kecil 1").max(999999, "Terlalu besar"),
    tanggal: tanggalLalu
  })
]);
var skemaCariNomor = z5.object({
  cari,
  halaman,
  tahun: z5.coerce.number().int().min(1900).max(9999).optional(),
  kode: z5.string().max(20).optional(),
  status: z5.enum(["BERLAKU", "BATAL"]).optional()
});
var skemaSuratMasuk = z5.object({
  tanggalTerima: tanggalLalu,
  asal: teksWajib("Tulis asal surat", 200),
  nomor: teksOpsional(120),
  tanggalSurat: z5.string().default("").refine((v) => !v || tanggalAda(v), "Tanggal tidak sesuai").transform(kosongJadiNull3),
  perihal: teksWajib("Tulis perihal surat", 300)
}).refine((v) => !v.tanggalSurat || v.tanggalSurat <= v.tanggalTerima, { path: ["tanggalSurat"], message: "Tanggal surat tidak bisa setelah tanggal diterima" });
var skemaTindakLanjut = z5.object({
  tindakLanjut: z5.string().trim().max(1e3, "Paling panjang 1000 huruf").default("").transform(kosongJadiNull3),
  selesai: z5.boolean()
});
var DAFTAR_STATUS_MASUK = ["BELUM", "SELESAI", "SAMPAH"];
var skemaCariMasuk = z5.object({ cari, halaman, status: z5.enum(DAFTAR_STATUS_MASUK).optional() });
var MODUL_ARSIP_SURAT = ["PKM", "PENELITIAN", "DOSEN"];
var skemaArsipSurat = z5.object({ arsip: z5.array(id4).max(MODUL_ARSIP_SURAT.length).transform((v) => [...new Set(v)]) });
var inisial = (nama2) => nama2.split(/\s+/).filter(Boolean).map((k) => `${[...k][0].toUpperCase()}.`).join(" ");

// ../../packages/shared/src/website.ts
import { z as z6 } from "zod";
var teks = z6.string().max(2e4);
var LINK_AMAN = /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d][\d\s-]*|\/(?![/\\])[^\s]*)$/i;
var tanda = z6.discriminatedUnion("type", [
  z6.object({ type: z6.literal("bold") }),
  z6.object({ type: z6.literal("italic") }),
  z6.object({ type: z6.literal("link"), attrs: z6.object({ href: z6.string().max(1e3).regex(LINK_AMAN, "Ada link yang tidak bisa dipakai") }) })
]);
var sebaris = z6.array(z6.discriminatedUnion("type", [
  z6.object({ type: z6.literal("text"), text: teks.min(1), marks: z6.array(tanda).max(3).optional() }),
  z6.object({ type: z6.literal("hardBreak") })
])).max(2e3).optional();
var paragraf = z6.object({ type: z6.literal("paragraph"), content: sebaris });
var subjudul = z6.object({ type: z6.literal("heading"), attrs: z6.object({ level: z6.union([z6.literal(2), z6.literal(3)]) }), content: sebaris });
var kutipan = z6.object({ type: z6.literal("blockquote"), content: z6.array(paragraf).min(1).max(50) });
var gambar = z6.object({
  type: z6.literal("gambar"),
  attrs: z6.object({
    id: z6.string().min(1).max(40),
    alt: z6.string().trim().min(3, "Setiap foto perlu keterangan singkat untuk pembaca layar").max(250),
    keterangan: z6.string().trim().max(250).nullish().transform((v) => v || null),
    // Diisi server menurut file aslinya
    lebar: z6.number().int().positive().default(1),
    tinggi: z6.number().int().positive().default(1)
  })
});
var daftar = z6.object({
  type: z6.enum(["bulletList", "orderedList"]),
  content: z6.array(z6.object({ type: z6.literal("listItem"), content: z6.array(z6.union([paragraf, z6.lazy(() => daftar)])).min(1).max(100) })).min(1).max(300)
});
var blok = z6.union([paragraf, subjudul, kutipan, gambar, daftar]);
var KEDALAMAN_MAKS = 14;
var terlaluDalam = (v, n = 0) => n > KEDALAMAN_MAKS * 2 || typeof v === "object" && v !== null && Object.values(v).some((x) => terlaluDalam(x, n + 1));
var skemaTulisan = z6.unknown().transform((v, ctx) => {
  const tolak3 = (message) => {
    ctx.addIssue({ code: "custom", message });
    return z6.NEVER;
  };
  if (terlaluDalam(v)) return tolak3("Daftar di dalam tulisan ini terlalu bertingkat");
  const h = z6.object({ type: z6.literal("doc"), content: z6.array(blok).max(500, "Tulisan ini terlalu panjang") }).safeParse(v);
  if (h.success) return h.data;
  const pesan = (i) => i.map((x) => x.code === "invalid_union" ? x.errors.map(pesan).find(Boolean) : /^(Ada|Setiap|Tulisan) /.test(x.message) ? x.message : void 0).find(Boolean);
  return tolak3(pesan(h.error.issues) ?? "Tulisan ini memuat bagian yang tidak bisa disimpan. Hapus bagian yang ditempel dari tempat lain, lalu tulis ulang");
});
var gambarDi = (t) => (t?.content ?? []).flatMap((b) => b.type === "gambar" ? [b.attrs.id] : []);
var tulisanKosong = (t) => !JSON.stringify(t?.content ?? []).match(/"type":"(text|gambar)"/);
var teksTulisan = (t) => {
  const ambil2 = (v) => {
    if (Array.isArray(v)) return v.map(ambil2).join("");
    const s = v;
    if (s.type === "text") return s.text;
    return s.content ? `${ambil2(s.content)}${["paragraph", "heading"].includes(s.type) ? " " : ""}` : " ";
  };
  return ambil2(t.content).replace(/\s+/g, " ").trim();
};
var opsional2 = (maks, pesan = "Terlalu panjang") => z6.string().trim().max(maks, pesan).nullish().transform((v) => v || null);
var link = (cocok, pesan) => z6.string().trim().max(500, "Link terlalu panjang").nullish().transform((v) => v || null).refine((v) => {
  if (!v) return true;
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) && cocok(u);
  } catch {
    return false;
  }
}, pesan);
var skemaHalamanWebsite = z6.object({ isi: skemaTulisan, terbitkan: z6.boolean() });
var skemaPengaturanWebsite = z6.object({
  pengantar: opsional2(250, "Paling panjang 250 karakter"),
  alamat: opsional2(300),
  email: opsional2(190).pipe(z6.email("Tulis alamat email yang lengkap").nullable()),
  telepon: opsional2(20).refine((v) => !v || /^[+\d][\d\s-]{7,19}$/.test(v), "Nomor telepon berisi 8\u201320 angka"),
  jamLayanan: opsional2(150),
  peta: link((u) => u.protocol === "https:", "Tempel link lengkap dari Google Maps, diawali https://"),
  instagram: link((u) => /(^|\.)instagram\.com$/.test(u.hostname), "Tempel link Instagram lengkap, diawali https://"),
  youtube: link((u) => /(^|\.)youtube\.com$/.test(u.hostname), "Tempel link YouTube lengkap, diawali https://")
});
var skemaKurikulumWebsite = z6.object({
  tampil: z6.boolean(),
  pengantar: opsional2(500, "Paling panjang 500 karakter"),
  disembunyikan: z6.array(z6.string().min(1).max(40)).max(300)
});
var skemaTampil = z6.object({ tampil: z6.boolean() });
var skemaDosenWebsite = z6.object({ disembunyikan: z6.boolean() });
var skemaUrutanDosen = z6.object({ dosenId: z6.array(z6.string().min(1).max(40)).min(1).max(200) });
var ORCID = /^(?:https?:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\/?$/i;
var skemaProfilPublik = z6.object({
  tampil: z6.boolean(),
  emailTampil: z6.boolean(),
  fotoId: z6.string().min(1).max(40).nullable(),
  bidang: opsional2(200),
  riwayat: opsional2(1500, "Paling panjang 1.500 karakter"),
  sinta: link((u) => u.hostname.startsWith("sinta."), "Tempel link profil SINTA lengkap, diawali https://"),
  scholar: link((u) => u.hostname.startsWith("scholar.google."), "Tempel link profil Google Scholar lengkap, diawali https://"),
  orcid: z6.string().trim().nullish().transform((v) => v || null).refine((v) => !v || ORCID.test(v), "ORCID terdiri dari 16 angka, misalnya 0000-0002-1825-0097").transform((v) => v ? `https://orcid.org/${ORCID.exec(v)[1].toUpperCase()}` : null)
});
var revisi = z6.number().int().min(0);
var skemaBerita = z6.object({
  judul: z6.string().trim().min(5, "Judul minimal 5 huruf").max(160, "Judul paling panjang 160 karakter"),
  ringkasan: opsional2(300, "Paling panjang 300 karakter"),
  isi: skemaTulisan,
  sampulId: z6.string().min(1).max(40).nullable(),
  sampulAlt: opsional2(250),
  atasNamaProdi: z6.boolean(),
  /** SIMPAN tidak mengubah status. */
  lalu: z6.enum(["SIMPAN", "AJUKAN", "TERBITKAN"]),
  revisi: revisi.default(0)
}).superRefine((b, ctx) => {
  const salah = (kolom, message) => ctx.addIssue({ code: "custom", path: [kolom], message });
  if (b.sampulId && (b.sampulAlt?.length ?? 0) < 3) salah("sampulAlt", "Tulis apa yang terlihat di foto");
  if (b.lalu !== "SIMPAN") for (const [k, p] of Object.entries(kekuranganBerita(b))) salah(k, p);
});
function kekuranganBerita(b) {
  return {
    ...(b.ringkasan?.length ?? 0) < 20 && { ringkasan: "Tulis ringkasan satu atau dua kalimat, minimal 20 karakter" },
    ...tulisanKosong(b.isi) && { isi: "Isi beritanya masih kosong" }
  };
}
var skemaPutusanBerita = z6.discriminatedUnion("putusan", [
  z6.object({ putusan: z6.literal("TERBITKAN"), revisi }),
  z6.object({ putusan: z6.literal("KEMBALIKAN"), revisi, catatan: z6.string("Tulis apa yang perlu diperbaiki").trim().min(5, "Tulis apa yang perlu diperbaiki").max(1e3, "Catatan terlalu panjang") })
]);
var tanggalAgenda = z6.string("Pilih tanggal").regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal").refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "Pilih tanggal");
var jam = z6.string().nullish().transform((v) => v || null).refine((v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Tulis jam seperti 09:00");
var skemaAgenda = z6.object({
  judul: z6.string().trim().min(5, "Nama kegiatan minimal 5 huruf").max(160, "Paling panjang 160 karakter"),
  tanggal: tanggalAgenda,
  sampai: z6.preprocess((v) => v || null, tanggalAgenda.nullable()),
  jamMulai: jam,
  jamSelesai: jam,
  tempat: opsional2(160),
  keterangan: opsional2(1e3, "Paling panjang 1.000 karakter"),
  tautan: link(() => true, "Tulis link lengkap, diawali https://")
}).superRefine((a, ctx) => {
  if (a.sampai && a.sampai < a.tanggal) ctx.addIssue({ code: "custom", path: ["sampai"], message: "Tidak bisa sebelum tanggal mulai" });
  if (a.jamSelesai && !a.jamMulai) ctx.addIssue({ code: "custom", path: ["jamMulai"], message: "Isi jam mulainya dulu" });
  if (a.jamMulai && a.jamSelesai && (!a.sampai || a.sampai === a.tanggal) && a.jamSelesai <= a.jamMulai) ctx.addIssue({ code: "custom", path: ["jamSelesai"], message: "Harus setelah jam mulai" });
}).transform((a) => ({ ...a, sampai: a.sampai === a.tanggal ? null : a.sampai }));

// ../../packages/shared/src/index.ts
var DAFTAR_PERAN = ["ADMIN", "DOSEN", "MAHASISWA"];
var DAFTAR_STATUS_MAHASISWA = ["AKTIF", "CUTI", "LULUS", "KELUAR"];
var LABEL_SEMESTER = { GANJIL: "Ganjil", GENAP: "Genap" };
var namaTahunAkademik = (tahunMulai) => `${tahunMulai}/${tahunMulai + 1}`;
var PANJANG_SANDI_MIN = 10;
var PANJANG_SANDI_MAKS = 128;
var opsional3 = (skema2) => z7.preprocess((v) => typeof v === "string" && v.trim() === "" ? null : v, skema2.nullable().default(null));
var nama = z7.string().trim().min(2, "Nama minimal 2 huruf").max(150, "Nama terlalu panjang");
var email = z7.string().trim().toLowerCase().max(190, "Email terlalu panjang").pipe(z7.email("Tulis alamat email yang lengkap, misalnya nama@kampus.ac.id"));
var skemaSandi = z7.string().min(PANJANG_SANDI_MIN, `Password minimal ${PANJANG_SANDI_MIN} karakter`).max(PANJANG_SANDI_MAKS, "Password terlalu panjang");
var telepon = opsional3(z7.string().trim().regex(/^[+\d][\d\s-]{7,19}$/, "Nomor telepon berisi 8\u201320 angka"));
var nomorInduk = (label2, panjang) => opsional3(z7.string().trim().regex(new RegExp(`^\\d{${panjang}}$`), `${label2} terdiri dari ${panjang} angka`));
var gelar = opsional3(z7.string().trim().max(60, "Gelar terlalu panjang"));
var skemaDosen = z7.object({
  nip: nomorInduk("NIP", 18),
  nidn: nomorInduk("NIDN", 10),
  nuptk: nomorInduk("NUPTK", 16),
  gelarDepan: gelar,
  gelarBelakang: gelar,
  telepon
});
var skemaMahasiswa = z7.object({
  nim: z7.string().trim().min(3, "NIM wajib diisi").max(30, "NIM terlalu panjang"),
  angkatan: z7.coerce.number("Tulis tahun angkatan").int().min(2e3, "Tahun angkatan tidak sesuai").max(2100, "Tahun angkatan tidak sesuai"),
  status: z7.enum(DAFTAR_STATUS_MAHASISWA).default("AKTIF"),
  telepon
});
var skemaPengguna = z7.object({
  nama,
  email,
  peran: z7.array(z7.enum(DAFTAR_PERAN)).min(1, "Pilih minimal satu peran").transform((p) => [...new Set(p)]),
  dosen: skemaDosen.optional(),
  mahasiswa: skemaMahasiswa.optional()
}).superRefine((v, ctx) => {
  if (v.peran.includes("DOSEN") && !v.dosen)
    ctx.addIssue({ code: "custom", path: ["dosen"], message: "Lengkapi data dosen" });
  if (v.peran.includes("MAHASISWA") && !v.mahasiswa)
    ctx.addIssue({ code: "custom", path: ["mahasiswa"], message: "Lengkapi data mahasiswa" });
});
var skemaProfilSendiri = z7.object({
  dosen: skemaDosen.optional(),
  mahasiswa: z7.object({ telepon }).optional()
});
var skemaStatusAkun = z7.object({ aktif: z7.boolean() });
var skemaGantiSandi = z7.object({
  sandiLama: z7.string().min(1, "Tulis password yang sekarang").max(PANJANG_SANDI_MAKS),
  sandiBaru: skemaSandi
});
var skemaRentang = z7.object({ tanggalMulai: z7.iso.date("Isi tanggal mulai"), tanggalSelesai: z7.iso.date("Isi tanggal selesai") }).refine((v) => v.tanggalMulai < v.tanggalSelesai, {
  path: ["tanggalSelesai"],
  message: "Tanggal selesai harus setelah tanggal mulai"
});
var skemaTahunAkademik = z7.object({
  tahunMulai: z7.coerce.number("Tulis tahun mulai").int().min(2e3, "Tahun tidak sesuai").max(2100, "Tahun tidak sesuai"),
  ganjil: skemaRentang,
  genap: skemaRentang
}).refine((v) => v.ganjil.tanggalSelesai < v.genap.tanggalMulai, {
  path: ["genap", "tanggalMulai"],
  message: "Semester genap harus dimulai setelah semester ganjil selesai"
});
var namaLengkap = (nama2, dosen) => [[dosen?.gelarDepan, nama2].filter(Boolean).join(" "), dosen?.gelarBelakang].filter(Boolean).join(", ");

// src/auth.ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";

// src/db.ts
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// src/generated/prisma/client.ts
import * as path from "node:path";
import { fileURLToPath } from "node:url";

// src/generated/prisma/internal/class.ts
import * as runtime from "@prisma/client/runtime/client";
var config = {
  "previewFeatures": [],
  "clientVersion": "7.10.1",
  "engineVersion": "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8",
  "activeProvider": "mysql",
  "inlineSchema": 'generator client {\n  provider = "prisma-client"\n  output   = "../src/generated/prisma"\n}\n\ndatasource db {\n  provider = "mysql"\n}\n\nenum Peran {\n  ADMIN\n  DOSEN\n  MAHASISWA\n}\n\nenum JenisSemester {\n  GANJIL\n  GENAP\n}\n\nenum StatusMahasiswa {\n  AKTIF\n  CUTI\n  LULUS\n  KELUAR\n}\n\nmodel User {\n  id            String   @id\n  name          String // nama tanpa gelar\n  email         String   @unique\n  emailVerified Boolean  @default(false)\n  image         String?\n  aktif         Boolean  @default(true)\n  createdAt     DateTime @default(now())\n  updatedAt     DateTime @updatedAt\n\n  peran     PeranPengguna[]\n  dosen     Dosen?\n  mahasiswa Mahasiswa?\n  sessions  Session[]\n  accounts  Account[]\n  aktivitas RiwayatAktivitas[]\n\n  dokumen        Dokumen[]      @relation("Pemilik")\n  dokumenDibuang Dokumen[]      @relation("Pembuang")\n  versiDiupload  VersiDokumen[] @relation("Pengupload")\n  versiDiperiksa VersiDokumen[] @relation("Pemeriksa")\n\n  suratDiajukan  Surat[]         @relation("Pemohon")\n  suratDisetujui Surat[]         @relation("Penyetuju")\n  suratUntuk     SuratUntuk[]\n  template       TemplateSurat[]\n  fileSurat      FileSurat[]\n\n  suratMasuk     SuratMasuk[]     @relation("Pencatat")\n  masukDibuang   SuratMasuk[]     @relation("PembuangMasuk")\n  fileSuratMasuk FileSuratMasuk[]\n  gambar         Gambar[]\n  berita         Berita[]         @relation("Penulis")\n  beritaDibuang  Berita[]         @relation("PembuangBerita")\n}\n\nmodel PeranPengguna {\n  userId    String\n  peran     Peran\n  createdAt DateTime @default(now())\n  user      User     @relation(fields: [userId], references: [id], onDelete: Restrict)\n\n  @@id([userId, peran])\n}\n\nmodel Dosen {\n  id            String             @id @default(cuid())\n  userId        String             @unique\n  nip           String?            @unique\n  nidn          String?            @unique\n  nuptk         String?            @unique\n  gelarDepan    String?\n  gelarBelakang String?\n  telepon       String?\n  user          User               @relation(fields: [userId], references: [id], onDelete: Restrict)\n  kelas         PengampuKelas[]\n  kegiatan      AnggotaDosen[]\n  dokumen       DokumenDosen[]\n  profilPublik  ProfilPublik?\n  jawaban       JawabanKuesioner[]\n}\n\nmodel Mahasiswa {\n  id        String               @id @default(cuid())\n  userId    String               @unique\n  nim       String               @unique\n  angkatan  Int\n  status    StatusMahasiswa      @default(AKTIF)\n  telepon   String?\n  user      User                 @relation(fields: [userId], references: [id], onDelete: Restrict)\n  kegiatan  AnggotaMahasiswa[]\n  kelas     PesertaKelas[]\n  pengisian PengisianKuesioner[]\n}\n\nmodel TahunAkademik {\n  id         String     @id @default(cuid())\n  tahunMulai Int        @unique // 2026 tampil sebagai "2026/2027"\n  semester   Semester[]\n}\n\nmodel Semester {\n  id              String            @id @default(cuid())\n  tahunAkademikId String\n  jenis           JenisSemester\n  tanggalMulai    DateTime          @db.Date\n  tanggalSelesai  DateTime          @db.Date\n  penandaAktif    Boolean?          @unique // hanya true atau null\n  tahunAkademik   TahunAkademik     @relation(fields: [tahunAkademikId], references: [id], onDelete: Restrict)\n  kelas           Kelas[]\n  dokumen         Dokumen[]\n  kuesioner       PeriodeKuesioner?\n\n  @@unique([tahunAkademikId, jenis])\n}\n\nmodel RiwayatAktivitas {\n  id        BigInt   @id @default(autoincrement())\n  pelakuId  String? // kosong bila dilakukan sistem\n  aksi      String // contoh: "pengguna.dibuat"\n  objek     String\n  objekId   String?\n  rincian   Json? // tanpa sandi, token, atau data rahasia\n  createdAt DateTime @default(now())\n  pelaku    User?    @relation(fields: [pelakuId], references: [id], onDelete: Restrict)\n\n  @@index([objek, objekId])\n  @@index([createdAt])\n}\n\n// Tiga tabel berikut mengikuti skema bawaan Better Auth.\nmodel Session {\n  id        String   @id\n  token     String   @unique\n  expiresAt DateTime\n  ipAddress String?\n  userAgent String?  @db.Text\n  userId    String\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  @@index([userId])\n}\n\nmodel Account {\n  id                    String    @id\n  accountId             String\n  providerId            String\n  userId                String\n  accessToken           String?   @db.Text\n  refreshToken          String?   @db.Text\n  idToken               String?   @db.Text\n  accessTokenExpiresAt  DateTime?\n  refreshTokenExpiresAt DateTime?\n  scope                 String?   @db.Text\n  password              String?   @db.Text\n  createdAt             DateTime  @default(now())\n  updatedAt             DateTime  @updatedAt\n  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  @@unique([providerId, accountId])\n  @@index([userId])\n}\n\nmodel Verification {\n  id         String   @id\n  identifier String\n  value      String   @db.Text\n  expiresAt  DateTime\n  createdAt  DateTime @default(now())\n  updatedAt  DateTime @updatedAt\n\n  @@index([identifier])\n}\n\n// Tahap 2: perkuliahan dan arsip dokumen\n\nenum TingkatAkses {\n  PUBLIK\n  INTERNAL\n  RAHASIA\n}\n\n/// Menentukan di mana sebuah jenis dokumen dipakai, dan siapa yang mengelolanya.\nenum ModulDokumen {\n  KELAS\n  PENELITIAN\n  PKM\n  DOSEN\n  PRODI\n}\n\nenum StatusVersi {\n  DRAF\n  DIAJUKAN\n  TERVERIFIKASI\n  DIKEMBALIKAN\n}\n\nmodel MataKuliah {\n  id            String  @id @default(cuid())\n  kode          String  @unique\n  nama          String\n  sks           Int\n  semesterKe    Int\n  /// Tidak ditampilkan di kurikulum website\n  disembunyikan Boolean @default(false)\n  kelas         Kelas[]\n}\n\nmodel Kelas {\n  id                 String             @id @default(cuid())\n  mataKuliahId       String\n  semesterId         String\n  nama               String // "A", "B", atau "Reguler"\n  mataKuliah         MataKuliah         @relation(fields: [mataKuliahId], references: [id], onDelete: Restrict)\n  semester           Semester           @relation(fields: [semesterId], references: [id], onDelete: Restrict)\n  pengampu           PengampuKelas[]\n  dokumen            DokumenKelas[]\n  peserta            PesertaKelas[]\n  jawaban            JawabanKuesioner[]\n  nilaiDiumumkanPada DateTime? // ditandai kaprodi bila nilainya diumumkan di luar portal\n\n  @@unique([mataKuliahId, semesterId, nama])\n}\n\nmodel PengampuKelas {\n  kelasId String\n  dosenId String\n  kelas   Kelas  @relation(fields: [kelasId], references: [id], onDelete: Cascade)\n  dosen   Dosen  @relation(fields: [dosenId], references: [id], onDelete: Restrict)\n\n  @@id([kelasId, dosenId])\n}\n\nmodel KriteriaAkreditasi {\n  nomor   Int                @id\n  nama    String\n  jenis   JenisKriteria[]\n  dokumen DokumenKriteria[]\n  elemen  ElemenAkreditasi[]\n}\n\nmodel JenisDokumen {\n  id                String          @id @default(cuid())\n  modul             ModulDokumen    @default(KELAS)\n  nama              String\n  urutan            Int             @default(100)\n  daftarPeriksa     Boolean         @default(false) // wajib ada di setiap kelas\n  aksesBawaan       TingkatAkses    @default(INTERNAL)\n  perSemester       Boolean         @default(false) // BKD, notulen, dan sejenisnya: semesternya wajib diisi\n  selaluRahasia     Boolean         @default(false) // sekali dikunci, tidak bisa dibuka lagi\n  terlihatMahasiswa Boolean         @default(false) // versi terverifikasi bisa dibuka mahasiswa\n  aktif             Boolean         @default(true)\n  publikasi         Boolean         @default(false) // punya isian jenis media dan tahun terbit, untuk Tabel 29 DKPS\n  kriteria          JenisKriteria[]\n  elemen            JenisElemen[]\n  dokumen           Dokumen[]\n  arsipSurat        ArsipSurat[]\n\n  @@unique([modul, nama])\n}\n\nmodel JenisKriteria {\n  jenisId       String\n  kriteriaNomor Int\n  jenis         JenisDokumen       @relation(fields: [jenisId], references: [id], onDelete: Cascade)\n  kriteria      KriteriaAkreditasi @relation(fields: [kriteriaNomor], references: [nomor], onDelete: Restrict)\n\n  @@id([jenisId, kriteriaNomor])\n}\n\nmodel Dokumen {\n  id             String            @id @default(cuid())\n  judul          String\n  jenisId        String\n  pemilikId      String\n  semesterId     String? // hanya untuk dokumen dosen dan prodi; dokumen kelas mengikuti kelasnya\n  tautan         String?           @db.VarChar(500) // DOI publikasi atau link video, selalu http(s)\n  akses          TingkatAkses\n  createdAt      DateTime          @default(now())\n  updatedAt      DateTime          @updatedAt\n  dihapusPada    DateTime? // terisi berarti di tempat sampah\n  dihapusOlehId  String?\n  mediaPublikasi MediaPublikasi?\n  tahunTerbit    Int? // 2026 berarti tahun akademik 2026/2027\n  suratId        String?           @unique // terisi bila berasal dari surat yang terbit; filenya mengikuti surat itu\n  jenis          JenisDokumen      @relation(fields: [jenisId], references: [id], onDelete: Restrict)\n  pemilik        User              @relation("Pemilik", fields: [pemilikId], references: [id], onDelete: Restrict)\n  dihapusOleh    User?             @relation("Pembuang", fields: [dihapusOlehId], references: [id], onDelete: Restrict)\n  semester       Semester?         @relation(fields: [semesterId], references: [id], onDelete: Restrict)\n  surat          Surat?            @relation(fields: [suratId], references: [id], onDelete: Restrict)\n  kegiatan       DokumenKegiatan[]\n  dosen          DokumenDosen[]\n  versi          VersiDokumen[]\n  kelas          DokumenKelas[]\n  kriteria       DokumenKriteria[]\n  elemen         DokumenElemen[]\n\n  @@index([dihapusPada, updatedAt])\n}\n\nmodel VersiDokumen {\n  id             String      @id @default(cuid())\n  dokumenId      String\n  nomor          Int\n  penandaTerbaru Boolean? // hanya true atau null, jadi tiap dokumen hanya punya satu versi terbaru\n  namaAsli       String\n  lokasi         String      @unique // relatif terhadap STORAGE_DIR\n  mime           String\n  ukuran         Int\n  sha256         String      @db.Char(64)\n  status         StatusVersi\n  catatan        String?     @db.Text // alasan bila dikembalikan\n  penguploadId   String\n  createdAt      DateTime    @default(now())\n  diajukanPada   DateTime?\n  pemeriksaId    String?\n  diperiksaPada  DateTime?\n  dokumen        Dokumen     @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  pengupload     User        @relation("Pengupload", fields: [penguploadId], references: [id], onDelete: Restrict)\n  pemeriksa      User?       @relation("Pemeriksa", fields: [pemeriksaId], references: [id], onDelete: Restrict)\n\n  @@unique([dokumenId, nomor])\n  @@unique([dokumenId, penandaTerbaru])\n  @@index([status, penandaTerbaru])\n  @@index([sha256])\n}\n\n/// Satu dokumen bisa dipakai beberapa kelas tanpa di-upload ulang.\nmodel DokumenKelas {\n  dokumenId String\n  kelasId   String\n  dokumen   Dokumen @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  kelas     Kelas   @relation(fields: [kelasId], references: [id], onDelete: Restrict)\n\n  @@id([dokumenId, kelasId])\n}\n\n/// Dosen lain yang tercantum di dokumen yang sama, misalnya satu surat tugas untuk beberapa dosen.\nmodel DokumenDosen {\n  dokumenId String\n  dosenId   String\n  dokumen   Dokumen @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  dosen     Dosen   @relation(fields: [dosenId], references: [id], onDelete: Restrict)\n\n  @@id([dokumenId, dosenId])\n}\n\nmodel DokumenKriteria {\n  dokumenId     String\n  kriteriaNomor Int\n  dokumen       Dokumen            @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  kriteria      KriteriaAkreditasi @relation(fields: [kriteriaNomor], references: [nomor], onDelete: Restrict)\n\n  @@id([dokumenId, kriteriaNomor])\n}\n\n// Penelitian dan PkM. Kolomnya mengikuti Tabel 27, 28, 32, dan 33 DKPS LAMDIK IAPSK 3.0\n\nenum JenisKegiatan {\n  PENELITIAN\n  PKM\n}\n\nenum SumberDana {\n  PERGURUAN_TINGGI\n  MANDIRI\n  DALAM_NEGERI\n  LUAR_NEGERI\n}\n\nenum StatusKegiatan {\n  DIUSULKAN\n  BERJALAN\n  SELESAI\n}\n\nmodel Kegiatan {\n  id          String             @id @default(cuid())\n  jenis       JenisKegiatan\n  judul       String             @db.VarChar(300)\n  tahunMulai  Int // 2026 berarti tahun akademik 2026/2027, tidak harus sudah ada di TahunAkademik\n  sumberDana  SumberDana\n  namaPendana String?\n  dana        BigInt             @default(0) // rupiah\n  status      StatusKegiatan\n  createdAt   DateTime           @default(now())\n  updatedAt   DateTime           @updatedAt\n  dosen       AnggotaDosen[]\n  mahasiswa   AnggotaMahasiswa[]\n  dokumen     DokumenKegiatan[]\n\n  @@index([jenis, tahunMulai])\n}\n\nmodel AnggotaDosen {\n  kegiatanId   String\n  dosenId      String\n  penandaKetua Boolean? // hanya true atau null, jadi tiap kegiatan hanya punya satu ketua\n  kegiatan     Kegiatan @relation(fields: [kegiatanId], references: [id], onDelete: Cascade)\n  dosen        Dosen    @relation(fields: [dosenId], references: [id], onDelete: Restrict)\n\n  @@id([kegiatanId, dosenId])\n  @@unique([kegiatanId, penandaKetua])\n}\n\nmodel AnggotaMahasiswa {\n  kegiatanId  String\n  mahasiswaId String\n  peran       String?   @db.VarChar(300) // judul kegiatan mahasiswanya, misalnya judul tugas akhir\n  kegiatan    Kegiatan  @relation(fields: [kegiatanId], references: [id], onDelete: Cascade)\n  mahasiswa   Mahasiswa @relation(fields: [mahasiswaId], references: [id], onDelete: Restrict)\n\n  @@id([kegiatanId, mahasiswaId])\n}\n\nmodel DokumenKegiatan {\n  dokumenId  String\n  kegiatanId String\n  dokumen    Dokumen  @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  kegiatan   Kegiatan @relation(fields: [kegiatanId], references: [id], onDelete: Restrict)\n\n  @@id([dokumenId, kegiatanId])\n}\n\n// Tahap 3: layanan surat\n\nenum JalurSurat {\n  PRODI\n  FAKULTAS\n}\n\nenum StatusSurat {\n  DIAJUKAN\n  DIKEMBALIKAN\n  DISETUJUI\n  TERBIT\n  BATAL\n  DITARIK\n}\n\nenum SumberFileSurat {\n  SISTEM // hasil template, belum ditandatangani\n  BERTANDA_TANGAN\n}\n\nenum UlangNomor {\n  TAHUN\n  BULAN\n  TIDAK\n}\n\nmodel JenisSurat {\n  id             String          @id @default(cuid())\n  nama           String          @unique\n  kode           String          @unique @db.VarChar(20) // masuk ke nomor surat\n  jalur          JalurSurat\n  untukMahasiswa Boolean\n  untukDosen     Boolean\n  keterangan     String?         @db.VarChar(300)\n  aktif          Boolean         @default(true)\n  template       TemplateSurat[]\n  surat          Surat[]\n  arsip          ArsipSurat[]\n}\n\n/// Tempat surat disimpan otomatis setelah terbit. Paling banyak satu jenis dokumen per modul.\nmodel ArsipSurat {\n  jenisSuratId   String\n  jenisDokumenId String\n  jenisSurat     JenisSurat   @relation(fields: [jenisSuratId], references: [id], onDelete: Cascade)\n  jenisDokumen   JenisDokumen @relation(fields: [jenisDokumenId], references: [id], onDelete: Restrict)\n\n  @@id([jenisSuratId, jenisDokumenId])\n}\n\n/// Upload baru menjadi versi baru. Surat yang sudah disetujui tetap menunjuk versi yang dipakainya.\nmodel TemplateSurat {\n  id           String     @id @default(cuid())\n  jenisId      String\n  nomor        Int\n  namaAsli     String\n  lokasi       String     @unique\n  sha256       String     @db.Char(64)\n  isian        Json // DefinisiIsian[] di packages/shared\n  otomatis     Json // kode bawaan yang dipakai template\n  penguploadId String\n  createdAt    DateTime   @default(now())\n  jenis        JenisSurat @relation(fields: [jenisId], references: [id], onDelete: Restrict)\n  pengupload   User       @relation(fields: [penguploadId], references: [id], onDelete: Restrict)\n  surat        Surat[]\n\n  @@unique([jenisId, nomor])\n}\n\nmodel Surat {\n  id            String         @id @default(cuid())\n  jenisId       String\n  pemohonId     String\n  status        StatusSurat    @default(DIAJUKAN)\n  isian         Json // nilai yang diisi pemohon, per kode\n  catatan       String?        @db.Text // alasan dikembalikan atau dibatalkan\n  diajukanPada  DateTime       @default(now())\n  berubahPada   DateTime       @default(now()) // perubahan status terakhir\n  // Terisi saat disetujui, lalu tidak berubah lagi\n  templateId    String?\n  cetakan       Json? // seluruh isi surat saat disetujui, jadi file bisa dibuat ulang persis sama\n  kodeCek       String?        @unique @db.Char(20)\n  penyetujuId   String?\n  disetujuiPada DateTime?\n  terbitPada    DateTime?\n  nomorFakultas String?        @db.VarChar(100)\n  jenis         JenisSurat     @relation(fields: [jenisId], references: [id], onDelete: Restrict)\n  pemohon       User           @relation("Pemohon", fields: [pemohonId], references: [id], onDelete: Restrict)\n  penyetuju     User?          @relation("Penyetuju", fields: [penyetujuId], references: [id], onDelete: Restrict)\n  template      TemplateSurat? @relation(fields: [templateId], references: [id], onDelete: Restrict)\n  nomor         NomorSurat?\n  untuk         SuratUntuk[]\n  file          FileSurat[]\n  arsip         Dokumen?\n\n  @@index([status, berubahPada])\n}\n\n/// Dosen dan mahasiswa yang namanya tercantum. Mereka ikut bisa membuka surat setelah terbit.\nmodel SuratUntuk {\n  suratId String\n  userId  String\n  surat   Surat  @relation(fields: [suratId], references: [id], onDelete: Cascade)\n  user    User   @relation(fields: [userId], references: [id], onDelete: Restrict)\n\n  @@id([suratId, userId])\n}\n\nmodel FileSurat {\n  id           String          @id @default(cuid())\n  suratId      String\n  sumber       SumberFileSurat\n  versi        Int\n  namaAsli     String\n  lokasi       String          @unique\n  mime         String\n  ukuran       Int\n  sha256       String          @db.Char(64)\n  penguploadId String? // kosong bila dibuat sistem\n  createdAt    DateTime        @default(now())\n  surat        Surat           @relation(fields: [suratId], references: [id], onDelete: Restrict)\n  pengupload   User?           @relation(fields: [penguploadId], references: [id], onDelete: Restrict)\n\n  @@unique([suratId, sumber, versi])\n}\n\n/// Buku nomor surat. Barisnya tidak pernah dihapus, termasuk untuk surat batal.\nmodel NomorSurat {\n  id          String    @id @default(cuid())\n  urutan      String    @db.VarChar(60) // kunci di UrutanNomor\n  urut        Int\n  nomor       String    @unique @db.VarChar(120)\n  kodeJenis   String    @db.VarChar(20)\n  tanggal     DateTime  @db.Date // tanggal di WIB\n  perihal     String    @db.VarChar(300)\n  tujuan      String?   @db.VarChar(250)\n  batalPada   DateTime?\n  alasanBatal String?   @db.VarChar(500)\n  suratId     String?   @unique // kosong bila suratnya dibuat di luar portal\n  surat       Surat?    @relation(fields: [suratId], references: [id], onDelete: Restrict)\n\n  @@unique([urutan, urut])\n  @@index([tanggal])\n}\n\n/// Penghitung per periode, dan per jenis bila urutannya dipisah.\nmodel UrutanNomor {\n  kunci    String @id @db.VarChar(60) // "2027", "2027-03", atau "2027|ST"\n  terakhir Int\n}\n\n/// Selalu satu baris. Barisnya dikunci selama nomor diambil, jadi penomoran selalu berurutan.\nmodel PengaturanNomor {\n  id         Int        @id\n  format     String     @db.VarChar(80)\n  kodeProdi  String     @db.VarChar(20)\n  ulang      UlangNomor\n  perJenis   Boolean\n  digit      Int\n  diaturPada DateTime? // kosong berarti masih format contoh dan surat belum bisa disetujui\n}\n\nmodel SuratMasuk {\n  id            String           @id @default(cuid())\n  tanggalTerima DateTime         @db.Date\n  asal          String           @db.VarChar(200)\n  nomor         String?          @db.VarChar(120) // tidak semua surat bernomor\n  tanggalSurat  DateTime?        @db.Date\n  perihal       String           @db.VarChar(300)\n  tindakLanjut  String?          @db.Text\n  selesaiPada   DateTime?\n  pencatatId    String\n  createdAt     DateTime         @default(now())\n  dihapusPada   DateTime? // terisi berarti di tempat sampah\n  dihapusOlehId String?\n  pencatat      User             @relation("Pencatat", fields: [pencatatId], references: [id], onDelete: Restrict)\n  dihapusOleh   User?            @relation("PembuangMasuk", fields: [dihapusOlehId], references: [id], onDelete: Restrict)\n  file          FileSuratMasuk[]\n\n  @@index([dihapusPada, tanggalTerima])\n}\n\n/// Upload ulang menjadi versi baru, versi lama tetap tersimpan.\nmodel FileSuratMasuk {\n  id           String     @id @default(cuid())\n  suratMasukId String\n  versi        Int\n  namaAsli     String\n  lokasi       String     @unique\n  mime         String\n  ukuran       Int\n  sha256       String     @db.Char(64)\n  penguploadId String\n  createdAt    DateTime   @default(now())\n  suratMasuk   SuratMasuk @relation(fields: [suratMasukId], references: [id], onDelete: Restrict)\n  pengupload   User       @relation(fields: [penguploadId], references: [id], onDelete: Restrict)\n\n  @@unique([suratMasukId, versi])\n  @@index([sha256])\n}\n\n// Tahap 4: website publik\n\n/// Halaman tetap di menu Profil. Barisnya dibuat migrasi; yang diubah kaprodi hanya isinya.\nmodel HalamanWebsite {\n  alamat     String          @id @db.VarChar(60) // bagian akhir URL\n  judul      String          @db.VarChar(100)\n  petunjuk   String          @db.VarChar(250) // untuk penulis, tidak tampil di website\n  urutan     Int\n  isi        Json? // yang sedang tampil\n  draf       Json? // hanya ada bila berbeda dari yang tampil\n  terbitPada DateTime?\n  diubahPada DateTime?\n  gambar     GambarHalaman[]\n}\n\n/// Sudah dikecilkan dan bersih dari data lokasi. Siapa yang boleh melihat ditentukan dari tempat pemakaiannya.\nmodel Gambar {\n  id              String          @id @default(cuid())\n  lokasi          String          @unique // relatif terhadap STORAGE_DIR\n  lokasiKecil     String          @unique\n  /// JPG 1200 x 630 untuk pratinjau link, karena tidak semua aplikasi membaca WebP\n  lokasiPratinjau String?         @unique\n  lebar           Int\n  tinggi          Int\n  penguploadId    String\n  createdAt       DateTime        @default(now())\n  pengupload      User            @relation(fields: [penguploadId], references: [id], onDelete: Restrict)\n  halaman         GambarHalaman[]\n  berita          GambarBerita[]\n  sampul          Berita[]\n  profil          ProfilPublik[]\n}\n\nmodel GambarHalaman {\n  halamanAlamat String         @db.VarChar(60)\n  gambarId      String\n  terbit        Boolean // false berarti baru dipakai di draf\n  halaman       HalamanWebsite @relation(fields: [halamanAlamat], references: [alamat], onDelete: Cascade)\n  gambar        Gambar         @relation(fields: [gambarId], references: [id], onDelete: Restrict)\n\n  @@id([halamanAlamat, gambarId])\n}\n\n/// Yang ditampilkan dosen tentang dirinya. Hanya dosen itu yang bisa menyalakan `tampil`.\nmodel ProfilPublik {\n  dosenId       String  @id\n  alamat        String  @unique @db.VarChar(120) // bagian akhir URL, tetap walaupun namanya berubah\n  tampil        Boolean @default(false)\n  disembunyikan Boolean @default(false) // oleh kaprodi\n  urutan        Int     @default(100)\n  bidang        String? @db.VarChar(200)\n  riwayat       String? @db.Text\n  sinta         String? @db.VarChar(500)\n  scholar       String? @db.VarChar(500)\n  orcid         String? @db.VarChar(60)\n  emailTampil   Boolean @default(false)\n  fotoId        String?\n  dosen         Dosen   @relation(fields: [dosenId], references: [id], onDelete: Restrict)\n  foto          Gambar? @relation(fields: [fotoId], references: [id], onDelete: Restrict)\n}\n\n/// Selalu satu baris, dibuat migrasi.\nmodel PengaturanWebsite {\n  id                 Int     @id\n  pengantar          String? @db.VarChar(250)\n  alamat             String? @db.VarChar(300)\n  email              String? @db.VarChar(190)\n  telepon            String? @db.VarChar(20)\n  jamLayanan         String? @db.VarChar(150)\n  peta               String? @db.VarChar(500)\n  instagram          String? @db.VarChar(500)\n  youtube            String? @db.VarChar(500)\n  tampilKurikulum    Boolean @default(false)\n  pengantarKurikulum String? @db.VarChar(500)\n  tampilDokumen      Boolean @default(false)\n  tampilKepuasan     Boolean @default(false)\n}\n\nenum StatusBerita {\n  DRAF\n  DIAJUKAN\n  DIKEMBALIKAN\n  TERBIT\n}\n\nmodel Berita {\n  id            String         @id @default(cuid())\n  alamat        String?        @unique @db.VarChar(120) // ditetapkan saat pertama terbit, lalu tidak berubah\n  judul         String         @db.VarChar(160)\n  ringkasan     String?        @db.VarChar(300)\n  isi           Json\n  sampulId      String?\n  sampulAlt     String?        @db.VarChar(250)\n  atasNamaProdi Boolean        @default(false)\n  status        StatusBerita   @default(DRAF)\n  catatan       String?        @db.Text // alasan dikembalikan\n  revisi        Int            @default(1) // naik setiap ada perubahan\n  penulisId     String\n  diajukanPada  DateTime?\n  terbitPada    DateTime? // pertama kali terbit\n  dihapusPada   DateTime?\n  dihapusOlehId String?\n  createdAt     DateTime       @default(now())\n  updatedAt     DateTime       @updatedAt\n  penulis       User           @relation("Penulis", fields: [penulisId], references: [id], onDelete: Restrict)\n  dihapusOleh   User?          @relation("PembuangBerita", fields: [dihapusOlehId], references: [id], onDelete: Restrict)\n  sampul        Gambar?        @relation(fields: [sampulId], references: [id], onDelete: Restrict)\n  gambar        GambarBerita[]\n\n  @@index([status, terbitPada])\n}\n\n/// Semua foto di sebuah berita, termasuk sampulnya\nmodel GambarBerita {\n  beritaId String\n  gambarId String\n  berita   Berita @relation(fields: [beritaId], references: [id], onDelete: Cascade)\n  gambar   Gambar @relation(fields: [gambarId], references: [id], onDelete: Restrict)\n\n  @@id([beritaId, gambarId])\n}\n\n/// Tanggal dan jam ditulis apa adanya menurut waktu Bandung, jadi tidak bergeser karena zona waktu server\nmodel Agenda {\n  id         String    @id @default(cuid())\n  judul      String    @db.VarChar(160)\n  tanggal    DateTime  @db.Date\n  sampai     DateTime? @db.Date\n  jamMulai   String?   @db.VarChar(5)\n  jamSelesai String?   @db.VarChar(5)\n  tempat     String?   @db.VarChar(160)\n  keterangan String?   @db.VarChar(1000)\n  tautan     String?   @db.VarChar(500)\n\n  @@index([tanggal])\n}\n\n/// Bukan pengganti KRS, hanya daftar siapa yang boleh menilai dosen di kelas itu.\nmodel PesertaKelas {\n  kelasId     String\n  mahasiswaId String\n  kelas       Kelas     @relation(fields: [kelasId], references: [id], onDelete: Cascade)\n  mahasiswa   Mahasiswa @relation(fields: [mahasiswaId], references: [id], onDelete: Restrict)\n\n  @@id([kelasId, mahasiswaId])\n}\n\nenum BagianKuesioner {\n  DOSEN\n  LAYANAN\n  FASILITAS\n}\n\n// Lima aspek Tabel 5 DKPS LAMDIK IAPSK 3.0\nenum AspekKepuasan {\n  KEANDALAN\n  DAYA_TANGGAP\n  KEPASTIAN\n  EMPATI\n  SARANA\n}\n\n/// Pertanyaan untuk periode berikutnya. Periode yang sudah dibuka memakai salinannya sendiri.\nmodel PertanyaanKuesioner {\n  id     String          @id @default(cuid())\n  bagian BagianKuesioner\n  aspek  AspekKepuasan\n  teks   String          @db.VarChar(250)\n  urutan Int\n}\n\nmodel PeriodeKuesioner {\n  id           String                 @id @default(cuid())\n  semesterId   String                 @unique\n  tutup        DateTime               @db.Date // masih bisa diisi sampai akhir hari ini, WIB\n  ditutupPada  DateTime? // ditutup kaprodi sebelum tanggalnya\n  hasilPada    DateTime? // setelah terisi, jawaban dan pesertanya tidak berubah lagi\n  pertanyaan   Json // salinan saat dibuka: [{ kode, bagian, aspek, teks }]\n  semester     Semester               @relation(fields: [semesterId], references: [id], onDelete: Restrict)\n  pengisian    PengisianKuesioner[]\n  jawaban      JawabanKuesioner[]\n  tindakLanjut TindakLanjutKepuasan[]\n}\n\n/// Hanya mencatat bahwa seseorang sudah mengisi. Sengaja tanpa waktu dan tanpa kaitan ke jawabannya:\n/// jangan menambah kolom yang bisa mempertemukan keduanya.\nmodel PengisianKuesioner {\n  periodeId   String\n  mahasiswaId String\n  kunci       String           @db.VarChar(100) // "LAYANAN", "FASILITAS", atau "DOSEN:<kelasId>:<dosenId>"\n  periode     PeriodeKuesioner @relation(fields: [periodeId], references: [id], onDelete: Cascade)\n  mahasiswa   Mahasiswa        @relation(fields: [mahasiswaId], references: [id], onDelete: Restrict)\n\n  @@id([periodeId, mahasiswaId, kunci])\n}\n\n/// Sengaja tanpa mahasiswa dan tanpa waktu. ID-nya acak, karena cuid berurutan menurut waktu pembuatan.\nmodel JawabanKuesioner {\n  id        String           @id @db.Char(36)\n  periodeId String\n  bagian    BagianKuesioner\n  kelasId   String?\n  dosenId   String?\n  nilai     Json // { kode: 1..4 }\n  komentar  String?          @db.VarChar(1000)\n  periode   PeriodeKuesioner @relation(fields: [periodeId], references: [id], onDelete: Restrict)\n  kelas     Kelas?           @relation(fields: [kelasId], references: [id], onDelete: Restrict)\n  dosen     Dosen?           @relation(fields: [dosenId], references: [id], onDelete: Restrict)\n}\n\nenum StatusRencana {\n  DIRENCANAKAN\n  BERJALAN\n  SELESAI\n}\n\nmodel TindakLanjutKepuasan {\n  periodeId       String\n  aspek           AspekKepuasan\n  rencana         String           @db.VarChar(600)\n  penanggungJawab String?          @db.VarChar(150)\n  status          StatusRencana    @default(DIRENCANAKAN)\n  pelaksanaan     String?          @db.VarChar(1000)\n  periode         PeriodeKuesioner @relation(fields: [periodeId], references: [id], onDelete: Cascade)\n\n  @@id([periodeId, aspek])\n}\n\n// Tahap 5 Bagian B: bukti akreditasi\n\n/// Baris Tabel 29 DKPS, urutannya sama.\nenum MediaPublikasi {\n  JURNAL_NASIONAL\n  JURNAL_TERAKREDITASI\n  JURNAL_INTERNASIONAL\n  JURNAL_BEREPUTASI\n  SEMINAR_WILAYAH\n  SEMINAR_NASIONAL\n  SEMINAR_INTERNASIONAL\n  MEDIA_WILAYAH\n  MEDIA_NASIONAL\n  MEDIA_INTERNASIONAL\n}\n\n/// Yang ditentukan kaprodi. Kosong dan "ada bukti" dihitung dari dokumennya.\nenum PenilaianElemen {\n  CUKUP\n  BELUM_BERLAKU\n}\n\nmodel ElemenAkreditasi {\n  nomor         Int                @id\n  kriteriaNomor Int\n  nama          String             @db.VarChar(200)\n  bukti         String             @db.Text // ringkasan bukti yang diminta Buku 3\n  halaman       Int // nomor halaman tercetak di Buku 3\n  penilaian     PenilaianElemen?\n  dinilaiDari   Json? // bukti yang ada saat ditandai cukup\n  catatan       String?            @db.Text\n  kriteria      KriteriaAkreditasi @relation(fields: [kriteriaNomor], references: [nomor], onDelete: Restrict)\n  jenis         JenisElemen[]\n  dokumen       DokumenElemen[]\n}\n\n/// Dokumen jenis ini otomatis menjadi bukti elemennya.\nmodel JenisElemen {\n  jenisId     String\n  elemenNomor Int\n  jenis       JenisDokumen     @relation(fields: [jenisId], references: [id], onDelete: Cascade)\n  elemen      ElemenAkreditasi @relation(fields: [elemenNomor], references: [nomor], onDelete: Restrict)\n\n  @@id([jenisId, elemenNomor])\n}\n\n/// Kaitan tambahan yang dibuat kaprodi, di luar kaitan otomatis menurut jenisnya.\nmodel DokumenElemen {\n  dokumenId   String\n  elemenNomor Int\n  dokumen     Dokumen          @relation(fields: [dokumenId], references: [id], onDelete: Cascade)\n  elemen      ElemenAkreditasi @relation(fields: [elemenNomor], references: [nomor], onDelete: Restrict)\n\n  @@id([dokumenId, elemenNomor])\n}\n\n/// Selalu satu baris.\nmodel PengaturanAkreditasi {\n  id               Int       @id @default(1)\n  tanggalPengajuan DateTime? @db.Date\n  targetBukti      DateTime? @db.Date\n  tsMulai          Int? // kosong berarti memakai usulan dari tanggal pengajuan\n}\n',
  "runtimeDataModel": {
    "models": {},
    "enums": {},
    "types": {}
  },
  "parameterizationSchema": {
    "strings": [],
    "graph": ""
  }
};
config.runtimeDataModel = JSON.parse('{"models":{"User":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"emailVerified","kind":"scalar","type":"Boolean"},{"name":"image","kind":"scalar","type":"String"},{"name":"aktif","kind":"scalar","type":"Boolean"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"peran","kind":"object","type":"PeranPengguna","relationName":"PeranPenggunaToUser"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"DosenToUser"},{"name":"mahasiswa","kind":"object","type":"Mahasiswa","relationName":"MahasiswaToUser"},{"name":"sessions","kind":"object","type":"Session","relationName":"SessionToUser"},{"name":"accounts","kind":"object","type":"Account","relationName":"AccountToUser"},{"name":"aktivitas","kind":"object","type":"RiwayatAktivitas","relationName":"RiwayatAktivitasToUser"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"Pemilik"},{"name":"dokumenDibuang","kind":"object","type":"Dokumen","relationName":"Pembuang"},{"name":"versiDiupload","kind":"object","type":"VersiDokumen","relationName":"Pengupload"},{"name":"versiDiperiksa","kind":"object","type":"VersiDokumen","relationName":"Pemeriksa"},{"name":"suratDiajukan","kind":"object","type":"Surat","relationName":"Pemohon"},{"name":"suratDisetujui","kind":"object","type":"Surat","relationName":"Penyetuju"},{"name":"suratUntuk","kind":"object","type":"SuratUntuk","relationName":"SuratUntukToUser"},{"name":"template","kind":"object","type":"TemplateSurat","relationName":"TemplateSuratToUser"},{"name":"fileSurat","kind":"object","type":"FileSurat","relationName":"FileSuratToUser"},{"name":"suratMasuk","kind":"object","type":"SuratMasuk","relationName":"Pencatat"},{"name":"masukDibuang","kind":"object","type":"SuratMasuk","relationName":"PembuangMasuk"},{"name":"fileSuratMasuk","kind":"object","type":"FileSuratMasuk","relationName":"FileSuratMasukToUser"},{"name":"gambar","kind":"object","type":"Gambar","relationName":"GambarToUser"},{"name":"berita","kind":"object","type":"Berita","relationName":"Penulis"},{"name":"beritaDibuang","kind":"object","type":"Berita","relationName":"PembuangBerita"}],"dbName":null,"schema":null},"PeranPengguna":{"fields":[{"name":"userId","kind":"scalar","type":"String"},{"name":"peran","kind":"enum","type":"Peran"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"user","kind":"object","type":"User","relationName":"PeranPenggunaToUser"}],"dbName":null,"schema":null},"Dosen":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"nip","kind":"scalar","type":"String"},{"name":"nidn","kind":"scalar","type":"String"},{"name":"nuptk","kind":"scalar","type":"String"},{"name":"gelarDepan","kind":"scalar","type":"String"},{"name":"gelarBelakang","kind":"scalar","type":"String"},{"name":"telepon","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"DosenToUser"},{"name":"kelas","kind":"object","type":"PengampuKelas","relationName":"DosenToPengampuKelas"},{"name":"kegiatan","kind":"object","type":"AnggotaDosen","relationName":"AnggotaDosenToDosen"},{"name":"dokumen","kind":"object","type":"DokumenDosen","relationName":"DokumenDosenToDosen"},{"name":"profilPublik","kind":"object","type":"ProfilPublik","relationName":"DosenToProfilPublik"},{"name":"jawaban","kind":"object","type":"JawabanKuesioner","relationName":"DosenToJawabanKuesioner"}],"dbName":null,"schema":null},"Mahasiswa":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"nim","kind":"scalar","type":"String"},{"name":"angkatan","kind":"scalar","type":"Int"},{"name":"status","kind":"enum","type":"StatusMahasiswa"},{"name":"telepon","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"MahasiswaToUser"},{"name":"kegiatan","kind":"object","type":"AnggotaMahasiswa","relationName":"AnggotaMahasiswaToMahasiswa"},{"name":"kelas","kind":"object","type":"PesertaKelas","relationName":"MahasiswaToPesertaKelas"},{"name":"pengisian","kind":"object","type":"PengisianKuesioner","relationName":"MahasiswaToPengisianKuesioner"}],"dbName":null,"schema":null},"TahunAkademik":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"tahunMulai","kind":"scalar","type":"Int"},{"name":"semester","kind":"object","type":"Semester","relationName":"SemesterToTahunAkademik"}],"dbName":null,"schema":null},"Semester":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"tahunAkademikId","kind":"scalar","type":"String"},{"name":"jenis","kind":"enum","type":"JenisSemester"},{"name":"tanggalMulai","kind":"scalar","type":"DateTime"},{"name":"tanggalSelesai","kind":"scalar","type":"DateTime"},{"name":"penandaAktif","kind":"scalar","type":"Boolean"},{"name":"tahunAkademik","kind":"object","type":"TahunAkademik","relationName":"SemesterToTahunAkademik"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"KelasToSemester"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToSemester"},{"name":"kuesioner","kind":"object","type":"PeriodeKuesioner","relationName":"PeriodeKuesionerToSemester"}],"dbName":null,"schema":null},"RiwayatAktivitas":{"fields":[{"name":"id","kind":"scalar","type":"BigInt"},{"name":"pelakuId","kind":"scalar","type":"String"},{"name":"aksi","kind":"scalar","type":"String"},{"name":"objek","kind":"scalar","type":"String"},{"name":"objekId","kind":"scalar","type":"String"},{"name":"rincian","kind":"scalar","type":"Json"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"pelaku","kind":"object","type":"User","relationName":"RiwayatAktivitasToUser"}],"dbName":null,"schema":null},"Session":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"token","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"ipAddress","kind":"scalar","type":"String"},{"name":"userAgent","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"user","kind":"object","type":"User","relationName":"SessionToUser"}],"dbName":null,"schema":null},"Account":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"accountId","kind":"scalar","type":"String"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"accessToken","kind":"scalar","type":"String"},{"name":"refreshToken","kind":"scalar","type":"String"},{"name":"idToken","kind":"scalar","type":"String"},{"name":"accessTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"refreshTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"scope","kind":"scalar","type":"String"},{"name":"password","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"user","kind":"object","type":"User","relationName":"AccountToUser"}],"dbName":null,"schema":null},"Verification":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"identifier","kind":"scalar","type":"String"},{"name":"value","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"MataKuliah":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"kode","kind":"scalar","type":"String"},{"name":"nama","kind":"scalar","type":"String"},{"name":"sks","kind":"scalar","type":"Int"},{"name":"semesterKe","kind":"scalar","type":"Int"},{"name":"disembunyikan","kind":"scalar","type":"Boolean"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"KelasToMataKuliah"}],"dbName":null,"schema":null},"Kelas":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"mataKuliahId","kind":"scalar","type":"String"},{"name":"semesterId","kind":"scalar","type":"String"},{"name":"nama","kind":"scalar","type":"String"},{"name":"mataKuliah","kind":"object","type":"MataKuliah","relationName":"KelasToMataKuliah"},{"name":"semester","kind":"object","type":"Semester","relationName":"KelasToSemester"},{"name":"pengampu","kind":"object","type":"PengampuKelas","relationName":"KelasToPengampuKelas"},{"name":"dokumen","kind":"object","type":"DokumenKelas","relationName":"DokumenKelasToKelas"},{"name":"peserta","kind":"object","type":"PesertaKelas","relationName":"KelasToPesertaKelas"},{"name":"jawaban","kind":"object","type":"JawabanKuesioner","relationName":"JawabanKuesionerToKelas"},{"name":"nilaiDiumumkanPada","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"PengampuKelas":{"fields":[{"name":"kelasId","kind":"scalar","type":"String"},{"name":"dosenId","kind":"scalar","type":"String"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"KelasToPengampuKelas"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"DosenToPengampuKelas"}],"dbName":null,"schema":null},"KriteriaAkreditasi":{"fields":[{"name":"nomor","kind":"scalar","type":"Int"},{"name":"nama","kind":"scalar","type":"String"},{"name":"jenis","kind":"object","type":"JenisKriteria","relationName":"JenisKriteriaToKriteriaAkreditasi"},{"name":"dokumen","kind":"object","type":"DokumenKriteria","relationName":"DokumenKriteriaToKriteriaAkreditasi"},{"name":"elemen","kind":"object","type":"ElemenAkreditasi","relationName":"ElemenAkreditasiToKriteriaAkreditasi"}],"dbName":null,"schema":null},"JenisDokumen":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"modul","kind":"enum","type":"ModulDokumen"},{"name":"nama","kind":"scalar","type":"String"},{"name":"urutan","kind":"scalar","type":"Int"},{"name":"daftarPeriksa","kind":"scalar","type":"Boolean"},{"name":"aksesBawaan","kind":"enum","type":"TingkatAkses"},{"name":"perSemester","kind":"scalar","type":"Boolean"},{"name":"selaluRahasia","kind":"scalar","type":"Boolean"},{"name":"terlihatMahasiswa","kind":"scalar","type":"Boolean"},{"name":"aktif","kind":"scalar","type":"Boolean"},{"name":"publikasi","kind":"scalar","type":"Boolean"},{"name":"kriteria","kind":"object","type":"JenisKriteria","relationName":"JenisDokumenToJenisKriteria"},{"name":"elemen","kind":"object","type":"JenisElemen","relationName":"JenisDokumenToJenisElemen"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToJenisDokumen"},{"name":"arsipSurat","kind":"object","type":"ArsipSurat","relationName":"ArsipSuratToJenisDokumen"}],"dbName":null,"schema":null},"JenisKriteria":{"fields":[{"name":"jenisId","kind":"scalar","type":"String"},{"name":"kriteriaNomor","kind":"scalar","type":"Int"},{"name":"jenis","kind":"object","type":"JenisDokumen","relationName":"JenisDokumenToJenisKriteria"},{"name":"kriteria","kind":"object","type":"KriteriaAkreditasi","relationName":"JenisKriteriaToKriteriaAkreditasi"}],"dbName":null,"schema":null},"Dokumen":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"judul","kind":"scalar","type":"String"},{"name":"jenisId","kind":"scalar","type":"String"},{"name":"pemilikId","kind":"scalar","type":"String"},{"name":"semesterId","kind":"scalar","type":"String"},{"name":"tautan","kind":"scalar","type":"String"},{"name":"akses","kind":"enum","type":"TingkatAkses"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"dihapusPada","kind":"scalar","type":"DateTime"},{"name":"dihapusOlehId","kind":"scalar","type":"String"},{"name":"mediaPublikasi","kind":"enum","type":"MediaPublikasi"},{"name":"tahunTerbit","kind":"scalar","type":"Int"},{"name":"suratId","kind":"scalar","type":"String"},{"name":"jenis","kind":"object","type":"JenisDokumen","relationName":"DokumenToJenisDokumen"},{"name":"pemilik","kind":"object","type":"User","relationName":"Pemilik"},{"name":"dihapusOleh","kind":"object","type":"User","relationName":"Pembuang"},{"name":"semester","kind":"object","type":"Semester","relationName":"DokumenToSemester"},{"name":"surat","kind":"object","type":"Surat","relationName":"DokumenToSurat"},{"name":"kegiatan","kind":"object","type":"DokumenKegiatan","relationName":"DokumenToDokumenKegiatan"},{"name":"dosen","kind":"object","type":"DokumenDosen","relationName":"DokumenToDokumenDosen"},{"name":"versi","kind":"object","type":"VersiDokumen","relationName":"DokumenToVersiDokumen"},{"name":"kelas","kind":"object","type":"DokumenKelas","relationName":"DokumenToDokumenKelas"},{"name":"kriteria","kind":"object","type":"DokumenKriteria","relationName":"DokumenToDokumenKriteria"},{"name":"elemen","kind":"object","type":"DokumenElemen","relationName":"DokumenToDokumenElemen"}],"dbName":null,"schema":null},"VersiDokumen":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"nomor","kind":"scalar","type":"Int"},{"name":"penandaTerbaru","kind":"scalar","type":"Boolean"},{"name":"namaAsli","kind":"scalar","type":"String"},{"name":"lokasi","kind":"scalar","type":"String"},{"name":"mime","kind":"scalar","type":"String"},{"name":"ukuran","kind":"scalar","type":"Int"},{"name":"sha256","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"StatusVersi"},{"name":"catatan","kind":"scalar","type":"String"},{"name":"penguploadId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"diajukanPada","kind":"scalar","type":"DateTime"},{"name":"pemeriksaId","kind":"scalar","type":"String"},{"name":"diperiksaPada","kind":"scalar","type":"DateTime"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToVersiDokumen"},{"name":"pengupload","kind":"object","type":"User","relationName":"Pengupload"},{"name":"pemeriksa","kind":"object","type":"User","relationName":"Pemeriksa"}],"dbName":null,"schema":null},"DokumenKelas":{"fields":[{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"kelasId","kind":"scalar","type":"String"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToDokumenKelas"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"DokumenKelasToKelas"}],"dbName":null,"schema":null},"DokumenDosen":{"fields":[{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"dosenId","kind":"scalar","type":"String"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToDokumenDosen"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"DokumenDosenToDosen"}],"dbName":null,"schema":null},"DokumenKriteria":{"fields":[{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"kriteriaNomor","kind":"scalar","type":"Int"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToDokumenKriteria"},{"name":"kriteria","kind":"object","type":"KriteriaAkreditasi","relationName":"DokumenKriteriaToKriteriaAkreditasi"}],"dbName":null,"schema":null},"Kegiatan":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"jenis","kind":"enum","type":"JenisKegiatan"},{"name":"judul","kind":"scalar","type":"String"},{"name":"tahunMulai","kind":"scalar","type":"Int"},{"name":"sumberDana","kind":"enum","type":"SumberDana"},{"name":"namaPendana","kind":"scalar","type":"String"},{"name":"dana","kind":"scalar","type":"BigInt"},{"name":"status","kind":"enum","type":"StatusKegiatan"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"dosen","kind":"object","type":"AnggotaDosen","relationName":"AnggotaDosenToKegiatan"},{"name":"mahasiswa","kind":"object","type":"AnggotaMahasiswa","relationName":"AnggotaMahasiswaToKegiatan"},{"name":"dokumen","kind":"object","type":"DokumenKegiatan","relationName":"DokumenKegiatanToKegiatan"}],"dbName":null,"schema":null},"AnggotaDosen":{"fields":[{"name":"kegiatanId","kind":"scalar","type":"String"},{"name":"dosenId","kind":"scalar","type":"String"},{"name":"penandaKetua","kind":"scalar","type":"Boolean"},{"name":"kegiatan","kind":"object","type":"Kegiatan","relationName":"AnggotaDosenToKegiatan"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"AnggotaDosenToDosen"}],"dbName":null,"schema":null},"AnggotaMahasiswa":{"fields":[{"name":"kegiatanId","kind":"scalar","type":"String"},{"name":"mahasiswaId","kind":"scalar","type":"String"},{"name":"peran","kind":"scalar","type":"String"},{"name":"kegiatan","kind":"object","type":"Kegiatan","relationName":"AnggotaMahasiswaToKegiatan"},{"name":"mahasiswa","kind":"object","type":"Mahasiswa","relationName":"AnggotaMahasiswaToMahasiswa"}],"dbName":null,"schema":null},"DokumenKegiatan":{"fields":[{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"kegiatanId","kind":"scalar","type":"String"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToDokumenKegiatan"},{"name":"kegiatan","kind":"object","type":"Kegiatan","relationName":"DokumenKegiatanToKegiatan"}],"dbName":null,"schema":null},"JenisSurat":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"nama","kind":"scalar","type":"String"},{"name":"kode","kind":"scalar","type":"String"},{"name":"jalur","kind":"enum","type":"JalurSurat"},{"name":"untukMahasiswa","kind":"scalar","type":"Boolean"},{"name":"untukDosen","kind":"scalar","type":"Boolean"},{"name":"keterangan","kind":"scalar","type":"String"},{"name":"aktif","kind":"scalar","type":"Boolean"},{"name":"template","kind":"object","type":"TemplateSurat","relationName":"JenisSuratToTemplateSurat"},{"name":"surat","kind":"object","type":"Surat","relationName":"JenisSuratToSurat"},{"name":"arsip","kind":"object","type":"ArsipSurat","relationName":"ArsipSuratToJenisSurat"}],"dbName":null,"schema":null},"ArsipSurat":{"fields":[{"name":"jenisSuratId","kind":"scalar","type":"String"},{"name":"jenisDokumenId","kind":"scalar","type":"String"},{"name":"jenisSurat","kind":"object","type":"JenisSurat","relationName":"ArsipSuratToJenisSurat"},{"name":"jenisDokumen","kind":"object","type":"JenisDokumen","relationName":"ArsipSuratToJenisDokumen"}],"dbName":null,"schema":null},"TemplateSurat":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"jenisId","kind":"scalar","type":"String"},{"name":"nomor","kind":"scalar","type":"Int"},{"name":"namaAsli","kind":"scalar","type":"String"},{"name":"lokasi","kind":"scalar","type":"String"},{"name":"sha256","kind":"scalar","type":"String"},{"name":"isian","kind":"scalar","type":"Json"},{"name":"otomatis","kind":"scalar","type":"Json"},{"name":"penguploadId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"jenis","kind":"object","type":"JenisSurat","relationName":"JenisSuratToTemplateSurat"},{"name":"pengupload","kind":"object","type":"User","relationName":"TemplateSuratToUser"},{"name":"surat","kind":"object","type":"Surat","relationName":"SuratToTemplateSurat"}],"dbName":null,"schema":null},"Surat":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"jenisId","kind":"scalar","type":"String"},{"name":"pemohonId","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"StatusSurat"},{"name":"isian","kind":"scalar","type":"Json"},{"name":"catatan","kind":"scalar","type":"String"},{"name":"diajukanPada","kind":"scalar","type":"DateTime"},{"name":"berubahPada","kind":"scalar","type":"DateTime"},{"name":"templateId","kind":"scalar","type":"String"},{"name":"cetakan","kind":"scalar","type":"Json"},{"name":"kodeCek","kind":"scalar","type":"String"},{"name":"penyetujuId","kind":"scalar","type":"String"},{"name":"disetujuiPada","kind":"scalar","type":"DateTime"},{"name":"terbitPada","kind":"scalar","type":"DateTime"},{"name":"nomorFakultas","kind":"scalar","type":"String"},{"name":"jenis","kind":"object","type":"JenisSurat","relationName":"JenisSuratToSurat"},{"name":"pemohon","kind":"object","type":"User","relationName":"Pemohon"},{"name":"penyetuju","kind":"object","type":"User","relationName":"Penyetuju"},{"name":"template","kind":"object","type":"TemplateSurat","relationName":"SuratToTemplateSurat"},{"name":"nomor","kind":"object","type":"NomorSurat","relationName":"NomorSuratToSurat"},{"name":"untuk","kind":"object","type":"SuratUntuk","relationName":"SuratToSuratUntuk"},{"name":"file","kind":"object","type":"FileSurat","relationName":"FileSuratToSurat"},{"name":"arsip","kind":"object","type":"Dokumen","relationName":"DokumenToSurat"}],"dbName":null,"schema":null},"SuratUntuk":{"fields":[{"name":"suratId","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"surat","kind":"object","type":"Surat","relationName":"SuratToSuratUntuk"},{"name":"user","kind":"object","type":"User","relationName":"SuratUntukToUser"}],"dbName":null,"schema":null},"FileSurat":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"suratId","kind":"scalar","type":"String"},{"name":"sumber","kind":"enum","type":"SumberFileSurat"},{"name":"versi","kind":"scalar","type":"Int"},{"name":"namaAsli","kind":"scalar","type":"String"},{"name":"lokasi","kind":"scalar","type":"String"},{"name":"mime","kind":"scalar","type":"String"},{"name":"ukuran","kind":"scalar","type":"Int"},{"name":"sha256","kind":"scalar","type":"String"},{"name":"penguploadId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"surat","kind":"object","type":"Surat","relationName":"FileSuratToSurat"},{"name":"pengupload","kind":"object","type":"User","relationName":"FileSuratToUser"}],"dbName":null,"schema":null},"NomorSurat":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"urutan","kind":"scalar","type":"String"},{"name":"urut","kind":"scalar","type":"Int"},{"name":"nomor","kind":"scalar","type":"String"},{"name":"kodeJenis","kind":"scalar","type":"String"},{"name":"tanggal","kind":"scalar","type":"DateTime"},{"name":"perihal","kind":"scalar","type":"String"},{"name":"tujuan","kind":"scalar","type":"String"},{"name":"batalPada","kind":"scalar","type":"DateTime"},{"name":"alasanBatal","kind":"scalar","type":"String"},{"name":"suratId","kind":"scalar","type":"String"},{"name":"surat","kind":"object","type":"Surat","relationName":"NomorSuratToSurat"}],"dbName":null,"schema":null},"UrutanNomor":{"fields":[{"name":"kunci","kind":"scalar","type":"String"},{"name":"terakhir","kind":"scalar","type":"Int"}],"dbName":null,"schema":null},"PengaturanNomor":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"format","kind":"scalar","type":"String"},{"name":"kodeProdi","kind":"scalar","type":"String"},{"name":"ulang","kind":"enum","type":"UlangNomor"},{"name":"perJenis","kind":"scalar","type":"Boolean"},{"name":"digit","kind":"scalar","type":"Int"},{"name":"diaturPada","kind":"scalar","type":"DateTime"}],"dbName":null,"schema":null},"SuratMasuk":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"tanggalTerima","kind":"scalar","type":"DateTime"},{"name":"asal","kind":"scalar","type":"String"},{"name":"nomor","kind":"scalar","type":"String"},{"name":"tanggalSurat","kind":"scalar","type":"DateTime"},{"name":"perihal","kind":"scalar","type":"String"},{"name":"tindakLanjut","kind":"scalar","type":"String"},{"name":"selesaiPada","kind":"scalar","type":"DateTime"},{"name":"pencatatId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"dihapusPada","kind":"scalar","type":"DateTime"},{"name":"dihapusOlehId","kind":"scalar","type":"String"},{"name":"pencatat","kind":"object","type":"User","relationName":"Pencatat"},{"name":"dihapusOleh","kind":"object","type":"User","relationName":"PembuangMasuk"},{"name":"file","kind":"object","type":"FileSuratMasuk","relationName":"FileSuratMasukToSuratMasuk"}],"dbName":null,"schema":null},"FileSuratMasuk":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"suratMasukId","kind":"scalar","type":"String"},{"name":"versi","kind":"scalar","type":"Int"},{"name":"namaAsli","kind":"scalar","type":"String"},{"name":"lokasi","kind":"scalar","type":"String"},{"name":"mime","kind":"scalar","type":"String"},{"name":"ukuran","kind":"scalar","type":"Int"},{"name":"sha256","kind":"scalar","type":"String"},{"name":"penguploadId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"suratMasuk","kind":"object","type":"SuratMasuk","relationName":"FileSuratMasukToSuratMasuk"},{"name":"pengupload","kind":"object","type":"User","relationName":"FileSuratMasukToUser"}],"dbName":null,"schema":null},"HalamanWebsite":{"fields":[{"name":"alamat","kind":"scalar","type":"String"},{"name":"judul","kind":"scalar","type":"String"},{"name":"petunjuk","kind":"scalar","type":"String"},{"name":"urutan","kind":"scalar","type":"Int"},{"name":"isi","kind":"scalar","type":"Json"},{"name":"draf","kind":"scalar","type":"Json"},{"name":"terbitPada","kind":"scalar","type":"DateTime"},{"name":"diubahPada","kind":"scalar","type":"DateTime"},{"name":"gambar","kind":"object","type":"GambarHalaman","relationName":"GambarHalamanToHalamanWebsite"}],"dbName":null,"schema":null},"Gambar":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"lokasi","kind":"scalar","type":"String"},{"name":"lokasiKecil","kind":"scalar","type":"String"},{"name":"lokasiPratinjau","kind":"scalar","type":"String"},{"name":"lebar","kind":"scalar","type":"Int"},{"name":"tinggi","kind":"scalar","type":"Int"},{"name":"penguploadId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"pengupload","kind":"object","type":"User","relationName":"GambarToUser"},{"name":"halaman","kind":"object","type":"GambarHalaman","relationName":"GambarToGambarHalaman"},{"name":"berita","kind":"object","type":"GambarBerita","relationName":"GambarToGambarBerita"},{"name":"sampul","kind":"object","type":"Berita","relationName":"BeritaToGambar"},{"name":"profil","kind":"object","type":"ProfilPublik","relationName":"GambarToProfilPublik"}],"dbName":null,"schema":null},"GambarHalaman":{"fields":[{"name":"halamanAlamat","kind":"scalar","type":"String"},{"name":"gambarId","kind":"scalar","type":"String"},{"name":"terbit","kind":"scalar","type":"Boolean"},{"name":"halaman","kind":"object","type":"HalamanWebsite","relationName":"GambarHalamanToHalamanWebsite"},{"name":"gambar","kind":"object","type":"Gambar","relationName":"GambarToGambarHalaman"}],"dbName":null,"schema":null},"ProfilPublik":{"fields":[{"name":"dosenId","kind":"scalar","type":"String"},{"name":"alamat","kind":"scalar","type":"String"},{"name":"tampil","kind":"scalar","type":"Boolean"},{"name":"disembunyikan","kind":"scalar","type":"Boolean"},{"name":"urutan","kind":"scalar","type":"Int"},{"name":"bidang","kind":"scalar","type":"String"},{"name":"riwayat","kind":"scalar","type":"String"},{"name":"sinta","kind":"scalar","type":"String"},{"name":"scholar","kind":"scalar","type":"String"},{"name":"orcid","kind":"scalar","type":"String"},{"name":"emailTampil","kind":"scalar","type":"Boolean"},{"name":"fotoId","kind":"scalar","type":"String"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"DosenToProfilPublik"},{"name":"foto","kind":"object","type":"Gambar","relationName":"GambarToProfilPublik"}],"dbName":null,"schema":null},"PengaturanWebsite":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"pengantar","kind":"scalar","type":"String"},{"name":"alamat","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"telepon","kind":"scalar","type":"String"},{"name":"jamLayanan","kind":"scalar","type":"String"},{"name":"peta","kind":"scalar","type":"String"},{"name":"instagram","kind":"scalar","type":"String"},{"name":"youtube","kind":"scalar","type":"String"},{"name":"tampilKurikulum","kind":"scalar","type":"Boolean"},{"name":"pengantarKurikulum","kind":"scalar","type":"String"},{"name":"tampilDokumen","kind":"scalar","type":"Boolean"},{"name":"tampilKepuasan","kind":"scalar","type":"Boolean"}],"dbName":null,"schema":null},"Berita":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"alamat","kind":"scalar","type":"String"},{"name":"judul","kind":"scalar","type":"String"},{"name":"ringkasan","kind":"scalar","type":"String"},{"name":"isi","kind":"scalar","type":"Json"},{"name":"sampulId","kind":"scalar","type":"String"},{"name":"sampulAlt","kind":"scalar","type":"String"},{"name":"atasNamaProdi","kind":"scalar","type":"Boolean"},{"name":"status","kind":"enum","type":"StatusBerita"},{"name":"catatan","kind":"scalar","type":"String"},{"name":"revisi","kind":"scalar","type":"Int"},{"name":"penulisId","kind":"scalar","type":"String"},{"name":"diajukanPada","kind":"scalar","type":"DateTime"},{"name":"terbitPada","kind":"scalar","type":"DateTime"},{"name":"dihapusPada","kind":"scalar","type":"DateTime"},{"name":"dihapusOlehId","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"penulis","kind":"object","type":"User","relationName":"Penulis"},{"name":"dihapusOleh","kind":"object","type":"User","relationName":"PembuangBerita"},{"name":"sampul","kind":"object","type":"Gambar","relationName":"BeritaToGambar"},{"name":"gambar","kind":"object","type":"GambarBerita","relationName":"BeritaToGambarBerita"}],"dbName":null,"schema":null},"GambarBerita":{"fields":[{"name":"beritaId","kind":"scalar","type":"String"},{"name":"gambarId","kind":"scalar","type":"String"},{"name":"berita","kind":"object","type":"Berita","relationName":"BeritaToGambarBerita"},{"name":"gambar","kind":"object","type":"Gambar","relationName":"GambarToGambarBerita"}],"dbName":null,"schema":null},"Agenda":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"judul","kind":"scalar","type":"String"},{"name":"tanggal","kind":"scalar","type":"DateTime"},{"name":"sampai","kind":"scalar","type":"DateTime"},{"name":"jamMulai","kind":"scalar","type":"String"},{"name":"jamSelesai","kind":"scalar","type":"String"},{"name":"tempat","kind":"scalar","type":"String"},{"name":"keterangan","kind":"scalar","type":"String"},{"name":"tautan","kind":"scalar","type":"String"}],"dbName":null,"schema":null},"PesertaKelas":{"fields":[{"name":"kelasId","kind":"scalar","type":"String"},{"name":"mahasiswaId","kind":"scalar","type":"String"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"KelasToPesertaKelas"},{"name":"mahasiswa","kind":"object","type":"Mahasiswa","relationName":"MahasiswaToPesertaKelas"}],"dbName":null,"schema":null},"PertanyaanKuesioner":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"bagian","kind":"enum","type":"BagianKuesioner"},{"name":"aspek","kind":"enum","type":"AspekKepuasan"},{"name":"teks","kind":"scalar","type":"String"},{"name":"urutan","kind":"scalar","type":"Int"}],"dbName":null,"schema":null},"PeriodeKuesioner":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"semesterId","kind":"scalar","type":"String"},{"name":"tutup","kind":"scalar","type":"DateTime"},{"name":"ditutupPada","kind":"scalar","type":"DateTime"},{"name":"hasilPada","kind":"scalar","type":"DateTime"},{"name":"pertanyaan","kind":"scalar","type":"Json"},{"name":"semester","kind":"object","type":"Semester","relationName":"PeriodeKuesionerToSemester"},{"name":"pengisian","kind":"object","type":"PengisianKuesioner","relationName":"PengisianKuesionerToPeriodeKuesioner"},{"name":"jawaban","kind":"object","type":"JawabanKuesioner","relationName":"JawabanKuesionerToPeriodeKuesioner"},{"name":"tindakLanjut","kind":"object","type":"TindakLanjutKepuasan","relationName":"PeriodeKuesionerToTindakLanjutKepuasan"}],"dbName":null,"schema":null},"PengisianKuesioner":{"fields":[{"name":"periodeId","kind":"scalar","type":"String"},{"name":"mahasiswaId","kind":"scalar","type":"String"},{"name":"kunci","kind":"scalar","type":"String"},{"name":"periode","kind":"object","type":"PeriodeKuesioner","relationName":"PengisianKuesionerToPeriodeKuesioner"},{"name":"mahasiswa","kind":"object","type":"Mahasiswa","relationName":"MahasiswaToPengisianKuesioner"}],"dbName":null,"schema":null},"JawabanKuesioner":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"periodeId","kind":"scalar","type":"String"},{"name":"bagian","kind":"enum","type":"BagianKuesioner"},{"name":"kelasId","kind":"scalar","type":"String"},{"name":"dosenId","kind":"scalar","type":"String"},{"name":"nilai","kind":"scalar","type":"Json"},{"name":"komentar","kind":"scalar","type":"String"},{"name":"periode","kind":"object","type":"PeriodeKuesioner","relationName":"JawabanKuesionerToPeriodeKuesioner"},{"name":"kelas","kind":"object","type":"Kelas","relationName":"JawabanKuesionerToKelas"},{"name":"dosen","kind":"object","type":"Dosen","relationName":"DosenToJawabanKuesioner"}],"dbName":null,"schema":null},"TindakLanjutKepuasan":{"fields":[{"name":"periodeId","kind":"scalar","type":"String"},{"name":"aspek","kind":"enum","type":"AspekKepuasan"},{"name":"rencana","kind":"scalar","type":"String"},{"name":"penanggungJawab","kind":"scalar","type":"String"},{"name":"status","kind":"enum","type":"StatusRencana"},{"name":"pelaksanaan","kind":"scalar","type":"String"},{"name":"periode","kind":"object","type":"PeriodeKuesioner","relationName":"PeriodeKuesionerToTindakLanjutKepuasan"}],"dbName":null,"schema":null},"ElemenAkreditasi":{"fields":[{"name":"nomor","kind":"scalar","type":"Int"},{"name":"kriteriaNomor","kind":"scalar","type":"Int"},{"name":"nama","kind":"scalar","type":"String"},{"name":"bukti","kind":"scalar","type":"String"},{"name":"halaman","kind":"scalar","type":"Int"},{"name":"penilaian","kind":"enum","type":"PenilaianElemen"},{"name":"dinilaiDari","kind":"scalar","type":"Json"},{"name":"catatan","kind":"scalar","type":"String"},{"name":"kriteria","kind":"object","type":"KriteriaAkreditasi","relationName":"ElemenAkreditasiToKriteriaAkreditasi"},{"name":"jenis","kind":"object","type":"JenisElemen","relationName":"ElemenAkreditasiToJenisElemen"},{"name":"dokumen","kind":"object","type":"DokumenElemen","relationName":"DokumenElemenToElemenAkreditasi"}],"dbName":null,"schema":null},"JenisElemen":{"fields":[{"name":"jenisId","kind":"scalar","type":"String"},{"name":"elemenNomor","kind":"scalar","type":"Int"},{"name":"jenis","kind":"object","type":"JenisDokumen","relationName":"JenisDokumenToJenisElemen"},{"name":"elemen","kind":"object","type":"ElemenAkreditasi","relationName":"ElemenAkreditasiToJenisElemen"}],"dbName":null,"schema":null},"DokumenElemen":{"fields":[{"name":"dokumenId","kind":"scalar","type":"String"},{"name":"elemenNomor","kind":"scalar","type":"Int"},{"name":"dokumen","kind":"object","type":"Dokumen","relationName":"DokumenToDokumenElemen"},{"name":"elemen","kind":"object","type":"ElemenAkreditasi","relationName":"DokumenElemenToElemenAkreditasi"}],"dbName":null,"schema":null},"PengaturanAkreditasi":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"tanggalPengajuan","kind":"scalar","type":"DateTime"},{"name":"targetBukti","kind":"scalar","type":"DateTime"},{"name":"tsMulai","kind":"scalar","type":"Int"}],"dbName":null,"schema":null}},"enums":{},"types":{}}');
config.parameterizationSchema = {
  strings: JSON.parse('["where","orderBy","cursor","user","peran","kelas","_count","mataKuliah","semester","tahunAkademik","jenis","dokumen","kriteria","elemen","pengupload","pemohon","penyetuju","template","surat","nomor","untuk","file","arsip","jenisSurat","jenisDokumen","arsipSurat","pemilik","dihapusOleh","kegiatan","dosen","mahasiswa","pengisian","periode","jawaban","tindakLanjut","pemeriksa","versi","kuesioner","pengampu","peserta","gambar","halaman","penulis","sampul","berita","profil","foto","profilPublik","sessions","accounts","pelaku","aktivitas","dokumenDibuang","versiDiupload","versiDiperiksa","suratDiajukan","suratDisetujui","suratUntuk","fileSurat","pencatat","suratMasuk","masukDibuang","fileSuratMasuk","beritaDibuang","User.findUnique","User.findUniqueOrThrow","User.findFirst","User.findFirstOrThrow","User.findMany","data","User.createOne","User.createMany","User.updateOne","User.updateMany","create","update","User.upsertOne","User.deleteOne","User.deleteMany","having","_min","_max","User.groupBy","User.aggregate","PeranPengguna.findUnique","PeranPengguna.findUniqueOrThrow","PeranPengguna.findFirst","PeranPengguna.findFirstOrThrow","PeranPengguna.findMany","PeranPengguna.createOne","PeranPengguna.createMany","PeranPengguna.updateOne","PeranPengguna.updateMany","PeranPengguna.upsertOne","PeranPengguna.deleteOne","PeranPengguna.deleteMany","PeranPengguna.groupBy","PeranPengguna.aggregate","Dosen.findUnique","Dosen.findUniqueOrThrow","Dosen.findFirst","Dosen.findFirstOrThrow","Dosen.findMany","Dosen.createOne","Dosen.createMany","Dosen.updateOne","Dosen.updateMany","Dosen.upsertOne","Dosen.deleteOne","Dosen.deleteMany","Dosen.groupBy","Dosen.aggregate","Mahasiswa.findUnique","Mahasiswa.findUniqueOrThrow","Mahasiswa.findFirst","Mahasiswa.findFirstOrThrow","Mahasiswa.findMany","Mahasiswa.createOne","Mahasiswa.createMany","Mahasiswa.updateOne","Mahasiswa.updateMany","Mahasiswa.upsertOne","Mahasiswa.deleteOne","Mahasiswa.deleteMany","_avg","_sum","Mahasiswa.groupBy","Mahasiswa.aggregate","TahunAkademik.findUnique","TahunAkademik.findUniqueOrThrow","TahunAkademik.findFirst","TahunAkademik.findFirstOrThrow","TahunAkademik.findMany","TahunAkademik.createOne","TahunAkademik.createMany","TahunAkademik.updateOne","TahunAkademik.updateMany","TahunAkademik.upsertOne","TahunAkademik.deleteOne","TahunAkademik.deleteMany","TahunAkademik.groupBy","TahunAkademik.aggregate","Semester.findUnique","Semester.findUniqueOrThrow","Semester.findFirst","Semester.findFirstOrThrow","Semester.findMany","Semester.createOne","Semester.createMany","Semester.updateOne","Semester.updateMany","Semester.upsertOne","Semester.deleteOne","Semester.deleteMany","Semester.groupBy","Semester.aggregate","RiwayatAktivitas.findUnique","RiwayatAktivitas.findUniqueOrThrow","RiwayatAktivitas.findFirst","RiwayatAktivitas.findFirstOrThrow","RiwayatAktivitas.findMany","RiwayatAktivitas.createOne","RiwayatAktivitas.createMany","RiwayatAktivitas.updateOne","RiwayatAktivitas.updateMany","RiwayatAktivitas.upsertOne","RiwayatAktivitas.deleteOne","RiwayatAktivitas.deleteMany","RiwayatAktivitas.groupBy","RiwayatAktivitas.aggregate","Session.findUnique","Session.findUniqueOrThrow","Session.findFirst","Session.findFirstOrThrow","Session.findMany","Session.createOne","Session.createMany","Session.updateOne","Session.updateMany","Session.upsertOne","Session.deleteOne","Session.deleteMany","Session.groupBy","Session.aggregate","Account.findUnique","Account.findUniqueOrThrow","Account.findFirst","Account.findFirstOrThrow","Account.findMany","Account.createOne","Account.createMany","Account.updateOne","Account.updateMany","Account.upsertOne","Account.deleteOne","Account.deleteMany","Account.groupBy","Account.aggregate","Verification.findUnique","Verification.findUniqueOrThrow","Verification.findFirst","Verification.findFirstOrThrow","Verification.findMany","Verification.createOne","Verification.createMany","Verification.updateOne","Verification.updateMany","Verification.upsertOne","Verification.deleteOne","Verification.deleteMany","Verification.groupBy","Verification.aggregate","MataKuliah.findUnique","MataKuliah.findUniqueOrThrow","MataKuliah.findFirst","MataKuliah.findFirstOrThrow","MataKuliah.findMany","MataKuliah.createOne","MataKuliah.createMany","MataKuliah.updateOne","MataKuliah.updateMany","MataKuliah.upsertOne","MataKuliah.deleteOne","MataKuliah.deleteMany","MataKuliah.groupBy","MataKuliah.aggregate","Kelas.findUnique","Kelas.findUniqueOrThrow","Kelas.findFirst","Kelas.findFirstOrThrow","Kelas.findMany","Kelas.createOne","Kelas.createMany","Kelas.updateOne","Kelas.updateMany","Kelas.upsertOne","Kelas.deleteOne","Kelas.deleteMany","Kelas.groupBy","Kelas.aggregate","PengampuKelas.findUnique","PengampuKelas.findUniqueOrThrow","PengampuKelas.findFirst","PengampuKelas.findFirstOrThrow","PengampuKelas.findMany","PengampuKelas.createOne","PengampuKelas.createMany","PengampuKelas.updateOne","PengampuKelas.updateMany","PengampuKelas.upsertOne","PengampuKelas.deleteOne","PengampuKelas.deleteMany","PengampuKelas.groupBy","PengampuKelas.aggregate","KriteriaAkreditasi.findUnique","KriteriaAkreditasi.findUniqueOrThrow","KriteriaAkreditasi.findFirst","KriteriaAkreditasi.findFirstOrThrow","KriteriaAkreditasi.findMany","KriteriaAkreditasi.createOne","KriteriaAkreditasi.createMany","KriteriaAkreditasi.updateOne","KriteriaAkreditasi.updateMany","KriteriaAkreditasi.upsertOne","KriteriaAkreditasi.deleteOne","KriteriaAkreditasi.deleteMany","KriteriaAkreditasi.groupBy","KriteriaAkreditasi.aggregate","JenisDokumen.findUnique","JenisDokumen.findUniqueOrThrow","JenisDokumen.findFirst","JenisDokumen.findFirstOrThrow","JenisDokumen.findMany","JenisDokumen.createOne","JenisDokumen.createMany","JenisDokumen.updateOne","JenisDokumen.updateMany","JenisDokumen.upsertOne","JenisDokumen.deleteOne","JenisDokumen.deleteMany","JenisDokumen.groupBy","JenisDokumen.aggregate","JenisKriteria.findUnique","JenisKriteria.findUniqueOrThrow","JenisKriteria.findFirst","JenisKriteria.findFirstOrThrow","JenisKriteria.findMany","JenisKriteria.createOne","JenisKriteria.createMany","JenisKriteria.updateOne","JenisKriteria.updateMany","JenisKriteria.upsertOne","JenisKriteria.deleteOne","JenisKriteria.deleteMany","JenisKriteria.groupBy","JenisKriteria.aggregate","Dokumen.findUnique","Dokumen.findUniqueOrThrow","Dokumen.findFirst","Dokumen.findFirstOrThrow","Dokumen.findMany","Dokumen.createOne","Dokumen.createMany","Dokumen.updateOne","Dokumen.updateMany","Dokumen.upsertOne","Dokumen.deleteOne","Dokumen.deleteMany","Dokumen.groupBy","Dokumen.aggregate","VersiDokumen.findUnique","VersiDokumen.findUniqueOrThrow","VersiDokumen.findFirst","VersiDokumen.findFirstOrThrow","VersiDokumen.findMany","VersiDokumen.createOne","VersiDokumen.createMany","VersiDokumen.updateOne","VersiDokumen.updateMany","VersiDokumen.upsertOne","VersiDokumen.deleteOne","VersiDokumen.deleteMany","VersiDokumen.groupBy","VersiDokumen.aggregate","DokumenKelas.findUnique","DokumenKelas.findUniqueOrThrow","DokumenKelas.findFirst","DokumenKelas.findFirstOrThrow","DokumenKelas.findMany","DokumenKelas.createOne","DokumenKelas.createMany","DokumenKelas.updateOne","DokumenKelas.updateMany","DokumenKelas.upsertOne","DokumenKelas.deleteOne","DokumenKelas.deleteMany","DokumenKelas.groupBy","DokumenKelas.aggregate","DokumenDosen.findUnique","DokumenDosen.findUniqueOrThrow","DokumenDosen.findFirst","DokumenDosen.findFirstOrThrow","DokumenDosen.findMany","DokumenDosen.createOne","DokumenDosen.createMany","DokumenDosen.updateOne","DokumenDosen.updateMany","DokumenDosen.upsertOne","DokumenDosen.deleteOne","DokumenDosen.deleteMany","DokumenDosen.groupBy","DokumenDosen.aggregate","DokumenKriteria.findUnique","DokumenKriteria.findUniqueOrThrow","DokumenKriteria.findFirst","DokumenKriteria.findFirstOrThrow","DokumenKriteria.findMany","DokumenKriteria.createOne","DokumenKriteria.createMany","DokumenKriteria.updateOne","DokumenKriteria.updateMany","DokumenKriteria.upsertOne","DokumenKriteria.deleteOne","DokumenKriteria.deleteMany","DokumenKriteria.groupBy","DokumenKriteria.aggregate","Kegiatan.findUnique","Kegiatan.findUniqueOrThrow","Kegiatan.findFirst","Kegiatan.findFirstOrThrow","Kegiatan.findMany","Kegiatan.createOne","Kegiatan.createMany","Kegiatan.updateOne","Kegiatan.updateMany","Kegiatan.upsertOne","Kegiatan.deleteOne","Kegiatan.deleteMany","Kegiatan.groupBy","Kegiatan.aggregate","AnggotaDosen.findUnique","AnggotaDosen.findUniqueOrThrow","AnggotaDosen.findFirst","AnggotaDosen.findFirstOrThrow","AnggotaDosen.findMany","AnggotaDosen.createOne","AnggotaDosen.createMany","AnggotaDosen.updateOne","AnggotaDosen.updateMany","AnggotaDosen.upsertOne","AnggotaDosen.deleteOne","AnggotaDosen.deleteMany","AnggotaDosen.groupBy","AnggotaDosen.aggregate","AnggotaMahasiswa.findUnique","AnggotaMahasiswa.findUniqueOrThrow","AnggotaMahasiswa.findFirst","AnggotaMahasiswa.findFirstOrThrow","AnggotaMahasiswa.findMany","AnggotaMahasiswa.createOne","AnggotaMahasiswa.createMany","AnggotaMahasiswa.updateOne","AnggotaMahasiswa.updateMany","AnggotaMahasiswa.upsertOne","AnggotaMahasiswa.deleteOne","AnggotaMahasiswa.deleteMany","AnggotaMahasiswa.groupBy","AnggotaMahasiswa.aggregate","DokumenKegiatan.findUnique","DokumenKegiatan.findUniqueOrThrow","DokumenKegiatan.findFirst","DokumenKegiatan.findFirstOrThrow","DokumenKegiatan.findMany","DokumenKegiatan.createOne","DokumenKegiatan.createMany","DokumenKegiatan.updateOne","DokumenKegiatan.updateMany","DokumenKegiatan.upsertOne","DokumenKegiatan.deleteOne","DokumenKegiatan.deleteMany","DokumenKegiatan.groupBy","DokumenKegiatan.aggregate","JenisSurat.findUnique","JenisSurat.findUniqueOrThrow","JenisSurat.findFirst","JenisSurat.findFirstOrThrow","JenisSurat.findMany","JenisSurat.createOne","JenisSurat.createMany","JenisSurat.updateOne","JenisSurat.updateMany","JenisSurat.upsertOne","JenisSurat.deleteOne","JenisSurat.deleteMany","JenisSurat.groupBy","JenisSurat.aggregate","ArsipSurat.findUnique","ArsipSurat.findUniqueOrThrow","ArsipSurat.findFirst","ArsipSurat.findFirstOrThrow","ArsipSurat.findMany","ArsipSurat.createOne","ArsipSurat.createMany","ArsipSurat.updateOne","ArsipSurat.updateMany","ArsipSurat.upsertOne","ArsipSurat.deleteOne","ArsipSurat.deleteMany","ArsipSurat.groupBy","ArsipSurat.aggregate","TemplateSurat.findUnique","TemplateSurat.findUniqueOrThrow","TemplateSurat.findFirst","TemplateSurat.findFirstOrThrow","TemplateSurat.findMany","TemplateSurat.createOne","TemplateSurat.createMany","TemplateSurat.updateOne","TemplateSurat.updateMany","TemplateSurat.upsertOne","TemplateSurat.deleteOne","TemplateSurat.deleteMany","TemplateSurat.groupBy","TemplateSurat.aggregate","Surat.findUnique","Surat.findUniqueOrThrow","Surat.findFirst","Surat.findFirstOrThrow","Surat.findMany","Surat.createOne","Surat.createMany","Surat.updateOne","Surat.updateMany","Surat.upsertOne","Surat.deleteOne","Surat.deleteMany","Surat.groupBy","Surat.aggregate","SuratUntuk.findUnique","SuratUntuk.findUniqueOrThrow","SuratUntuk.findFirst","SuratUntuk.findFirstOrThrow","SuratUntuk.findMany","SuratUntuk.createOne","SuratUntuk.createMany","SuratUntuk.updateOne","SuratUntuk.updateMany","SuratUntuk.upsertOne","SuratUntuk.deleteOne","SuratUntuk.deleteMany","SuratUntuk.groupBy","SuratUntuk.aggregate","FileSurat.findUnique","FileSurat.findUniqueOrThrow","FileSurat.findFirst","FileSurat.findFirstOrThrow","FileSurat.findMany","FileSurat.createOne","FileSurat.createMany","FileSurat.updateOne","FileSurat.updateMany","FileSurat.upsertOne","FileSurat.deleteOne","FileSurat.deleteMany","FileSurat.groupBy","FileSurat.aggregate","NomorSurat.findUnique","NomorSurat.findUniqueOrThrow","NomorSurat.findFirst","NomorSurat.findFirstOrThrow","NomorSurat.findMany","NomorSurat.createOne","NomorSurat.createMany","NomorSurat.updateOne","NomorSurat.updateMany","NomorSurat.upsertOne","NomorSurat.deleteOne","NomorSurat.deleteMany","NomorSurat.groupBy","NomorSurat.aggregate","UrutanNomor.findUnique","UrutanNomor.findUniqueOrThrow","UrutanNomor.findFirst","UrutanNomor.findFirstOrThrow","UrutanNomor.findMany","UrutanNomor.createOne","UrutanNomor.createMany","UrutanNomor.updateOne","UrutanNomor.updateMany","UrutanNomor.upsertOne","UrutanNomor.deleteOne","UrutanNomor.deleteMany","UrutanNomor.groupBy","UrutanNomor.aggregate","PengaturanNomor.findUnique","PengaturanNomor.findUniqueOrThrow","PengaturanNomor.findFirst","PengaturanNomor.findFirstOrThrow","PengaturanNomor.findMany","PengaturanNomor.createOne","PengaturanNomor.createMany","PengaturanNomor.updateOne","PengaturanNomor.updateMany","PengaturanNomor.upsertOne","PengaturanNomor.deleteOne","PengaturanNomor.deleteMany","PengaturanNomor.groupBy","PengaturanNomor.aggregate","SuratMasuk.findUnique","SuratMasuk.findUniqueOrThrow","SuratMasuk.findFirst","SuratMasuk.findFirstOrThrow","SuratMasuk.findMany","SuratMasuk.createOne","SuratMasuk.createMany","SuratMasuk.updateOne","SuratMasuk.updateMany","SuratMasuk.upsertOne","SuratMasuk.deleteOne","SuratMasuk.deleteMany","SuratMasuk.groupBy","SuratMasuk.aggregate","FileSuratMasuk.findUnique","FileSuratMasuk.findUniqueOrThrow","FileSuratMasuk.findFirst","FileSuratMasuk.findFirstOrThrow","FileSuratMasuk.findMany","FileSuratMasuk.createOne","FileSuratMasuk.createMany","FileSuratMasuk.updateOne","FileSuratMasuk.updateMany","FileSuratMasuk.upsertOne","FileSuratMasuk.deleteOne","FileSuratMasuk.deleteMany","FileSuratMasuk.groupBy","FileSuratMasuk.aggregate","HalamanWebsite.findUnique","HalamanWebsite.findUniqueOrThrow","HalamanWebsite.findFirst","HalamanWebsite.findFirstOrThrow","HalamanWebsite.findMany","HalamanWebsite.createOne","HalamanWebsite.createMany","HalamanWebsite.updateOne","HalamanWebsite.updateMany","HalamanWebsite.upsertOne","HalamanWebsite.deleteOne","HalamanWebsite.deleteMany","HalamanWebsite.groupBy","HalamanWebsite.aggregate","Gambar.findUnique","Gambar.findUniqueOrThrow","Gambar.findFirst","Gambar.findFirstOrThrow","Gambar.findMany","Gambar.createOne","Gambar.createMany","Gambar.updateOne","Gambar.updateMany","Gambar.upsertOne","Gambar.deleteOne","Gambar.deleteMany","Gambar.groupBy","Gambar.aggregate","GambarHalaman.findUnique","GambarHalaman.findUniqueOrThrow","GambarHalaman.findFirst","GambarHalaman.findFirstOrThrow","GambarHalaman.findMany","GambarHalaman.createOne","GambarHalaman.createMany","GambarHalaman.updateOne","GambarHalaman.updateMany","GambarHalaman.upsertOne","GambarHalaman.deleteOne","GambarHalaman.deleteMany","GambarHalaman.groupBy","GambarHalaman.aggregate","ProfilPublik.findUnique","ProfilPublik.findUniqueOrThrow","ProfilPublik.findFirst","ProfilPublik.findFirstOrThrow","ProfilPublik.findMany","ProfilPublik.createOne","ProfilPublik.createMany","ProfilPublik.updateOne","ProfilPublik.updateMany","ProfilPublik.upsertOne","ProfilPublik.deleteOne","ProfilPublik.deleteMany","ProfilPublik.groupBy","ProfilPublik.aggregate","PengaturanWebsite.findUnique","PengaturanWebsite.findUniqueOrThrow","PengaturanWebsite.findFirst","PengaturanWebsite.findFirstOrThrow","PengaturanWebsite.findMany","PengaturanWebsite.createOne","PengaturanWebsite.createMany","PengaturanWebsite.updateOne","PengaturanWebsite.updateMany","PengaturanWebsite.upsertOne","PengaturanWebsite.deleteOne","PengaturanWebsite.deleteMany","PengaturanWebsite.groupBy","PengaturanWebsite.aggregate","Berita.findUnique","Berita.findUniqueOrThrow","Berita.findFirst","Berita.findFirstOrThrow","Berita.findMany","Berita.createOne","Berita.createMany","Berita.updateOne","Berita.updateMany","Berita.upsertOne","Berita.deleteOne","Berita.deleteMany","Berita.groupBy","Berita.aggregate","GambarBerita.findUnique","GambarBerita.findUniqueOrThrow","GambarBerita.findFirst","GambarBerita.findFirstOrThrow","GambarBerita.findMany","GambarBerita.createOne","GambarBerita.createMany","GambarBerita.updateOne","GambarBerita.updateMany","GambarBerita.upsertOne","GambarBerita.deleteOne","GambarBerita.deleteMany","GambarBerita.groupBy","GambarBerita.aggregate","Agenda.findUnique","Agenda.findUniqueOrThrow","Agenda.findFirst","Agenda.findFirstOrThrow","Agenda.findMany","Agenda.createOne","Agenda.createMany","Agenda.updateOne","Agenda.updateMany","Agenda.upsertOne","Agenda.deleteOne","Agenda.deleteMany","Agenda.groupBy","Agenda.aggregate","PesertaKelas.findUnique","PesertaKelas.findUniqueOrThrow","PesertaKelas.findFirst","PesertaKelas.findFirstOrThrow","PesertaKelas.findMany","PesertaKelas.createOne","PesertaKelas.createMany","PesertaKelas.updateOne","PesertaKelas.updateMany","PesertaKelas.upsertOne","PesertaKelas.deleteOne","PesertaKelas.deleteMany","PesertaKelas.groupBy","PesertaKelas.aggregate","PertanyaanKuesioner.findUnique","PertanyaanKuesioner.findUniqueOrThrow","PertanyaanKuesioner.findFirst","PertanyaanKuesioner.findFirstOrThrow","PertanyaanKuesioner.findMany","PertanyaanKuesioner.createOne","PertanyaanKuesioner.createMany","PertanyaanKuesioner.updateOne","PertanyaanKuesioner.updateMany","PertanyaanKuesioner.upsertOne","PertanyaanKuesioner.deleteOne","PertanyaanKuesioner.deleteMany","PertanyaanKuesioner.groupBy","PertanyaanKuesioner.aggregate","PeriodeKuesioner.findUnique","PeriodeKuesioner.findUniqueOrThrow","PeriodeKuesioner.findFirst","PeriodeKuesioner.findFirstOrThrow","PeriodeKuesioner.findMany","PeriodeKuesioner.createOne","PeriodeKuesioner.createMany","PeriodeKuesioner.updateOne","PeriodeKuesioner.updateMany","PeriodeKuesioner.upsertOne","PeriodeKuesioner.deleteOne","PeriodeKuesioner.deleteMany","PeriodeKuesioner.groupBy","PeriodeKuesioner.aggregate","PengisianKuesioner.findUnique","PengisianKuesioner.findUniqueOrThrow","PengisianKuesioner.findFirst","PengisianKuesioner.findFirstOrThrow","PengisianKuesioner.findMany","PengisianKuesioner.createOne","PengisianKuesioner.createMany","PengisianKuesioner.updateOne","PengisianKuesioner.updateMany","PengisianKuesioner.upsertOne","PengisianKuesioner.deleteOne","PengisianKuesioner.deleteMany","PengisianKuesioner.groupBy","PengisianKuesioner.aggregate","JawabanKuesioner.findUnique","JawabanKuesioner.findUniqueOrThrow","JawabanKuesioner.findFirst","JawabanKuesioner.findFirstOrThrow","JawabanKuesioner.findMany","JawabanKuesioner.createOne","JawabanKuesioner.createMany","JawabanKuesioner.updateOne","JawabanKuesioner.updateMany","JawabanKuesioner.upsertOne","JawabanKuesioner.deleteOne","JawabanKuesioner.deleteMany","JawabanKuesioner.groupBy","JawabanKuesioner.aggregate","TindakLanjutKepuasan.findUnique","TindakLanjutKepuasan.findUniqueOrThrow","TindakLanjutKepuasan.findFirst","TindakLanjutKepuasan.findFirstOrThrow","TindakLanjutKepuasan.findMany","TindakLanjutKepuasan.createOne","TindakLanjutKepuasan.createMany","TindakLanjutKepuasan.updateOne","TindakLanjutKepuasan.updateMany","TindakLanjutKepuasan.upsertOne","TindakLanjutKepuasan.deleteOne","TindakLanjutKepuasan.deleteMany","TindakLanjutKepuasan.groupBy","TindakLanjutKepuasan.aggregate","ElemenAkreditasi.findUnique","ElemenAkreditasi.findUniqueOrThrow","ElemenAkreditasi.findFirst","ElemenAkreditasi.findFirstOrThrow","ElemenAkreditasi.findMany","ElemenAkreditasi.createOne","ElemenAkreditasi.createMany","ElemenAkreditasi.updateOne","ElemenAkreditasi.updateMany","ElemenAkreditasi.upsertOne","ElemenAkreditasi.deleteOne","ElemenAkreditasi.deleteMany","ElemenAkreditasi.groupBy","ElemenAkreditasi.aggregate","JenisElemen.findUnique","JenisElemen.findUniqueOrThrow","JenisElemen.findFirst","JenisElemen.findFirstOrThrow","JenisElemen.findMany","JenisElemen.createOne","JenisElemen.createMany","JenisElemen.updateOne","JenisElemen.updateMany","JenisElemen.upsertOne","JenisElemen.deleteOne","JenisElemen.deleteMany","JenisElemen.groupBy","JenisElemen.aggregate","DokumenElemen.findUnique","DokumenElemen.findUniqueOrThrow","DokumenElemen.findFirst","DokumenElemen.findFirstOrThrow","DokumenElemen.findMany","DokumenElemen.createOne","DokumenElemen.createMany","DokumenElemen.updateOne","DokumenElemen.updateMany","DokumenElemen.upsertOne","DokumenElemen.deleteOne","DokumenElemen.deleteMany","DokumenElemen.groupBy","DokumenElemen.aggregate","PengaturanAkreditasi.findUnique","PengaturanAkreditasi.findUniqueOrThrow","PengaturanAkreditasi.findFirst","PengaturanAkreditasi.findFirstOrThrow","PengaturanAkreditasi.findMany","PengaturanAkreditasi.createOne","PengaturanAkreditasi.createMany","PengaturanAkreditasi.updateOne","PengaturanAkreditasi.updateMany","PengaturanAkreditasi.upsertOne","PengaturanAkreditasi.deleteOne","PengaturanAkreditasi.deleteMany","PengaturanAkreditasi.groupBy","PengaturanAkreditasi.aggregate","AND","OR","NOT","id","tanggalPengajuan","targetBukti","tsMulai","equals","in","notIn","lt","lte","gt","gte","not","dokumenId","elemenNomor","contains","startsWith","endsWith","search","jenisId","kriteriaNomor","nama","bukti","PenilaianElemen","penilaian","dinilaiDari","catatan","string_contains","string_starts_with","string_ends_with","array_starts_with","array_ends_with","array_contains","periodeId","AspekKepuasan","aspek","rencana","penanggungJawab","StatusRencana","status","pelaksanaan","BagianKuesioner","bagian","kelasId","dosenId","nilai","komentar","mahasiswaId","kunci","semesterId","tutup","ditutupPada","hasilPada","pertanyaan","every","some","none","teks","urutan","judul","tanggal","sampai","jamMulai","jamSelesai","tempat","keterangan","tautan","beritaId","gambarId","alamat","ringkasan","isi","sampulId","sampulAlt","atasNamaProdi","StatusBerita","revisi","penulisId","diajukanPada","terbitPada","dihapusPada","dihapusOlehId","createdAt","updatedAt","pengantar","email","telepon","jamLayanan","peta","instagram","youtube","tampilKurikulum","pengantarKurikulum","tampilDokumen","tampilKepuasan","tampil","disembunyikan","bidang","riwayat","sinta","scholar","orcid","emailTampil","fotoId","halamanAlamat","terbit","lokasi","lokasiKecil","lokasiPratinjau","lebar","tinggi","penguploadId","petunjuk","draf","diubahPada","suratMasukId","namaAsli","mime","ukuran","sha256","tanggalTerima","asal","tanggalSurat","perihal","selesaiPada","pencatatId","format","kodeProdi","UlangNomor","ulang","perJenis","digit","diaturPada","terakhir","urut","kodeJenis","tujuan","batalPada","alasanBatal","suratId","urutan_urut","SumberFileSurat","sumber","userId","pemohonId","StatusSurat","isian","berubahPada","templateId","cetakan","kodeCek","penyetujuId","disetujuiPada","nomorFakultas","otomatis","jenisSuratId","jenisDokumenId","kode","JalurSurat","jalur","untukMahasiswa","untukDosen","aktif","kegiatanId","penandaKetua","JenisKegiatan","tahunMulai","SumberDana","sumberDana","namaPendana","dana","StatusKegiatan","penandaTerbaru","StatusVersi","pemeriksaId","diperiksaPada","pemilikId","TingkatAkses","akses","MediaPublikasi","mediaPublikasi","tahunTerbit","ModulDokumen","modul","daftarPeriksa","aksesBawaan","perSemester","selaluRahasia","terlihatMahasiswa","publikasi","modul_nama","mataKuliahId","nilaiDiumumkanPada","sks","semesterKe","identifier","value","expiresAt","accountId","providerId","accessToken","refreshToken","idToken","accessTokenExpiresAt","refreshTokenExpiresAt","scope","password","token","ipAddress","userAgent","pelakuId","aksi","objek","objekId","rincian","tahunAkademikId","JenisSemester","tanggalMulai","tanggalSelesai","penandaAktif","nim","angkatan","StatusMahasiswa","nip","nidn","nuptk","gelarDepan","gelarBelakang","Peran","name","emailVerified","image","suratMasukId_versi","providerId_accountId","beritaId_gambarId","halamanAlamat_gambarId","dokumenId_kelasId","dokumenId_nomor","dokumenId_penandaTerbaru","dokumenId_dosenId","periodeId_aspek","periodeId_mahasiswaId_kunci","kelasId_mahasiswaId","kegiatanId_mahasiswaId","kegiatanId_penandaKetua","kegiatanId_dosenId","dokumenId_kegiatanId","suratId_sumber_versi","suratId_userId","jenisId_nomor","jenisSuratId_jenisDokumenId","dokumenId_elemenNomor","jenisId_elemenNomor","dokumenId_kriteriaNomor","jenisId_kriteriaNomor","tahunAkademikId_jenis","mataKuliahId_semesterId_nama","kelasId_dosenId","userId_peran","is","isNot","connectOrCreate","upsert","createMany","set","disconnect","delete","connect","updateMany","deleteMany","_relevance","increment","decrement","multiply","divide"]'),
  graph: "5huPA_QFIAQAAIgNACALAACfDAAgEQAA6QsAIB0AAPMMACAeAACJDQAgKAAAkQ0AICwAAMoMACAwAACKDQAgMQAAiw0AIDMAAIwNACA0AACfDAAgNQAAjQ0AIDYAAI0NACA3AADqCwAgOAAA6gsAIDkAAI4NACA6AACPDQAgPAAAkA0AID0AAJANACA-AADRDAAgPwAAygwAILwGAACHDQAwvQYAAEQAEL4GAACHDQAwvwYBAAAAAZAHQACpCwAhkQdAAKkLACGTBwEAAAAB4AcgAMILACGjCAEAsQsAIaQIIADCCwAhpQgBALcLACEBAAAAAQAgBwMAALwMACAEAAC6DaMIIrwGAAC5DQAwvQYAAAMAEL4GAAC5DQAwkAdAAKkLACHNBwEAsQsAIQIDAACzFQAgzAgAALAYACAIAwAAvAwAIAQAALoNowgivAYAALkNADC9BgAAAwAQvgYAALkNADCQB0AAqQsAIc0HAQCxCwAhwAgAALgNACADAAAAAwAgAQAABAAwAgAABQAgEQMAALwMACAFAADADAAgCwAAwQwAIBwAAIQMACAhAACtCwAgLwAAwgwAILwGAAC_DAAwvQYAAAcAEL4GAAC_DAAwvwYBALELACGUBwEAtwsAIc0HAQCxCwAhnQgBALcLACGeCAEAtwsAIZ8IAQC3CwAhoAgBALcLACGhCAEAtwsAIQEAAAAHACAHBQAA5QwAIB0AANcMACC8BgAAtw0AML0GAAAJABC-BgAAtw0AMOkGAQCxCwAh6gYBALELACEDBQAAixgAIB0AAO0XACDMCAAArxgAIAgFAADlDAAgHQAA1wwAILwGAAC3DQAwvQYAAAkAEL4GAAC3DQAw6QYBALELACHqBgEAsQsAIb8IAAC2DQAgAwAAAAkAIAEAAAoAMAIAAAsAIA4HAAC1DQAgCAAAqwsAIAsAAK0NACAhAACtCwAgJgAAwAwAICcAAL0MACC8BgAAtA0AML0GAAANABC-BgAAtA0AML8GAQCxCwAh0wYBALELACHvBgEAsQsAIf0HAQCxCwAh_gdAAIYLACEIBwAArRgAIAgAAMQOACALAACpGAAgIQAAxg4AICYAAO4VACAnAAC0FQAg_gcAALsNACDMCAAArhgAIA8HAAC1DQAgCAAAqwsAIAsAAK0NACAhAACtCwAgJgAAwAwAICcAAL0MACC8BgAAtA0AML0GAAANABC-BgAAtA0AML8GAQAAAAHTBgEAsQsAIe8GAQCxCwAh_QcBALELACH-B0AAhgsAIb4IAACzDQAgAwAAAA0AIAEAAA4AMAIAAA8AIAEAAAANACANBQAAqQwAIAkAALENACAKAACwDZcIIgsAAJ8MACAlAACyDQAgvAYAAK8NADC9BgAAEgAQvgYAAK8NADC_BgEAsQsAIZUIAQCxCwAhlwhAAKkLACGYCEAAqQsAIZkIIADpDAAhBgUAALsUACAJAACrGAAgCwAAuhMAICUAAI8YACCZCAAAuw0AIMwIAACsGAAgDgUAAKkMACAJAACxDQAgCgAAsA2XCCILAACfDAAgJQAAsg0AILwGAACvDQAwvQYAABIAEL4GAACvDQAwvwYBAAAAAZUIAQCxCwAhlwhAAKkLACGYCEAAqQsAIZkIIAAAAAG9CAAArg0AIAMAAAASACABAAATADACAAAUACABAAAAEgAgAwAAAA0AIAEAAA4AMAIAAA8AIBwFAACtDQAgCAAArA0AIAoAAJwNACAMAACjDAAgDQAApQ0AIBIAANcLACAaAAC8DAAgGwAA0AwAIBwAAIYMACAdAADBDAAgJAAAjQ0AILwGAACqDQAwvQYAABgAEL4GAACqDQAwvwYBALELACHRBgEAsQsAIe8GAQC3CwAh-QYBALELACGABwEAtwsAIY4HQACGCwAhjwcBALcLACGQB0AAqQsAIZEHQACpCwAhyQcBALcLACHuBwEAsQsAIfAHAACcDPAHIvIHAACrDfIHI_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-BgAAkg0AML8GAQAAAAHRBgEAsQsAIdgGAQC3CwAh5QYAAJMN0AcijAdAAKkLACGNB0AAhgsAIc4HAQCxCwAh0AcAAKoLACDRB0AAqQsAIdIHAQC3CwAh0wcAAMgLACDUBwEAAAAB1QcBALcLACHWB0AAhgsAIdcHAQC3CwAhAwAAAEAAIAEAAEEAMAIAAEIAICAEAACIDQAgCwAAnwwAIBEAAOkLACAdAADzDAAgHgAAiQ0AICgAAJENACAsAADKDAAgMAAAig0AIDEAAIsNACAzAACMDQAgNAAAnwwAIDUAAI0NACA2AACNDQAgNwAA6gsAIDgAAOoLACA5AACODQAgOgAAjw0AIDwAAJANACA9AACQDQAgPgAA0QwAID8AAMoMACC8BgAAhw0AML0GAABEABC-BgAAhw0AML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIZMHAQCxCwAh4AcgAMILACGjCAEAsQsAIaQIIADCCwAhpQgBALcLACEBAAAARAAgAQAAADwAIA8SAADXCwAgEwEAsQsAIbwGAADWCwAwvQYAAEcAEL4GAADWCwAwvwYBALELACH4BgEAsQsAIfoGQACpCwAhuQcBALELACHEBwIAhQsAIcUHAQCxCwAhxgcBALcLACHHB0AAhgsAIcgHAQC3CwAhyQcBALcLACEBAAAARwAgAQAAAEAAIAcDAAC8DAAgEgAAhA0AILwGAACGDQAwvQYAAEoAEL4GAACGDQAwyQcBALELACHNBwEAsQsAIQMDAACzFQAgEgAAkhAAIMwIAACZGAAgCAMAALwMACASAACEDQAgvAYAAIYNADC9BgAASgAQvgYAAIYNADDJBwEAsQsAIc0HAQCxCwAhtggAAIUNACADAAAASgAgAQAASwAwAgAATAAgEA4AANAMACASAACEDQAgJAIAhQsAIbwGAACCDQAwvQYAAE4AEL4GAACCDQAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhrQcBALcLACGyBwEAsQsAIbMHAQCxCwAhtAcCAIULACG1BwEAsQsAIckHAQCxCwAhzAcAAIMNzAciBA4AALMVACASAACSEAAgrQcAALsNACDMCAAAmBgAIBEOAADQDAAgEgAAhA0AICQCAIULACG8BgAAgg0AML0GAABOABC-BgAAgg0AML8GAQAAAAGQB0AAqQsAIagHAQAAAAGtBwEAtwsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAhyQcBALELACHMBwAAgw3MByK1CAAAgQ0AIAMAAABOACABAABPADACAABQACABAAAARAAgAQAAABgAIAEAAABKACABAAAATgAgAQAAAEAAIAMAAABAACABAABBADACAABCACADAAAAOAAgAQAAOQAwAgAAOgAgAQAAADwAIAEAAABAACABAAAAOAAgAQAAABwAIAEAAAApACABAAAAGAAgAQAAADgAIAEAAABEACABAAAAEgAgAQAAAEAAIAcLAADkDAAgHAAA-wwAILwGAACADQAwvQYAAGMAEL4GAACADQAwywYBALELACHhBwEAsQsAIQMLAACKGAAgHAAAlBgAIMwIAACXGAAgCAsAAOQMACAcAAD7DAAgvAYAAIANADC9BgAAYwAQvgYAAIANADDLBgEAsQsAIeEHAQCxCwAhtAgAAP8MACADAAAAYwAgAQAAZAAwAgAAZQAgCBwAAPsMACAdAADXDAAgvAYAAP4MADC9BgAAZwAQvgYAAP4MADDqBgEAsQsAIeEHAQCxCwAh4gcgAOkMACEEHAAAlBgAIB0AAO0XACDiBwAAuw0AIMwIAACWGAAgChwAAPsMACAdAADXDAAgvAYAAP4MADC9BgAAZwAQvgYAAP4MADDqBgEAsQsAIeEHAQCxCwAh4gcgAOkMACGyCAAA_AwAILMIAAD9DAAgAwAAAGcAIAEAAGgAMAIAAGkAIAgEAQC3CwAhHAAA-wwAIB4AAPYMACC8BgAA-gwAML0GAABrABC-BgAA-gwAMO0GAQCxCwAh4QcBALELACEEBAAAuw0AIBwAAJQYACAeAADuFwAgzAgAAJUYACAJBAEAtwsAIRwAAPsMACAeAAD2DAAgvAYAAPoMADC9BgAAawAQvgYAAPoMADDtBgEAsQsAIeEHAQCxCwAhsQgAAPkMACADAAAAawAgAQAAbAAwAgAAbQAgAwAAAGsAIAEAAGwAMAIAAG0AIAcFAADlDAAgHgAA9gwAILwGAAD4DAAwvQYAAHAAEL4GAAD4DAAw6QYBALELACHtBgEAsQsAIQMFAACLGAAgHgAA7hcAIMwIAACTGAAgCAUAAOUMACAeAAD2DAAgvAYAAPgMADC9BgAAcAAQvgYAAPgMADDpBgEAsQsAIe0GAQCxCwAhsAgAAPcMACADAAAAcAAgAQAAcQAwAgAAcgAgCB4AAPYMACAgAADwDAAgvAYAAPUMADC9BgAAdAAQvgYAAPUMADDfBgEAsQsAIe0GAQCxCwAh7gYBALELACEDHgAA7hcAICAAAI8YACDMCAAAkhgAIAkeAAD2DAAgIAAA8AwAILwGAAD1DAAwvQYAAHQAEL4GAAD1DAAw3wYBALELACHtBgEAsQsAIe4GAQCxCwAhrwgAAPQMACADAAAAdAAgAQAAdQAwAgAAdgAgAwAAAHQAIAEAAHUAMAIAAHYAIA0FAADyDAAgHQAA8wwAICAAAPAMACC8BgAA8QwAML0GAAB5ABC-BgAA8QwAML8GAQCxCwAh3wYBALELACHoBgAAsgvoBiLpBgEAtwsAIeoGAQC3CwAh6wYAAKoLACDsBgEAtwsAIQcFAACLGAAgHQAA7RcAICAAAI8YACDpBgAAuw0AIOoGAAC7DQAg7AYAALsNACDMCAAAkRgAIA0FAADyDAAgHQAA8wwAICAAAPAMACC8BgAA8QwAML0GAAB5ABC-BgAA8QwAML8GAQAAAAHfBgEAsQsAIegGAACyC-gGIukGAQC3CwAh6gYBALcLACHrBgAAqgsAIOwGAQC3CwAhAwAAAHkAIAEAAHoAMAIAAHsAIAEAAAANACABAAAABwAgCiAAAPAMACC8BgAA7gwAML0GAAB_ABC-BgAA7gwAMN8GAQCxCwAh4QYAALML4QYi4gYBALELACHjBgEAtwsAIeUGAADvDOUGIuYGAQC3CwAhBCAAAI8YACDjBgAAuw0AIOYGAAC7DQAgzAgAAJAYACALIAAA8AwAILwGAADuDAAwvQYAAH8AEL4GAADuDAAw3wYBALELACHhBgAAswvhBiLiBgEAsQsAIeMGAQC3CwAh5QYAAO8M5QYi5gYBALcLACGuCAAA7QwAIAMAAAB_ACABAACAAQAwAgAAgQEAIAEAAAB0ACABAAAAeQAgAQAAAH8AIAEAAABrACABAAAAcAAgAQAAAHQAIAMAAABjACABAABkADACAABlACABAAAAZwAgAQAAAGsAIAEAAABjACAHCwAA5AwAIB0AANcMACC8BgAA7AwAML0GAACNAQAQvgYAAOwMADDLBgEAsQsAIeoGAQCxCwAhAwsAAIoYACAdAADtFwAgzAgAAI4YACAICwAA5AwAIB0AANcMACC8BgAA7AwAML0GAACNAQAQvgYAAOwMADDLBgEAsQsAIeoGAQCxCwAhrQgAAOsMACADAAAAjQEAIAEAAI4BADACAACPAQAgFgsAAOQMACAOAAC8DAAgEwIAhQsAISMAANAMACC8BgAA6AwAML0GAACRAQAQvgYAAOgMADC_BgEAsQsAIcsGAQCxCwAh2AYBALcLACHlBgAA6gzsByKMB0AAhgsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAh6gcgAOkMACHsBwEAtwsAIe0HQACGCwAhCQsAAIoYACAOAACzFQAgIwAAsxUAINgGAAC7DQAgjAcAALsNACDqBwAAuw0AIOwHAAC7DQAg7QcAALsNACDMCAAAjRgAIBgLAADkDAAgDgAAvAwAIBMCAIULACEjAADQDAAgvAYAAOgMADC9BgAAkQEAEL4GAADoDAAwvwYBAAAAAcsGAQCxCwAh2AYBALcLACHlBgAA6gzsByKMB0AAhgsAIZAHQACpCwAhqAcBAAAAAa0HAQCxCwAhsgcBALELACGzBwEAsQsAIbQHAgCFCwAhtQcBALELACHqByAA6QwAIewHAQC3CwAh7QdAAIYLACGrCAAA5gwAIKwIAADnDAAgAwAAAJEBACABAACSAQAwAgAAkwEAIAEAAABEACAHBQAA5QwAIAsAAOQMACC8BgAA4wwAML0GAACWAQAQvgYAAOMMADDLBgEAsQsAIekGAQCxCwAhAwUAAIsYACALAACKGAAgzAgAAIwYACAIBQAA5QwAIAsAAOQMACC8BgAA4wwAML0GAACWAQAQvgYAAOMMADDLBgEAsQsAIekGAQCxCwAhqggAAOIMACADAAAAlgEAIAEAAJcBADACAACYAQAgAwAAACEAIAEAACIAMAIAACMAIAMAAAAtACABAAAuADACAAAvACABAAAAYwAgAQAAAI0BACABAAAAkQEAIAEAAACWAQAgAQAAACEAIAEAAAAtACANCAAAqwsAIB8AAKwLACAhAACtCwAgIgAArgsAILwGAACoCwAwvQYAAKIBABC-BgAAqAsAML8GAQCxCwAh7wYBALELACHwBkAAqQsAIfEGQACGCwAh8gZAAIYLACHzBgAAqgsAIAEAAACiAQAgAQAAAA0AIAEAAAAYACADAAAACQAgAQAACgAwAgAACwAgAwAAAJYBACABAACXAQAwAgAAmAEAIAMAAABwACABAABxADACAAByACADAAAAeQAgAQAAegAwAgAAewAgAQAAAAkAIAEAAACWAQAgAQAAAHAAIAEAAAB5ACADAAAAZwAgAQAAaAAwAgAAaQAgAwAAAI0BACABAACOAQAwAgAAjwEAIBEdAADXDAAgLgAA2AwAILwGAADWDAAwvQYAALABABC-BgAA1gwAMOoGAQCxCwAh-AYCAIULACGDBwEAsQsAIZ0HIADCCwAhngcgAMILACGfBwEAtwsAIaAHAQC3CwAhoQcBALcLACGiBwEAtwsAIaMHAQC3CwAhpAcgAMILACGlBwEAtwsAIQEAAACwAQAgEA4AALwMACApAADJCwAgKwAAygwAICwAAMkMACAtAADLDAAgvAYAAMgMADC9BgAAsgEAEL4GAADIDAAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhqQcBALELACGqBwEAtwsAIasHAgCFCwAhrAcCAIULACGtBwEAsQsAIQEAAACyAQAgCCgAAN4MACApAADhDAAgvAYAAOAMADC9BgAAtAEAEL4GAADgDAAwggcBALELACGmBwEAsQsAIacHIADCCwAhAygAAIMYACApAACIGAAgzAgAAIkYACAJKAAA3gwAICkAAOEMACC8BgAA4AwAML0GAAC0AQAQvgYAAOAMADCCBwEAsQsAIaYHAQCxCwAhpwcgAMILACGpCAAA3wwAIAMAAAC0AQAgAQAAtQEAMAIAALYBACADAAAAtAEAIAEAALUBADACAAC2AQAgAQAAALQBACAHKAAA3gwAICwAAN0MACC8BgAA3AwAML0GAAC6AQAQvgYAANwMADCBBwEAsQsAIYIHAQCxCwAhAygAAIMYACAsAACGGAAgzAgAAIcYACAIKAAA3gwAICwAAN0MACC8BgAA3AwAML0GAAC6AQAQvgYAANwMADCBBwEAsQsAIYIHAQCxCwAhqAgAANsMACADAAAAugEAIAEAALsBADACAAC8AQAgAQAAAEQAIAEAAACyAQAgAwAAALoBACABAAC7AQAwAgAAvAEAIAEAAAC6AQAgGRsAANAMACAoAADJDAAgKgAAvAwAICsAANgMACC8BgAA2QwAML0GAADCAQAQvgYAANkMADC_BgEAsQsAIdgGAQC3CwAh5QYAANoMigci-QYBALELACGDBwEAtwsAIYQHAQC3CwAhhQcAAKoLACCGBwEAtwsAIYcHAQC3CwAhiAcgAMILACGKBwIAhQsAIYsHAQCxCwAhjAdAAIYLACGNB0AAhgsAIY4HQACGCwAhjwcBALcLACGQB0AAqQsAIZEHQACpCwAhDhsAALMVACAoAAD6FwAgKgAAsxUAICsAAIMYACDYBgAAuw0AIIMHAAC7DQAghAcAALsNACCGBwAAuw0AIIcHAAC7DQAgjAcAALsNACCNBwAAuw0AII4HAAC7DQAgjwcAALsNACDMCAAAhRgAIBkbAADQDAAgKAAAyQwAICoAALwMACArAADYDAAgvAYAANkMADC9BgAAwgEAEL4GAADZDAAwvwYBAAAAAdgGAQC3CwAh5QYAANoMigci-QYBALELACGDBwEAAAABhAcBALcLACGFBwAAqgsAIIYHAQC3CwAhhwcBALcLACGIByAAwgsAIYoHAgCFCwAhiwcBALELACGMB0AAhgsAIY0HQACGCwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACEDAAAAwgEAIAEAAMMBADACAADEAQAgCR0AAO0XACAuAACDGAAgnwcAALsNACCgBwAAuw0AIKEHAAC7DQAgogcAALsNACCjBwAAuw0AIKUHAAC7DQAgzAgAAIQYACARHQAA1wwAIC4AANgMACC8BgAA1gwAML0GAACwAQAQvgYAANYMADDqBgEAAAAB-AYCAIULACGDBwEAAAABnQcgAMILACGeByAAwgsAIZ8HAQC3CwAhoAcBALcLACGhBwEAtwsAIaIHAQC3CwAhowcBALcLACGkByAAwgsAIaUHAQC3CwAhAwAAALABACABAADGAQAwAgAAxwEAIAEAAAC0AQAgAQAAALoBACABAAAAwgEAIAEAAACwAQAgAwAAAHkAIAEAAHoAMAIAAHsAIAEAAAAJACABAAAAZwAgAQAAAI0BACABAAAAeQAgDQMAALwMACAFAAC9DAAgHAAAhQwAIB8AAKwLACC8BgAAugwAML0GAADSAQAQvgYAALoMADC_BgEAsQsAIeUGAAC7DJ0IIpQHAQC3CwAhzQcBALELACGaCAEAsQsAIZsIAgCFCwAhAQAAANIBACAMAwAAvAwAILwGAADVDAAwvQYAANQBABC-BgAA1QwAML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIc0HAQCxCwAhgwhAAKkLACGNCAEAsQsAIY4IAQC3CwAhjwgBALcLACEEAwAAsxUAII4IAAC7DQAgjwgAALsNACDMCAAAghgAIAwDAAC8DAAgvAYAANUMADC9BgAA1AEAEL4GAADVDAAwvwYBAAAAAZAHQACpCwAhkQdAAKkLACHNBwEAsQsAIYMIQACpCwAhjQgBAAAAAY4IAQC3CwAhjwgBALcLACEDAAAA1AEAIAEAANUBADACAADWAQAgEQMAALwMACC8BgAA1AwAML0GAADYAQAQvgYAANQMADC_BgEAsQsAIZAHQACpCwAhkQdAAKkLACHNBwEAsQsAIYQIAQCxCwAhhQgBALELACGGCAEAtwsAIYcIAQC3CwAhiAgBALcLACGJCEAAhgsAIYoIQACGCwAhiwgBALcLACGMCAEAtwsAIQkDAACzFQAghggAALsNACCHCAAAuw0AIIgIAAC7DQAgiQgAALsNACCKCAAAuw0AIIsIAAC7DQAgjAgAALsNACDMCAAAgRgAIBIDAAC8DAAgvAYAANQMADC9BgAA2AEAEL4GAADUDAAwvwYBAAAAAZAHQACpCwAhkQdAAKkLACHNBwEAsQsAIYQIAQCxCwAhhQgBALELACGGCAEAtwsAIYcIAQC3CwAhiAgBALcLACGJCEAAhgsAIYoIQACGCwAhiwgBALcLACGMCAEAtwsAIacIAADTDAAgAwAAANgBACABAADZAQAwAgAA2gEAIAsyAADQDAAgvAYAANIMADC9BgAA3AEAEL4GAADSDAAwvwYEAIIMACGQB0AAqQsAIZAIAQC3CwAhkQgBALELACGSCAEAsQsAIZMIAQC3CwAhlAgAAMgLACAFMgAAsxUAIJAIAAC7DQAgkwgAALsNACCUCAAAuw0AIMwIAACAGAAgCzIAANAMACC8BgAA0gwAML0GAADcAQAQvgYAANIMADC_BgQAAAABkAdAAKkLACGQCAEAtwsAIZEIAQCxCwAhkggBALELACGTCAEAtwsAIZQIAADICwAgAwAAANwBACABAADdAQAwAgAA3gEAIAEAAABEACADAAAAGAAgAQAAGQAwAgAAGgAgAwAAABgAIAEAABkAMAIAABoAIAMAAACRAQAgAQAAkgEAMAIAAJMBACADAAAAkQEAIAEAAJIBADACAACTAQAgAwAAAEAAIAEAAEEAMAIAAEIAIAMAAABAACABAABBADACAABCACADAAAASgAgAQAASwAwAgAATAAgAwAAADwAIAEAAD0AMAIAAD4AIAMAAABOACABAABPADACAABQACASEwEAtwsAIRUAANEMACAbAADQDAAgIgEAtwsAITsAALwMACC8BgAAzwwAML0GAADqAQAQvgYAAM8MADC_BgEAsQsAIY4HQACGCwAhjwcBALcLACGQB0AAqQsAIbYHQACpCwAhtwcBALELACG4B0AAhgsAIbkHAQCxCwAhugdAAIYLACG7BwEAsQsAIQoTAAC7DQAgFQAA9hcAIBsAALMVACAiAAC7DQAgOwAAsxUAII4HAAC7DQAgjwcAALsNACC4BwAAuw0AILoHAAC7DQAgzAgAAP8XACASEwEAtwsAIRUAANEMACAbAADQDAAgIgEAtwsAITsAALwMACC8BgAAzwwAML0GAADqAQAQvgYAAM8MADC_BgEAAAABjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhtgdAAKkLACG3BwEAsQsAIbgHQACGCwAhuQcBALELACG6B0AAhgsAIbsHAQCxCwAhAwAAAOoBACABAADrAQAwAgAA7AEAIAEAAABEACAPDgAAvAwAICQCAIULACE8AADODAAgvAYAAM0MADC9BgAA7wEAEL4GAADNDAAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhrQcBALELACGxBwEAsQsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAhAw4AALMVACA8AAD9FwAgzAgAAP4XACAQDgAAvAwAICQCAIULACE8AADODAAgvAYAAM0MADC9BgAA7wEAEL4GAADNDAAwvwYBAAAAAZAHQACpCwAhqAcBAAAAAa0HAQCxCwAhsQcBALELACGyBwEAsQsAIbMHAQCxCwAhtAcCAIULACG1BwEAsQsAIaYIAADMDAAgAwAAAO8BACABAADwAQAwAgAA8QEAIAEAAADvAQAgAwAAAOoBACABAADrAQAwAgAA7AEAIAMAAADvAQAgAQAA8AEAMAIAAPEBACAHDgAAsxUAICkAAN4PACArAAD4FwAgLAAA-hcAIC0AAPsXACCqBwAAuw0AIMwIAAD8FwAgEA4AALwMACApAADJCwAgKwAAygwAICwAAMkMACAtAADLDAAgvAYAAMgMADC9BgAAsgEAEL4GAADIDAAwvwYBAAAAAZAHQACpCwAhqAcBAAAAAakHAQAAAAGqBwEAAAABqwcCAIULACGsBwIAhQsAIa0HAQCxCwAhAwAAALIBACABAAD2AQAwAgAA9wEAIAMAAADCAQAgAQAAwwEAMAIAAMQBACADAAAAwgEAIAEAAMMBADACAADEAQAgAQAAAAMAIAEAAADUAQAgAQAAANgBACABAAAA3AEAIAEAAAAYACABAAAAGAAgAQAAAJEBACABAAAAkQEAIAEAAABAACABAAAAQAAgAQAAAEoAIAEAAAA8ACABAAAATgAgAQAAAOoBACABAAAA6gEAIAEAAADvAQAgAQAAALIBACABAAAAwgEAIAEAAADCAQAgAQAAAAEAIBcEAADsFwAgCwAAuhMAIBEAAI0SACAdAADtFwAgHgAA7hcAICgAAPcXACAsAAD4FwAgMAAA7xcAIDEAAPAXACAzAADxFwAgNAAAuhMAIDUAAPIXACA2AADyFwAgNwAAjhIAIDgAAI4SACA5AADzFwAgOgAA9BcAIDwAAPUXACA9AAD1FwAgPgAA9hcAID8AAPgXACClCAAAuw0AIMwIAAD5FwAgAwAAAEQAIAEAAI8CADACAAABACADAAAARAAgAQAAjwIAMAIAAAEAIAMAAABEACABAACPAgAwAgAAAQAgHQQAANcXACALAADdFwAgEQAA5BcAIB0AANgXACAeAADZFwAgKAAA6RcAICwAAOoXACAwAADaFwAgMQAA2xcAIDMAANwXACA0AADeFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAUUAAJMCACAIvwYBAAAAAZAHQAAAAAGRB0AAAAABkwcBAAAAAeAHIAAAAAGjCAEAAAABpAggAAAAAaUIAQAAAAEBRQAAlQIAMB0EAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhAgAAAAEAIEUAAJcCACAIvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIQIAAABEACBFAACZAgAgAwAAAAEAIEoAAJMCACBLAACXAgAgAQAAAAEAIAEAAABEACAEBgAA-BUAIFAAAPoVACBRAAD5FQAgpQgAALsNACALvAYAAMcMADC9BgAAnwIAEL4GAADHDAAwvwYBAIkLACGQB0AApQsAIZEHQAClCwAhkwcBAIkLACHgByAAugsAIaMIAQCJCwAhpAggALoLACGlCAEAkAsAIQMAAABEACABAACeAgAwTwAAnwIAIAMAAABEACABAACPAgAwAgAAAQAgAQAAAAUAIAEAAAAFACADAAAAAwAgAQAABAAwAgAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAMAAAADACABAAAEADACAAAFACAEAwAA9xUAIAQAAACjCAKQB0AAAAABzQcBAAAAAQFFAACnAgAgAwQAAACjCAKQB0AAAAABzQcBAAAAAQFFAACpAgAwBAMAAPYVACAEAAD1FaMIIpAHQACXDgAhzQcBAMkNACECAAAABQAgRQAAqwIAIAMEAAD1FaMIIpAHQACXDgAhzQcBAMkNACECAAAAAwAgRQAArQIAIAMAAAAFACBKAACnAgAgSwAAqwIAIAEAAAAFACABAAAAAwAgAwYAAPIVACBQAAD0FQAgUQAA8xUAIAYEAADEDKMIIrwGAADDDAAwvQYAALMCABC-BgAAwwwAMJAHQAClCwAhzQcBAIkLACEDAAAAAwAgAQAAsgIAME8AALMCACADAAAAAwAgAQAABAAwAgAABQAgEQMAALwMACAFAADADAAgCwAAwQwAIBwAAIQMACAhAACtCwAgLwAAwgwAILwGAAC_DAAwvQYAAAcAEL4GAAC_DAAwvwYBAAAAAZQHAQC3CwAhzQcBAAAAAZ0IAQAAAAGeCAEAAAABnwgBAAAAAaAIAQC3CwAhoQgBALcLACEBAAAAtgIAIAEAAAC2AgAgDQMAALMVACAFAADuFQAgCwAA7xUAIBwAANQSACAhAADGDgAgLwAA8BUAIJQHAAC7DQAgnQgAALsNACCeCAAAuw0AIJ8IAAC7DQAgoAgAALsNACChCAAAuw0AIMwIAADxFQAgAwAAAAcAIAEAALkCADACAAC2AgAgAwAAAAcAIAEAALkCADACAAC2AgAgAwAAAAcAIAEAALkCADACAAC2AgAgDgMAAOgVACAFAADpFQAgCwAA6xUAIBwAAOoVACAhAADtFQAgLwAA7BUAIL8GAQAAAAGUBwEAAAABzQcBAAAAAZ0IAQAAAAGeCAEAAAABnwgBAAAAAaAIAQAAAAGhCAEAAAABAUUAAL0CACAIvwYBAAAAAZQHAQAAAAHNBwEAAAABnQgBAAAAAZ4IAQAAAAGfCAEAAAABoAgBAAAAAaEIAQAAAAEBRQAAvwIAMA4DAAC5FQAgBQAAuhUAIAsAALwVACAcAAC7FQAgIQAAvhUAIC8AAL0VACC_BgEAyQ0AIZQHAQDdDQAhzQcBAMkNACGdCAEA3Q0AIZ4IAQDdDQAhnwgBAN0NACGgCAEA3Q0AIaEIAQDdDQAhAgAAALYCACBFAADBAgAgCL8GAQDJDQAhlAcBAN0NACHNBwEAyQ0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACECAAAABwAgRQAAwwIAIAMAAAC2AgAgSgAAvQIAIEsAAMECACABAAAAtgIAIAEAAAAHACAJBgAAthUAIFAAALgVACBRAAC3FQAglAcAALsNACCdCAAAuw0AIJ4IAAC7DQAgnwgAALsNACCgCAAAuw0AIKEIAAC7DQAgC7wGAAC-DAAwvQYAAMkCABC-BgAAvgwAML8GAQCJCwAhlAcBAJALACHNBwEAiQsAIZ0IAQCQCwAhnggBAJALACGfCAEAkAsAIaAIAQCQCwAhoQgBAJALACEDAAAABwAgAQAAyAIAME8AAMkCACADAAAABwAgAQAAuQIAMAIAALYCACANAwAAvAwAIAUAAL0MACAcAACFDAAgHwAArAsAILwGAAC6DAAwvQYAANIBABC-BgAAugwAML8GAQAAAAHlBgAAuwydCCKUBwEAtwsAIc0HAQAAAAGaCAEAAAABmwgCAIULACEBAAAAzAIAIAEAAADMAgAgBgMAALMVACAFAAC0FQAgHAAA1RIAIB8AAMUOACCUBwAAuw0AIMwIAAC1FQAgAwAAANIBACABAADPAgAwAgAAzAIAIAMAAADSAQAgAQAAzwIAMAIAAMwCACADAAAA0gEAIAEAAM8CADACAADMAgAgCgMAAK8VACAFAACxFQAgHAAAsBUAIB8AALIVACC_BgEAAAAB5QYAAACdCAKUBwEAAAABzQcBAAAAAZoIAQAAAAGbCAIAAAABAUUAANMCACAGvwYBAAAAAeUGAAAAnQgClAcBAAAAAc0HAQAAAAGaCAEAAAABmwgCAAAAAQFFAADVAgAwCgMAAJAVACAFAACSFQAgHAAAkRUAIB8AAJMVACC_BgEAyQ0AIeUGAACPFZ0IIpQHAQDdDQAhzQcBAMkNACGaCAEAyQ0AIZsIAgDBDQAhAgAAAMwCACBFAADXAgAgBr8GAQDJDQAh5QYAAI8VnQgilAcBAN0NACHNBwEAyQ0AIZoIAQDJDQAhmwgCAMENACECAAAA0gEAIEUAANkCACADAAAAzAIAIEoAANMCACBLAADXAgAgAQAAAMwCACABAAAA0gEAIAYGAACKFQAgUAAAjRUAIFEAAIwVACB8AACLFQAgfQAAjhUAIJQHAAC7DQAgCbwGAAC2DAAwvQYAAN8CABC-BgAAtgwAML8GAQCJCwAh5QYAALcMnQgilAcBAJALACHNBwEAiQsAIZoIAQCJCwAhmwgCAPkKACEDAAAA0gEAIAEAAN4CADBPAADfAgAgAwAAANIBACABAADPAgAwAgAAzAIAIAYIAAC1DAAgvAYAALQMADC9BgAA5QIAEL4GAAC0DAAwvwYBAAAAAeQHAgAAAAEBAAAA4gIAIAEAAADiAgAgBggAALUMACC8BgAAtAwAML0GAADlAgAQvgYAALQMADC_BgEAsQsAIeQHAgCFCwAhAggAAIgVACDMCAAAiRUAIAMAAADlAgAgAQAA5gIAMAIAAOICACADAAAA5QIAIAEAAOYCADACAADiAgAgAwAAAOUCACABAADmAgAwAgAA4gIAIAMIAACHFQAgvwYBAAAAAeQHAgAAAAEBRQAA6gIAIAK_BgEAAAAB5AcCAAAAAQFFAADsAgAwAwgAAPoUACC_BgEAyQ0AIeQHAgDBDQAhAgAAAOICACBFAADuAgAgAr8GAQDJDQAh5AcCAMENACECAAAA5QIAIEUAAPACACADAAAA4gIAIEoAAOoCACBLAADuAgAgAQAAAOICACABAAAA5QIAIAUGAAD1FAAgUAAA-BQAIFEAAPcUACB8AAD2FAAgfQAA-RQAIAW8BgAAswwAML0GAAD2AgAQvgYAALMMADC_BgEAiQsAIeQHAgD5CgAhAwAAAOUCACABAAD1AgAwTwAA9gIAIAMAAADlAgAgAQAA5gIAMAIAAOICACABAAAAFAAgAQAAABQAIAMAAAASACABAAATADACAAAUACADAAAAEgAgAQAAEwAwAgAAFAAgAwAAABIAIAEAABMAMAIAABQAIAoFAADyFAAgCQAA8RQAIAoAAACXCAILAADzFAAgJQAA9BQAIL8GAQAAAAGVCAEAAAABlwhAAAAAAZgIQAAAAAGZCCAAAAABAUUAAP4CACAGCgAAAJcIAr8GAQAAAAGVCAEAAAABlwhAAAAAAZgIQAAAAAGZCCAAAAABAUUAAIADADAKBQAA1xQAIAkAANYUACAKAADVFJcIIgsAANgUACAlAADZFAAgvwYBAMkNACGVCAEAyQ0AIZcIQACXDgAhmAhAAJcOACGZCCAA8RAAIQIAAAAUACBFAACCAwAgBgoAANUUlwgivwYBAMkNACGVCAEAyQ0AIZcIQACXDgAhmAhAAJcOACGZCCAA8RAAIQIAAAASACBFAACEAwAgAwAAABQAIEoAAP4CACBLAACCAwAgAQAAABQAIAEAAAASACAEBgAA0hQAIFAAANQUACBRAADTFAAgmQgAALsNACAJCgAAsAyXCCK8BgAArwwAML0GAACKAwAQvgYAAK8MADC_BgEAiQsAIZUIAQCJCwAhlwhAAKULACGYCEAApQsAIZkIIADvCwAhAwAAABIAIAEAAIkDADBPAACKAwAgAwAAABIAIAEAABMAMAIAABQAIAEAAADeAQAgAQAAAN4BACADAAAA3AEAIAEAAN0BADACAADeAQAgAwAAANwBACABAADdAQAwAgAA3gEAIAMAAADcAQAgAQAA3QEAMAIAAN4BACAIMgAA0RQAIL8GBAAAAAGQB0AAAAABkAgBAAAAAZEIAQAAAAGSCAEAAAABkwgBAAAAAZQIgAAAAAEBRQAAkgMAIAe_BgQAAAABkAdAAAAAAZAIAQAAAAGRCAEAAAABkggBAAAAAZMIAQAAAAGUCIAAAAABAUUAAJQDADAIMgAA0BQAIL8GBACrEgAhkAdAAJcOACGQCAEA3Q0AIZEIAQDJDQAhkggBAMkNACGTCAEA3Q0AIZQIgAAAAAECAAAA3gEAIEUAAJYDACAHvwYEAKsSACGQB0AAlw4AIZAIAQDdDQAhkQgBAMkNACGSCAEAyQ0AIZMIAQDdDQAhlAiAAAAAAQIAAADcAQAgRQAAmAMAIAMAAADeAQAgSgAAkgMAIEsAAJYDACABAAAA3gEAIAEAAADcAQAgCAYAAMsUACBQAADOFAAgUQAAzRQAIHwAAMwUACB9AADPFAAgkAgAALsNACCTCAAAuw0AIJQIAAC7DQAgCrwGAACuDAAwvQYAAJ4DABC-BgAArgwAML8GBAD1CwAhkAdAAKULACGQCAEAkAsAIZEIAQCJCwAhkggBAIkLACGTCAEAkAsAIZQIAACPCwAgAwAAANwBACABAACdAwAwTwAAngMAIAMAAADcAQAgAQAA3QEAMAIAAN4BACABAAAA1gEAIAEAAADWAQAgAwAAANQBACABAADVAQAwAgAA1gEAIAMAAADUAQAgAQAA1QEAMAIAANYBACADAAAA1AEAIAEAANUBADACAADWAQAgCQMAAMoUACC_BgEAAAABkAdAAAAAAZEHQAAAAAHNBwEAAAABgwhAAAAAAY0IAQAAAAGOCAEAAAABjwgBAAAAAQFFAACmAwAgCL8GAQAAAAGQB0AAAAABkQdAAAAAAc0HAQAAAAGDCEAAAAABjQgBAAAAAY4IAQAAAAGPCAEAAAABAUUAAKgDADAJAwAAyRQAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIc0HAQDJDQAhgwhAAJcOACGNCAEAyQ0AIY4IAQDdDQAhjwgBAN0NACECAAAA1gEAIEUAAKoDACAIvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhzQcBAMkNACGDCEAAlw4AIY0IAQDJDQAhjggBAN0NACGPCAEA3Q0AIQIAAADUAQAgRQAArAMAIAMAAADWAQAgSgAApgMAIEsAAKoDACABAAAA1gEAIAEAAADUAQAgBQYAAMYUACBQAADIFAAgUQAAxxQAII4IAAC7DQAgjwgAALsNACALvAYAAK0MADC9BgAAsgMAEL4GAACtDAAwvwYBAIkLACGQB0AApQsAIZEHQAClCwAhzQcBAIkLACGDCEAApQsAIY0IAQCJCwAhjggBAJALACGPCAEAkAsAIQMAAADUAQAgAQAAsQMAME8AALIDACADAAAA1AEAIAEAANUBADACAADWAQAgAQAAANoBACABAAAA2gEAIAMAAADYAQAgAQAA2QEAMAIAANoBACADAAAA2AEAIAEAANkBADACAADaAQAgAwAAANgBACABAADZAQAwAgAA2gEAIA4DAADFFAAgvwYBAAAAAZAHQAAAAAGRB0AAAAABzQcBAAAAAYQIAQAAAAGFCAEAAAABhggBAAAAAYcIAQAAAAGICAEAAAABiQhAAAAAAYoIQAAAAAGLCAEAAAABjAgBAAAAAQFFAAC6AwAgDb8GAQAAAAGQB0AAAAABkQdAAAAAAc0HAQAAAAGECAEAAAABhQgBAAAAAYYIAQAAAAGHCAEAAAABiAgBAAAAAYkIQAAAAAGKCEAAAAABiwgBAAAAAYwIAQAAAAEBRQAAvAMAMA4DAADEFAAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhzQcBAMkNACGECAEAyQ0AIYUIAQDJDQAhhggBAN0NACGHCAEA3Q0AIYgIAQDdDQAhiQhAAMINACGKCEAAwg0AIYsIAQDdDQAhjAgBAN0NACECAAAA2gEAIEUAAL4DACANvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhzQcBAMkNACGECAEAyQ0AIYUIAQDJDQAhhggBAN0NACGHCAEA3Q0AIYgIAQDdDQAhiQhAAMINACGKCEAAwg0AIYsIAQDdDQAhjAgBAN0NACECAAAA2AEAIEUAAMADACADAAAA2gEAIEoAALoDACBLAAC-AwAgAQAAANoBACABAAAA2AEAIAoGAADBFAAgUAAAwxQAIFEAAMIUACCGCAAAuw0AIIcIAAC7DQAgiAgAALsNACCJCAAAuw0AIIoIAAC7DQAgiwgAALsNACCMCAAAuw0AIBC8BgAArAwAML0GAADGAwAQvgYAAKwMADC_BgEAiQsAIZAHQAClCwAhkQdAAKULACHNBwEAiQsAIYQIAQCJCwAhhQgBAIkLACGGCAEAkAsAIYcIAQCQCwAhiAgBAJALACGJCEAA-goAIYoIQAD6CgAhiwgBAJALACGMCAEAkAsAIQMAAADYAQAgAQAAxQMAME8AAMYDACADAAAA2AEAIAEAANkBADACAADaAQAgCbwGAACrDAAwvQYAAMwDABC-BgAAqwwAML8GAQAAAAGQB0AAqQsAIZEHQACpCwAhgQgBALELACGCCAEAsQsAIYMIQACpCwAhAQAAAMkDACABAAAAyQMAIAm8BgAAqwwAML0GAADMAwAQvgYAAKsMADC_BgEAsQsAIZAHQACpCwAhkQdAAKkLACGBCAEAsQsAIYIIAQCxCwAhgwhAAKkLACEBzAgAAMAUACADAAAAzAMAIAEAAM0DADACAADJAwAgAwAAAMwDACABAADNAwAwAgAAyQMAIAMAAADMAwAgAQAAzQMAMAIAAMkDACAGvwYBAAAAAZAHQAAAAAGRB0AAAAABgQgBAAAAAYIIAQAAAAGDCEAAAAABAUUAANEDACAGvwYBAAAAAZAHQAAAAAGRB0AAAAABgQgBAAAAAYIIAQAAAAGDCEAAAAABAUUAANMDADAGvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhgQgBAMkNACGCCAEAyQ0AIYMIQACXDgAhAgAAAMkDACBFAADVAwAgBr8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIYEIAQDJDQAhgggBAMkNACGDCEAAlw4AIQIAAADMAwAgRQAA1wMAIAMAAADJAwAgSgAA0QMAIEsAANUDACABAAAAyQMAIAEAAADMAwAgAwYAAL0UACBQAAC_FAAgUQAAvhQAIAm8BgAAqgwAML0GAADdAwAQvgYAAKoMADC_BgEAiQsAIZAHQAClCwAhkQdAAKULACGBCAEAiQsAIYIIAQCJCwAhgwhAAKULACEDAAAAzAMAIAEAANwDADBPAADdAwAgAwAAAMwDACABAADNAwAwAgAAyQMAIAoFAACpDAAgvAYAAKgMADC9BgAA4wMAEL4GAACoDAAwvwYBAAAAAdMGAQCxCwAhngcgAMILACHbBwEAAAAB_wcCAIULACGACAIAhQsAIQEAAADgAwAgAQAAAOADACAKBQAAqQwAILwGAACoDAAwvQYAAOMDABC-BgAAqAwAML8GAQCxCwAh0wYBALELACGeByAAwgsAIdsHAQCxCwAh_wcCAIULACGACAIAhQsAIQIFAAC7FAAgzAgAALwUACADAAAA4wMAIAEAAOQDADACAADgAwAgAwAAAOMDACABAADkAwAwAgAA4AMAIAMAAADjAwAgAQAA5AMAMAIAAOADACAHBQAAuhQAIL8GAQAAAAHTBgEAAAABngcgAAAAAdsHAQAAAAH_BwIAAAABgAgCAAAAAQFFAADoAwAgBr8GAQAAAAHTBgEAAAABngcgAAAAAdsHAQAAAAH_BwIAAAABgAgCAAAAAQFFAADqAwAwBwUAAK0UACC_BgEAyQ0AIdMGAQDJDQAhngcgAOYOACHbBwEAyQ0AIf8HAgDBDQAhgAgCAMENACECAAAA4AMAIEUAAOwDACAGvwYBAMkNACHTBgEAyQ0AIZ4HIADmDgAh2wcBAMkNACH_BwIAwQ0AIYAIAgDBDQAhAgAAAOMDACBFAADuAwAgAwAAAOADACBKAADoAwAgSwAA7AMAIAEAAADgAwAgAQAAAOMDACAFBgAAqBQAIFAAAKsUACBRAACqFAAgfAAAqRQAIH0AAKwUACAJvAYAAKcMADC9BgAA9AMAEL4GAACnDAAwvwYBAIkLACHTBgEAiQsAIZ4HIAC6CwAh2wcBAIkLACH_BwIA-QoAIYAIAgD5CgAhAwAAAOMDACABAADzAwAwTwAA9AMAIAMAAADjAwAgAQAA5AMAMAIAAOADACABAAAADwAgAQAAAA8AIAMAAAANACABAAAOADACAAAPACADAAAADQAgAQAADgAwAgAADwAgAwAAAA0AIAEAAA4AMAIAAA8AIAsHAACiFAAgCAAAoxQAIAsAAKUUACAhAACnFAAgJgAApBQAICcAAKYUACC_BgEAAAAB0wYBAAAAAe8GAQAAAAH9BwEAAAAB_gdAAAAAAQFFAAD8AwAgBb8GAQAAAAHTBgEAAAAB7wYBAAAAAf0HAQAAAAH-B0AAAAABAUUAAP4DADALBwAA8hMAIAgAAPMTACALAAD1EwAgIQAA9xMAICYAAPQTACAnAAD2EwAgvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_QcBAMkNACH-B0AAwg0AIQIAAAAPACBFAACABAAgBb8GAQDJDQAh0wYBAMkNACHvBgEAyQ0AIf0HAQDJDQAh_gdAAMINACECAAAADQAgRQAAggQAIAMAAAAPACBKAAD8AwAgSwAAgAQAIAEAAAAPACABAAAADQAgBAYAAO8TACBQAADxEwAgUQAA8BMAIP4HAAC7DQAgCLwGAACmDAAwvQYAAIgEABC-BgAApgwAML8GAQCJCwAh0wYBAIkLACHvBgEAiQsAIf0HAQCJCwAh_gdAAPoKACEDAAAADQAgAQAAhwQAME8AAIgEACADAAAADQAgAQAADgAwAgAADwAgAQAAAAsAIAEAAAALACADAAAACQAgAQAACgAwAgAACwAgAwAAAAkAIAEAAAoAMAIAAAsAIAMAAAAJACABAAAKADACAAALACAEBQAA7RMAIB0AAO4TACDpBgEAAAAB6gYBAAAAAQFFAACQBAAgAukGAQAAAAHqBgEAAAABAUUAAJIEADAEBQAA6xMAIB0AAOwTACDpBgEAyQ0AIeoGAQDJDQAhAgAAAAsAIEUAAJQEACAC6QYBAMkNACHqBgEAyQ0AIQIAAAAJACBFAACWBAAgAwAAAAsAIEoAAJAEACBLAACUBAAgAQAAAAsAIAEAAAAJACADBgAA6BMAIFAAAOoTACBRAADpEwAgBbwGAAClDAAwvQYAAJwEABC-BgAApQwAMOkGAQCJCwAh6gYBAIkLACEDAAAACQAgAQAAmwQAME8AAJwEACADAAAACQAgAQAACgAwAgAACwAgCAoAAJ0MACALAACjDAAgDQAApAwAIBMCAAAAAbwGAACiDAAwvQYAAKIEABC-BgAAogwAMNMGAQCxCwAhAQAAAJ8EACABAAAAnwQAIAgKAACdDAAgCwAAowwAIA0AAKQMACATAgCFCwAhvAYAAKIMADC9BgAAogQAEL4GAACiDAAw0wYBALELACEECgAAuBMAIAsAAOUTACANAADmEwAgzAgAAOcTACADAAAAogQAIAEAAKMEADACAACfBAAgAwAAAKIEACABAACjBAAwAgAAnwQAIAMAAACiBAAgAQAAowQAMAIAAJ8EACAFCgAA4hMAIAsAAOMTACANAADkEwAgEwIAAAAB0wYBAAAAAQFFAACnBAAgAhMCAAAAAdMGAQAAAAEBRQAAqQQAMAUKAADBEwAgCwAAwhMAIA0AAMMTACATAgDBDQAh0wYBAMkNACECAAAAnwQAIEUAAKsEACACEwIAwQ0AIdMGAQDJDQAhAgAAAKIEACBFAACtBAAgAwAAAJ8EACBKAACnBAAgSwAAqwQAIAEAAACfBAAgAQAAAKIEACAFBgAAvBMAIFAAAL8TACBRAAC-EwAgfAAAvRMAIH0AAMATACAFEwIA-QoAIbwGAAChDAAwvQYAALMEABC-BgAAoQwAMNMGAQCJCwAhAwAAAKIEACABAACyBAAwTwAAswQAIAMAAACiBAAgAQAAowQAMAIAAJ8EACATCwAAnwwAIAwAAJ0MACANAACeDAAgGQAA6wsAILwGAACaDAAwvQYAALkEABC-BgAAmgwAML8GAQAAAAHTBgEAsQsAIfgGAgCFCwAh4AcgAMILACH1BwAAmwz1ByL2ByAAwgsAIfcHAACcDPAHIvgHIADCCwAh-QcgAMILACH6ByAAwgsAIfsHIADCCwAh_AcAAKAMACABAAAAtgQAIAEAAAC2BAAgEgsAAJ8MACAMAACdDAAgDQAAngwAIBkAAOsLACC8BgAAmgwAML0GAAC5BAAQvgYAAJoMADC_BgEAsQsAIdMGAQCxCwAh-AYCAIULACHgByAAwgsAIfUHAACbDPUHIvYHIADCCwAh9wcAAJwM8Aci-AcgAMILACH5ByAAwgsAIfoHIADCCwAh-wcgAMILACEFCwAAuhMAIAwAALgTACANAAC5EwAgGQAAjxIAIMwIAAC7EwAgAwAAALkEACABAAC6BAAwAgAAtgQAIAMAAAC5BAAgAQAAugQAMAIAALYEACADAAAAuQQAIAEAALoEADACAAC2BAAgDwsAALYTACAMAAC0EwAgDQAAtRMAIBkAALcTACC_BgEAAAAB0wYBAAAAAfgGAgAAAAHgByAAAAAB9QcAAAD1BwL2ByAAAAAB9wcAAADwBwL4ByAAAAAB-QcgAAAAAfoHIAAAAAH7ByAAAAABAUUAAL4EACALvwYBAAAAAdMGAQAAAAH4BgIAAAAB4AcgAAAAAfUHAAAA9QcC9gcgAAAAAfcHAAAA8AcC-AcgAAAAAfkHIAAAAAH6ByAAAAAB-wcgAAAAAQFFAADABAAwDwsAAIgTACAMAACGEwAgDQAAhxMAIBkAAIkTACC_BgEAyQ0AIdMGAQDJDQAh-AYCAMENACHgByAA5g4AIfUHAACFE_UHIvYHIADmDgAh9wcAALYQ8Aci-AcgAOYOACH5ByAA5g4AIfoHIADmDgAh-wcgAOYOACECAAAAtgQAIEUAAMIEACALvwYBAMkNACHTBgEAyQ0AIfgGAgDBDQAh4AcgAOYOACH1BwAAhRP1ByL2ByAA5g4AIfcHAAC2EPAHIvgHIADmDgAh-QcgAOYOACH6ByAA5g4AIfsHIADmDgAhAgAAALkEACBFAADEBAAgAwAAALYEACBKAAC-BAAgSwAAwgQAIAEAAAC2BAAgAQAAALkEACAFBgAAgBMAIFAAAIMTACBRAACCEwAgfAAAgRMAIH0AAIQTACAOvAYAAJYMADC9BgAAygQAEL4GAACWDAAwvwYBAIkLACHTBgEAiQsAIfgGAgD5CgAh4AcgALoLACH1BwAAlwz1ByL2ByAAugsAIfcHAACPDPAHIvgHIAC6CwAh-QcgALoLACH6ByAAugsAIfsHIAC6CwAhAwAAALkEACABAADJBAAwTwAAygQAIAMAAAC5BAAgAQAAugQAMAIAALYEACABAAAAHgAgAQAAAB4AIAMAAAAcACABAAAdADACAAAeACADAAAAHAAgAQAAHQAwAgAAHgAgAwAAABwAIAEAAB0AMAIAAB4AIAQKAAD-EgAgDAAA_xIAINEGAQAAAAHSBgIAAAABAUUAANIEACAC0QYBAAAAAdIGAgAAAAEBRQAA1AQAMAQKAAD8EgAgDAAA_RIAINEGAQDJDQAh0gYCAMENACECAAAAHgAgRQAA1gQAIALRBgEAyQ0AIdIGAgDBDQAhAgAAABwAIEUAANgEACADAAAAHgAgSgAA0gQAIEsAANYEACABAAAAHgAgAQAAABwAIAUGAAD3EgAgUAAA-hIAIFEAAPkSACB8AAD4EgAgfQAA-xIAIAW8BgAAlQwAML0GAADeBAAQvgYAAJUMADDRBgEAiQsAIdIGAgD5CgAhAwAAABwAIAEAAN0EADBPAADeBAAgAwAAABwAIAEAAB0AMAIAAB4AIAEAAAAaACABAAAAGgAgAwAAABgAIAEAABkAMAIAABoAIAMAAAAYACABAAAZADACAAAaACADAAAAGAAgAQAAGQAwAgAAGgAgGQUAAJwRACAIAACYEQAgCgAAlREAIAwAAJ0RACANAACeEQAgEgAA9hIAIBoAAJYRACAbAACXEQAgHAAAmREAIB0AAJoRACAkAACbEQAgvwYBAAAAAdEGAQAAAAHvBgEAAAAB-QYBAAAAAYAHAQAAAAGOB0AAAAABjwcBAAAAAZAHQAAAAAGRB0AAAAAByQcBAAAAAe4HAQAAAAHwBwAAAPAHAvIHAAAA8gcD8wcCAAAAAQFFAADmBAAgDr8GAQAAAAHRBgEAAAAB7wYBAAAAAfkGAQAAAAGABwEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAckHAQAAAAHuBwEAAAAB8AcAAADwBwLyBwAAAPIHA_MHAgAAAAEBRQAA6AQAMBkFAAC_EAAgCAAAuxAAIAoAALgQACAMAADAEAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIBwAALwQACAdAAC9EAAgJAAAvhAAIL8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIQIAAAAaACBFAADqBAAgDr8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIQIAAAAYACBFAADsBAAgAwAAABoAIEoAAOYEACBLAADqBAAgAQAAABoAIAEAAAAYACAMBgAA8BIAIFAAAPMSACBRAADyEgAgfAAA8RIAIH0AAPQSACDvBgAAuw0AIIAHAAC7DQAgjgcAALsNACCPBwAAuw0AIMkHAAC7DQAg8gcAALsNACDzBwAAuw0AIBG8BgAAjgwAML0GAADyBAAQvgYAAI4MADC_BgEAiQsAIdEGAQCJCwAh7wYBAJALACH5BgEAiQsAIYAHAQCQCwAhjgdAAPoKACGPBwEAkAsAIZAHQAClCwAhkQdAAKULACHJBwEAkAsAIe4HAQCJCwAh8AcAAI8M8Aci8gcAAJAM8gcj8wcCAPsKACEDAAAAGAAgAQAA8QQAME8AAPIEACADAAAAGAAgAQAAGQAwAgAAGgAgAQAAAJMBACABAAAAkwEAIAMAAACRAQAgAQAAkgEAMAIAAJMBACADAAAAkQEAIAEAAJIBADACAACTAQAgAwAAAJEBACABAACSAQAwAgAAkwEAIBMLAADvEgAgDgAA9xAAIBMCAAAAASMAAPgQACC_BgEAAAABywYBAAAAAdgGAQAAAAHlBgAAAOwHAowHQAAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAB6gcgAAAAAewHAQAAAAHtB0AAAAABAUUAAPoEACAQEwIAAAABvwYBAAAAAcsGAQAAAAHYBgEAAAAB5QYAAADsBwKMB0AAAAABkAdAAAAAAagHAQAAAAGtBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAeoHIAAAAAHsBwEAAAAB7QdAAAAAAQFFAAD8BAAwEwsAAO4SACAOAAD0EAAgEwIAwQ0AISMAAPUQACC_BgEAyQ0AIcsGAQDJDQAh2AYBAN0NACHlBgAA8hDsByKMB0AAwg0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAh6gcgAPEQACHsBwEA3Q0AIe0HQADCDQAhAgAAAJMBACBFAAD-BAAgEBMCAMENACG_BgEAyQ0AIcsGAQDJDQAh2AYBAN0NACHlBgAA8hDsByKMB0AAwg0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAh6gcgAPEQACHsBwEA3Q0AIe0HQADCDQAhAgAAAJEBACBFAACABQAgAwAAAJMBACBKAAD6BAAgSwAA_gQAIAEAAACTAQAgAQAAAJEBACAKBgAA6RIAIFAAAOwSACBRAADrEgAgfAAA6hIAIH0AAO0SACDYBgAAuw0AIIwHAAC7DQAg6gcAALsNACDsBwAAuw0AIO0HAAC7DQAgExMCAPkKACG8BgAAigwAML0GAACGBQAQvgYAAIoMADC_BgEAiQsAIcsGAQCJCwAh2AYBAJALACHlBgAAiwzsByKMB0AA-goAIZAHQAClCwAhqAcBAIkLACGtBwEAiQsAIbIHAQCJCwAhswcBAIkLACG0BwIA-QoAIbUHAQCJCwAh6gcgAO8LACHsBwEAkAsAIe0HQAD6CgAhAwAAAJEBACABAACFBQAwTwAAhgUAIAMAAACRAQAgAQAAkgEAMAIAAJMBACABAAAAmAEAIAEAAACYAQAgAwAAAJYBACABAACXAQAwAgAAmAEAIAMAAACWAQAgAQAAlwEAMAIAAJgBACADAAAAlgEAIAEAAJcBADACAACYAQAgBAUAAOYQACALAADoEgAgywYBAAAAAekGAQAAAAEBRQAAjgUAIALLBgEAAAAB6QYBAAAAAQFFAACQBQAwBAUAAOQQACALAADnEgAgywYBAMkNACHpBgEAyQ0AIQIAAACYAQAgRQAAkgUAIALLBgEAyQ0AIekGAQDJDQAhAgAAAJYBACBFAACUBQAgAwAAAJgBACBKAACOBQAgSwAAkgUAIAEAAACYAQAgAQAAAJYBACADBgAA5BIAIFAAAOYSACBRAADlEgAgBbwGAACJDAAwvQYAAJoFABC-BgAAiQwAMMsGAQCJCwAh6QYBAIkLACEDAAAAlgEAIAEAAJkFADBPAACaBQAgAwAAAJYBACABAACXAQAwAgAAmAEAIAEAAACPAQAgAQAAAI8BACADAAAAjQEAIAEAAI4BADACAACPAQAgAwAAAI0BACABAACOAQAwAgAAjwEAIAMAAACNAQAgAQAAjgEAMAIAAI8BACAECwAA4xIAIB0AAIYRACDLBgEAAAAB6gYBAAAAAQFFAACiBQAgAssGAQAAAAHqBgEAAAABAUUAAKQFADAECwAA4hIAIB0AAIQRACDLBgEAyQ0AIeoGAQDJDQAhAgAAAI8BACBFAACmBQAgAssGAQDJDQAh6gYBAMkNACECAAAAjQEAIEUAAKgFACADAAAAjwEAIEoAAKIFACBLAACmBQAgAQAAAI8BACABAAAAjQEAIAMGAADfEgAgUAAA4RIAIFEAAOASACAFvAYAAIgMADC9BgAArgUAEL4GAACIDAAwywYBAIkLACHqBgEAiQsAIQMAAACNAQAgAQAArQUAME8AAK4FACADAAAAjQEAIAEAAI4BADACAACPAQAgAQAAACMAIAEAAAAjACADAAAAIQAgAQAAIgAwAgAAIwAgAwAAACEAIAEAACIAMAIAACMAIAMAAAAhACABAAAiADACAAAjACAECwAA3hIAIAwAANgQACDLBgEAAAAB0gYCAAAAAQFFAAC2BQAgAssGAQAAAAHSBgIAAAABAUUAALgFADAECwAA3RIAIAwAANYQACDLBgEAyQ0AIdIGAgDBDQAhAgAAACMAIEUAALoFACACywYBAMkNACHSBgIAwQ0AIQIAAAAhACBFAAC8BQAgAwAAACMAIEoAALYFACBLAAC6BQAgAQAAACMAIAEAAAAhACAFBgAA2BIAIFAAANsSACBRAADaEgAgfAAA2RIAIH0AANwSACAFvAYAAIcMADC9BgAAwgUAEL4GAACHDAAwywYBAIkLACHSBgIA-QoAIQMAAAAhACABAADBBQAwTwAAwgUAIAMAAAAhACABAAAiADACAAAjACAQCgAAgAzkByILAACGDAAgHQAAhAwAIB4AAIUMACC8BgAA_wsAML0GAADIBQAQvgYAAP8LADC_BgEAAAAB5QYAAIMM6gci-QYBALELACGQB0AAqQsAIZEHQACpCwAh5AcCAIULACHmBwAAgQzmByLnBwEAtwsAIegHBACCDAAhAQAAAMUFACABAAAAxQUAIBAKAACADOQHIgsAAIYMACAdAACEDAAgHgAAhQwAILwGAAD_CwAwvQYAAMgFABC-BgAA_wsAML8GAQCxCwAh5QYAAIMM6gci-QYBALELACGQB0AAqQsAIZEHQACpCwAh5AcCAIULACHmBwAAgQzmByLnBwEAtwsAIegHBACCDAAhBQsAANYSACAdAADUEgAgHgAA1RIAIOcHAAC7DQAgzAgAANcSACADAAAAyAUAIAEAAMkFADACAADFBQAgAwAAAMgFACABAADJBQAwAgAAxQUAIAMAAADIBQAgAQAAyQUAMAIAAMUFACANCgAAAOQHAgsAANMSACAdAADREgAgHgAA0hIAIL8GAQAAAAHlBgAAAOoHAvkGAQAAAAGQB0AAAAABkQdAAAAAAeQHAgAAAAHmBwAAAOYHAucHAQAAAAHoBwQAAAABAUUAAM0FACAKCgAAAOQHAr8GAQAAAAHlBgAAAOoHAvkGAQAAAAGQB0AAAAABkQdAAAAAAeQHAgAAAAHmBwAAAOYHAucHAQAAAAHoBwQAAAABAUUAAM8FADANCgAAqRLkByILAACvEgAgHQAArRIAIB4AAK4SACC_BgEAyQ0AIeUGAACsEuoHIvkGAQDJDQAhkAdAAJcOACGRB0AAlw4AIeQHAgDBDQAh5gcAAKoS5gci5wcBAN0NACHoBwQAqxIAIQIAAADFBQAgRQAA0QUAIAoKAACpEuQHIr8GAQDJDQAh5QYAAKwS6gci-QYBAMkNACGQB0AAlw4AIZEHQACXDgAh5AcCAMENACHmBwAAqhLmByLnBwEA3Q0AIegHBACrEgAhAgAAAMgFACBFAADTBQAgAwAAAMUFACBKAADNBQAgSwAA0QUAIAEAAADFBQAgAQAAAMgFACAGBgAApBIAIFAAAKcSACBRAACmEgAgfAAApRIAIH0AAKgSACDnBwAAuw0AIA0KAADzC-QHIrwGAADyCwAwvQYAANkFABC-BgAA8gsAML8GAQCJCwAh5QYAAPYL6gci-QYBAIkLACGQB0AApQsAIZEHQAClCwAh5AcCAPkKACHmBwAA9AvmByLnBwEAkAsAIegHBAD1CwAhAwAAAMgFACABAADYBQAwTwAA2QUAIAMAAADIBQAgAQAAyQUAMAIAAMUFACABAAAAaQAgAQAAAGkAIAMAAABnACABAABoADACAABpACADAAAAZwAgAQAAaAAwAgAAaQAgAwAAAGcAIAEAAGgAMAIAAGkAIAUcAACiEgAgHQAAoxIAIOoGAQAAAAHhBwEAAAAB4gcgAAAAAQFFAADhBQAgA-oGAQAAAAHhBwEAAAAB4gcgAAAAAQFFAADjBQAwBRwAAKASACAdAAChEgAg6gYBAMkNACHhBwEAyQ0AIeIHIADxEAAhAgAAAGkAIEUAAOUFACAD6gYBAMkNACHhBwEAyQ0AIeIHIADxEAAhAgAAAGcAIEUAAOcFACADAAAAaQAgSgAA4QUAIEsAAOUFACABAAAAaQAgAQAAAGcAIAQGAACdEgAgUAAAnxIAIFEAAJ4SACDiBwAAuw0AIAa8BgAA7gsAML0GAADtBQAQvgYAAO4LADDqBgEAiQsAIeEHAQCJCwAh4gcgAO8LACEDAAAAZwAgAQAA7AUAME8AAO0FACADAAAAZwAgAQAAaAAwAgAAaQAgAQAAAG0AIAEAAABtACADAAAAawAgAQAAbAAwAgAAbQAgAwAAAGsAIAEAAGwAMAIAAG0AIAMAAABrACABAABsADACAABtACAFBAEAAAABHAAAmxIAIB4AAJwSACDtBgEAAAAB4QcBAAAAAQFFAAD1BQAgAwQBAAAAAe0GAQAAAAHhBwEAAAABAUUAAPcFADAFBAEA3Q0AIRwAAJkSACAeAACaEgAg7QYBAMkNACHhBwEAyQ0AIQIAAABtACBFAAD5BQAgAwQBAN0NACHtBgEAyQ0AIeEHAQDJDQAhAgAAAGsAIEUAAPsFACADAAAAbQAgSgAA9QUAIEsAAPkFACABAAAAbQAgAQAAAGsAIAQEAAC7DQAgBgAAlhIAIFAAAJgSACBRAACXEgAgBgQBAJALACG8BgAA7QsAML0GAACBBgAQvgYAAO0LADDtBgEAiQsAIeEHAQCJCwAhAwAAAGsAIAEAAIAGADBPAACBBgAgAwAAAGsAIAEAAGwAMAIAAG0AIAEAAABlACABAAAAZQAgAwAAAGMAIAEAAGQAMAIAAGUAIAMAAABjACABAABkADACAABlACADAAAAYwAgAQAAZAAwAgAAZQAgBAsAAJUSACAcAACUEQAgywYBAAAAAeEHAQAAAAEBRQAAiQYAIALLBgEAAAAB4QcBAAAAAQFFAACLBgAwBAsAAJQSACAcAACSEQAgywYBAMkNACHhBwEAyQ0AIQIAAABlACBFAACNBgAgAssGAQDJDQAh4QcBAMkNACECAAAAYwAgRQAAjwYAIAMAAABlACBKAACJBgAgSwAAjQYAIAEAAABlACABAAAAYwAgAwYAAJESACBQAACTEgAgUQAAkhIAIAW8BgAA7AsAML0GAACVBgAQvgYAAOwLADDLBgEAiQsAIeEHAQCJCwAhAwAAAGMAIAEAAJQGADBPAACVBgAgAwAAAGMAIAEAAGQAMAIAAGUAIA4RAADpCwAgEgAA6gsAIBYAAOsLACC8BgAA5wsAML0GAACbBgAQvgYAAOcLADC_BgEAAAAB0wYBAAAAAf8GAQC3CwAh2wcBAAAAAd0HAADoC90HIt4HIADCCwAh3wcgAMILACHgByAAwgsAIQEAAACYBgAgAQAAAJgGACAOEQAA6QsAIBIAAOoLACAWAADrCwAgvAYAAOcLADC9BgAAmwYAEL4GAADnCwAwvwYBALELACHTBgEAsQsAIf8GAQC3CwAh2wcBALELACHdBwAA6AvdByLeByAAwgsAId8HIADCCwAh4AcgAMILACEFEQAAjRIAIBIAAI4SACAWAACPEgAg_wYAALsNACDMCAAAkBIAIAMAAACbBgAgAQAAnAYAMAIAAJgGACADAAAAmwYAIAEAAJwGADACAACYBgAgAwAAAJsGACABAACcBgAwAgAAmAYAIAsRAACKEgAgEgAAixIAIBYAAIwSACC_BgEAAAAB0wYBAAAAAf8GAQAAAAHbBwEAAAAB3QcAAADdBwLeByAAAAAB3wcgAAAAAeAHIAAAAAEBRQAAoAYAIAi_BgEAAAAB0wYBAAAAAf8GAQAAAAHbBwEAAAAB3QcAAADdBwLeByAAAAAB3wcgAAAAAeAHIAAAAAEBRQAAogYAMAsRAADmEQAgEgAA5xEAIBYAAOgRACC_BgEAyQ0AIdMGAQDJDQAh_wYBAN0NACHbBwEAyQ0AId0HAADlEd0HIt4HIADmDgAh3wcgAOYOACHgByAA5g4AIQIAAACYBgAgRQAApAYAIAi_BgEAyQ0AIdMGAQDJDQAh_wYBAN0NACHbBwEAyQ0AId0HAADlEd0HIt4HIADmDgAh3wcgAOYOACHgByAA5g4AIQIAAACbBgAgRQAApgYAIAMAAACYBgAgSgAAoAYAIEsAAKQGACABAAAAmAYAIAEAAACbBgAgBAYAAOIRACBQAADkEQAgUQAA4xEAIP8GAAC7DQAgC7wGAADjCwAwvQYAAKwGABC-BgAA4wsAML8GAQCJCwAh0wYBAIkLACH_BgEAkAsAIdsHAQCJCwAh3QcAAOQL3Qci3gcgALoLACHfByAAugsAIeAHIAC6CwAhAwAAAJsGACABAACrBgAwTwAArAYAIAMAAACbBgAgAQAAnAYAMAIAAJgGACABAAAAOgAgAQAAADoAIAMAAAA4ACABAAA5ADACAAA6ACADAAAAOAAgAQAAOQAwAgAAOgAgAwAAADgAIAEAADkAMAIAADoAIAQXAADgEQAgGAAA4REAINkHAQAAAAHaBwEAAAABAUUAALQGACAC2QcBAAAAAdoHAQAAAAEBRQAAtgYAMAQXAADeEQAgGAAA3xEAINkHAQDJDQAh2gcBAMkNACECAAAAOgAgRQAAuAYAIALZBwEAyQ0AIdoHAQDJDQAhAgAAADgAIEUAALoGACADAAAAOgAgSgAAtAYAIEsAALgGACABAAAAOgAgAQAAADgAIAMGAADbEQAgUAAA3REAIFEAANwRACAFvAYAAOILADC9BgAAwAYAEL4GAADiCwAw2QcBAIkLACHaBwEAiQsAIQMAAAA4ACABAAC_BgAwTwAAwAYAIAMAAAA4ACABAAA5ADACAAA6ACABAAAAPgAgAQAAAD4AIAMAAAA8ACABAAA9ADACAAA-ACADAAAAPAAgAQAAPQAwAgAAPgAgAwAAADwAIAEAAD0AMAIAAD4AIA0KAADYEQAgDgAA2REAIBIAANoRACATAgAAAAG_BgEAAAAB0QYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAEBRQAAyAYAIAoTAgAAAAG_BgEAAAAB0QYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAEBRQAAygYAMA0KAADJEQAgDgAAyhEAIBIAAMsRACATAgDBDQAhvwYBAMkNACHRBgEAyQ0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhtQcBAMkNACHQB4AAAAAB2AeAAAAAAQIAAAA-ACBFAADMBgAgChMCAMENACG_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_AYAEL4GAADcCwAwyQcBAIkLACHNBwEAiQsAIQMAAABKACABAAD7BgAwTwAA_AYAIAMAAABKACABAABLADACAABMACABAAAAUAAgAQAAAFAAIAMAAABOACABAABPADACAABQACADAAAATgAgAQAATwAwAgAAUAAgAwAAAE4AIAEAAE8AMAIAAFAAIA0OAACdEAAgEgAAnBAAICQCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAByQcBAAAAAcwHAAAAzAcCAUUAAIQHACALJAIAAAABvwYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAHJBwEAAAABzAcAAADMBwIBRQAAhgcAMA0OAACbEAAgEgAAmhAAICQCAMENACG_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGtBwEA3Q0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAhyQcBAMkNACHMBwAAmRDMByICAAAAUAAgRQAAiAcAIAskAgDBDQAhvwYBAMkNACGQB0AAlw4AIagHAQDJDQAhrQcBAN0NACGyBwEAyQ0AIbMHAQDJDQAhtAcCAMENACG1BwEAyQ0AIckHAQDJDQAhzAcAAJkQzAciAgAAAE4AIEUAAIoHACADAAAAUAAgSgAAhAcAIEsAAIgHACABAAAAUAAgAQAAAE4AIAYGAACUEAAgUAAAlxAAIFEAAJYQACB8AACVEAAgfQAAmBAAIK0HAAC7DQAgDiQCAPkKACG8BgAA2AsAML0GAACQBwAQvgYAANgLADC_BgEAiQsAIZAHQAClCwAhqAcBAIkLACGtBwEAkAsAIbIHAQCJCwAhswcBAIkLACG0BwIA-QoAIbUHAQCJCwAhyQcBAIkLACHMBwAA2QvMByIDAAAATgAgAQAAjwcAME8AAJAHACADAAAATgAgAQAATwAwAgAAUAAgEBIAANcLACATAQAAAAG8BgAA1gsAML0GAABHABC-BgAA1gsAML8GAQAAAAH4BgEAsQsAIfoGQACpCwAhuQcBALELACHEBwIAhQsAIcUHAQCxCwAhxgcBALcLACHHB0AAhgsAIcgHAQC3CwAhyQcBAAAAAcoHAADVCwAgAQAAAJMHACABAAAAkwcAIAYSAACSEAAgxgcAALsNACDHBwAAuw0AIMgHAAC7DQAgyQcAALsNACDMCAAAkxAAIAMAAABHACABAACWBwAwAgAAkwcAIAMAAABHACABAACWBwAwAgAAkwcAIAMAAABHACABAACWBwAwAgAAkwcAIAwSAACREAAgEwEAAAABvwYBAAAAAfgGAQAAAAH6BkAAAAABuQcBAAAAAcQHAgAAAAHFBwEAAAABxgcBAAAAAccHQAAAAAHIBwEAAAAByQcBAAAAAQFFAACaBwAgCxMBAAAAAb8GAQAAAAH4BgEAAAAB-gZAAAAAAbkHAQAAAAHEBwIAAAABxQcBAAAAAcYHAQAAAAHHB0AAAAAByAcBAAAAAckHAQAAAAEBRQAAnAcAMAwSAACQEAAgEwEAyQ0AIb8GAQDJDQAh-AYBAMkNACH6BkAAlw4AIbkHAQDJDQAhxAcCAMENACHFBwEAyQ0AIcYHAQDdDQAhxwdAAMINACHIBwEA3Q0AIckHAQDdDQAhAgAAAJMHACBFAACeBwAgCxMBAMkNACG_BgEAyQ0AIfgGAQDJDQAh-gZAAJcOACG5BwEAyQ0AIcQHAgDBDQAhxQcBAMkNACHGBwEA3Q0AIccHQADCDQAhyAcBAN0NACHJBwEA3Q0AIQIAAABHACBFAACgBwAgAwAAAJMHACBKAACaBwAgSwAAngcAIAEAAACTBwAgAQAAAEcAIAkGAACLEAAgUAAAjhAAIFEAAI0QACB8AACMEAAgfQAAjxAAIMYHAAC7DQAgxwcAALsNACDIBwAAuw0AIMkHAAC7DQAgDhMBAIkLACG8BgAA1AsAML0GAACmBwAQvgYAANQLADC_BgEAiQsAIfgGAQCJCwAh-gZAAKULACG5BwEAiQsAIcQHAgD5CgAhxQcBAIkLACHGBwEAkAsAIccHQAD6CgAhyAcBAJALACHJBwEAkAsAIQMAAABHACABAAClBwAwTwAApgcAIAMAAABHACABAACWBwAwAgAAkwcAIAW8BgAA0wsAML0GAACsBwAQvgYAANMLADDuBgEAAAABwwcCAIULACEBAAAAqQcAIAEAAACpBwAgBbwGAADTCwAwvQYAAKwHABC-BgAA0wsAMO4GAQCxCwAhwwcCAIULACEBzAgAAIoQACADAAAArAcAIAEAAK0HADACAACpBwAgAwAAAKwHACABAACtBwAwAgAAqQcAIAMAAACsBwAgAQAArQcAMAIAAKkHACAC7gYBAAAAAcMHAgAAAAEBRQAAsQcAIALuBgEAAAABwwcCAAAAAQFFAACzBwAwAu4GAQDJDQAhwwcCAMENACECAAAAqQcAIEUAALUHACAC7gYBAMkNACHDBwIAwQ0AIQIAAACsBwAgRQAAtwcAIAMAAACpBwAgSgAAsQcAIEsAALUHACABAAAAqQcAIAEAAACsBwAgBQYAAIUQACBQAACIEAAgUQAAhxAAIHwAAIYQACB9AACJEAAgBbwGAADSCwAwvQYAAL0HABC-BgAA0gsAMO4GAQCJCwAhwwcCAPkKACEDAAAArAcAIAEAALwHADBPAAC9BwAgAwAAAKwHACABAACtBwAwAgAAqQcAIAq8BgAA0AsAML0GAADDBwAQvgYAANALADC_BgIAAAABvAcBALELACG9BwEAsQsAIb8HAADRC78HIsAHIADCCwAhwQcCAIULACHCB0AAhgsAIQEAAADABwAgAQAAAMAHACAKvAYAANALADC9BgAAwwcAEL4GAADQCwAwvwYCAIULACG8BwEAsQsAIb0HAQCxCwAhvwcAANELvwciwAcgAMILACHBBwIAhQsAIcIHQACGCwAhAsIHAAC7DQAgzAgAAIQQACADAAAAwwcAIAEAAMQHADACAADABwAgAwAAAMMHACABAADEBwAwAgAAwAcAIAMAAADDBwAgAQAAxAcAMAIAAMAHACAHvwYCAAAAAbwHAQAAAAG9BwEAAAABvwcAAAC_BwLAByAAAAABwQcCAAAAAcIHQAAAAAEBRQAAyAcAIAe_BgIAAAABvAcBAAAAAb0HAQAAAAG_BwAAAL8HAsAHIAAAAAHBBwIAAAABwgdAAAAAAQFFAADKBwAwB78GAgDBDQAhvAcBAMkNACG9BwEAyQ0AIb8HAACDEL8HIsAHIADmDgAhwQcCAMENACHCB0AAwg0AIQIAAADABwAgRQAAzAcAIAe_BgIAwQ0AIbwHAQDJDQAhvQcBAMkNACG_BwAAgxC_ByLAByAA5g4AIcEHAgDBDQAhwgdAAMINACECAAAAwwcAIEUAAM4HACADAAAAwAcAIEoAAMgHACBLAADMBwAgAQAAAMAHACABAAAAwwcAIAYGAAD-DwAgUAAAgRAAIFEAAIAQACB8AAD_DwAgfQAAghAAIMIHAAC7DQAgCrwGAADMCwAwvQYAANQHABC-BgAAzAsAML8GAgD5CgAhvAcBAIkLACG9BwEAiQsAIb8HAADNC78HIsAHIAC6CwAhwQcCAPkKACHCB0AA-goAIQMAAADDBwAgAQAA0wcAME8AANQHACADAAAAwwcAIAEAAMQHADACAADABwAgAQAAAOwBACABAAAA7AEAIAMAAADqAQAgAQAA6wEAMAIAAOwBACADAAAA6gEAIAEAAOsBADACAADsAQAgAwAAAOoBACABAADrAQAwAgAA7AEAIA8TAQAAAAEVAAD9DwAgGwAA_A8AICIBAAAAATsAAPsPACC_BgEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABtgdAAAAAAbcHAQAAAAG4B0AAAAABuQcBAAAAAboHQAAAAAG7BwEAAAABAUUAANwHACAMEwEAAAABIgEAAAABvwYBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAbYHQAAAAAG3BwEAAAABuAdAAAAAAbkHAQAAAAG6B0AAAAABuwcBAAAAAQFFAADeBwAwDxMBAN0NACEVAADuDwAgGwAA7Q8AICIBAN0NACE7AADsDwAgvwYBAMkNACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACG2B0AAlw4AIbcHAQDJDQAhuAdAAMINACG5BwEAyQ0AIboHQADCDQAhuwcBAMkNACECAAAA7AEAIEUAAOAHACAMEwEA3Q0AISIBAN0NACG_BgEAyQ0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIbYHQACXDgAhtwcBAMkNACG4B0AAwg0AIbkHAQDJDQAhugdAAMINACG7BwEAyQ0AIQIAAADqAQAgRQAA4gcAIAMAAADsAQAgSgAA3AcAIEsAAOAHACABAAAA7AEAIAEAAADqAQAgCQYAAOkPACATAAC7DQAgIgAAuw0AIFAAAOsPACBRAADqDwAgjgcAALsNACCPBwAAuw0AILgHAAC7DQAgugcAALsNACAPEwEAkAsAISIBAJALACG8BgAAywsAML0GAADoBwAQvgYAAMsLADC_BgEAiQsAIY4HQAD6CgAhjwcBAJALACGQB0AApQsAIbYHQAClCwAhtwcBAIkLACG4B0AA-goAIbkHAQCJCwAhugdAAPoKACG7BwEAiQsAIQMAAADqAQAgAQAA5wcAME8AAOgHACADAAAA6gEAIAEAAOsBADACAADsAQAgAQAAAPEBACABAAAA8QEAIAMAAADvAQAgAQAA8AEAMAIAAPEBACADAAAA7wEAIAEAAPABADACAADxAQAgAwAAAO8BACABAADwAQAwAgAA8QEAIAwOAADoDwAgJAIAAAABPAAA5w8AIL8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGxBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAQFFAADwBwAgCiQCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGxBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAQFFAADyBwAwDA4AAOYPACAkAgDBDQAhPAAA5Q8AIL8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsQcBAMkNACGyBwEAyQ0AIbMHAQDJDQAhtAcCAMENACG1BwEAyQ0AIQIAAADxAQAgRQAA9AcAIAokAgDBDQAhvwYBAMkNACGQB0AAlw4AIagHAQDJDQAhrQcBAMkNACGxBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAhAgAAAO8BACBFAAD2BwAgAwAAAPEBACBKAADwBwAgSwAA9AcAIAEAAADxAQAgAQAAAO8BACAFBgAA4A8AIFAAAOMPACBRAADiDwAgfAAA4Q8AIH0AAOQPACANJAIA-QoAIbwGAADKCwAwvQYAAPwHABC-BgAAygsAML8GAQCJCwAhkAdAAKULACGoBwEAiQsAIa0HAQCJCwAhsQcBAIkLACGyBwEAiQsAIbMHAQCJCwAhtAcCAPkKACG1BwEAiQsAIQMAAADvAQAgAQAA-wcAME8AAPwHACADAAAA7wEAIAEAAPABADACAADxAQAgDCgAAMkLACC8BgAAxwsAML0GAACCCAAQvgYAAMcLADD4BgIAhQsAIfkGAQCxCwAhgwcBAAAAAYUHAADICwAgjQdAAIYLACGuBwEAsQsAIa8HAADICwAgsAdAAIYLACEBAAAA_wcAIAEAAAD_BwAgDCgAAMkLACC8BgAAxwsAML0GAACCCAAQvgYAAMcLADD4BgIAhQsAIfkGAQCxCwAhgwcBALELACGFBwAAyAsAII0HQACGCwAhrgcBALELACGvBwAAyAsAILAHQACGCwAhBigAAN4PACCFBwAAuw0AII0HAAC7DQAgrwcAALsNACCwBwAAuw0AIMwIAADfDwAgAwAAAIIIACABAACDCAAwAgAA_wcAIAMAAACCCAAgAQAAgwgAMAIAAP8HACADAAAAgggAIAEAAIMIADACAAD_BwAgCSgAAN0PACD4BgIAAAAB-QYBAAAAAYMHAQAAAAGFB4AAAAABjQdAAAAAAa4HAQAAAAGvB4AAAAABsAdAAAAAAQFFAACHCAAgCPgGAgAAAAH5BgEAAAABgwcBAAAAAYUHgAAAAAGNB0AAAAABrgcBAAAAAa8HgAAAAAGwB0AAAAABAUUAAIkIADAJKAAA0w8AIPgGAgDBDQAh-QYBAMkNACGDBwEAyQ0AIYUHgAAAAAGNB0AAwg0AIa4HAQDJDQAhrweAAAAAAbAHQADCDQAhAgAAAP8HACBFAACLCAAgCPgGAgDBDQAh-QYBAMkNACGDBwEAyQ0AIYUHgAAAAAGNB0AAwg0AIa4HAQDJDQAhrweAAAAAAbAHQADCDQAhAgAAAIIIACBFAACNCAAgAwAAAP8HACBKAACHCAAgSwAAiwgAIAEAAAD_BwAgAQAAAIIIACAJBgAAzg8AIFAAANEPACBRAADQDwAgfAAAzw8AIH0AANIPACCFBwAAuw0AII0HAAC7DQAgrwcAALsNACCwBwAAuw0AIAu8BgAAxgsAML0GAACTCAAQvgYAAMYLADD4BgIA-QoAIfkGAQCJCwAhgwcBAIkLACGFBwAAjwsAII0HQAD6CgAhrgcBAIkLACGvBwAAjwsAILAHQAD6CgAhAwAAAIIIACABAACSCAAwTwAAkwgAIAMAAACCCAAgAQAAgwgAMAIAAP8HACABAAAA9wEAIAEAAAD3AQAgAwAAALIBACABAAD2AQAwAgAA9wEAIAMAAACyAQAgAQAA9gEAMAIAAPcBACADAAAAsgEAIAEAAPYBADACAAD3AQAgDQ4AAMkPACApAADKDwAgKwAAzA8AICwAAMsPACAtAADNDwAgvwYBAAAAAZAHQAAAAAGoBwEAAAABqQcBAAAAAaoHAQAAAAGrBwIAAAABrAcCAAAAAa0HAQAAAAEBRQAAmwgAIAi_BgEAAAABkAdAAAAAAagHAQAAAAGpBwEAAAABqgcBAAAAAasHAgAAAAGsBwIAAAABrQcBAAAAAQFFAACdCAAwDQ4AAJcPACApAACYDwAgKwAAmg8AICwAAJkPACAtAACbDwAgvwYBAMkNACGQB0AAlw4AIagHAQDJDQAhqQcBAMkNACGqBwEA3Q0AIasHAgDBDQAhrAcCAMENACGtBwEAyQ0AIQIAAAD3AQAgRQAAnwgAIAi_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIa0HAQDJDQAhAgAAALIBACBFAAChCAAgAwAAAPcBACBKAACbCAAgSwAAnwgAIAEAAAD3AQAgAQAAALIBACAGBgAAkg8AIFAAAJUPACBRAACUDwAgfAAAkw8AIH0AAJYPACCqBwAAuw0AIAu8BgAAxQsAML0GAACnCAAQvgYAAMULADC_BgEAiQsAIZAHQAClCwAhqAcBAIkLACGpBwEAiQsAIaoHAQCQCwAhqwcCAPkKACGsBwIA-QoAIa0HAQCJCwAhAwAAALIBACABAACmCAAwTwAApwgAIAMAAACyAQAgAQAA9gEAMAIAAPcBACABAAAAtgEAIAEAAAC2AQAgAwAAALQBACABAAC1AQAwAgAAtgEAIAMAAAC0AQAgAQAAtQEAMAIAALYBACADAAAAtAEAIAEAALUBADACAAC2AQAgBSgAAJEPACApAACQDwAgggcBAAAAAaYHAQAAAAGnByAAAAABAUUAAK8IACADggcBAAAAAaYHAQAAAAGnByAAAAABAUUAALEIADAFKAAAjw8AICkAAI4PACCCBwEAyQ0AIaYHAQDJDQAhpwcgAOYOACECAAAAtgEAIEUAALMIACADggcBAMkNACGmBwEAyQ0AIacHIADmDgAhAgAAALQBACBFAAC1CAAgAwAAALYBACBKAACvCAAgSwAAswgAIAEAAAC2AQAgAQAAALQBACADBgAAiw8AIFAAAI0PACBRAACMDwAgBrwGAADECwAwvQYAALsIABC-BgAAxAsAMIIHAQCJCwAhpgcBAIkLACGnByAAugsAIQMAAAC0AQAgAQAAuggAME8AALsIACADAAAAtAEAIAEAALUBADACAAC2AQAgAQAAAMcBACABAAAAxwEAIAMAAACwAQAgAQAAxgEAMAIAAMcBACADAAAAsAEAIAEAAMYBADACAADHAQAgAwAAALABACABAADGAQAwAgAAxwEAIA4dAACJDwAgLgAAig8AIOoGAQAAAAH4BgIAAAABgwcBAAAAAZ0HIAAAAAGeByAAAAABnwcBAAAAAaAHAQAAAAGhBwEAAAABogcBAAAAAaMHAQAAAAGkByAAAAABpQcBAAAAAQFFAADDCAAgDOoGAQAAAAH4BgIAAAABgwcBAAAAAZ0HIAAAAAGeByAAAAABnwcBAAAAAaAHAQAAAAGhBwEAAAABogcBAAAAAaMHAQAAAAGkByAAAAABpQcBAAAAAQFFAADFCAAwDh0AAIcPACAuAACIDwAg6gYBAMkNACH4BgIAwQ0AIYMHAQDJDQAhnQcgAOYOACGeByAA5g4AIZ8HAQDdDQAhoAcBAN0NACGhBwEA3Q0AIaIHAQDdDQAhowcBAN0NACGkByAA5g4AIaUHAQDdDQAhAgAAAMcBACBFAADHCAAgDOoGAQDJDQAh-AYCAMENACGDBwEAyQ0AIZ0HIADmDgAhngcgAOYOACGfBwEA3Q0AIaAHAQDdDQAhoQcBAN0NACGiBwEA3Q0AIaMHAQDdDQAhpAcgAOYOACGlBwEA3Q0AIQIAAACwAQAgRQAAyQgAIAMAAADHAQAgSgAAwwgAIEsAAMcIACABAAAAxwEAIAEAAACwAQAgCwYAAIIPACBQAACFDwAgUQAAhA8AIHwAAIMPACB9AACGDwAgnwcAALsNACCgBwAAuw0AIKEHAAC7DQAgogcAALsNACCjBwAAuw0AIKUHAAC7DQAgD7wGAADDCwAwvQYAAM8IABC-BgAAwwsAMOoGAQCJCwAh-AYCAPkKACGDBwEAiQsAIZ0HIAC6CwAhngcgALoLACGfBwEAkAsAIaAHAQCQCwAhoQcBAJALACGiBwEAkAsAIaMHAQCQCwAhpAcgALoLACGlBwEAkAsAIQMAAACwAQAgAQAAzggAME8AAM8IACADAAAAsAEAIAEAAMYBADACAADHAQAgELwGAADBCwAwvQYAANUIABC-BgAAwQsAML8GAgAAAAGDBwEAtwsAIZIHAQC3CwAhkwcBALcLACGUBwEAtwsAIZUHAQC3CwAhlgcBALcLACGXBwEAtwsAIZgHAQC3CwAhmQcgAMILACGaBwEAtwsAIZsHIADCCwAhnAcgAMILACEBAAAA0ggAIAEAAADSCAAgELwGAADBCwAwvQYAANUIABC-BgAAwQsAML8GAgCFCwAhgwcBALcLACGSBwEAtwsAIZMHAQC3CwAhlAcBALcLACGVBwEAtwsAIZYHAQC3CwAhlwcBALcLACGYBwEAtwsAIZkHIADCCwAhmgcBALcLACGbByAAwgsAIZwHIADCCwAhCoMHAAC7DQAgkgcAALsNACCTBwAAuw0AIJQHAAC7DQAglQcAALsNACCWBwAAuw0AIJcHAAC7DQAgmAcAALsNACCaBwAAuw0AIMwIAACBDwAgAwAAANUIACABAADWCAAwAgAA0ggAIAMAAADVCAAgAQAA1ggAMAIAANIIACADAAAA1QgAIAEAANYIADACAADSCAAgDb8GAgAAAAGDBwEAAAABkgcBAAAAAZMHAQAAAAGUBwEAAAABlQcBAAAAAZYHAQAAAAGXBwEAAAABmAcBAAAAAZkHIAAAAAGaBwEAAAABmwcgAAAAAZwHIAAAAAEBRQAA2ggAIA2_BgIAAAABgwcBAAAAAZIHAQAAAAGTBwEAAAABlAcBAAAAAZUHAQAAAAGWBwEAAAABlwcBAAAAAZgHAQAAAAGZByAAAAABmgcBAAAAAZsHIAAAAAGcByAAAAABAUUAANwIADANvwYCAMENACGDBwEA3Q0AIZIHAQDdDQAhkwcBAN0NACGUBwEA3Q0AIZUHAQDdDQAhlgcBAN0NACGXBwEA3Q0AIZgHAQDdDQAhmQcgAOYOACGaBwEA3Q0AIZsHIADmDgAhnAcgAOYOACECAAAA0ggAIEUAAN4IACANvwYCAMENACGDBwEA3Q0AIZIHAQDdDQAhkwcBAN0NACGUBwEA3Q0AIZUHAQDdDQAhlgcBAN0NACGXBwEA3Q0AIZgHAQDdDQAhmQcgAOYOACGaBwEA3Q0AIZsHIADmDgAhnAcgAOYOACECAAAA1QgAIEUAAOAIACADAAAA0ggAIEoAANoIACBLAADeCAAgAQAAANIIACABAAAA1QgAIA4GAAD8DgAgUAAA_w4AIFEAAP4OACB8AAD9DgAgfQAAgA8AIIMHAAC7DQAgkgcAALsNACCTBwAAuw0AIJQHAAC7DQAglQcAALsNACCWBwAAuw0AIJcHAAC7DQAgmAcAALsNACCaBwAAuw0AIBC8BgAAwAsAML0GAADmCAAQvgYAAMALADC_BgIA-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-wZAAIYLACH8BgEAtwsAIf0GAQC3CwAh_gYBALcLACH_BgEAtwsAIYAHAQC3CwAhAQAAAJEJACABAAAAkQkAIAy8BgAAtgsAML0GAACUCQAQvgYAALYLADC_BgEAsQsAIfkGAQCxCwAh-gZAAKkLACH7BkAAhgsAIfwGAQC3CwAh_QYBALcLACH-BgEAtwsAIf8GAQC3CwAhgAcBALcLACEH-wYAALsNACD8BgAAuw0AIP0GAAC7DQAg_gYAALsNACD_BgAAuw0AIIAHAAC7DQAgzAgAANkOACADAAAAlAkAIAEAAJUJADACAACRCQAgAwAAAJQJACABAACVCQAwAgAAkQkAIAMAAACUCQAgAQAAlQkAMAIAAJEJACAJvwYBAAAAAfkGAQAAAAH6BkAAAAAB-wZAAAAAAfwGAQAAAAH9BgEAAAAB_gYBAAAAAf8GAQAAAAGABwEAAAABAUUAAJkJACAJvwYBAAAAAfkGAQAAAAH6BkAAAAAB-wZAAAAAAfwGAQAAAAH9BgEAAAAB_gYBAAAAAf8GAQAAAAGABwEAAAABAUUAAJsJADAJvwYBAMkNACH5BgEAyQ0AIfoGQACXDgAh-wZAAMINACH8BgEA3Q0AIf0GAQDdDQAh_gYBAN0NACH_BgEA3Q0AIYAHAQDdDQAhAgAAAJEJACBFAACdCQAgCb8GAQDJDQAh-QYBAMkNACH6BkAAlw4AIfsGQADCDQAh_AYBAN0NACH9BgEA3Q0AIf4GAQDdDQAh_wYBAN0NACGABwEA3Q0AIQIAAACUCQAgRQAAnwkAIAMAAACRCQAgSgAAmQkAIEsAAJ0JACABAAAAkQkAIAEAAACUCQAgCQYAANYOACBQAADYDgAgUQAA1w4AIPsGAAC7DQAg_AYAALsNACD9BgAAuw0AIP4GAAC7DQAg_wYAALsNACCABwAAuw0AIAy8BgAAtQsAML0GAAClCQAQvgYAALULADC_BgEAiQsAIfkGAQCJCwAh-gZAAKULACH7BkAA-goAIfwGAQCQCwAh_QYBAJALACH-BgEAkAsAIf8GAQCQCwAhgAcBAJALACEDAAAAlAkAIAEAAKQJADBPAAClCQAgAwAAAJQJACABAACVCQAwAgAAkQkAIAEAAAByACABAAAAcgAgAwAAAHAAIAEAAHEAMAIAAHIAIAMAAABwACABAABxADACAAByACADAAAAcAAgAQAAcQAwAgAAcgAgBAUAANQOACAeAADVDgAg6QYBAAAAAe0GAQAAAAEBRQAArQkAIALpBgEAAAAB7QYBAAAAAQFFAACvCQAwBAUAANIOACAeAADTDgAg6QYBAMkNACHtBgEAyQ0AIQIAAAByACBFAACxCQAgAukGAQDJDQAh7QYBAMkNACECAAAAcAAgRQAAswkAIAMAAAByACBKAACtCQAgSwAAsQkAIAEAAAByACABAAAAcAAgAwYAAM8OACBQAADRDgAgUQAA0A4AIAW8BgAAtAsAML0GAAC5CQAQvgYAALQLADDpBgEAiQsAIe0GAQCJCwAhAwAAAHAAIAEAALgJADBPAAC5CQAgAwAAAHAAIAEAAHEAMAIAAHIAIAi8BgAAsAsAML0GAAC_CQAQvgYAALALADC_BgEAAAAB4QYAALML4QYi6AYAALIL6AYi9wYBALELACH4BgIAhQsAIQEAAAC8CQAgAQAAALwJACAIvAYAALALADC9BgAAvwkAEL4GAACwCwAwvwYBALELACHhBgAAswvhBiLoBgAAsgvoBiL3BgEAsQsAIfgGAgCFCwAhAcwIAADODgAgAwAAAL8JACABAADACQAwAgAAvAkAIAMAAAC_CQAgAQAAwAkAMAIAALwJACADAAAAvwkAIAEAAMAJADACAAC8CQAgBb8GAQAAAAHhBgAAAOEGAugGAAAA6AYC9wYBAAAAAfgGAgAAAAEBRQAAxAkAIAW_BgEAAAAB4QYAAADhBgLoBgAAAOgGAvcGAQAAAAH4BgIAAAABAUUAAMYJADAFvwYBAMkNACHhBgAA_w3hBiLoBgAAhg7oBiL3BgEAyQ0AIfgGAgDBDQAhAgAAALwJACBFAADICQAgBb8GAQDJDQAh4QYAAP8N4QYi6AYAAIYO6AYi9wYBAMkNACH4BgIAwQ0AIQIAAAC_CQAgRQAAygkAIAMAAAC8CQAgSgAAxAkAIEsAAMgJACABAAAAvAkAIAEAAAC_CQAgBQYAAMkOACBQAADMDgAgUQAAyw4AIHwAAMoOACB9AADNDgAgCLwGAACvCwAwvQYAANAJABC-BgAArwsAML8GAQCJCwAh4QYAAJcL4QYi6AYAAJ4L6AYi9wYBAIkLACH4BgIA-QoAIQMAAAC_CQAgAQAAzwkAME8AANAJACADAAAAvwkAIAEAAMAJADACAAC8CQAgDQgAAKsLACAfAACsCwAgIQAArQsAICIAAK4LACC8BgAAqAsAML0GAACiAQAQvgYAAKgLADC_BgEAAAAB7wYBAAAAAfAGQACpCwAh8QZAAIYLACHyBkAAhgsAIfMGAACqCwAgAQAAANMJACABAAAA0wkAIAcIAADEDgAgHwAAxQ4AICEAAMYOACAiAADHDgAg8QYAALsNACDyBgAAuw0AIMwIAADIDgAgAwAAAKIBACABAADWCQAwAgAA0wkAIAMAAACiAQAgAQAA1gkAMAIAANMJACADAAAAogEAIAEAANYJADACAADTCQAgCggAAMAOACAfAADBDgAgIQAAwg4AICIAAMMOACC_BgEAAAAB7wYBAAAAAfAGQAAAAAHxBkAAAAAB8gZAAAAAAfMGgAAAAAEBRQAA2gkAIAa_BgEAAAAB7wYBAAAAAfAGQAAAAAHxBkAAAAAB8gZAAAAAAfMGgAAAAAEBRQAA3AkAMAoIAACYDgAgHwAAmQ4AICEAAJoOACAiAACbDgAgvwYBAMkNACHvBgEAyQ0AIfAGQACXDgAh8QZAAMINACHyBkAAwg0AIfMGgAAAAAECAAAA0wkAIEUAAN4JACAGvwYBAMkNACHvBgEAyQ0AIfAGQACXDgAh8QZAAMINACHyBkAAwg0AIfMGgAAAAAECAAAAogEAIEUAAOAJACADAAAA0wkAIEoAANoJACBLAADeCQAgAQAAANMJACABAAAAogEAIAUGAACUDgAgUAAAlg4AIFEAAJUOACDxBgAAuw0AIPIGAAC7DQAgCbwGAACkCwAwvQYAAOYJABC-BgAApAsAML8GAQCJCwAh7wYBAIkLACHwBkAApQsAIfEGQAD6CgAh8gZAAPoKACHzBgAAnwsAIAMAAACiAQAgAQAA5QkAME8AAOYJACADAAAAogEAIAEAANYJADACAADTCQAgAQAAAHYAIAEAAAB2ACADAAAAdAAgAQAAdQAwAgAAdgAgAwAAAHQAIAEAAHUAMAIAAHYAIAMAAAB0ACABAAB1ADACAAB2ACAFHgAAkw4AICAAAJIOACDfBgEAAAAB7QYBAAAAAe4GAQAAAAEBRQAA7gkAIAPfBgEAAAAB7QYBAAAAAe4GAQAAAAEBRQAA8AkAMAUeAACRDgAgIAAAkA4AIN8GAQDJDQAh7QYBAMkNACHuBgEAyQ0AIQIAAAB2ACBFAADyCQAgA98GAQDJDQAh7QYBAMkNACHuBgEAyQ0AIQIAAAB0ACBFAAD0CQAgAwAAAHYAIEoAAO4JACBLAADyCQAgAQAAAHYAIAEAAAB0ACADBgAAjQ4AIFAAAI8OACBRAACODgAgBrwGAACjCwAwvQYAAPoJABC-BgAAowsAMN8GAQCJCwAh7QYBAIkLACHuBgEAiQsAIQMAAAB0ACABAAD5CQAwTwAA-gkAIAMAAAB0ACABAAB1ADACAAB2ACABAAAAewAgAQAAAHsAIAMAAAB5ACABAAB6ADACAAB7ACADAAAAeQAgAQAAegAwAgAAewAgAwAAAHkAIAEAAHoAMAIAAHsAIAoFAACLDgAgHQAAjA4AICAAAIoOACC_BgEAAAAB3wYBAAAAAegGAAAA6AYC6QYBAAAAAeoGAQAAAAHrBoAAAAAB7AYBAAAAAQFFAACCCgAgB78GAQAAAAHfBgEAAAAB6AYAAADoBgLpBgEAAAAB6gYBAAAAAesGgAAAAAHsBgEAAAABAUUAAIQKADAKBQAAiA4AIB0AAIkOACAgAACHDgAgvwYBAMkNACHfBgEAyQ0AIegGAACGDugGIukGAQDdDQAh6gYBAN0NACHrBoAAAAAB7AYBAN0NACECAAAAewAgRQAAhgoAIAe_BgEAyQ0AId8GAQDJDQAh6AYAAIYO6AYi6QYBAN0NACHqBgEA3Q0AIesGgAAAAAHsBgEA3Q0AIQIAAAB5ACBFAACICgAgAwAAAHsAIEoAAIIKACBLAACGCgAgAQAAAHsAIAEAAAB5ACAGBgAAgw4AIFAAAIUOACBRAACEDgAg6QYAALsNACDqBgAAuw0AIOwGAAC7DQAgCrwGAACdCwAwvQYAAI4KABC-BgAAnQsAML8GAQCJCwAh3wYBAIkLACHoBgAAngvoBiLpBgEAkAsAIeoGAQCQCwAh6wYAAJ8LACDsBgEAkAsAIQMAAAB5ACABAACNCgAwTwAAjgoAIAMAAAB5ACABAAB6ADACAAB7ACABAAAAgQEAIAEAAACBAQAgAwAAAH8AIAEAAIABADACAACBAQAgAwAAAH8AIAEAAIABADACAACBAQAgAwAAAH8AIAEAAIABADACAACBAQAgByAAAIIOACDfBgEAAAAB4QYAAADhBgLiBgEAAAAB4wYBAAAAAeUGAAAA5QYC5gYBAAAAAQFFAACWCgAgBt8GAQAAAAHhBgAAAOEGAuIGAQAAAAHjBgEAAAAB5QYAAADlBgLmBgEAAAABAUUAAJgKADAHIAAAgQ4AIN8GAQDJDQAh4QYAAP8N4QYi4gYBAMkNACHjBgEA3Q0AIeUGAACADuUGIuYGAQDdDQAhAgAAAIEBACBFAACaCgAgBt8GAQDJDQAh4QYAAP8N4QYi4gYBAMkNACHjBgEA3Q0AIeUGAACADuUGIuYGAQDdDQAhAgAAAH8AIEUAAJwKACADAAAAgQEAIEoAAJYKACBLAACaCgAgAQAAAIEBACABAAAAfwAgBQYAAPwNACBQAAD-DQAgUQAA_Q0AIOMGAAC7DQAg5gYAALsNACAJvAYAAJYLADC9BgAAogoAEL4GAACWCwAw3wYBAIkLACHhBgAAlwvhBiLiBgEAiQsAIeMGAQCQCwAh5QYAAJgL5QYi5gYBAJALACEDAAAAfwAgAQAAoQoAME8AAKIKACADAAAAfwAgAQAAgAEAMAIAAIEBACABAAAAJwAgAQAAACcAIAMAAAAlACABAAAmADACAAAnACADAAAAJQAgAQAAJgAwAgAAJwAgAwAAACUAIAEAACYAMAIAACcAIAsKAAD6DQAgCwAA-w0AIAwAAPkNACATAgAAAAEpAgAAAAHSBgIAAAAB0wYBAAAAAdQGAQAAAAHWBgAAANYGA9cGgAAAAAHYBgEAAAABAUUAAKoKACAIEwIAAAABKQIAAAAB0gYCAAAAAdMGAQAAAAHUBgEAAAAB1gYAAADWBgPXBoAAAAAB2AYBAAAAAQFFAACsCgAwCwoAAN8NACALAADgDQAgDAAA3g0AIBMCAMENACEpAgDBDQAh0gYCAMENACHTBgEAyQ0AIdQGAQDJDQAh1gYAANwN1gYj1waAAAAAAdgGAQDdDQAhAgAAACcAIEUAAK4KACAIEwIAwQ0AISkCAMENACHSBgIAwQ0AIdMGAQDJDQAh1AYBAMkNACHWBgAA3A3WBiPXBoAAAAAB2AYBAN0NACECAAAAJQAgRQAAsAoAIAMAAAAnACBKAACqCgAgSwAArgoAIAEAAAAnACABAAAAJQAgCAYAANcNACBQAADaDQAgUQAA2Q0AIHwAANgNACB9AADbDQAg1gYAALsNACDXBgAAuw0AINgGAAC7DQAgCxMCAPkKACEpAgD5CgAhvAYAAI0LADC9BgAAtgoAEL4GAACNCwAw0gYCAPkKACHTBgEAiQsAIdQGAQCJCwAh1gYAAI4L1gYj1wYAAI8LACDYBgEAkAsAIQMAAAAlACABAAC1CgAwTwAAtgoAIAMAAAAlACABAAAmADACAAAnACABAAAAKwAgAQAAACsAIAMAAAApACABAAAqADACAAArACADAAAAKQAgAQAAKgAwAgAAKwAgAwAAACkAIAEAACoAMAIAACsAIAQKAADVDQAgDQAA1g0AIMwGAgAAAAHRBgEAAAABAUUAAL4KACACzAYCAAAAAdEGAQAAAAEBRQAAwAoAMAQKAADTDQAgDQAA1A0AIMwGAgDBDQAh0QYBAMkNACECAAAAKwAgRQAAwgoAIALMBgIAwQ0AIdEGAQDJDQAhAgAAACkAIEUAAMQKACADAAAAKwAgSgAAvgoAIEsAAMIKACABAAAAKwAgAQAAACkAIAUGAADODQAgUAAA0Q0AIFEAANANACB8AADPDQAgfQAA0g0AIAW8BgAAjAsAML0GAADKCgAQvgYAAIwLADDMBgIA-QoAIdEGAQCJCwAhAwAAACkAIAEAAMkKADBPAADKCgAgAwAAACkAIAEAACoAMAIAACsAIAEAAAAvACABAAAALwAgAwAAAC0AIAEAAC4AMAIAAC8AIAMAAAAtACABAAAuADACAAAvACADAAAALQAgAQAALgAwAgAALwAgBAsAAMwNACANAADNDQAgywYBAAAAAcwGAgAAAAEBRQAA0goAIALLBgEAAAABzAYCAAAAAQFFAADUCgAwBAsAAMoNACANAADLDQAgywYBAMkNACHMBgIAwQ0AIQIAAAAvACBFAADWCgAgAssGAQDJDQAhzAYCAMENACECAAAALQAgRQAA2AoAIAMAAAAvACBKAADSCgAgSwAA1goAIAEAAAAvACABAAAALQAgBQYAAMQNACBQAADHDQAgUQAAxg0AIHwAAMUNACB9AADIDQAgBbwGAACICwAwvQYAAN4KABC-BgAAiAsAMMsGAQCJCwAhzAYCAPkKACEDAAAALQAgAQAA3QoAME8AAN4KACADAAAALQAgAQAALgAwAgAALwAgB7wGAACECwAwvQYAAOQKABC-BgAAhAsAML8GAgAAAAHABkAAhgsAIcEGQACGCwAhwgYCAIcLACEBAAAA4QoAIAEAAADhCgAgB7wGAACECwAwvQYAAOQKABC-BgAAhAsAML8GAgCFCwAhwAZAAIYLACHBBkAAhgsAIcIGAgCHCwAhA8AGAAC7DQAgwQYAALsNACDCBgAAuw0AIAMAAADkCgAgAQAA5QoAMAIAAOEKACADAAAA5AoAIAEAAOUKADACAADhCgAgAwAAAOQKACABAADlCgAwAgAA4QoAIAS_BgIAAAABwAZAAAAAAcEGQAAAAAHCBgIAAAABAUUAAOkKACAEvwYCAAAAAcAGQAAAAAHBBkAAAAABwgYCAAAAAQFFAADrCgAwBL8GAgDBDQAhwAZAAMINACHBBkAAwg0AIcIGAgDDDQAhAgAAAOEKACBFAADtCgAgBL8GAgDBDQAhwAZAAMINACHBBkAAwg0AIcIGAgDDDQAhAgAAAOQKACBFAADvCgAgAwAAAOEKACBKAADpCgAgSwAA7QoAIAEAAADhCgAgAQAAAOQKACAIBgAAvA0AIFAAAL8NACBRAAC-DQAgfAAAvQ0AIH0AAMANACDABgAAuw0AIMEGAAC7DQAgwgYAALsNACAHvAYAAPgKADC9BgAA9QoAEL4GAAD4CgAwvwYCAPkKACHABkAA-goAIcEGQAD6CgAhwgYCAPsKACEDAAAA5AoAIAEAAPQKADBPAAD1CgAgAwAAAOQKACABAADlCgAwAgAA4QoAIAe8BgAA-AoAML0GAAD1CgAQvgYAAPgKADC_BgIA-QoAIcAGQAD6CgAhwQZAAPoKACHCBgIA-woAIQ0GAACCCwAgUAAAggsAIFEAAIILACB8AACDCwAgfQAAggsAIMMGAgAAAAHEBgIAAAAExQYCAAAABMYGAgAAAAHHBgIAAAAByAYCAAAAAckGAgAAAAHKBgIAgQsAIQsGAAD9CgAgUAAAgAsAIFEAAIALACDDBkAAAAABxAZAAAAABcUGQAAAAAXGBkAAAAABxwZAAAAAAcgGQAAAAAHJBkAAAAABygZAAP8KACENBgAA_QoAIFAAAP0KACBRAAD9CgAgfAAA_goAIH0AAP0KACDDBgIAAAABxAYCAAAABcUGAgAAAAXGBgIAAAABxwYCAAAAAcgGAgAAAAHJBgIAAAABygYCAPwKACENBgAA_QoAIFAAAP0KACBRAAD9CgAgfAAA_goAIH0AAP0KACDDBgIAAAABxAYCAAAABcUGAgAAAAXGBgIAAAABxwYCAAAAAcgGAgAAAAHJBgIAAAABygYCAPwKACEIwwYCAAAAAcQGAgAAAAXFBgIAAAAFxgYCAAAAAccGAgAAAAHIBgIAAAAByQYCAAAAAcoGAgD9CgAhCMMGCAAAAAHEBggAAAAFxQYIAAAABcYGCAAAAAHHBggAAAAByAYIAAAAAckGCAAAAAHKBggA_goAIQsGAAD9CgAgUAAAgAsAIFEAAIALACDDBkAAAAABxAZAAAAABcUGQAAAAAXGBkAAAAABxwZAAAAAAcgGQAAAAAHJBkAAAAABygZAAP8KACEIwwZAAAAAAcQGQAAAAAXFBkAAAAAFxgZAAAAAAccGQAAAAAHIBkAAAAAByQZAAAAAAcoGQACACwAhDQYAAIILACBQAACCCwAgUQAAggsAIHwAAIMLACB9AACCCwAgwwYCAAAAAcQGAgAAAATFBgIAAAAExgYCAAAAAccGAgAAAAHIBgIAAAAByQYCAAAAAcoGAgCBCwAhCMMGAgAAAAHEBgIAAAAExQYCAAAABMYGAgAAAAHHBgIAAAAByAYCAAAAAckGAgAAAAHKBgIAggsAIQjDBggAAAABxAYIAAAABMUGCAAAAATGBggAAAABxwYIAAAAAcgGCAAAAAHJBggAAAABygYIAIMLACEHvAYAAIQLADC9BgAA5AoAEL4GAACECwAwvwYCAIULACHABkAAhgsAIcEGQACGCwAhwgYCAIcLACEIwwYCAAAAAcQGAgAAAATFBgIAAAAExgYCAAAAAccGAgAAAAHIBgIAAAAByQYCAAAAAcoGAgCCCwAhCMMGQAAAAAHEBkAAAAAFxQZAAAAABcYGQAAAAAHHBkAAAAAByAZAAAAAAckGQAAAAAHKBkAAgAsAIQjDBgIAAAABxAYCAAAABcUGAgAAAAXGBgIAAAABxwYCAAAAAcgGAgAAAAHJBgIAAAABygYCAP0KACEFvAYAAIgLADC9BgAA3goAEL4GAACICwAwywYBAIkLACHMBgIA-QoAIQ8GAACCCwAgUAAAiwsAIFEAAIsLACDDBgEAAAABxAYBAAAABMUGAQAAAATGBgEAAAABxwYBAAAAAcgGAQAAAAHJBgEAAAABygYBAIoLACHNBgEAAAABzgYBAAAAAc8GAQAAAAHQBgEAAAABDwYAAIILACBQAACLCwAgUQAAiwsAIMMGAQAAAAHEBgEAAAAExQYBAAAABMYGAQAAAAHHBgEAAAAByAYBAAAAAckGAQAAAAHKBgEAigsAIc0GAQAAAAHOBgEAAAABzwYBAAAAAdAGAQAAAAEMwwYBAAAAAcQGAQAAAATFBgEAAAAExgYBAAAAAccGAQAAAAHIBgEAAAAByQYBAAAAAcoGAQCLCwAhzQYBAAAAAc4GAQAAAAHPBgEAAAAB0AYBAAAAAQW8BgAAjAsAML0GAADKCgAQvgYAAIwLADDMBgIA-QoAIdEGAQCJCwAhCxMCAPkKACEpAgD5CgAhvAYAAI0LADC9BgAAtgoAEL4GAACNCwAw0gYCAPkKACHTBgEAiQsAIdQGAQCJCwAh1gYAAI4L1gYj1wYAAI8LACDYBgEAkAsAIQcGAAD9CgAgUAAAlQsAIFEAAJULACDDBgAAANYGA8QGAAAA1gYJxQYAAADWBgnKBgAAlAvWBiMPBgAA_QoAIFAAAJMLACBRAACTCwAgwwaAAAAAAcYGgAAAAAHHBoAAAAAByAaAAAAAAckGgAAAAAHKBoAAAAAB2QYBAAAAAdoGAQAAAAHbBgEAAAAB3AaAAAAAAd0GgAAAAAHeBoAAAAABDwYAAP0KACBQAACSCwAgUQAAkgsAIMMGAQAAAAHEBgEAAAAFxQYBAAAABcYGAQAAAAHHBgEAAAAByAYBAAAAAckGAQAAAAHKBgEAkQsAIc0GAQAAAAHOBgEAAAABzwYBAAAAAdAGAQAAAAEPBgAA_QoAIFAAAJILACBRAACSCwAgwwYBAAAAAcQGAQAAAAXFBgEAAAAFxgYBAAAAAccGAQAAAAHIBgEAAAAByQYBAAAAAcoGAQCRCwAhzQYBAAAAAc4GAQAAAAHPBgEAAAAB0AYBAAAAAQzDBgEAAAABxAYBAAAABcUGAQAAAAXGBgEAAAABxwYBAAAAAcgGAQAAAAHJBgEAAAABygYBAJILACHNBgEAAAABzgYBAAAAAc8GAQAAAAHQBgEAAAABDMMGgAAAAAHGBoAAAAABxwaAAAAAAcgGgAAAAAHJBoAAAAABygaAAAAAAdkGAQAAAAHaBgEAAAAB2wYBAAAAAdwGgAAAAAHdBoAAAAAB3gaAAAAAAQcGAAD9CgAgUAAAlQsAIFEAAJULACDDBgAAANYGA8QGAAAA1gYJxQYAAADWBgnKBgAAlAvWBiMEwwYAAADWBgPEBgAAANYGCcUGAAAA1gYJygYAAJUL1gYjCbwGAACWCwAwvQYAAKIKABC-BgAAlgsAMN8GAQCJCwAh4QYAAJcL4QYi4gYBAIkLACHjBgEAkAsAIeUGAACYC-UGIuYGAQCQCwAhBwYAAIILACBQAACcCwAgUQAAnAsAIMMGAAAA4QYCxAYAAADhBgjFBgAAAOEGCMoGAACbC-EGIgcGAACCCwAgUAAAmgsAIFEAAJoLACDDBgAAAOUGAsQGAAAA5QYIxQYAAADlBgjKBgAAmQvlBiIHBgAAggsAIFAAAJoLACBRAACaCwAgwwYAAADlBgLEBgAAAOUGCMUGAAAA5QYIygYAAJkL5QYiBMMGAAAA5QYCxAYAAADlBgjFBgAAAOUGCMoGAACaC-UGIgcGAACCCwAgUAAAnAsAIFEAAJwLACDDBgAAAOEGAsQGAAAA4QYIxQYAAADhBgjKBgAAmwvhBiIEwwYAAADhBgLEBgAAAOEGCMUGAAAA4QYIygYAAJwL4QYiCrwGAACdCwAwvQYAAI4KABC-BgAAnQsAML8GAQCJCwAh3wYBAIkLACHoBgAAngvoBiLpBgEAkAsAIeoGAQCQCwAh6wYAAJ8LACDsBgEAkAsAIQcGAACCCwAgUAAAogsAIFEAAKILACDDBgAAAOgGAsQGAAAA6AYIxQYAAADoBgjKBgAAoQvoBiIPBgAAggsAIFAAAKALACBRAACgCwAgwwaAAAAAAcYGgAAAAAHHBoAAAAAByAaAAAAAAckGgAAAAAHKBoAAAAAB2QYBAAAAAdoGAQAAAAHbBgEAAAAB3AaAAAAAAd0GgAAAAAHeBoAAAAABDMMGgAAAAAHGBoAAAAABxwaAAAAAAcgGgAAAAAHJBoAAAAABygaAAAAAAdkGAQAAAAHaBgEAAAAB2wYBAAAAAdwGgAAAAAHdBoAAAAAB3gaAAAAAAQcGAACCCwAgUAAAogsAIFEAAKILACDDBgAAAOgGAsQGAAAA6AYIxQYAAADoBgjKBgAAoQvoBiIEwwYAAADoBgLEBgAAAOgGCMUGAAAA6AYIygYAAKIL6AYiBrwGAACjCwAwvQYAAPoJABC-BgAAowsAMN8GAQCJCwAh7QYBAIkLACHuBgEAiQsAIQm8BgAApAsAML0GAADmCQAQvgYAAKQLADC_BgEAiQsAIe8GAQCJCwAh8AZAAKULACHxBkAA-goAIfIGQAD6CgAh8wYAAJ8LACALBgAAggsAIFAAAKcLACBRAACnCwAgwwZAAAAAAcQGQAAAAATFBkAAAAAExgZAAAAAAccGQAAAAAHIBkAAAAAByQZAAAAAAcoGQACmCwAhCwYAAIILACBQAACnCwAgUQAApwsAIMMGQAAAAAHEBkAAAAAExQZAAAAABMYGQAAAAAHHBkAAAAAByAZAAAAAAckGQAAAAAHKBkAApgsAIQjDBkAAAAABxAZAAAAABMUGQAAAAATGBkAAAAABxwZAAAAAAcgGQAAAAAHJBkAAAAABygZAAKcLACENCAAAqwsAIB8AAKwLACAhAACtCwAgIgAArgsAILwGAACoCwAwvQYAAKIBABC-BgAAqAsAML8GAQCxCwAh7wYBALELACHwBkAAqQsAIfEGQACGCwAh8gZAAIYLACHzBgAAqgsAIAjDBkAAAAABxAZAAAAABMUGQAAAAATGBkAAAAABxwZAAAAAAcgGQAAAAAHJBkAAAAABygZAAKcLACEMwwaAAAAAAcYGgAAAAAHHBoAAAAAByAaAAAAAAckGgAAAAAHKBoAAAAAB2QYBAAAAAdoGAQAAAAHbBgEAAAAB3AaAAAAAAd0GgAAAAAHeBoAAAAABDwUAAKkMACAJAACxDQAgCgAAsA2XCCILAACfDAAgJQAAsg0AILwGAACvDQAwvQYAABIAEL4GAACvDQAwvwYBALELACGVCAEAsQsAIZcIQACpCwAhmAhAAKkLACGZCCAA6QwAIcEIAAASACDCCAAAEgAgA_QGAAB0ACD1BgAAdAAg9gYAAHQAIAP0BgAAeQAg9QYAAHkAIPYGAAB5ACAD9AYAAH8AIPUGAAB_ACD2BgAAfwAgCLwGAACvCwAwvQYAANAJABC-BgAArwsAML8GAQCJCwAh4QYAAJcL4QYi6AYAAJ4L6AYi9wYBAIkLACH4BgIA-QoAIQi8BgAAsAsAML0GAAC_CQAQvgYAALALADC_BgEAsQsAIeEGAACzC-EGIugGAACyC-gGIvcGAQCxCwAh-AYCAIULACEMwwYBAAAAAcQGAQAAAATFBgEAAAAExgYBAAAAAccGAQAAAAHIBgEAAAAByQYBAAAAAcoGAQCLCwAhzQYBAAAAAc4GAQAAAAHPBgEAAAAB0AYBAAAAAQTDBgAAAOgGAsQGAAAA6AYIxQYAAADoBgjKBgAAogvoBiIEwwYAAADhBgLEBgAAAOEGCMUGAAAA4QYIygYAAJwL4QYiBbwGAAC0CwAwvQYAALkJABC-BgAAtAsAMOkGAQCJCwAh7QYBAIkLACEMvAYAALULADC9BgAApQkAEL4GAAC1CwAwvwYBAIkLACH5BgEAiQsAIfoGQAClCwAh-wZAAPoKACH8BgEAkAsAIf0GAQCQCwAh_gYBAJALACH_BgEAkAsAIYAHAQCQCwAhDLwGAAC2CwAwvQYAAJQJABC-BgAAtgsAML8GAQCxCwAh-QYBALELACH6BkAAqQsAIfsGQACGCwAh_AYBALcLACH9BgEAtwsAIf4GAQC3CwAh_wYBALcLACGABwEAtwsAIQzDBgEAAAABxAYBAAAABcUGAQAAAAXGBgEAAAABxwYBAAAAAcgGAQAAAAHJBgEAAAABygYBAJILACHNBgEAAAABzgYBAAAAAc8GAQAAAAHQBgEAAAABBbwGAAC4CwAwvQYAAI4JABC-BgAAuAsAMIEHAQCJCwAhggcBAIkLACEVvAYAALkLADC9BgAA-ggAEL4GAAC5CwAwvwYBAIkLACHYBgEAkAsAIeUGAAC7C4oHIvkGAQCJCwAhgwcBAJALACGEBwEAkAsAIYUHAACfCwAghgcBAJALACGHBwEAkAsAIYgHIAC6CwAhigcCAPkKACGLBwEAiQsAIYwHQAD6CgAhjQdAAPoKACGOB0AA-goAIY8HAQCQCwAhkAdAAKULACGRB0AApQsAIQUGAACCCwAgUAAAvwsAIFEAAL8LACDDBiAAAAABygYgAL4LACEHBgAAggsAIFAAAL0LACBRAAC9CwAgwwYAAACKBwLEBgAAAIoHCMUGAAAAigcIygYAALwLigciBwYAAIILACBQAAC9CwAgUQAAvQsAIMMGAAAAigcCxAYAAACKBwjFBgAAAIoHCMoGAAC8C4oHIgTDBgAAAIoHAsQGAAAAigcIxQYAAACKBwjKBgAAvQuKByIFBgAAggsAIFAAAL8LACBRAAC_CwAgwwYgAAAAAcoGIAC-CwAhAsMGIAAAAAHKBiAAvwsAIRC8BgAAwAsAML0GAADmCAAQvgYAAMALADC_BgIA-QoAIYMHAQCQCwAhkgcBAJALACGTBwEAkAsAIZQHAQCQCwAhlQcBAJALACGWBwEAkAsAIZcHAQCQCwAhmAcBAJALACGZByAAugsAIZoHAQCQCwAhmwcgALoLACGcByAAugsAIRC8BgAAwQsAML0GAADVCAAQvgYAAMELADC_BgIAhQsAIYMHAQC3CwAhkgcBALcLACGTBwEAtwsAIZQHAQC3CwAhlQcBALcLACGWBwEAtwsAIZcHAQC3CwAhmAcBALcLACGZByAAwgsAIZoHAQC3CwAhmwcgAMILACGcByAAwgsAIQLDBiAAAAABygYgAL8LACEPvAYAAMMLADC9BgAAzwgAEL4GAADDCwAw6gYBAIkLACH4BgIA-QoAIYMHAQCJCwAhnQcgALoLACGeByAAugsAIZ8HAQCQCwAhoAcBAJALACGhBwEAkAsAIaIHAQCQCwAhowcBAJALACGkByAAugsAIaUHAQCQCwAhBrwGAADECwAwvQYAALsIABC-BgAAxAsAMIIHAQCJCwAhpgcBAIkLACGnByAAugsAIQu8BgAAxQsAML0GAACnCAAQvgYAAMULADC_BgEAiQsAIZAHQAClCwAhqAcBAIkLACGpBwEAiQsAIaoHAQCQCwAhqwcCAPkKACGsBwIA-QoAIa0HAQCJCwAhC7wGAADGCwAwvQYAAJMIABC-BgAAxgsAMPgGAgD5CgAh-QYBAIkLACGDBwEAiQsAIYUHAACPCwAgjQdAAPoKACGuBwEAiQsAIa8HAACPCwAgsAdAAPoKACEMKAAAyQsAILwGAADHCwAwvQYAAIIIABC-BgAAxwsAMPgGAgCFCwAh-QYBALELACGDBwEAsQsAIYUHAADICwAgjQdAAIYLACGuBwEAsQsAIa8HAADICwAgsAdAAIYLACEMwwaAAAAAAcYGgAAAAAHHBoAAAAAByAaAAAAAAckGgAAAAAHKBoAAAAAB2QYBAAAAAdoGAQAAAAHbBgEAAAAB3AaAAAAAAd0GgAAAAAHeBoAAAAABA_QGAAC0AQAg9QYAALQBACD2BgAAtAEAIA0kAgD5CgAhvAYAAMoLADC9BgAA_AcAEL4GAADKCwAwvwYBAIkLACGQB0AApQsAIagHAQCJCwAhrQcBAIkLACGxBwEAiQsAIbIHAQCJCwAhswcBAIkLACG0BwIA-QoAIbUHAQCJCwAhDxMBAJALACEiAQCQCwAhvAYAAMsLADC9BgAA6AcAEL4GAADLCwAwvwYBAIkLACGOB0AA-goAIY8HAQCQCwAhkAdAAKULACG2B0AApQsAIbcHAQCJCwAhuAdAAPoKACG5BwEAiQsAIboHQAD6CgAhuwcBAIkLACEKvAYAAMwLADC9BgAA1AcAEL4GAADMCwAwvwYCAPkKACG8BwEAiQsAIb0HAQCJCwAhvwcAAM0LvwciwAcgALoLACHBBwIA-QoAIcIHQAD6CgAhBwYAAIILACBQAADPCwAgUQAAzwsAIMMGAAAAvwcCxAYAAAC_BwjFBgAAAL8HCMoGAADOC78HIgcGAACCCwAgUAAAzwsAIFEAAM8LACDDBgAAAL8HAsQGAAAAvwcIxQYAAAC_BwjKBgAAzgu_ByIEwwYAAAC_BwLEBgAAAL8HCMUGAAAAvwcIygYAAM8LvwciCrwGAADQCwAwvQYAAMMHABC-BgAA0AsAML8GAgCFCwAhvAcBALELACG9BwEAsQsAIb8HAADRC78HIsAHIADCCwAhwQcCAIULACHCB0AAhgsAIQTDBgAAAL8HAsQGAAAAvwcIxQYAAAC_BwjKBgAAzwu_ByIFvAYAANILADC9BgAAvQcAEL4GAADSCwAw7gYBAIkLACHDBwIA-QoAIQW8BgAA0wsAML0GAACsBwAQvgYAANMLADDuBgEAsQsAIcMHAgCFCwAhDhMBAIkLACG8BgAA1AsAML0GAACmBwAQvgYAANQLADC_BgEAiQsAIfgGAQCJCwAh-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_QGAAA8ACD1BgAAPAAg9gYAADwAIAP0BgAAQAAg9QYAAEAAIPYGAABAACAD9AYAADgAIPUGAAA4ACD2BgAAOAAgBbwGAADsCwAwvQYAAJUGABC-BgAA7AsAMMsGAQCJCwAh4QcBAIkLACEGBAEAkAsAIbwGAADtCwAwvQYAAIEGABC-BgAA7QsAMO0GAQCJCwAh4QcBAIkLACEGvAYAAO4LADC9BgAA7QUAEL4GAADuCwAw6gYBAIkLACHhBwEAiQsAIeIHIADvCwAhBQYAAP0KACBQAADxCwAgUQAA8QsAIMMGIAAAAAHKBiAA8AsAIQUGAAD9CgAgUAAA8QsAIFEAAPELACDDBiAAAAABygYgAPALACECwwYgAAAAAcoGIADxCwAhDQoAAPML5AcivAYAAPILADC9BgAA2QUAEL4GAADyCwAwvwYBAIkLACHlBgAA9gvqByL5BgEAiQsAIZAHQAClCwAhkQdAAKULACHkBwIA-QoAIeYHAAD0C-YHIucHAQCQCwAh6AcEAPULACEHBgAAggsAIFAAAP4LACBRAAD-CwAgwwYAAADkBwLEBgAAAOQHCMUGAAAA5AcIygYAAP0L5AciBwYAAIILACBQAAD8CwAgUQAA_AsAIMMGAAAA5gcCxAYAAADmBwjFBgAAAOYHCMoGAAD7C-YHIg0GAACCCwAgUAAA-gsAIFEAAPoLACB8AACDCwAgfQAA-gsAIMMGBAAAAAHEBgQAAAAExQYEAAAABMYGBAAAAAHHBgQAAAAByAYEAAAAAckGBAAAAAHKBgQA-QsAIQcGAACCCwAgUAAA-AsAIFEAAPgLACDDBgAAAOoHAsQGAAAA6gcIxQYAAADqBwjKBgAA9wvqByIHBgAAggsAIFAAAPgLACBRAAD4CwAgwwYAAADqBwLEBgAAAOoHCMUGAAAA6gcIygYAAPcL6gciBMMGAAAA6gcCxAYAAADqBwjFBgAAAOoHCMoGAAD4C-oHIg0GAACCCwAgUAAA-gsAIFEAAPoLACB8AACDCwAgfQAA-gsAIMMGBAAAAAHEBgQAAAAExQYEAAAABMYGBAAAAAHHBgQAAAAByAYEAAAAAckGBAAAAAHKBgQA-QsAIQjDBgQAAAABxAYEAAAABMUGBAAAAATGBgQAAAABxwYEAAAAAcgGBAAAAAHJBgQAAAABygYEAPoLACEHBgAAggsAIFAAAPwLACBRAAD8CwAgwwYAAADmBwLEBgAAAOYHCMUGAAAA5gcIygYAAPsL5gciBMMGAAAA5gcCxAYAAADmBwjFBgAAAOYHCMoGAAD8C-YHIgcGAACCCwAgUAAA_gsAIFEAAP4LACDDBgAAAOQHAsQGAAAA5AcIxQYAAADkBwjKBgAA_QvkByIEwwYAAADkBwLEBgAAAOQHCMUGAAAA5AcIygYAAP4L5AciEAoAAIAM5AciCwAAhgwAIB0AAIQMACAeAACFDAAgvAYAAP8LADC9BgAAyAUAEL4GAAD_CwAwvwYBALELACHlBgAAgwzqByL5BgEAsQsAIZAHQACpCwAhkQdAAKkLACHkBwIAhQsAIeYHAACBDOYHIucHAQC3CwAh6AcEAIIMACEEwwYAAADkBwLEBgAAAOQHCMUGAAAA5AcIygYAAP4L5AciBMMGAAAA5gcCxAYAAADmBwjFBgAAAOYHCMoGAAD8C-YHIgjDBgQAAAABxAYEAAAABMUGBAAAAATGBgQAAAABxwYEAAAAAcgGBAAAAAHJBgQAAAABygYEAPoLACEEwwYAAADqBwLEBgAAAOoHCMUGAAAA6gcIygYAAPgL6gciA_QGAABnACD1BgAAZwAg9gYAAGcAIAP0BgAAawAg9QYAAGsAIPYGAABrACAD9AYAAGMAIPUGAABjACD2BgAAYwAgBbwGAACHDAAwvQYAAMIFABC-BgAAhwwAMMsGAQCJCwAh0gYCAPkKACEFvAYAAIgMADC9BgAArgUAEL4GAACIDAAwywYBAIkLACHqBgEAiQsAIQW8BgAAiQwAML0GAACaBQAQvgYAAIkMADDLBgEAiQsAIekGAQCJCwAhExMCAPkKACG8BgAAigwAML0GAACGBQAQvgYAAIoMADC_BgEAiQsAIcsGAQCJCwAh2AYBAJALACHlBgAAiwzsByKMB0AA-goAIZAHQAClCwAhqAcBAIkLACGtBwEAiQsAIbIHAQCJCwAhswcBAIkLACG0BwIA-QoAIbUHAQCJCwAh6gcgAO8LACHsBwEAkAsAIe0HQAD6CgAhBwYAAIILACBQAACNDAAgUQAAjQwAIMMGAAAA7AcCxAYAAADsBwjFBgAAAOwHCMoGAACMDOwHIgcGAACCCwAgUAAAjQwAIFEAAI0MACDDBgAAAOwHAsQGAAAA7AcIxQYAAADsBwjKBgAAjAzsByIEwwYAAADsBwLEBgAAAOwHCMUGAAAA7AcIygYAAI0M7AciEbwGAACODAAwvQYAAPIEABC-BgAAjgwAML8GAQCJCwAh0QYBAIkLACHvBgEAkAsAIfkGAQCJCwAhgAcBAJALACGOB0AA-goAIY8HAQCQCwAhkAdAAKULACGRB0AApQsAIckHAQCQCwAh7gcBAIkLACHwBwAAjwzwByLyBwAAkAzyByPzBwIA-woAIQcGAACCCwAgUAAAlAwAIFEAAJQMACDDBgAAAPAHAsQGAAAA8AcIxQYAAADwBwjKBgAAkwzwByIHBgAA_QoAIFAAAJIMACBRAACSDAAgwwYAAADyBwPEBgAAAPIHCcUGAAAA8gcJygYAAJEM8gcjBwYAAP0KACBQAACSDAAgUQAAkgwAIMMGAAAA8gcDxAYAAADyBwnFBgAAAPIHCcoGAACRDPIHIwTDBgAAAPIHA8QGAAAA8gcJxQYAAADyBwnKBgAAkgzyByMHBgAAggsAIFAAAJQMACBRAACUDAAgwwYAAADwBwLEBgAAAPAHCMUGAAAA8AcIygYAAJMM8AciBMMGAAAA8AcCxAYAAADwBwjFBgAAAPAHCMoGAACUDPAHIgW8BgAAlQwAML0GAADeBAAQvgYAAJUMADDRBgEAiQsAIdIGAgD5CgAhDrwGAACWDAAwvQYAAMoEABC-BgAAlgwAML8GAQCJCwAh0wYBAIkLACH4BgIA-QoAIeAHIAC6CwAh9QcAAJcM9Qci9gcgALoLACH3BwAAjwzwByL4ByAAugsAIfkHIAC6CwAh-gcgALoLACH7ByAAugsAIQcGAACCCwAgUAAAmQwAIFEAAJkMACDDBgAAAPUHAsQGAAAA9QcIxQYAAAD1BwjKBgAAmAz1ByIHBgAAggsAIFAAAJkMACBRAACZDAAgwwYAAAD1BwLEBgAAAPUHCMUGAAAA9QcIygYAAJgM9QciBMMGAAAA9QcCxAYAAAD1BwjFBgAAAPUHCMoGAACZDPUHIhILAACfDAAgDAAAnQwAIA0AAJ4MACAZAADrCwAgvAYAAJoMADC9BgAAuQQAEL4GAACaDAAwvwYBALELACHTBgEAsQsAIfgGAgCFCwAh4AcgAMILACH1BwAAmwz1ByL2ByAAwgsAIfcHAACcDPAHIvgHIADCCwAh-QcgAMILACH6ByAAwgsAIfsHIADCCwAhBMMGAAAA9QcCxAYAAAD1BwjFBgAAAPUHCMoGAACZDPUHIgTDBgAAAPAHAsQGAAAA8AcIxQYAAADwBwjKBgAAlAzwByID9AYAABwAIPUGAAAcACD2BgAAHAAgA_QGAAApACD1BgAAKQAg9gYAACkAIAP0BgAAGAAg9QYAABgAIPYGAAAYACAC0wYBAAAAAfUHAAAA9QcCBRMCAPkKACG8BgAAoQwAML0GAACzBAAQvgYAAKEMADDTBgEAiQsAIQgKAACdDAAgCwAAowwAIA0AAKQMACATAgCFCwAhvAYAAKIMADC9BgAAogQAEL4GAACiDAAw0wYBALELACED9AYAACEAIPUGAAAhACD2BgAAIQAgA_QGAAAlACD1BgAAJQAg9gYAACUAIAW8BgAApQwAML0GAACcBAAQvgYAAKUMADDpBgEAiQsAIeoGAQCJCwAhCLwGAACmDAAwvQYAAIgEABC-BgAApgwAML8GAQCJCwAh0wYBAIkLACHvBgEAiQsAIf0HAQCJCwAh_gdAAPoKACEJvAYAAKcMADC9BgAA9AMAEL4GAACnDAAwvwYBAIkLACHTBgEAiQsAIZ4HIAC6CwAh2wcBAIkLACH_BwIA-QoAIYAIAgD5CgAhCgUAAKkMACC8BgAAqAwAML0GAADjAwAQvgYAAKgMADC_BgEAsQsAIdMGAQCxCwAhngcgAMILACHbBwEAsQsAIf8HAgCFCwAhgAgCAIULACED9AYAAA0AIPUGAAANACD2BgAADQAgCbwGAACqDAAwvQYAAN0DABC-BgAAqgwAML8GAQCJCwAhkAdAAKULACGRB0AApQsAIYEIAQCJCwAhgggBAIkLACGDCEAApQsAIQm8BgAAqwwAML0GAADMAwAQvgYAAKsMADC_BgEAsQsAIZAHQACpCwAhkQdAAKkLACGBCAEAsQsAIYIIAQCxCwAhgwhAAKkLACEQvAYAAKwMADC9BgAAxgMAEL4GAACsDAAwvwYBAIkLACGQB0AApQsAIZEHQAClCwAhzQcBAIkLACGECAEAiQsAIYUIAQCJCwAhhggBAJALACGHCAEAkAsAIYgIAQCQCwAhiQhAAPoKACGKCEAA-goAIYsIAQCQCwAhjAgBAJALACELvAYAAK0MADC9BgAAsgMAEL4GAACtDAAwvwYBAIkLACGQB0AApQsAIZEHQAClCwAhzQcBAIkLACGDCEAApQsAIY0IAQCJCwAhjggBAJALACGPCAEAkAsAIQq8BgAArgwAML0GAACeAwAQvgYAAK4MADC_BgQA9QsAIZAHQAClCwAhkAgBAJALACGRCAEAiQsAIZIIAQCJCwAhkwgBAJALACGUCAAAjwsAIAkKAACwDJcIIrwGAACvDAAwvQYAAIoDABC-BgAArwwAML8GAQCJCwAhlQgBAIkLACGXCEAApQsAIZgIQAClCwAhmQggAO8LACEHBgAAggsAIFAAALIMACBRAACyDAAgwwYAAACXCALEBgAAAJcICMUGAAAAlwgIygYAALEMlwgiBwYAAIILACBQAACyDAAgUQAAsgwAIMMGAAAAlwgCxAYAAACXCAjFBgAAAJcICMoGAACxDJcIIgTDBgAAAJcIAsQGAAAAlwgIxQYAAACXCAjKBgAAsgyXCCIFvAYAALMMADC9BgAA9gIAEL4GAACzDAAwvwYBAIkLACHkBwIA-QoAIQYIAAC1DAAgvAYAALQMADC9BgAA5QIAEL4GAAC0DAAwvwYBALELACHkBwIAhQsAIQP0BgAAEgAg9QYAABIAIPYGAAASACAJvAYAALYMADC9BgAA3wIAEL4GAAC2DAAwvwYBAIkLACHlBgAAtwydCCKUBwEAkAsAIc0HAQCJCwAhmggBAIkLACGbCAIA-QoAIQcGAACCCwAgUAAAuQwAIFEAALkMACDDBgAAAJ0IAsQGAAAAnQgIxQYAAACdCAjKBgAAuAydCCIHBgAAggsAIFAAALkMACBRAAC5DAAgwwYAAACdCALEBgAAAJ0ICMUGAAAAnQgIygYAALgMnQgiBMMGAAAAnQgCxAYAAACdCAjFBgAAAJ0ICMoGAAC5DJ0IIg0DAAC8DAAgBQAAvQwAIBwAAIUMACAfAACsCwAgvAYAALoMADC9BgAA0gEAEL4GAAC6DAAwvwYBALELACHlBgAAuwydCCKUBwEAtwsAIc0HAQCxCwAhmggBALELACGbCAIAhQsAIQTDBgAAAJ0IAsQGAAAAnQgIxQYAAACdCAjKBgAAuQydCCIiBAAAiA0AIAsAAJ8MACARAADpCwAgHQAA8wwAIB4AAIkNACAoAACRDQAgLAAAygwAIDAAAIoNACAxAACLDQAgMwAAjA0AIDQAAJ8MACA1AACNDQAgNgAAjQ0AIDcAAOoLACA4AADqCwAgOQAAjg0AIDoAAI8NACA8AACQDQAgPQAAkA0AID4AANEMACA_AADKDAAgvAYAAIcNADC9BgAARAAQvgYAAIcNADC_BgEAsQsAIZAHQACpCwAhkQdAAKkLACGTBwEAsQsAIeAHIADCCwAhowgBALELACGkCCAAwgsAIaUIAQC3CwAhwQgAAEQAIMIIAABEACAD9AYAAHAAIPUGAABwACD2BgAAcAAgC7wGAAC-DAAwvQYAAMkCABC-BgAAvgwAML8GAQCJCwAhlAcBAJALACHNBwEAiQsAIZ0IAQCQCwAhnggBAJALACGfCAEAkAsAIaAIAQCQCwAhoQgBAJALACERAwAAvAwAIAUAAMAMACALAADBDAAgHAAAhAwAICEAAK0LACAvAADCDAAgvAYAAL8MADC9BgAABwAQvgYAAL8MADC_BgEAsQsAIZQHAQC3CwAhzQcBALELACGdCAEAtwsAIZ4IAQC3CwAhnwgBALcLACGgCAEAtwsAIaEIAQC3CwAhA_QGAAAJACD1BgAACQAg9gYAAAkAIAP0BgAAjQEAIPUGAACNAQAg9gYAAI0BACATHQAA1wwAIC4AANgMACC8BgAA1gwAML0GAACwAQAQvgYAANYMADDqBgEAsQsAIfgGAgCFCwAhgwcBALELACGdByAAwgsAIZ4HIADCCwAhnwcBALcLACGgBwEAtwsAIaEHAQC3CwAhogcBALcLACGjBwEAtwsAIaQHIADCCwAhpQcBALcLACHBCAAAsAEAIMIIAACwAQAgBgQAAMQMowgivAYAAMMMADC9BgAAswIAEL4GAADDDAAwkAdAAKULACHNBwEAiQsAIQcGAACCCwAgUAAAxgwAIFEAAMYMACDDBgAAAKMIAsQGAAAAowgIxQYAAACjCAjKBgAAxQyjCCIHBgAAggsAIFAAAMYMACBRAADGDAAgwwYAAACjCALEBgAAAKMICMUGAAAAowgIygYAAMUMowgiBMMGAAAAowgCxAYAAACjCAjFBgAAAKMICMoGAADGDKMIIgu8BgAAxwwAML0GAACfAgAQvgYAAMcMADC_BgEAiQsAIZAHQAClCwAhkQdAAKULACGTBwEAiQsAIeAHIAC6CwAhowgBAIkLACGkCCAAugsAIaUIAQCQCwAhEA4AALwMACApAADJCwAgKwAAygwAICwAAMkMACAtAADLDAAgvAYAAMgMADC9BgAAsgEAEL4GAADIDAAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhqQcBALELACGqBwEAtwsAIasHAgCFCwAhrAcCAIULACGtBwEAsQsAIQP0BgAAugEAIPUGAAC6AQAg9gYAALoBACAD9AYAAMIBACD1BgAAwgEAIPYGAADCAQAgA_QGAACwAQAg9QYAALABACD2BgAAsAEAIAIkAgAAAAGxBwEAAAABDw4AALwMACAkAgCFCwAhPAAAzgwAILwGAADNDAAwvQYAAO8BABC-BgAAzQwAML8GAQCxCwAhkAdAAKkLACGoBwEAsQsAIa0HAQCxCwAhsQcBALELACGyBwEAsQsAIbMHAQCxCwAhtAcCAIULACG1BwEAsQsAIRQTAQC3CwAhFQAA0QwAIBsAANAMACAiAQC3CwAhOwAAvAwAILwGAADPDAAwvQYAAOoBABC-BgAAzwwAML8GAQCxCwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhtgdAAKkLACG3BwEAsQsAIbgHQACGCwAhuQcBALELACG6B0AAhgsAIbsHAQCxCwAhwQgAAOoBACDCCAAA6gEAIBITAQC3CwAhFQAA0QwAIBsAANAMACAiAQC3CwAhOwAAvAwAILwGAADPDAAwvQYAAOoBABC-BgAAzwwAML8GAQCxCwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhtgdAAKkLACG3BwEAsQsAIbgHQACGCwAhuQcBALELACG6B0AAhgsAIbsHAQCxCwAhIgQAAIgNACALAACfDAAgEQAA6QsAIB0AAPMMACAeAACJDQAgKAAAkQ0AICwAAMoMACAwAACKDQAgMQAAiw0AIDMAAIwNACA0AACfDAAgNQAAjQ0AIDYAAI0NACA3AADqCwAgOAAA6gsAIDkAAI4NACA6AACPDQAgPAAAkA0AID0AAJANACA-AADRDAAgPwAAygwAILwGAACHDQAwvQYAAEQAEL4GAACHDQAwvwYBALELACGQB0AAqQsAIZEHQACpCwAhkwcBALELACHgByAAwgsAIaMIAQCxCwAhpAggAMILACGlCAEAtwsAIcEIAABEACDCCAAARAAgA_QGAADvAQAg9QYAAO8BACD2BgAA7wEAIAsyAADQDAAgvAYAANIMADC9BgAA3AEAEL4GAADSDAAwvwYEAIIMACGQB0AAqQsAIZAIAQC3CwAhkQgBALELACGSCAEAsQsAIZMIAQC3CwAhlAgAAMgLACAChAgBAAAAAYUIAQAAAAERAwAAvAwAILwGAADUDAAwvQYAANgBABC-BgAA1AwAML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIc0HAQCxCwAhhAgBALELACGFCAEAsQsAIYYIAQC3CwAhhwgBALcLACGICAEAtwsAIYkIQACGCwAhighAAIYLACGLCAEAtwsAIYwIAQC3CwAhDAMAALwMACC8BgAA1QwAML0GAADUAQAQvgYAANUMADC_BgEAsQsAIZAHQACpCwAhkQdAAKkLACHNBwEAsQsAIYMIQACpCwAhjQgBALELACGOCAEAtwsAIY8IAQC3CwAhER0AANcMACAuAADYDAAgvAYAANYMADC9BgAAsAEAEL4GAADWDAAw6gYBALELACH4BgIAhQsAIYMHAQCxCwAhnQcgAMILACGeByAAwgsAIZ8HAQC3CwAhoAcBALcLACGhBwEAtwsAIaIHAQC3CwAhowcBALcLACGkByAAwgsAIaUHAQC3CwAhEwMAALwMACAFAADADAAgCwAAwQwAIBwAAIQMACAhAACtCwAgLwAAwgwAILwGAAC_DAAwvQYAAAcAEL4GAAC_DAAwvwYBALELACGUBwEAtwsAIc0HAQCxCwAhnQgBALcLACGeCAEAtwsAIZ8IAQC3CwAhoAgBALcLACGhCAEAtwsAIcEIAAAHACDCCAAABwAgEg4AALwMACApAADJCwAgKwAAygwAICwAAMkMACAtAADLDAAgvAYAAMgMADC9BgAAsgEAEL4GAADIDAAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhqQcBALELACGqBwEAtwsAIasHAgCFCwAhrAcCAIULACGtBwEAsQsAIcEIAACyAQAgwggAALIBACAZGwAA0AwAICgAAMkMACAqAAC8DAAgKwAA2AwAILwGAADZDAAwvQYAAMIBABC-BgAA2QwAML8GAQCxCwAh2AYBALcLACHlBgAA2gyKByL5BgEAsQsAIYMHAQC3CwAhhAcBALcLACGFBwAAqgsAIIYHAQC3CwAhhwcBALcLACGIByAAwgsAIYoHAgCFCwAhiwcBALELACGMB0AAhgsAIY0HQACGCwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACEEwwYAAACKBwLEBgAAAIoHCMUGAAAAigcIygYAAL0LigciAoEHAQAAAAGCBwEAAAABBygAAN4MACAsAADdDAAgvAYAANwMADC9BgAAugEAEL4GAADcDAAwgQcBALELACGCBwEAsQsAIRsbAADQDAAgKAAAyQwAICoAALwMACArAADYDAAgvAYAANkMADC9BgAAwgEAEL4GAADZDAAwvwYBALELACHYBgEAtwsAIeUGAADaDIoHIvkGAQCxCwAhgwcBALcLACGEBwEAtwsAIYUHAACqCwAghgcBALcLACGHBwEAtwsAIYgHIADCCwAhigcCAIULACGLBwEAsQsAIYwHQACGCwAhjQdAAIYLACGOB0AAhgsAIY8HAQC3CwAhkAdAAKkLACGRB0AAqQsAIcEIAADCAQAgwggAAMIBACASDgAAvAwAICkAAMkLACArAADKDAAgLAAAyQwAIC0AAMsMACC8BgAAyAwAML0GAACyAQAQvgYAAMgMADC_BgEAsQsAIZAHQACpCwAhqAcBALELACGpBwEAsQsAIaoHAQC3CwAhqwcCAIULACGsBwIAhQsAIa0HAQCxCwAhwQgAALIBACDCCAAAsgEAIAKCBwEAAAABpgcBAAAAAQgoAADeDAAgKQAA4QwAILwGAADgDAAwvQYAALQBABC-BgAA4AwAMIIHAQCxCwAhpgcBALELACGnByAAwgsAIQ4oAADJCwAgvAYAAMcLADC9BgAAgggAEL4GAADHCwAw-AYCAIULACH5BgEAsQsAIYMHAQCxCwAhhQcAAMgLACCNB0AAhgsAIa4HAQCxCwAhrwcAAMgLACCwB0AAhgsAIcEIAACCCAAgwggAAIIIACACywYBAAAAAekGAQAAAAEHBQAA5QwAIAsAAOQMACC8BgAA4wwAML0GAACWAQAQvgYAAOMMADDLBgEAsQsAIekGAQCxCwAhHgUAAK0NACAIAACsDQAgCgAAnA0AIAwAAKMMACANAAClDQAgEgAA1wsAIBoAALwMACAbAADQDAAgHAAAhgwAIB0AAMEMACAkAACNDQAgvAYAAKoNADC9BgAAGAAQvgYAAKoNADC_BgEAsQsAIdEGAQCxCwAh7wYBALcLACH5BgEAsQsAIYAHAQC3CwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACHJBwEAtwsAIe4HAQCxCwAh8AcAAJwM8Aci8gcAAKsN8gcj8wcCAIcLACHBCAAAGAAgwggAABgAIBAHAAC1DQAgCAAAqwsAIAsAAK0NACAhAACtCwAgJgAAwAwAICcAAL0MACC8BgAAtA0AML0GAAANABC-BgAAtA0AML8GAQCxCwAh0wYBALELACHvBgEAsQsAIf0HAQCxCwAh_gdAAIYLACHBCAAADQAgwggAAA0AIAITAgAAAAHLBgEAAAABAssGAQAAAAHqByAAAAABFgsAAOQMACAOAAC8DAAgEwIAhQsAISMAANAMACC8BgAA6AwAML0GAACRAQAQvgYAAOgMADC_BgEAsQsAIcsGAQCxCwAh2AYBALcLACHlBgAA6gzsByKMB0AAhgsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAh6gcgAOkMACHsBwEAtwsAIe0HQACGCwAhAsMGIAAAAAHKBiAA8QsAIQTDBgAAAOwHAsQGAAAA7AcIxQYAAADsBwjKBgAAjQzsByICywYBAAAAAeoGAQAAAAEHCwAA5AwAIB0AANcMACC8BgAA7AwAML0GAACNAQAQvgYAAOwMADDLBgEAsQsAIeoGAQCxCwAhAt8GAQAAAAHhBgAAAOEGAgogAADwDAAgvAYAAO4MADC9BgAAfwAQvgYAAO4MADDfBgEAsQsAIeEGAACzC-EGIuIGAQCxCwAh4wYBALcLACHlBgAA7wzlBiLmBgEAtwsAIQTDBgAAAOUGAsQGAAAA5QYIxQYAAADlBgjKBgAAmgvlBiIPCAAAqwsAIB8AAKwLACAhAACtCwAgIgAArgsAILwGAACoCwAwvQYAAKIBABC-BgAAqAsAML8GAQCxCwAh7wYBALELACHwBkAAqQsAIfEGQACGCwAh8gZAAIYLACHzBgAAqgsAIMEIAACiAQAgwggAAKIBACANBQAA8gwAIB0AAPMMACAgAADwDAAgvAYAAPEMADC9BgAAeQAQvgYAAPEMADC_BgEAsQsAId8GAQCxCwAh6AYAALIL6AYi6QYBALcLACHqBgEAtwsAIesGAACqCwAg7AYBALcLACEQBwAAtQ0AIAgAAKsLACALAACtDQAgIQAArQsAICYAAMAMACAnAAC9DAAgvAYAALQNADC9BgAADQAQvgYAALQNADC_BgEAsQsAIdMGAQCxCwAh7wYBALELACH9BwEAsQsAIf4HQACGCwAhwQgAAA0AIMIIAAANACATAwAAvAwAIAUAAMAMACALAADBDAAgHAAAhAwAICEAAK0LACAvAADCDAAgvAYAAL8MADC9BgAABwAQvgYAAL8MADC_BgEAsQsAIZQHAQC3CwAhzQcBALELACGdCAEAtwsAIZ4IAQC3CwAhnwgBALcLACGgCAEAtwsAIaEIAQC3CwAhwQgAAAcAIMIIAAAHACAD3wYBAAAAAe0GAQAAAAHuBgEAAAABCB4AAPYMACAgAADwDAAgvAYAAPUMADC9BgAAdAAQvgYAAPUMADDfBgEAsQsAIe0GAQCxCwAh7gYBALELACEPAwAAvAwAIAUAAL0MACAcAACFDAAgHwAArAsAILwGAAC6DAAwvQYAANIBABC-BgAAugwAML8GAQCxCwAh5QYAALsMnQgilAcBALcLACHNBwEAsQsAIZoIAQCxCwAhmwgCAIULACHBCAAA0gEAIMIIAADSAQAgAukGAQAAAAHtBgEAAAABBwUAAOUMACAeAAD2DAAgvAYAAPgMADC9BgAAcAAQvgYAAPgMADDpBgEAsQsAIe0GAQCxCwAhAu0GAQAAAAHhBwEAAAABCAQBALcLACEcAAD7DAAgHgAA9gwAILwGAAD6DAAwvQYAAGsAEL4GAAD6DAAw7QYBALELACHhBwEAsQsAIRIKAACADOQHIgsAAIYMACAdAACEDAAgHgAAhQwAILwGAAD_CwAwvQYAAMgFABC-BgAA_wsAML8GAQCxCwAh5QYAAIMM6gci-QYBALELACGQB0AAqQsAIZEHQACpCwAh5AcCAIULACHmBwAAgQzmByLnBwEAtwsAIegHBACCDAAhwQgAAMgFACDCCAAAyAUAIALhBwEAAAAB4gcgAAAAAQLqBgEAAAAB4QcBAAAAAQgcAAD7DAAgHQAA1wwAILwGAAD-DAAwvQYAAGcAEL4GAAD-DAAw6gYBALELACHhBwEAsQsAIeIHIADpDAAhAssGAQAAAAHhBwEAAAABBwsAAOQMACAcAAD7DAAgvAYAAIANADC9BgAAYwAQvgYAAIANADDLBgEAsQsAIeEHAQCxCwAhAyQCAAAAAckHAQAAAAHMBwAAAMwHAhAOAADQDAAgEgAAhA0AICQCAIULACG8BgAAgg0AML0GAABOABC-BgAAgg0AML8GAQCxCwAhkAdAAKkLACGoBwEAsQsAIa0HAQC3CwAhsgcBALELACGzBwEAsQsAIbQHAgCFCwAhtQcBALELACHJBwEAsQsAIcwHAACDDcwHIgTDBgAAAMwHAsQGAAAAzAcIxQYAAADMBwjKBgAA2wvMByIcCgAAlA0AIA8AALwMACAQAADQDAAgEQAAlQ0AIBMAAJYNACAUAACODQAgFQAAjw0AIBYAAJcNACC8BgAAkg0AML0GAABAABC-BgAAkg0AML8GAQCxCwAh0QYBALELACHYBgEAtwsAIeUGAACTDdAHIowHQACpCwAhjQdAAIYLACHOBwEAsQsAIdAHAACqCwAg0QdAAKkLACHSBwEAtwsAIdMHAADICwAg1AcBALcLACHVBwEAtwsAIdYHQACGCwAh1wcBALcLACHBCAAAQAAgwggAAEAAIALJBwEAAAABzQcBAAAAAQcDAAC8DAAgEgAAhA0AILwGAACGDQAwvQYAAEoAEL4GAACGDQAwyQcBALELACHNBwEAsQsAISAEAACIDQAgCwAAnwwAIBEAAOkLACAdAADzDAAgHgAAiQ0AICgAAJENACAsAADKDAAgMAAAig0AIDEAAIsNACAzAACMDQAgNAAAnwwAIDUAAI0NACA2AACNDQAgNwAA6gsAIDgAAOoLACA5AACODQAgOgAAjw0AIDwAAJANACA9AACQDQAgPgAA0QwAID8AAMoMACC8BgAAhw0AML0GAABEABC-BgAAhw0AML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIZMHAQCxCwAh4AcgAMILACGjCAEAsQsAIaQIIADCCwAhpQgBALcLACED9AYAAAMAIPUGAAADACD2BgAAAwAgDwMAALwMACAFAAC9DAAgHAAAhQwAIB8AAKwLACC8BgAAugwAML0GAADSAQAQvgYAALoMADC_BgEAsQsAIeUGAAC7DJ0IIpQHAQC3CwAhzQcBALELACGaCAEAsQsAIZsIAgCFCwAhwQgAANIBACDCCAAA0gEAIAP0BgAA1AEAIPUGAADUAQAg9gYAANQBACAD9AYAANgBACD1BgAA2AEAIPYGAADYAQAgA_QGAADcAQAg9QYAANwBACD2BgAA3AEAIAP0BgAAkQEAIPUGAACRAQAg9gYAAJEBACAD9AYAAEoAIPUGAABKACD2BgAASgAgA_QGAABOACD1BgAATgAg9gYAAE4AIAP0BgAA6gEAIPUGAADqAQAg9gYAAOoBACAD9AYAALIBACD1BgAAsgEAIPYGAACyAQAgGgoAAJQNACAPAAC8DAAgEAAA0AwAIBEAAJUNACATAACWDQAgFAAAjg0AIBUAAI8NACAWAACXDQAgvAYAAJINADC9BgAAQAAQvgYAAJINADC_BgEAsQsAIdEGAQCxCwAh2AYBALcLACHlBgAAkw3QByKMB0AAqQsAIY0HQACGCwAhzgcBALELACHQBwAAqgsAINEHQACpCwAh0gcBALcLACHTBwAAyAsAINQHAQC3CwAh1QcBALcLACHWB0AAhgsAIdcHAQC3CwAhBMMGAAAA0AcCxAYAAADQBwjFBgAAANAHCMoGAADgC9AHIhARAADpCwAgEgAA6gsAIBYAAOsLACC8BgAA5wsAML0GAACbBgAQvgYAAOcLADC_BgEAsQsAIdMGAQCxCwAh_wYBALcLACHbBwEAsQsAId0HAADoC90HIt4HIADCCwAh3wcgAMILACHgByAAwgsAIcEIAACbBgAgwggAAJsGACASCgAAlA0AIA4AALwMACASAADqCwAgEwIAhQsAIbwGAACZDQAwvQYAADwAEL4GAACZDQAwvwYBALELACHRBgEAsQsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbIHAQCxCwAhtQcBALELACHQBwAAqgsAINgHAACqCwAgwQgAADwAIMIIAAA8ACAREgAA1wsAIBMBALELACG8BgAA1gsAML0GAABHABC-BgAA1gsAML8GAQCxCwAh-AYBALELACH6BkAAqQsAIbkHAQCxCwAhxAcCAIULACHFBwEAsQsAIcYHAQC3CwAhxwdAAIYLACHIBwEAtwsAIckHAQC3CwAhwQgAAEcAIMIIAABHACAeBQAArQ0AIAgAAKwNACAKAACcDQAgDAAAowwAIA0AAKUNACASAADXCwAgGgAAvAwAIBsAANAMACAcAACGDAAgHQAAwQwAICQAAI0NACC8BgAAqg0AML0GAAAYABC-BgAAqg0AML8GAQCxCwAh0QYBALELACHvBgEAtwsAIfkGAQCxCwAhgAcBALcLACGOB0AAhgsAIY8HAQC3CwAhkAdAAKkLACGRB0AAqQsAIckHAQC3CwAh7gcBALELACHwBwAAnAzwByLyBwAAqw3yByPzBwIAhwsAIcEIAAAYACDCCAAAGAAgAhMCAAAAAdEGAQAAAAEQCgAAlA0AIA4AALwMACASAADqCwAgEwIAhQsAIbwGAACZDQAwvQYAADwAEL4GAACZDQAwvwYBALELACHRBgEAsQsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbIHAQCxCwAhtQcBALELACHQBwAAqgsAINgHAACqCwAgAtkHAQAAAAHaBwEAAAABBxcAAJQNACAYAACcDQAgvAYAAJsNADC9BgAAOAAQvgYAAJsNADDZBwEAsQsAIdoHAQCxCwAhFAsAAJ8MACAMAACdDAAgDQAAngwAIBkAAOsLACC8BgAAmgwAML0GAAC5BAAQvgYAAJoMADC_BgEAsQsAIdMGAQCxCwAh-AYCAIULACHgByAAwgsAIfUHAACbDPUHIvYHIADCCwAh9wcAAJwM8Aci-AcgAMILACH5ByAAwgsAIfoHIADCCwAh-wcgAMILACHBCAAAuQQAIMIIAAC5BAAgAssGAQAAAAHMBgIAAAABBwsAAOQMACANAACfDQAgvAYAAJ4NADC9BgAALQAQvgYAAJ4NADDLBgEAsQsAIcwGAgCFCwAhEAoAAJ4MACALAAClDQAgDAAApA0AIBMCAIULACEpAgCFCwAhvAYAAKINADC9BgAAJQAQvgYAAKINADDSBgIAhQsAIdMGAQCxCwAh1AYBALELACHWBgAAow3WBiPXBgAAyAsAINgGAQC3CwAhwQgAACUAIMIIAAAlACACzAYCAAAAAdEGAQAAAAEHCgAAnA0AIA0AAJ8NACC8BgAAoQ0AML0GAAApABC-BgAAoQ0AMMwGAgCFCwAh0QYBALELACEOCgAAngwAIAsAAKUNACAMAACkDQAgEwIAhQsAISkCAIULACG8BgAAog0AML0GAAAlABC-BgAAog0AMNIGAgCFCwAh0wYBALELACHUBgEAsQsAIdYGAACjDdYGI9cGAADICwAg2AYBALcLACEEwwYAAADWBgPEBgAAANYGCcUGAAAA1gYJygYAAJUL1gYjCgoAAJ0MACALAACjDAAgDQAApAwAIBMCAIULACG8BgAAogwAML0GAACiBAAQvgYAAKIMADDTBgEAsQsAIcEIAACiBAAgwggAAKIEACAD9AYAAC0AIPUGAAAtACD2BgAALQAgAssGAQAAAAHSBgIAAAABBwsAAOQMACAMAACkDQAgvAYAAKcNADC9BgAAIQAQvgYAAKcNADDLBgEAsQsAIdIGAgCFCwAhAtEGAQAAAAHSBgIAAAABBwoAAJwNACAMAACkDQAgvAYAAKkNADC9BgAAHAAQvgYAAKkNADDRBgEAsQsAIdIGAgCFCwAhHAUAAK0NACAIAACsDQAgCgAAnA0AIAwAAKMMACANAAClDQAgEgAA1wsAIBoAALwMACAbAADQDAAgHAAAhgwAIB0AAMEMACAkAACNDQAgvAYAAKoNADC9BgAAGAAQvgYAAKoNADC_BgEAsQsAIdEGAQCxCwAh7wYBALcLACH5BgEAsQsAIYAHAQC3CwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACHJBwEAtwsAIe4HAQCxCwAh8AcAAJwM8Aci8gcAAKsN8gcj8wcCAIcLACEEwwYAAADyBwPEBgAAAPIHCcUGAAAA8gcJygYAAJIM8gcjDwUAAKkMACAJAACxDQAgCgAAsA2XCCILAACfDAAgJQAAsg0AILwGAACvDQAwvQYAABIAEL4GAACvDQAwvwYBALELACGVCAEAsQsAIZcIQACpCwAhmAhAAKkLACGZCCAA6QwAIcEIAAASACDCCAAAEgAgA_QGAACWAQAg9QYAAJYBACD2BgAAlgEAIAIKAAAAlwgClQgBAAAAAQ0FAACpDAAgCQAAsQ0AIAoAALANlwgiCwAAnwwAICUAALINACC8BgAArw0AML0GAAASABC-BgAArw0AML8GAQCxCwAhlQgBALELACGXCEAAqQsAIZgIQACpCwAhmQggAOkMACEEwwYAAACXCALEBgAAAJcICMUGAAAAlwgIygYAALIMlwgiCAgAALUMACC8BgAAtAwAML0GAADlAgAQvgYAALQMADC_BgEAsQsAIeQHAgCFCwAhwQgAAOUCACDCCAAA5QIAIA8IAACrCwAgHwAArAsAICEAAK0LACAiAACuCwAgvAYAAKgLADC9BgAAogEAEL4GAACoCwAwvwYBALELACHvBgEAsQsAIfAGQACpCwAh8QZAAIYLACHyBkAAhgsAIfMGAACqCwAgwQgAAKIBACDCCAAAogEAIAPTBgEAAAAB7wYBAAAAAf0HAQAAAAEOBwAAtQ0AIAgAAKsLACALAACtDQAgIQAArQsAICYAAMAMACAnAAC9DAAgvAYAALQNADC9BgAADQAQvgYAALQNADC_BgEAsQsAIdMGAQCxCwAh7wYBALELACH9BwEAsQsAIf4HQACGCwAhDAUAAKkMACC8BgAAqAwAML0GAADjAwAQvgYAAKgMADC_BgEAsQsAIdMGAQCxCwAhngcgAMILACHbBwEAsQsAIf8HAgCFCwAhgAgCAIULACHBCAAA4wMAIMIIAADjAwAgAukGAQAAAAHqBgEAAAABBwUAAOUMACAdAADXDAAgvAYAALcNADC9BgAACQAQvgYAALcNADDpBgEAsQsAIeoGAQCxCwAhAgQAAACjCALNBwEAAAABBwMAALwMACAEAAC6DaMIIrwGAAC5DQAwvQYAAAMAEL4GAAC5DQAwkAdAAKkLACHNBwEAsQsAIQTDBgAAAKMIAsQGAAAAowgIxQYAAACjCAjKBgAAxgyjCCIAAAAAAAAFxggCAAAAAc0IAgAAAAHOCAIAAAABzwgCAAAAAdAIAgAAAAEBxghAAAAAAQXGCAIAAAABzQgCAAAAAc4IAgAAAAHPCAIAAAAB0AgCAAAAAQAAAAAAAcYIAQAAAAEFSgAA3xsAIEsAAOUbACDDCAAA4BsAIMQIAADkGwAgyQgAABoAIAVKAADdGwAgSwAA4hsAIMMIAADeGwAgxAgAAOEbACDJCAAAJwAgA0oAAN8bACDDCAAA4BsAIMkIAAAaACADSgAA3RsAIMMIAADeGwAgyQgAACcAIAAAAAAABUoAANUbACBLAADbGwAgwwgAANYbACDECAAA2hsAIMkIAAC2BAAgBUoAANMbACBLAADYGwAgwwgAANQbACDECAAA1xsAIMkIAAAnACADSgAA1RsAIMMIAADWGwAgyQgAALYEACADSgAA0xsAIMMIAADUGwAgyQgAACcAIAAAAAAAAcYIAAAA1gYDAcYIAQAAAAEFSgAAzBsAIEsAANEbACDDCAAAzRsAIMQIAADQGwAgyQgAAJ8EACALSgAA7Q0AMEsAAPINADDDCAAA7g0AMMQIAADvDQAwxQgAAPANACDGCAAA8Q0AMMcIAADxDQAwyAgAAPENADDJCAAA8Q0AMMoIAADzDQAwywgAAPQNADALSgAA4Q0AMEsAAOYNADDDCAAA4g0AMMQIAADjDQAwxQgAAOQNACDGCAAA5Q0AMMcIAADlDQAwyAgAAOUNADDJCAAA5Q0AMMoIAADnDQAwywgAAOgNADACCwAAzA0AIMsGAQAAAAECAAAALwAgSgAA7A0AIAMAAAAvACBKAADsDQAgSwAA6w0AIAFFAADPGwAwCAsAAOQMACANAACfDQAgvAYAAJ4NADC9BgAALQAQvgYAAJ4NADDLBgEAsQsAIcwGAgCFCwAhuQgAAJ0NACACAAAALwAgRQAA6w0AIAIAAADpDQAgRQAA6g0AIAW8BgAA6A0AML0GAADpDQAQvgYAAOgNADDLBgEAsQsAIcwGAgCFCwAhBbwGAADoDQAwvQYAAOkNABC-BgAA6A0AMMsGAQCxCwAhzAYCAIULACEBywYBAMkNACECCwAAyg0AIMsGAQDJDQAhAgsAAMwNACDLBgEAAAABAgoAANUNACDRBgEAAAABAgAAACsAIEoAAPgNACADAAAAKwAgSgAA-A0AIEsAAPcNACABRQAAzhsAMAgKAACcDQAgDQAAnw0AILwGAAChDQAwvQYAACkAEL4GAAChDQAwzAYCAIULACHRBgEAsQsAIboIAACgDQAgAgAAACsAIEUAAPcNACACAAAA9Q0AIEUAAPYNACAFvAYAAPQNADC9BgAA9Q0AEL4GAAD0DQAwzAYCAIULACHRBgEAsQsAIQW8BgAA9A0AML0GAAD1DQAQvgYAAPQNADDMBgIAhQsAIdEGAQCxCwAhAdEGAQDJDQAhAgoAANMNACDRBgEAyQ0AIQIKAADVDQAg0QYBAAAAAQNKAADMGwAgwwgAAM0bACDJCAAAnwQAIARKAADtDQAwwwgAAO4NADDFCAAA8A0AIMkIAADxDQAwBEoAAOENADDDCAAA4g0AMMUIAADkDQAgyQgAAOUNADAAAAABxggAAADhBgIBxggAAADlBgIFSgAAxxsAIEsAAMobACDDCAAAyBsAIMQIAADJGwAgyQgAANMJACADSgAAxxsAIMMIAADIGwAgyQgAANMJACAAAAABxggAAADoBgIFSgAAvBsAIEsAAMUbACDDCAAAvRsAIMQIAADEGwAgyQgAANMJACAHSgAAuhsAIEsAAMIbACDDCAAAuxsAIMQIAADBGwAgxwgAAA0AIMgIAAANACDJCAAADwAgB0oAALgbACBLAAC_GwAgwwgAALkbACDECAAAvhsAIMcIAAAHACDICAAABwAgyQgAALYCACADSgAAvBsAIMMIAAC9GwAgyQgAANMJACADSgAAuhsAIMMIAAC7GwAgyQgAAA8AIANKAAC4GwAgwwgAALkbACDJCAAAtgIAIAAAAAVKAACwGwAgSwAAthsAIMMIAACxGwAgxAgAALUbACDJCAAA0wkAIAVKAACuGwAgSwAAsxsAIMMIAACvGwAgxAgAALIbACDJCAAAzAIAIANKAACwGwAgwwgAALEbACDJCAAA0wkAIANKAACuGwAgwwgAAK8bACDJCAAAzAIAIAAAAAHGCEAAAAABBUoAAKYbACBLAACsGwAgwwgAAKcbACDECAAAqxsAIMkIAAAUACALSgAAtA4AMEsAALkOADDDCAAAtQ4AMMQIAAC2DgAwxQgAALcOACDGCAAAuA4AMMcIAAC4DgAwyAgAALgOADDJCAAAuA4AMMoIAAC6DgAwywgAALsOADALSgAAqA4AMEsAAK0OADDDCAAAqQ4AMMQIAACqDgAwxQgAAKsOACDGCAAArA4AMMcIAACsDgAwyAgAAKwOADDJCAAArA4AMMoIAACuDgAwywgAAK8OADALSgAAnA4AMEsAAKEOADDDCAAAnQ4AMMQIAACeDgAwxQgAAJ8OACDGCAAAoA4AMMcIAACgDgAwyAgAAKAOADDJCAAAoA4AMMoIAACiDgAwywgAAKMOADAF4QYAAADhBgLiBgEAAAAB4wYBAAAAAeUGAAAA5QYC5gYBAAAAAQIAAACBAQAgSgAApw4AIAMAAACBAQAgSgAApw4AIEsAAKYOACABRQAAqhsAMAsgAADwDAAgvAYAAO4MADC9BgAAfwAQvgYAAO4MADDfBgEAsQsAIeEGAACzC-EGIuIGAQCxCwAh4wYBALcLACHlBgAA7wzlBiLmBgEAtwsAIa4IAADtDAAgAgAAAIEBACBFAACmDgAgAgAAAKQOACBFAAClDgAgCbwGAACjDgAwvQYAAKQOABC-BgAAow4AMN8GAQCxCwAh4QYAALML4QYi4gYBALELACHjBgEAtwsAIeUGAADvDOUGIuYGAQC3CwAhCbwGAACjDgAwvQYAAKQOABC-BgAAow4AMN8GAQCxCwAh4QYAALML4QYi4gYBALELACHjBgEAtwsAIeUGAADvDOUGIuYGAQC3CwAhBeEGAAD_DeEGIuIGAQDJDQAh4wYBAN0NACHlBgAAgA7lBiLmBgEA3Q0AIQXhBgAA_w3hBiLiBgEAyQ0AIeMGAQDdDQAh5QYAAIAO5QYi5gYBAN0NACEF4QYAAADhBgLiBgEAAAAB4wYBAAAAAeUGAAAA5QYC5gYBAAAAAQgFAACLDgAgHQAAjA4AIL8GAQAAAAHoBgAAAOgGAukGAQAAAAHqBgEAAAAB6waAAAAAAewGAQAAAAECAAAAewAgSgAAsw4AIAMAAAB7ACBKAACzDgAgSwAAsg4AIAFFAACpGwAwDQUAAPIMACAdAADzDAAgIAAA8AwAILwGAADxDAAwvQYAAHkAEL4GAADxDAAwvwYBAAAAAd8GAQCxCwAh6AYAALIL6AYi6QYBALcLACHqBgEAtwsAIesGAACqCwAg7AYBALcLACECAAAAewAgRQAAsg4AIAIAAACwDgAgRQAAsQ4AIAq8BgAArw4AML0GAACwDgAQvgYAAK8OADC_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_xoAIMkIAAC2AgAgB0oAAPgaACBLAAD9GgAgwwgAAPkaACDECAAA_BoAIMcIAACyAQAgyAgAALIBACDJCAAA9wEAIANKAAD6GgAgwwgAAPsaACDJCAAAtgIAIANKAAD4GgAgwwgAAPkaACDJCAAA9wEAIAAAAAVKAADwGgAgSwAA9hoAIMMIAADxGgAgxAgAAPUaACDJCAAA_wcAIAVKAADuGgAgSwAA8xoAIMMIAADvGgAgxAgAAPIaACDJCAAA9wEAIANKAADwGgAgwwgAAPEaACDJCAAA_wcAIANKAADuGgAgwwgAAO8aACDJCAAA9wEAIAAAAAAABUoAAOUaACBLAADsGgAgwwgAAOYaACDECAAA6xoAIMkIAAABACALSgAAvQ8AMEsAAMIPADDDCAAAvg8AMMQIAAC_DwAwxQgAAMAPACDGCAAAwQ8AMMcIAADBDwAwyAgAAMEPADDJCAAAwQ8AMMoIAADDDwAwywgAAMQPADALSgAAtA8AMEsAALgPADDDCAAAtQ8AMMQIAAC2DwAwxQgAALcPACDGCAAA8A4AMMcIAADwDgAwyAgAAPAOADDJCAAA8A4AMMoIAAC5DwAwywgAAPMOADALSgAAqA8AMEsAAK0PADDDCAAAqQ8AMMQIAACqDwAwxQgAAKsPACDGCAAArA8AMMcIAACsDwAwyAgAAKwPADDJCAAArA8AMMoIAACuDwAwywgAAK8PADALSgAAnA8AMEsAAKEPADDDCAAAnQ8AMMQIAACeDwAwxQgAAJ8PACDGCAAAoA8AMMcIAACgDwAwyAgAAKAPADDJCAAAoA8AMMoIAACiDwAwywgAAKMPADAMHQAAiQ8AIOoGAQAAAAH4BgIAAAABgwcBAAAAAZ0HIAAAAAGeByAAAAABnwcBAAAAAaAHAQAAAAGhBwEAAAABogcBAAAAAaMHAQAAAAGkByAAAAABAgAAAMcBACBKAACnDwAgAwAAAMcBACBKAACnDwAgSwAApg8AIAFFAADqGgAwER0AANcMACAuAADYDAAgvAYAANYMADC9BgAAsAEAEL4GAADWDAAw6gYBAAAAAfgGAgCFCwAhgwcBAAAAAZ0HIADCCwAhngcgAMILACGfBwEAtwsAIaAHAQC3CwAhoQcBALcLACGiBwEAtwsAIaMHAQC3CwAhpAcgAMILACGlBwEAtwsAIQIAAADHAQAgRQAApg8AIAIAAACkDwAgRQAApQ8AIA-8BgAAow8AML0GAACkDwAQvgYAAKMPADDqBgEAsQsAIfgGAgCFCwAhgwcBALELACGdByAAwgsAIZ4HIADCCwAhnwcBALcLACGgBwEAtwsAIaEHAQC3CwAhogcBALcLACGjBwEAtwsAIaQHIADCCwAhpQcBALcLACEPvAYAAKMPADC9BgAApA8AEL4GAACjDwAw6gYBALELACH4BgIAhQsAIYMHAQCxCwAhnQcgAMILACGeByAAwgsAIZ8HAQC3CwAhoAcBALcLACGhBwEAtwsAIaIHAQC3CwAhowcBALcLACGkByAAwgsAIaUHAQC3CwAhC-oGAQDJDQAh-AYCAMENACGDBwEAyQ0AIZ0HIADmDgAhngcgAOYOACGfBwEA3Q0AIaAHAQDdDQAhoQcBAN0NACGiBwEA3Q0AIaMHAQDdDQAhpAcgAOYOACEMHQAAhw8AIOoGAQDJDQAh-AYCAMENACGDBwEAyQ0AIZ0HIADmDgAhngcgAOYOACGfBwEA3Q0AIaAHAQDdDQAhoQcBAN0NACGiBwEA3Q0AIaMHAQDdDQAhpAcgAOYOACEMHQAAiQ8AIOoGAQAAAAH4BgIAAAABgwcBAAAAAZ0HIAAAAAGeByAAAAABnwcBAAAAAaAHAQAAAAGhBwEAAAABogcBAAAAAaMHAQAAAAGkByAAAAABFBsAAPkOACAoAAD7DgAgKgAA-A4AIL8GAQAAAAHYBgEAAAAB5QYAAACKBwL5BgEAAAABgwcBAAAAAYQHAQAAAAGFB4AAAAABhwcBAAAAAYgHIAAAAAGKBwIAAAABiwcBAAAAAYwHQAAAAAGNB0AAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAQIAAADEAQAgSgAAsw8AIAMAAADEAQAgSgAAsw8AIEsAALIPACABRQAA6RoAMBkbAADQDAAgKAAAyQwAICoAALwMACArAADYDAAgvAYAANkMADC9BgAAwgEAEL4GAADZDAAwvwYBAAAAAdgGAQC3CwAh5QYAANoMigci-QYBALELACGDBwEAAAABhAcBALcLACGFBwAAqgsAIIYHAQC3CwAhhwcBALcLACGIByAAwgsAIYoHAgCFCwAhiwcBALELACGMB0AAhgsAIY0HQACGCwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACECAAAAxAEAIEUAALIPACACAAAAsA8AIEUAALEPACAVvAYAAK8PADC9BgAAsA8AEL4GAACvDwAwvwYBALELACHYBgEAtwsAIeUGAADaDIoHIvkGAQCxCwAhgwcBALcLACGEBwEAtwsAIYUHAACqCwAghgcBALcLACGHBwEAtwsAIYgHIADCCwAhigcCAIULACGLBwEAsQsAIYwHQACGCwAhjQdAAIYLACGOB0AAhgsAIY8HAQC3CwAhkAdAAKkLACGRB0AAqQsAIRW8BgAArw8AML0GAACwDwAQvgYAAK8PADC_BgEAsQsAIdgGAQC3CwAh5QYAANoMigci-QYBALELACGDBwEAtwsAIYQHAQC3CwAhhQcAAKoLACCGBwEAtwsAIYcHAQC3CwAhiAcgAMILACGKBwIAhQsAIYsHAQCxCwAhjAdAAIYLACGNB0AAhgsAIY4HQACGCwAhjwcBALcLACGQB0AAqQsAIZEHQACpCwAhEb8GAQDJDQAh2AYBAN0NACHlBgAA5w6KByL5BgEAyQ0AIYMHAQDdDQAhhAcBAN0NACGFB4AAAAABhwcBAN0NACGIByAA5g4AIYoHAgDBDQAhiwcBAMkNACGMB0AAwg0AIY0HQADCDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACEUGwAA6Q4AICgAAOsOACAqAADoDgAgvwYBAMkNACHYBgEA3Q0AIeUGAADnDooHIvkGAQDJDQAhgwcBAN0NACGEBwEA3Q0AIYUHgAAAAAGHBwEA3Q0AIYgHIADmDgAhigcCAMENACGLBwEAyQ0AIYwHQADCDQAhjQdAAMINACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIRQbAAD5DgAgKAAA-w4AICoAAPgOACC_BgEAAAAB2AYBAAAAAeUGAAAAigcC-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-Q8AIAIAAAD3DwAgRQAA-A8AIA0kAgCFCwAhvAYAAPYPADC9BgAA9w8AEL4GAAD2DwAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhrQcBALELACGxBwEAsQsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAhDSQCAIULACG8BgAA9g8AML0GAAD3DwAQvgYAAPYPADC_BgEAsQsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbEHAQCxCwAhsgcBALELACGzBwEAsQsAIbQHAgCFCwAhtQcBALELACEJJAIAwQ0AIb8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACGzBwEAyQ0AIbQHAgDBDQAhtQcBAMkNACEKDgAA5g8AICQCAMENACG_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAhCg4AAOgPACAkAgAAAAG_BgEAAAABkAdAAAAAAagHAQAAAAGtBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAQNKAADRGgAgwwgAANIaACDJCAAAAQAgA0oAAM8aACDDCAAA0BoAIMkIAAABACAESgAA7w8AMMMIAADwDwAwxQgAAPIPACDJCAAA8w8AMAAAAAAAAcYIAAAAvwcCAdAGAQAAAAEAAAAAAAHQBgEAAAABAAAAAAAHSgAAyhoAIEsAAM0aACDDCAAAyxoAIMQIAADMGgAgxwgAAEAAIMgIAABAACDJCAAAQgAgA0oAAMoaACDDCAAAyxoAIMkIAABCACARCgAAmhgAIA8AALMVACAQAACzFQAgEQAAmxgAIBMAAJwYACAUAADzFwAgFQAA9BcAIBYAAIoYACDYBgAAuw0AII0HAAC7DQAg0gcAALsNACDTBwAAuw0AINQHAAC7DQAg1QcAALsNACDWBwAAuw0AINcHAAC7DQAgzAgAAJ0YACAB0AYBAAAAAQAAAAAAAcYIAAAAzAcCBUoAAMIaACBLAADIGgAgwwgAAMMaACDECAAAxxoAIMkIAABCACAHSgAAwBoAIEsAAMUaACDDCAAAwRoAIMQIAADEGgAgxwgAAEQAIMgIAABEACDJCAAAAQAgA0oAAMIaACDDCAAAwxoAIMkIAABCACADSgAAwBoAIMMIAADBGgAgyQgAAAEAIAAAAAVKAAC4GgAgSwAAvhoAIMMIAAC5GgAgxAgAAL0aACDJCAAAQgAgBUoAALYaACBLAAC7GgAgwwgAALcaACDECAAAuhoAIMkIAAABACADSgAAuBoAIMMIAAC5GgAgyQgAAEIAIANKAAC2GgAgwwgAALcaACDJCAAAAQAgAAAAAcYIAAAA0AcCBUoAAO4ZACBLAAC0GgAgwwgAAO8ZACDECAAAsxoAIMkIAACYBgAgBUoAAOwZACBLAACxGgAgwwgAAO0ZACDECAAAsBoAIMkIAAABACAHSgAA6hkAIEsAAK4aACDDCAAA6xkAIMQIAACtGgAgxwgAAEQAIMgIAABEACDJCAAAAQAgB0oAAOgZACBLAACrGgAgwwgAAOkZACDECAAAqhoAIMcIAAA8ACDICAAAPAAgyQgAAD4AIAdKAAC3EQAgSwAAuhEAIMMIAAC4EQAgxAgAALkRACDHCAAARwAgyAgAAEcAIMkIAACTBwAgC0oAAKsRADBLAACwEQAwwwgAAKwRADDECAAArREAMMUIAACuEQAgxggAAK8RADDHCAAArxEAMMgIAACvEQAwyQgAAK8RADDKCAAAsREAMMsIAACyEQAwC0oAAJ8RADBLAACkEQAwwwgAAKARADDECAAAoREAMMUIAACiEQAgxggAAKMRADDHCAAAoxEAMMgIAACjEQAwyQgAAKMRADDKCAAApREAMMsIAACmEQAwB0oAALEQACBLAAC0EAAgwwgAALIQACDECAAAsxAAIMcIAAAYACDICAAAGAAgyQgAABoAIBcFAACcEQAgCAAAmBEAIAoAAJURACAMAACdEQAgDQAAnhEAIBoAAJYRACAbAACXEQAgHAAAmREAIB0AAJoRACAkAACbEQAgvwYBAAAAAdEGAQAAAAHvBgEAAAAB-QYBAAAAAYAHAQAAAAGOB0AAAAABjwcBAAAAAZAHQAAAAAGRB0AAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAgAAABoAIEoAALEQACADAAAAGAAgSgAAsRAAIEsAALUQACAZAAAAGAAgBQAAvxAAIAgAALsQACAKAAC4EAAgDAAAwBAAIA0AAMEQACAaAAC5EAAgGwAAuhAAIBwAALwQACAdAAC9EAAgJAAAvhAAIEUAALUQACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhFwUAAL8QACAIAAC7EAAgCgAAuBAAIAwAAMAQACANAADBEAAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAICQAAL4QACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhAcYIAAAA8AcCAcYIAAAA8gcDBUoAAPgZACBLAACoGgAgwwgAAPkZACDECAAApxoAIMkIAAC2BAAgBUoAAPYZACBLAAClGgAgwwgAAPcZACDECAAApBoAIMkIAAABACAHSgAA9BkAIEsAAKIaACDDCAAA9RkAIMQIAAChGgAgxwgAAEQAIMgIAABEACDJCAAAAQAgB0oAAPIZACBLAACfGgAgwwgAAPMZACDECAAAnhoAIMcIAAASACDICAAAEgAgyQgAABQAIAtKAACHEQAwSwAAjBEAMMMIAACIEQAwxAgAAIkRADDFCAAAihEAIMYIAACLEQAwxwgAAIsRADDICAAAixEAMMkIAACLEQAwyggAAI0RADDLCAAAjhEAMAtKAAD5EAAwSwAA_hAAMMMIAAD6EAAwxAgAAPsQADDFCAAA_BAAIMYIAAD9EAAwxwgAAP0QADDICAAA_RAAMMkIAAD9EAAwyggAAP8QADDLCAAAgBEAMAtKAADnEAAwSwAA7BAAMMMIAADoEAAwxAgAAOkQADDFCAAA6hAAIMYIAADrEAAwxwgAAOsQADDICAAA6xAAMMkIAADrEAAwyggAAO0QADDLCAAA7hAAMAtKAADZEAAwSwAA3hAAMMMIAADaEAAwxAgAANsQADDFCAAA3BAAIMYIAADdEAAwxwgAAN0QADDICAAA3RAAMMkIAADdEAAwyggAAN8QADDLCAAA4BAAMAtKAADLEAAwSwAA0BAAMMMIAADMEAAwxAgAAM0QADDFCAAAzhAAIMYIAADPEAAwxwgAAM8QADDICAAAzxAAMMkIAADPEAAwyggAANEQADDLCAAA0hAAMAtKAADCEAAwSwAAxhAAMMMIAADDEAAwxAgAAMQQADDFCAAAxRAAIMYIAADlDQAwxwgAAOUNADDICAAA5Q0AMMkIAADlDQAwyggAAMcQADDLCAAA6A0AMAINAADNDQAgzAYCAAAAAQIAAAAvACBKAADKEAAgAwAAAC8AIEoAAMoQACBLAADJEAAgAUUAAJ0aADACAAAALwAgRQAAyRAAIAIAAADpDQAgRQAAyBAAIAHMBgIAwQ0AIQINAADLDQAgzAYCAMENACECDQAAzQ0AIMwGAgAAAAECDAAA2BAAINIGAgAAAAECAAAAIwAgSgAA1xAAIAMAAAAjACBKAADXEAAgSwAA1RAAIAFFAACcGgAwCAsAAOQMACAMAACkDQAgvAYAAKcNADC9BgAAIQAQvgYAAKcNADDLBgEAsQsAIdIGAgCFCwAhuwgAAKYNACACAAAAIwAgRQAA1RAAIAIAAADTEAAgRQAA1BAAIAW8BgAA0hAAML0GAADTEAAQvgYAANIQADDLBgEAsQsAIdIGAgCFCwAhBbwGAADSEAAwvQYAANMQABC-BgAA0hAAMMsGAQCxCwAh0gYCAIULACEB0gYCAMENACECDAAA1hAAINIGAgDBDQAhBUoAAJcaACBLAACaGgAgwwgAAJgaACDECAAAmRoAIMkIAACfBAAgAgwAANgQACDSBgIAAAABA0oAAJcaACDDCAAAmBoAIMkIAACfBAAgAgUAAOYQACDpBgEAAAABAgAAAJgBACBKAADlEAAgAwAAAJgBACBKAADlEAAgSwAA4xAAIAFFAACWGgAwCAUAAOUMACALAADkDAAgvAYAAOMMADC9BgAAlgEAEL4GAADjDAAwywYBALELACHpBgEAsQsAIaoIAADiDAAgAgAAAJgBACBFAADjEAAgAgAAAOEQACBFAADiEAAgBbwGAADgEAAwvQYAAOEQABC-BgAA4BAAMMsGAQCxCwAh6QYBALELACEFvAYAAOAQADC9BgAA4RAAEL4GAADgEAAwywYBALELACHpBgEAsQsAIQHpBgEAyQ0AIQIFAADkEAAg6QYBAMkNACEFSgAAkRoAIEsAAJQaACDDCAAAkhoAIMQIAACTGgAgyQgAAA8AIAIFAADmEAAg6QYBAAAAAQNKAACRGgAgwwgAAJIaACDJCAAADwAgEQ4AAPcQACATAgAAAAEjAAD4EAAgvwYBAAAAAdgGAQAAAAHlBgAAAOwHAowHQAAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAB6gcgAAAAAewHAQAAAAHtB0AAAAABAgAAAJMBACBKAAD2EAAgAwAAAJMBACBKAAD2EAAgSwAA8xAAIAFFAACQGgAwGAsAAOQMACAOAAC8DAAgEwIAhQsAISMAANAMACC8BgAA6AwAML0GAACRAQAQvgYAAOgMADC_BgEAAAABywYBALELACHYBgEAtwsAIeUGAADqDOwHIowHQACGCwAhkAdAAKkLACGoBwEAAAABrQcBALELACGyBwEAsQsAIbMHAQCxCwAhtAcCAIULACG1BwEAsQsAIeoHIADpDAAh7AcBALcLACHtB0AAhgsAIasIAADmDAAgrAgAAOcMACACAAAAkwEAIEUAAPMQACACAAAA7xAAIEUAAPAQACATEwIAhQsAIbwGAADuEAAwvQYAAO8QABC-BgAA7hAAML8GAQCxCwAhywYBALELACHYBgEAtwsAIeUGAADqDOwHIowHQACGCwAhkAdAAKkLACGoBwEAsQsAIa0HAQCxCwAhsgcBALELACGzBwEAsQsAIbQHAgCFCwAhtQcBALELACHqByAA6QwAIewHAQC3CwAh7QdAAIYLACETEwIAhQsAIbwGAADuEAAwvQYAAO8QABC-BgAA7hAAML8GAQCxCwAhywYBALELACHYBgEAtwsAIeUGAADqDOwHIowHQACGCwAhkAdAAKkLACGoBwEAsQsAIa0HAQCxCwAhsgcBALELACGzBwEAsQsAIbQHAgCFCwAhtQcBALELACHqByAA6QwAIewHAQC3CwAh7QdAAIYLACEPEwIAwQ0AIb8GAQDJDQAh2AYBAN0NACHlBgAA8hDsByKMB0AAwg0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAh6gcgAPEQACHsBwEA3Q0AIe0HQADCDQAhAcYIIAAAAAEBxggAAADsBwIRDgAA9BAAIBMCAMENACEjAAD1EAAgvwYBAMkNACHYBgEA3Q0AIeUGAADyEOwHIowHQADCDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACGzBwEAyQ0AIbQHAgDBDQAhtQcBAMkNACHqByAA8RAAIewHAQDdDQAh7QdAAMINACEFSgAAiBoAIEsAAI4aACDDCAAAiRoAIMQIAACNGgAgyQgAAAEAIAdKAACGGgAgSwAAixoAIMMIAACHGgAgxAgAAIoaACDHCAAARAAgyAgAAEQAIMkIAAABACARDgAA9xAAIBMCAAAAASMAAPgQACC_BgEAAAAB2AYBAAAAAeUGAAAA7AcCjAdAAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAHqByAAAAAB7AcBAAAAAe0HQAAAAAEDSgAAiBoAIMMIAACJGgAgyQgAAAEAIANKAACGGgAgwwgAAIcaACDJCAAAAQAgAh0AAIYRACDqBgEAAAABAgAAAI8BACBKAACFEQAgAwAAAI8BACBKAACFEQAgSwAAgxEAIAFFAACFGgAwCAsAAOQMACAdAADXDAAgvAYAAOwMADC9BgAAjQEAEL4GAADsDAAwywYBALELACHqBgEAsQsAIa0IAADrDAAgAgAAAI8BACBFAACDEQAgAgAAAIERACBFAACCEQAgBbwGAACAEQAwvQYAAIERABC-BgAAgBEAMMsGAQCxCwAh6gYBALELACEFvAYAAIARADC9BgAAgREAEL4GAACAEQAwywYBALELACHqBgEAsQsAIQHqBgEAyQ0AIQIdAACEEQAg6gYBAMkNACEFSgAAgBoAIEsAAIMaACDDCAAAgRoAIMQIAACCGgAgyQgAALYCACACHQAAhhEAIOoGAQAAAAEDSgAAgBoAIMMIAACBGgAgyQgAALYCACACHAAAlBEAIOEHAQAAAAECAAAAZQAgSgAAkxEAIAMAAABlACBKAACTEQAgSwAAkREAIAFFAAD_GQAwCAsAAOQMACAcAAD7DAAgvAYAAIANADC9BgAAYwAQvgYAAIANADDLBgEAsQsAIeEHAQCxCwAhtAgAAP8MACACAAAAZQAgRQAAkREAIAIAAACPEQAgRQAAkBEAIAW8BgAAjhEAML0GAACPEQAQvgYAAI4RADDLBgEAsQsAIeEHAQCxCwAhBbwGAACOEQAwvQYAAI8RABC-BgAAjhEAMMsGAQCxCwAh4QcBALELACEB4QcBAMkNACECHAAAkhEAIOEHAQDJDQAhBUoAAPoZACBLAAD9GQAgwwgAAPsZACDECAAA_BkAIMkIAADFBQAgAhwAAJQRACDhBwEAAAABA0oAAPoZACDDCAAA-xkAIMkIAADFBQAgA0oAAPgZACDDCAAA-RkAIMkIAAC2BAAgA0oAAPYZACDDCAAA9xkAIMkIAAABACADSgAA9BkAIMMIAAD1GQAgyQgAAAEAIANKAADyGQAgwwgAAPMZACDJCAAAFAAgBEoAAIcRADDDCAAAiBEAMMUIAACKEQAgyQgAAIsRADAESgAA-RAAMMMIAAD6EAAwxQgAAPwQACDJCAAA_RAAMARKAADnEAAwwwgAAOgQADDFCAAA6hAAIMkIAADrEAAwBEoAANkQADDDCAAA2hAAMMUIAADcEAAgyQgAAN0QADAESgAAyxAAMMMIAADMEAAwxQgAAM4QACDJCAAAzxAAMARKAADCEAAwwwgAAMMQADDFCAAAxRAAIMkIAADlDQAwCw4AAJ0QACAkAgAAAAG_BgEAAAABkAdAAAAAAagHAQAAAAGtBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAcwHAAAAzAcCAgAAAFAAIEoAAKoRACADAAAAUAAgSgAAqhEAIEsAAKkRACABRQAA8RkAMBEOAADQDAAgEgAAhA0AICQCAIULACG8BgAAgg0AML0GAABOABC-BgAAgg0AML8GAQAAAAGQB0AAqQsAIagHAQAAAAGtBwEAtwsAIbIHAQCxCwAhswcBALELACG0BwIAhQsAIbUHAQCxCwAhyQcBALELACHMBwAAgw3MByK1CAAAgQ0AIAIAAABQACBFAACpEQAgAgAAAKcRACBFAACoEQAgDiQCAIULACG8BgAAphEAML0GAACnEQAQvgYAAKYRADC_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_BgEAsQsAIdEGAQCxCwAh2AYBALcLACHlBgAAkw3QByKMB0AAqQsAIY0HQACGCwAhzgcBALELACHQBwAAqgsAINEHQACpCwAh0gcBALcLACHTBwAAyAsAINQHAQC3CwAh1QcBALcLACHWB0AAhgsAIdcHAQC3CwAhErwGAADTEQAwvQYAANQRABC-BgAA0xEAML8GAQCxCwAh0QYBALELACHYBgEAtwsAIeUGAACTDdAHIowHQACpCwAhjQdAAIYLACHOBwEAsQsAIdAHAACqCwAg0QdAAKkLACHSBwEAtwsAIdMHAADICwAg1AcBALcLACHVBwEAtwsAIdYHQACGCwAh1wcBALcLACEOvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0weAAAAAAdQHAQDdDQAh1QcBAN0NACHWB0AAwg0AIdcHAQDdDQAhFQoAAKkQACAPAACqEAAgEAAAqxAAIBMAAK0QACAUAACuEAAgFQAArxAAIBYAALAQACC_BgEAyQ0AIdEGAQDJDQAh2AYBAN0NACHlBgAAqBDQByKMB0AAlw4AIY0HQADCDQAhzgcBAMkNACHQB4AAAAAB0QdAAJcOACHTB4AAAAAB1AcBAN0NACHVBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEVCgAAvBEAIA8AAL0RACAQAAC-EQAgEwAAwBEAIBQAAMERACAVAADCEQAgFgAAwxEAIL8GAQAAAAHRBgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHTB4AAAAAB1AcBAAAAAdUHAQAAAAHWB0AAAAAB1wcBAAAAAQNKAADfGQAgwwgAAOAZACDJCAAAmAYAIANKAADdGQAgwwgAAN4ZACDJCAAAAQAgBEoAAMwRADDDCAAAzREAMMUIAADPEQAgyQgAANARADAAAAAFSgAA1RkAIEsAANsZACDDCAAA1hkAIMQIAADaGQAgyQgAAJgGACAFSgAA0xkAIEsAANgZACDDCAAA1BkAIMQIAADXGQAgyQgAALYEACADSgAA1RkAIMMIAADWGQAgyQgAAJgGACADSgAA0xkAIMMIAADUGQAgyQgAALYEACAAAAABxggAAADdBwILSgAA_hEAMEsAAIMSADDDCAAA_xEAMMQIAACAEgAwxQgAAIESACDGCAAAghIAMMcIAACCEgAwyAgAAIISADDJCAAAghIAMMoIAACEEgAwywgAAIUSADALSgAA9REAMEsAAPkRADDDCAAA9hEAMMQIAAD3EQAwxQgAAPgRACDGCAAA0BEAMMcIAADQEQAwyAgAANARADDJCAAA0BEAMMoIAAD6EQAwywgAANMRADALSgAA6REAMEsAAO4RADDDCAAA6hEAMMQIAADrEQAwxQgAAOwRACDGCAAA7REAMMcIAADtEQAwyAgAAO0RADDJCAAA7REAMMoIAADvEQAwywgAAPARADACGAAA4REAINoHAQAAAAECAAAAOgAgSgAA9BEAIAMAAAA6ACBKAAD0EQAgSwAA8xEAIAFFAADSGQAwCBcAAJQNACAYAACcDQAgvAYAAJsNADC9BgAAOAAQvgYAAJsNADDZBwEAsQsAIdoHAQCxCwAhuAgAAJoNACACAAAAOgAgRQAA8xEAIAIAAADxEQAgRQAA8hEAIAW8BgAA8BEAML0GAADxEQAQvgYAAPARADDZBwEAsQsAIdoHAQCxCwAhBbwGAADwEQAwvQYAAPERABC-BgAA8BEAMNkHAQCxCwAh2gcBALELACEB2gcBAMkNACECGAAA3xEAINoHAQDJDQAhAhgAAOERACDaBwEAAAABFQ8AAL0RACAQAAC-EQAgEQAAvxEAIBMAAMARACAUAADBEQAgFQAAwhEAIBYAAMMRACC_BgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHSBwEAAAAB0weAAAAAAdQHAQAAAAHVBwEAAAAB1gdAAAAAAdcHAQAAAAECAAAAQgAgSgAA_REAIAMAAABCACBKAAD9EQAgSwAA_BEAIAFFAADRGQAwAgAAAEIAIEUAAPwRACACAAAA1BEAIEUAAPsRACAOvwYBAMkNACHYBgEA3Q0AIeUGAACoENAHIowHQACXDgAhjQdAAMINACHOBwEAyQ0AIdAHgAAAAAHRB0AAlw4AIdIHAQDdDQAh0weAAAAAAdQHAQDdDQAh1QcBAN0NACHWB0AAwg0AIdcHAQDdDQAhFQ8AAKoQACAQAACrEAAgEQAArBAAIBMAAK0QACAUAACuEAAgFQAArxAAIBYAALAQACC_BgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0gcBAN0NACHTB4AAAAAB1AcBAN0NACHVBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEVDwAAvREAIBAAAL4RACARAAC_EQAgEwAAwBEAIBQAAMERACAVAADCEQAgFgAAwxEAIL8GAQAAAAHYBgEAAAAB5QYAAADQBwKMB0AAAAABjQdAAAAAAc4HAQAAAAHQB4AAAAAB0QdAAAAAAdIHAQAAAAHTB4AAAAAB1AcBAAAAAdUHAQAAAAHWB0AAAAAB1wcBAAAAAQsOAADZEQAgEgAA2hEAIBMCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABtQcBAAAAAdAHgAAAAAHYB4AAAAABAgAAAD4AIEoAAIkSACADAAAAPgAgSgAAiRIAIEsAAIgSACABRQAA0BkAMBEKAACUDQAgDgAAvAwAIBIAAOoLACATAgCFCwAhvAYAAJkNADC9BgAAPAAQvgYAAJkNADC_BgEAAAAB0QYBALELACGQB0AAqQsAIagHAQAAAAGtBwEAsQsAIbIHAQCxCwAhtQcBALELACHQBwAAqgsAINgHAACqCwAgtwgAAJgNACACAAAAPgAgRQAAiBIAIAIAAACGEgAgRQAAhxIAIA0TAgCFCwAhvAYAAIUSADC9BgAAhhIAEL4GAACFEgAwvwYBALELACHRBgEAsQsAIZAHQACpCwAhqAcBALELACGtBwEAsQsAIbIHAQCxCwAhtQcBALELACHQBwAAqgsAINgHAACqCwAgDRMCAIULACG8BgAAhRIAML0GAACGEgAQvgYAAIUSADC_BgEAsQsAIdEGAQCxCwAhkAdAAKkLACGoBwEAsQsAIa0HAQCxCwAhsgcBALELACG1BwEAsQsAIdAHAACqCwAg2AcAAKoLACAJEwIAwQ0AIb8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACG1BwEAyQ0AIdAHgAAAAAHYB4AAAAABCw4AAMoRACASAADLEQAgEwIAwQ0AIb8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACG1BwEAyQ0AIdAHgAAAAAHYB4AAAAABCw4AANkRACASAADaEQAgEwIAAAABvwYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAEESgAA_hEAMMMIAAD_EQAwxQgAAIESACDJCAAAghIAMARKAAD1EQAwwwgAAPYRADDFCAAA-BEAIMkIAADQEQAwBEoAAOkRADDDCAAA6hEAMMUIAADsEQAgyQgAAO0RADAAAAAB0AYBAAAAAQAAAAVKAADLGQAgSwAAzhkAIMMIAADMGQAgxAgAAM0ZACDJCAAAGgAgA0oAAMsZACDDCAAAzBkAIMkIAAAaACAAAAAFSgAAwxkAIEsAAMkZACDDCAAAxBkAIMQIAADIGQAgyQgAAMUFACAFSgAAwRkAIEsAAMYZACDDCAAAwhkAIMQIAADFGQAgyQgAAMwCACADSgAAwxkAIMMIAADEGQAgyQgAAMUFACADSgAAwRkAIMMIAADCGQAgyQgAAMwCACAAAAAFSgAAuRkAIEsAAL8ZACDDCAAAuhkAIMQIAAC-GQAgyQgAAMUFACAFSgAAtxkAIEsAALwZACDDCAAAuBkAIMQIAAC7GQAgyQgAALYCACADSgAAuRkAIMMIAAC6GQAgyQgAAMUFACADSgAAtxkAIMMIAAC4GQAgyQgAALYCACAAAAAAAAHGCAAAAOQHAgHGCAAAAOYHAgXGCAQAAAABzQgEAAAAAc4IBAAAAAHPCAQAAAAB0AgEAAAAAQHGCAAAAOoHAgtKAADFEgAwSwAAyhIAMMMIAADGEgAwxAgAAMcSADDFCAAAyBIAIMYIAADJEgAwxwgAAMkSADDICAAAyRIAMMkIAADJEgAwyggAAMsSADDLCAAAzBIAMAtKAAC5EgAwSwAAvhIAMMMIAAC6EgAwxAgAALsSADDFCAAAvBIAIMYIAAC9EgAwxwgAAL0SADDICAAAvRIAMMkIAAC9EgAwyggAAL8SADDLCAAAwBIAMAtKAACwEgAwSwAAtBIAMMMIAACxEgAwxAgAALISADDFCAAAsxIAIMYIAACLEQAwxwgAAIsRADDICAAAixEAMMkIAACLEQAwyggAALUSADDLCAAAjhEAMAILAACVEgAgywYBAAAAAQIAAABlACBKAAC4EgAgAwAAAGUAIEoAALgSACBLAAC3EgAgAUUAALYZADACAAAAZQAgRQAAtxIAIAIAAACPEQAgRQAAthIAIAHLBgEAyQ0AIQILAACUEgAgywYBAMkNACECCwAAlRIAIMsGAQAAAAEDBAEAAAABHgAAnBIAIO0GAQAAAAECAAAAbQAgSgAAxBIAIAMAAABtACBKAADEEgAgSwAAwxIAIAFFAAC1GQAwCQQBALcLACEcAAD7DAAgHgAA9gwAILwGAAD6DAAwvQYAAGsAEL4GAAD6DAAw7QYBALELACHhBwEAsQsAIbEIAAD5DAAgAgAAAG0AIEUAAMMSACACAAAAwRIAIEUAAMISACAGBAEAtwsAIbwGAADAEgAwvQYAAMESABC-BgAAwBIAMO0GAQCxCwAh4QcBALELACEGBAEAtwsAIbwGAADAEgAwvQYAAMESABC-BgAAwBIAMO0GAQCxCwAh4QcBALELACECBAEA3Q0AIe0GAQDJDQAhAwQBAN0NACEeAACaEgAg7QYBAMkNACEDBAEAAAABHgAAnBIAIO0GAQAAAAEDHQAAoxIAIOoGAQAAAAHiByAAAAABAgAAAGkAIEoAANASACADAAAAaQAgSgAA0BIAIEsAAM8SACABRQAAtBkAMAocAAD7DAAgHQAA1wwAILwGAAD-DAAwvQYAAGcAEL4GAAD-DAAw6gYBALELACHhBwEAsQsAIeIHIADpDAAhsggAAPwMACCzCAAA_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_BgEAsQsAIdEGAQCxCwAh7wYBALcLACH5BgEAsQsAIYAHAQC3CwAhjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhkQdAAKkLACHJBwEAtwsAIe4HAQCxCwAh8AcAAJwM8Aci8gcAAKsN8gcj8wcCAIcLACENvwYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIRcFAAC_EAAgCAAAuxAAIAwAAMAQACANAADBEAAgEgAA9RIAIBoAALkQACAbAAC6EAAgHAAAvBAAIB0AAL0QACAkAAC-EAAgvwYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIRcFAACcEQAgCAAAmBEAIAwAAJ0RACANAACeEQAgEgAA9hIAIBoAAJYRACAbAACXEQAgHAAAmREAIB0AAJoRACAkAACbEQAgvwYBAAAAAe8GAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAg0AANYNACDMBgIAAAABAgAAACsAIEoAAKcTACADAAAAKwAgSgAApxMAIEsAAKYTACABRQAAjhkAMAIAAAArACBFAACmEwAgAgAAAPUNACBFAAClEwAgAcwGAgDBDQAhAg0AANQNACDMBgIAwQ0AIQINAADWDQAgzAYCAAAAAQIMAAD_EgAg0gYCAAAAAQIAAAAeACBKAACzEwAgAwAAAB4AIEoAALMTACBLAACyEwAgAUUAAI0ZADAICgAAnA0AIAwAAKQNACC8BgAAqQ0AML0GAAAcABC-BgAAqQ0AMNEGAQCxCwAh0gYCAIULACG8CAAAqA0AIAIAAAAeACBFAACyEwAgAgAAALATACBFAACxEwAgBbwGAACvEwAwvQYAALATABC-BgAArxMAMNEGAQCxCwAh0gYCAIULACEFvAYAAK8TADC9BgAAsBMAEL4GAACvEwAw0QYBALELACHSBgIAhQsAIQHSBgIAwQ0AIQIMAAD9EgAg0gYCAMENACECDAAA_xIAINIGAgAAAAEESgAAqBMAMMMIAACpEwAwxQgAAKsTACDJCAAArBMAMARKAACfEwAwwwgAAKATADDFCAAAohMAIMkIAADxDQAwBEoAAJMTADDDCAAAlBMAMMUIAACWEwAgyQgAAJcTADAESgAAihMAMMMIAACLEwAwxQgAAI0TACDJCAAA7REAMAAAAAHQBgEAAAABAAAAAAALSgAA2RMAMEsAAN0TADDDCAAA2hMAMMQIAADbEwAwxQgAANwTACDGCAAArBMAMMcIAACsEwAwyAgAAKwTADDJCAAArBMAMMoIAADeEwAwywgAAK8TADALSgAA0BMAMEsAANQTADDDCAAA0RMAMMQIAADSEwAwxQgAANMTACDGCAAAzxAAMMcIAADPEAAwyAgAAM8QADDJCAAAzxAAMMoIAADVEwAwywgAANIQADALSgAAxBMAMEsAAMkTADDDCAAAxRMAMMQIAADGEwAwxQgAAMcTACDGCAAAyBMAMMcIAADIEwAwyAgAAMgTADDJCAAAyBMAMMoIAADKEwAwywgAAMsTADAJCgAA-g0AIAsAAPsNACATAgAAAAEpAgAAAAHTBgEAAAAB1AYBAAAAAdYGAAAA1gYD1waAAAAAAdgGAQAAAAECAAAAJwAgSgAAzxMAIAMAAAAnACBKAADPEwAgSwAAzhMAIAFFAACMGQAwDgoAAJ4MACALAAClDQAgDAAApA0AIBMCAAAAASkCAIULACG8BgAAog0AML0GAAAlABC-BgAAog0AMNIGAgCFCwAh0wYBALELACHUBgEAsQsAIdYGAACjDdYGI9cGAADICwAg2AYBALcLACECAAAAJwAgRQAAzhMAIAIAAADMEwAgRQAAzRMAIAsTAgCFCwAhKQIAhQsAIbwGAADLEwAwvQYAAMwTABC-BgAAyxMAMNIGAgCFCwAh0wYBALELACHUBgEAsQsAIdYGAACjDdYGI9cGAADICwAg2AYBALcLACELEwIAhQsAISkCAIULACG8BgAAyxMAML0GAADMEwAQvgYAAMsTADDSBgIAhQsAIdMGAQCxCwAh1AYBALELACHWBgAAow3WBiPXBgAAyAsAINgGAQC3CwAhBxMCAMENACEpAgDBDQAh0wYBAMkNACHUBgEAyQ0AIdYGAADcDdYGI9cGgAAAAAHYBgEA3Q0AIQkKAADfDQAgCwAA4A0AIBMCAMENACEpAgDBDQAh0wYBAMkNACHUBgEAyQ0AIdYGAADcDdYGI9cGgAAAAAHYBgEA3Q0AIQkKAAD6DQAgCwAA-w0AIBMCAAAAASkCAAAAAdMGAQAAAAHUBgEAAAAB1gYAAADWBgPXBoAAAAAB2AYBAAAAAQILAADeEgAgywYBAAAAAQIAAAAjACBKAADYEwAgAwAAACMAIEoAANgTACBLAADXEwAgAUUAAIsZADACAAAAIwAgRQAA1xMAIAIAAADTEAAgRQAA1hMAIAHLBgEAyQ0AIQILAADdEgAgywYBAMkNACECCwAA3hIAIMsGAQAAAAECCgAA_hIAINEGAQAAAAECAAAAHgAgSgAA4RMAIAMAAAAeACBKAADhEwAgSwAA4BMAIAFFAACKGQAwAgAAAB4AIEUAAOATACACAAAAsBMAIEUAAN8TACAB0QYBAMkNACECCgAA_BIAINEGAQDJDQAhAgoAAP4SACDRBgEAAAABBEoAANkTADDDCAAA2hMAMMUIAADcEwAgyQgAAKwTADAESgAA0BMAMMMIAADREwAwxQgAANMTACDJCAAAzxAAMARKAADEEwAwwwgAAMUTADDFCAAAxxMAIMkIAADIEwAwAAAB0AYBAAAAAQAAAAVKAACCGQAgSwAAiBkAIMMIAACDGQAgxAgAAIcZACDJCAAADwAgBUoAAIAZACBLAACFGQAgwwgAAIEZACDECAAAhBkAIMkIAAC2AgAgA0oAAIIZACDDCAAAgxkAIMkIAAAPACADSgAAgBkAIMMIAACBGQAgyQgAALYCACAAAAAFSgAA9BgAIEsAAP4YACDDCAAA9RgAIMQIAAD9GAAgyQgAAOADACAFSgAA8hgAIEsAAPsYACDDCAAA8xgAIMQIAAD6GAAgyQgAABQAIAtKAACWFAAwSwAAmxQAMMMIAACXFAAwxAgAAJgUADDFCAAAmRQAIMYIAACaFAAwxwgAAJoUADDICAAAmhQAMMkIAACaFAAwyggAAJwUADDLCAAAnRQAMAtKAACNFAAwSwAAkRQAMMMIAACOFAAwxAgAAI8UADDFCAAAkBQAIMYIAADdEAAwxwgAAN0QADDICAAA3RAAMMkIAADdEAAwyggAAJIUADDLCAAA4BAAMAtKAACBFAAwSwAAhhQAMMMIAACCFAAwxAgAAIMUADDFCAAAhBQAIMYIAACFFAAwxwgAAIUUADDICAAAhRQAMMkIAACFFAAwyggAAIcUADDLCAAAiBQAMAtKAAD4EwAwSwAA_BMAMMMIAAD5EwAwxAgAAPoTADDFCAAA-xMAIMYIAACsDgAwxwgAAKwOADDICAAArA4AMMkIAACsDgAwyggAAP0TADDLCAAArw4AMAgdAACMDgAgIAAAig4AIL8GAQAAAAHfBgEAAAAB6AYAAADoBgLqBgEAAAAB6waAAAAAAewGAQAAAAECAAAAewAgSgAAgBQAIAMAAAB7ACBKAACAFAAgSwAA_xMAIAFFAAD5GAAwAgAAAHsAIEUAAP8TACACAAAAsA4AIEUAAP4TACAGvwYBAMkNACHfBgEAyQ0AIegGAACGDugGIuoGAQDdDQAh6waAAAAAAewGAQDdDQAhCB0AAIkOACAgAACHDgAgvwYBAMkNACHfBgEAyQ0AIegGAACGDugGIuoGAQDdDQAh6waAAAAAAewGAQDdDQAhCB0AAIwOACAgAACKDgAgvwYBAAAAAd8GAQAAAAHoBgAAAOgGAuoGAQAAAAHrBoAAAAAB7AYBAAAAAQIeAADVDgAg7QYBAAAAAQIAAAByACBKAACMFAAgAwAAAHIAIEoAAIwUACBLAACLFAAgAUUAAPgYADAIBQAA5QwAIB4AAPYMACC8BgAA-AwAML0GAABwABC-BgAA-AwAMOkGAQCxCwAh7QYBALELACGwCAAA9wwAIAIAAAByACBFAACLFAAgAgAAAIkUACBFAACKFAAgBbwGAACIFAAwvQYAAIkUABC-BgAAiBQAMOkGAQCxCwAh7QYBALELACEFvAYAAIgUADC9BgAAiRQAEL4GAACIFAAw6QYBALELACHtBgEAsQsAIQHtBgEAyQ0AIQIeAADTDgAg7QYBAMkNACECHgAA1Q4AIO0GAQAAAAECCwAA6BIAIMsGAQAAAAECAAAAmAEAIEoAAJUUACADAAAAmAEAIEoAAJUUACBLAACUFAAgAUUAAPcYADACAAAAmAEAIEUAAJQUACACAAAA4RAAIEUAAJMUACABywYBAMkNACECCwAA5xIAIMsGAQDJDQAhAgsAAOgSACDLBgEAAAABAh0AAO4TACDqBgEAAAABAgAAAAsAIEoAAKEUACADAAAACwAgSgAAoRQAIEsAAKAUACABRQAA9hgAMAgFAADlDAAgHQAA1wwAILwGAAC3DQAwvQYAAAkAEL4GAAC3DQAw6QYBALELACHqBgEAsQsAIb8IAAC2DQAgAgAAAAsAIEUAAKAUACACAAAAnhQAIEUAAJ8UACAFvAYAAJ0UADC9BgAAnhQAEL4GAACdFAAw6QYBALELACHqBgEAsQsAIQW8BgAAnRQAML0GAACeFAAQvgYAAJ0UADDpBgEAsQsAIeoGAQCxCwAhAeoGAQDJDQAhAh0AAOwTACDqBgEAyQ0AIQIdAADuEwAg6gYBAAAAAQNKAAD0GAAgwwgAAPUYACDJCAAA4AMAIANKAADyGAAgwwgAAPMYACDJCAAAFAAgBEoAAJYUADDDCAAAlxQAMMUIAACZFAAgyQgAAJoUADAESgAAjRQAMMMIAACOFAAwxQgAAJAUACDJCAAA3RAAMARKAACBFAAwwwgAAIIUADDFCAAAhBQAIMkIAACFFAAwBEoAAPgTADDDCAAA-RMAMMUIAAD7EwAgyQgAAKwOADAAAAAAAAtKAACuFAAwSwAAsxQAMMMIAACvFAAwxAgAALAUADDFCAAAsRQAIMYIAACyFAAwxwgAALIUADDICAAAshQAMMkIAACyFAAwyggAALQUADDLCAAAtRQAMAkIAACjFAAgCwAApRQAICEAAKcUACAmAACkFAAgJwAAphQAIL8GAQAAAAHTBgEAAAAB7wYBAAAAAf4HQAAAAAECAAAADwAgSgAAuRQAIAMAAAAPACBKAAC5FAAgSwAAuBQAIAFFAADxGAAwDwcAALUNACAIAACrCwAgCwAArQ0AICEAAK0LACAmAADADAAgJwAAvQwAILwGAAC0DQAwvQYAAA0AEL4GAAC0DQAwvwYBAAAAAdMGAQCxCwAh7wYBALELACH9BwEAsQsAIf4HQACGCwAhvggAALMNACACAAAADwAgRQAAuBQAIAIAAAC2FAAgRQAAtxQAIAi8BgAAtRQAML0GAAC2FAAQvgYAALUUADC_BgEAsQsAIdMGAQCxCwAh7wYBALELACH9BwEAsQsAIf4HQACGCwAhCLwGAAC1FAAwvQYAALYUABC-BgAAtRQAML8GAQCxCwAh0wYBALELACHvBgEAsQsAIf0HAQCxCwAh_gdAAIYLACEEvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_gdAAMINACEJCAAA8xMAIAsAAPUTACAhAAD3EwAgJgAA9BMAICcAAPYTACC_BgEAyQ0AIdMGAQDJDQAh7wYBAMkNACH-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_QcBAAAAAf4HQAAAAAECAAAADwAgSgAA8BQAIAMAAAAPACBKAADwFAAgSwAA7xQAIAFFAADdGAAwAgAAAA8AIEUAAO8UACACAAAAthQAIEUAAO4UACAEvwYBAMkNACHTBgEAyQ0AIf0HAQDJDQAh_gdAAMINACEJBwAA8hMAIAsAAPUTACAhAAD3EwAgJgAA9BMAICcAAPYTACC_BgEAyQ0AIdMGAQDJDQAh_QcBAMkNACH-B0AAwg0AIQkHAACiFAAgCwAApRQAICEAAKcUACAmAACkFAAgJwAAphQAIL8GAQAAAAHTBgEAAAAB_QcBAAAAAf4HQAAAAAEDSgAA2xgAIMMIAADcGAAgyQgAAOICACAESgAA6BQAMMMIAADpFAAwxQgAAOsUACDJCAAAshQAMARKAADfFAAwwwgAAOAUADDFCAAA4hQAIMkIAACXEwAwA0oAANoUACDDCAAA2xQAIMkIAADTCQAgAAAAAAALSgAA-xQAMEsAAIAVADDDCAAA_BQAMMQIAAD9FAAwxQgAAP4UACDGCAAA_xQAMMcIAAD_FAAwyAgAAP8UADDJCAAA_xQAMMoIAACBFQAwywgAAIIVADAIBQAA8hQAIAoAAACXCAILAADzFAAgJQAA9BQAIL8GAQAAAAGXCEAAAAABmAhAAAAAAZkIIAAAAAECAAAAFAAgSgAAhhUAIAMAAAAUACBKAACGFQAgSwAAhRUAIAFFAADaGAAwDgUAAKkMACAJAACxDQAgCgAAsA2XCCILAACfDAAgJQAAsg0AILwGAACvDQAwvQYAABIAEL4GAACvDQAwvwYBAAAAAZUIAQCxCwAhlwhAAKkLACGYCEAAqQsAIZkIIAAAAAG9CAAArg0AIAIAAAAUACBFAACFFQAgAgAAAIMVACBFAACEFQAgCQoAALANlwgivAYAAIIVADC9BgAAgxUAEL4GAACCFQAwvwYBALELACGVCAEAsQsAIZcIQACpCwAhmAhAAKkLACGZCCAA6QwAIQkKAACwDZcIIrwGAACCFQAwvQYAAIMVABC-BgAAghUAML8GAQCxCwAhlQgBALELACGXCEAAqQsAIZgIQACpCwAhmQggAOkMACEFCgAA1RSXCCK_BgEAyQ0AIZcIQACXDgAhmAhAAJcOACGZCCAA8RAAIQgFAADXFAAgCgAA1RSXCCILAADYFAAgJQAA2RQAIL8GAQDJDQAhlwhAAJcOACGYCEAAlw4AIZkIIADxEAAhCAUAAPIUACAKAAAAlwgCCwAA8xQAICUAAPQUACC_BgEAAAABlwhAAAAAAZgIQAAAAAGZCCAAAAABBEoAAPsUADDDCAAA_BQAMMUIAAD-FAAgyQgAAP8UADAAAdAGAQAAAAEAAAAAAAHGCAAAAJ0IAgVKAADSGAAgSwAA2BgAIMMIAADTGAAgxAgAANcYACDJCAAAAQAgC0oAAKYVADBLAACqFQAwwwgAAKcVADDECAAAqBUAMMUIAACpFQAgxggAAL0SADDHCAAAvRIAMMgIAAC9EgAwyQgAAL0SADDKCAAAqxUAMMsIAADAEgAwC0oAAJ0VADBLAAChFQAwwwgAAJ4VADDECAAAnxUAMMUIAACgFQAgxggAAIUUADDHCAAAhRQAMMgIAACFFAAwyQgAAIUUADDKCAAAohUAMMsIAACIFAAwC0oAAJQVADBLAACYFQAwwwgAAJUVADDECAAAlhUAMMUIAACXFQAgxggAALgOADDHCAAAuA4AMMgIAAC4DgAwyQgAALgOADDKCAAAmRUAMMsIAAC7DgAwAyAAAJIOACDfBgEAAAAB7gYBAAAAAQIAAAB2ACBKAACcFQAgAwAAAHYAIEoAAJwVACBLAACbFQAgAUUAANYYADACAAAAdgAgRQAAmxUAIAIAAAC8DgAgRQAAmhUAIALfBgEAyQ0AIe4GAQDJDQAhAyAAAJAOACDfBgEAyQ0AIe4GAQDJDQAhAyAAAJIOACDfBgEAAAAB7gYBAAAAAQIFAADUDgAg6QYBAAAAAQIAAAByACBKAAClFQAgAwAAAHIAIEoAAKUVACBLAACkFQAgAUUAANUYADACAAAAcgAgRQAApBUAIAIAAACJFAAgRQAAoxUAIAHpBgEAyQ0AIQIFAADSDgAg6QYBAMkNACECBQAA1A4AIOkGAQAAAAEDBAEAAAABHAAAmxIAIOEHAQAAAAECAAAAbQAgSgAArhUAIAMAAABtACBKAACuFQAgSwAArRUAIAFFAADUGAAwAgAAAG0AIEUAAK0VACACAAAAwRIAIEUAAKwVACACBAEA3Q0AIeEHAQDJDQAhAwQBAN0NACEcAACZEgAg4QcBAMkNACEDBAEAAAABHAAAmxIAIOEHAQAAAAEDSgAA0hgAIMMIAADTGAAgyQgAAAEAIARKAACmFQAwwwgAAKcVADDFCAAAqRUAIMkIAAC9EgAwBEoAAJ0VADDDCAAAnhUAMMUIAACgFQAgyQgAAIUUADAESgAAlBUAMMMIAACVFQAwxQgAAJcVACDJCAAAuA4AMBcEAADsFwAgCwAAuhMAIBEAAI0SACAdAADtFwAgHgAA7hcAICgAAPcXACAsAAD4FwAgMAAA7xcAIDEAAPAXACAzAADxFwAgNAAAuhMAIDUAAPIXACA2AADyFwAgNwAAjhIAIDgAAI4SACA5AADzFwAgOgAA9BcAIDwAAPUXACA9AAD1FwAgPgAA9hcAID8AAPgXACClCAAAuw0AIMwIAAD5FwAgAAHQBgEAAAABAAAABUoAAMkYACBLAADQGAAgwwgAAMoYACDECAAAzxgAIMkIAAABACALSgAA3xUAMEsAAOMVADDDCAAA4BUAMMQIAADhFQAwxQgAAOIVACDGCAAAmhQAMMcIAACaFAAwyAgAAJoUADDJCAAAmhQAMMoIAADkFQAwywgAAJ0UADALSgAA1hUAMEsAANoVADDDCAAA1xUAMMQIAADYFQAwxQgAANkVACDGCAAAyRIAMMcIAADJEgAwyAgAAMkSADDJCAAAyRIAMMoIAADbFQAwywgAAMwSADALSgAAzRUAMEsAANEVADDDCAAAzhUAMMQIAADPFQAwxQgAANAVACDGCAAA_RAAMMcIAAD9EAAwyAgAAP0QADDJCAAA_RAAMMoIAADSFQAwywgAAIARADAHSgAAyBUAIEsAAMsVACDDCAAAyRUAIMQIAADKFQAgxwgAALABACDICAAAsAEAIMkIAADHAQAgC0oAAL8VADBLAADDFQAwwwgAAMAVADDECAAAwRUAMMUIAADCFQAgxggAAKwOADDHCAAArA4AMMgIAACsDgAwyQgAAKwOADDKCAAAxBUAMMsIAACvDgAwCAUAAIsOACAgAACKDgAgvwYBAAAAAd8GAQAAAAHoBgAAAOgGAukGAQAAAAHrBoAAAAAB7AYBAAAAAQIAAAB7ACBKAADHFQAgAwAAAHsAIEoAAMcVACBLAADGFQAgAUUAAM4YADACAAAAewAgRQAAxhUAIAIAAACwDgAgRQAAxRUAIAa_BgEAyQ0AId8GAQDJDQAh6AYAAIYO6AYi6QYBAN0NACHrBoAAAAAB7AYBAN0NACEIBQAAiA4AICAAAIcOACC_BgEAyQ0AId8GAQDJDQAh6AYAAIYO6AYi6QYBAN0NACHrBoAAAAAB7AYBAN0NACEIBQAAiw4AICAAAIoOACC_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_hYAMMsIAADuEAAwC0oAAPAWADBLAAD0FgAwwwgAAPEWADDECAAA8hYAMMUIAADzFgAgxggAANARADDHCAAA0BEAMMgIAADQEQAwyQgAANARADDKCAAA9RYAMMsIAADTEQAwC0oAAOcWADBLAADrFgAwwwgAAOgWADDECAAA6RYAMMUIAADqFgAgxggAANARADDHCAAA0BEAMMgIAADQEQAwyQgAANARADDKCAAA7BYAMMsIAADTEQAwC0oAAN4WADBLAADiFgAwwwgAAN8WADDECAAA4BYAMMUIAADhFgAgxggAAK8RADDHCAAArxEAMMgIAACvEQAwyQgAAK8RADDKCAAA4xYAMMsIAACyEQAwC0oAANUWADBLAADZFgAwwwgAANYWADDECAAA1xYAMMUIAADYFgAgxggAAIISADDHCAAAghIAMMgIAACCEgAwyQgAAIISADDKCAAA2hYAMMsIAACFEgAwC0oAAMwWADBLAADQFgAwwwgAAM0WADDECAAAzhYAMMUIAADPFgAgxggAAKMRADDHCAAAoxEAMMgIAACjEQAwyQgAAKMRADDKCAAA0RYAMMsIAACmEQAwC0oAAMMWADBLAADHFgAwwwgAAMQWADDECAAAxRYAMMUIAADGFgAgxggAALsWADDHCAAAuxYAMMgIAAC7FgAwyQgAALsWADDKCAAAyBYAMMsIAAC-FgAwC0oAALcWADBLAAC8FgAwwwgAALgWADDECAAAuRYAMMUIAAC6FgAgxggAALsWADDHCAAAuxYAMMgIAAC7FgAwyQgAALsWADDKCAAAvRYAMMsIAAC-FgAwC0oAAK4WADBLAACyFgAwwwgAAK8WADDECAAAsBYAMMUIAACxFgAgxggAAPMPADDHCAAA8w8AMMgIAADzDwAwyQgAAPMPADDKCAAAsxYAMMsIAAD2DwAwC0oAAKIWADBLAACnFgAwwwgAAKMWADDECAAApBYAMMUIAAClFgAgxggAAKYWADDHCAAAphYAMMgIAACmFgAwyQgAAKYWADDKCAAAqBYAMMsIAACpFgAwC0oAAJkWADBLAACdFgAwwwgAAJoWADDECAAAmxYAMMUIAACcFgAgxggAAKwPADDHCAAArA8AMMgIAACsDwAwyQgAAKwPADDKCAAAnhYAMMsIAACvDwAwC0oAAJAWADBLAACUFgAwwwgAAJEWADDECAAAkhYAMMUIAACTFgAgxggAAKwPADDHCAAArA8AMMgIAACsDwAwyQgAAKwPADDKCAAAlRYAMMsIAACvDwAwFCgAAPsOACAqAAD4DgAgKwAA-g4AIL8GAQAAAAHYBgEAAAAB5QYAAACKBwL5BgEAAAABgwcBAAAAAYQHAQAAAAGFB4AAAAABhgcBAAAAAYcHAQAAAAGIByAAAAABigcCAAAAAYsHAQAAAAGMB0AAAAABjQdAAAAAAY4HQAAAAAGQB0AAAAABkQdAAAAAAQIAAADEAQAgSgAAmBYAIAMAAADEAQAgSgAAmBYAIEsAAJcWACABRQAAwxgAMAIAAADEAQAgRQAAlxYAIAIAAACwDwAgRQAAlhYAIBG_BgEAyQ0AIdgGAQDdDQAh5QYAAOcOigci-QYBAMkNACGDBwEA3Q0AIYQHAQDdDQAhhQeAAAAAAYYHAQDdDQAhhwcBAN0NACGIByAA5g4AIYoHAgDBDQAhiwcBAMkNACGMB0AAwg0AIY0HQADCDQAhjgdAAMINACGQB0AAlw4AIZEHQACXDgAhFCgAAOsOACAqAADoDgAgKwAA6g4AIL8GAQDJDQAh2AYBAN0NACHlBgAA5w6KByL5BgEAyQ0AIYMHAQDdDQAhhAcBAN0NACGFB4AAAAABhgcBAN0NACGHBwEA3Q0AIYgHIADmDgAhigcCAMENACGLBwEAyQ0AIYwHQADCDQAhjQdAAMINACGOB0AAwg0AIZAHQACXDgAhkQdAAJcOACEUKAAA-w4AICoAAPgOACArAAD6DgAgvwYBAAAAAdgGAQAAAAHlBgAAAIoHAvkGAQAAAAGDBwEAAAABhAcBAAAAAYUHgAAAAAGGBwEAAAABhwcBAAAAAYgHIAAAAAGKBwIAAAABiwcBAAAAAYwHQAAAAAGNB0AAAAABjgdAAAAAAZAHQAAAAAGRB0AAAAABFBsAAPkOACAoAAD7DgAgKwAA-g4AIL8GAQAAAAHYBgEAAAAB5QYAAACKBwL5BgEAAAABgwcBAAAAAYQHAQAAAAGFB4AAAAABhgcBAAAAAYcHAQAAAAGIByAAAAABigcCAAAAAYwHQAAAAAGNB0AAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAQIAAADEAQAgSgAAoRYAIAMAAADEAQAgSgAAoRYAIEsAAKAWACABRQAAwhgAMAIAAADEAQAgRQAAoBYAIAIAAACwDwAgRQAAnxYAIBG_BgEAyQ0AIdgGAQDdDQAh5QYAAOcOigci-QYBAMkNACGDBwEA3Q0AIYQHAQDdDQAhhQeAAAAAAYYHAQDdDQAhhwcBAN0NACGIByAA5g4AIYoHAgDBDQAhjAdAAMINACGNB0AAwg0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhFBsAAOkOACAoAADrDgAgKwAA6g4AIL8GAQDJDQAh2AYBAN0NACHlBgAA5w6KByL5BgEAyQ0AIYMHAQDdDQAhhAcBAN0NACGFB4AAAAABhgcBAN0NACGHBwEA3Q0AIYgHIADmDgAhigcCAMENACGMB0AAwg0AIY0HQADCDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACEUGwAA-Q4AICgAAPsOACArAAD6DgAgvwYBAAAAAdgGAQAAAAHlBgAAAIoHAvkGAQAAAAGDBwEAAAABhAcBAAAAAYUHgAAAAAGGBwEAAAABhwcBAAAAAYgHIAAAAAGKBwIAAAABjAdAAAAAAY0HQAAAAAGOB0AAAAABjwcBAAAAAZAHQAAAAAGRB0AAAAABCykAAMoPACArAADMDwAgLAAAyw8AIC0AAM0PACC_BgEAAAABkAdAAAAAAagHAQAAAAGpBwEAAAABqgcBAAAAAasHAgAAAAGsBwIAAAABAgAAAPcBACBKAACtFgAgAwAAAPcBACBKAACtFgAgSwAArBYAIAFFAADBGAAwEA4AALwMACApAADJCwAgKwAAygwAICwAAMkMACAtAADLDAAgvAYAAMgMADC9BgAAsgEAEL4GAADIDAAwvwYBAAAAAZAHQACpCwAhqAcBAAAAAakHAQAAAAGqBwEAAAABqwcCAIULACGsBwIAhQsAIa0HAQCxCwAhAgAAAPcBACBFAACsFgAgAgAAAKoWACBFAACrFgAgC7wGAACpFgAwvQYAAKoWABC-BgAAqRYAML8GAQCxCwAhkAdAAKkLACGoBwEAsQsAIakHAQCxCwAhqgcBALcLACGrBwIAhQsAIawHAgCFCwAhrQcBALELACELvAYAAKkWADC9BgAAqhYAEL4GAACpFgAwvwYBALELACGQB0AAqQsAIagHAQCxCwAhqQcBALELACGqBwEAtwsAIasHAgCFCwAhrAcCAIULACGtBwEAsQsAIQe_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIQspAACYDwAgKwAAmg8AICwAAJkPACAtAACbDwAgvwYBAMkNACGQB0AAlw4AIagHAQDJDQAhqQcBAMkNACGqBwEA3Q0AIasHAgDBDQAhrAcCAMENACELKQAAyg8AICsAAMwPACAsAADLDwAgLQAAzQ8AIL8GAQAAAAGQB0AAAAABqAcBAAAAAakHAQAAAAGqBwEAAAABqwcCAAAAAawHAgAAAAEKJAIAAAABPAAA5w8AIL8GAQAAAAGQB0AAAAABqAcBAAAAAbEHAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAABAgAAAPEBACBKAAC2FgAgAwAAAPEBACBKAAC2FgAgSwAAtRYAIAFFAADAGAAwAgAAAPEBACBFAAC1FgAgAgAAAPcPACBFAAC0FgAgCSQCAMENACG_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGxBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAhCiQCAMENACE8AADlDwAgvwYBAMkNACGQB0AAlw4AIagHAQDJDQAhsQcBAMkNACGyBwEAyQ0AIbMHAQDJDQAhtAcCAMENACG1BwEAyQ0AIQokAgAAAAE8AADnDwAgvwYBAAAAAZAHQAAAAAGoBwEAAAABsQcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAENEwEAAAABFQAA_Q8AICIBAAAAATsAAPsPACC_BgEAAAABjgdAAAAAAZAHQAAAAAG2B0AAAAABtwcBAAAAAbgHQAAAAAG5BwEAAAABugdAAAAAAbsHAQAAAAECAAAA7AEAIEoAAMIWACADAAAA7AEAIEoAAMIWACBLAADBFgAgAUUAAL8YADASEwEAtwsAIRUAANEMACAbAADQDAAgIgEAtwsAITsAALwMACC8BgAAzwwAML0GAADqAQAQvgYAAM8MADC_BgEAAAABjgdAAIYLACGPBwEAtwsAIZAHQACpCwAhtgdAAKkLACG3BwEAsQsAIbgHQACGCwAhuQcBALELACG6B0AAhgsAIbsHAQCxCwAhAgAAAOwBACBFAADBFgAgAgAAAL8WACBFAADAFgAgDxMBALcLACEiAQC3CwAhvAYAAL4WADC9BgAAvxYAEL4GAAC-FgAwvwYBALELACGOB0AAhgsAIY8HAQC3CwAhkAdAAKkLACG2B0AAqQsAIbcHAQCxCwAhuAdAAIYLACG5BwEAsQsAIboHQACGCwAhuwcBALELACEPEwEAtwsAISIBALcLACG8BgAAvhYAML0GAAC_FgAQvgYAAL4WADC_BgEAsQsAIY4HQACGCwAhjwcBALcLACGQB0AAqQsAIbYHQACpCwAhtwcBALELACG4B0AAhgsAIbkHAQCxCwAhugdAAIYLACG7BwEAsQsAIQsTAQDdDQAhIgEA3Q0AIb8GAQDJDQAhjgdAAMINACGQB0AAlw4AIbYHQACXDgAhtwcBAMkNACG4B0AAwg0AIbkHAQDJDQAhugdAAMINACG7BwEAyQ0AIQ0TAQDdDQAhFQAA7g8AICIBAN0NACE7AADsDwAgvwYBAMkNACGOB0AAwg0AIZAHQACXDgAhtgdAAJcOACG3BwEAyQ0AIbgHQADCDQAhuQcBAMkNACG6B0AAwg0AIbsHAQDJDQAhDRMBAAAAARUAAP0PACAiAQAAAAE7AAD7DwAgvwYBAAAAAY4HQAAAAAGQB0AAAAABtgdAAAAAAbcHAQAAAAG4B0AAAAABuQcBAAAAAboHQAAAAAG7BwEAAAABDRMBAAAAARUAAP0PACAbAAD8DwAgIgEAAAABvwYBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAbYHQAAAAAG3BwEAAAABuAdAAAAAAbkHAQAAAAG6B0AAAAABAgAAAOwBACBKAADLFgAgAwAAAOwBACBKAADLFgAgSwAAyhYAIAFFAAC-GAAwAgAAAOwBACBFAADKFgAgAgAAAL8WACBFAADJFgAgCxMBAN0NACEiAQDdDQAhvwYBAMkNACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACG2B0AAlw4AIbcHAQDJDQAhuAdAAMINACG5BwEAyQ0AIboHQADCDQAhDRMBAN0NACEVAADuDwAgGwAA7Q8AICIBAN0NACG_BgEAyQ0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIbYHQACXDgAhtwcBAMkNACG4B0AAwg0AIbkHAQDJDQAhugdAAMINACENEwEAAAABFQAA_Q8AIBsAAPwPACAiAQAAAAG_BgEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABtgdAAAAAAbcHAQAAAAG4B0AAAAABuQcBAAAAAboHQAAAAAELEgAAnBAAICQCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAHJBwEAAAABzAcAAADMBwICAAAAUAAgSgAA1BYAIAMAAABQACBKAADUFgAgSwAA0xYAIAFFAAC9GAAwAgAAAFAAIEUAANMWACACAAAApxEAIEUAANIWACAKJAIAwQ0AIb8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIbIHAQDJDQAhswcBAMkNACG0BwIAwQ0AIbUHAQDJDQAhyQcBAMkNACHMBwAAmRDMByILEgAAmhAAICQCAMENACG_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGyBwEAyQ0AIbMHAQDJDQAhtAcCAMENACG1BwEAyQ0AIckHAQDJDQAhzAcAAJkQzAciCxIAAJwQACAkAgAAAAG_BgEAAAABkAdAAAAAAagHAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAByQcBAAAAAcwHAAAAzAcCCwoAANgRACASAADaEQAgEwIAAAABvwYBAAAAAdEGAQAAAAGQB0AAAAABqAcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAECAAAAPgAgSgAA3RYAIAMAAAA-ACBKAADdFgAgSwAA3BYAIAFFAAC8GAAwAgAAAD4AIEUAANwWACACAAAAhhIAIEUAANsWACAJEwIAwQ0AIb8GAQDJDQAh0QYBAMkNACGQB0AAlw4AIagHAQDJDQAhsgcBAMkNACG1BwEAyQ0AIdAHgAAAAAHYB4AAAAABCwoAAMkRACASAADLEQAgEwIAwQ0AIb8GAQDJDQAh0QYBAMkNACGQB0AAlw4AIagHAQDJDQAhsgcBAMkNACG1BwEAyQ0AIdAHgAAAAAHYB4AAAAABCwoAANgRACASAADaEQAgEwIAAAABvwYBAAAAAdEGAQAAAAGQB0AAAAABqAcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAECEgAAoxAAIMkHAQAAAAECAAAATAAgSgAA5hYAIAMAAABMACBKAADmFgAgSwAA5RYAIAFFAAC7GAAwAgAAAEwAIEUAAOUWACACAAAAsxEAIEUAAOQWACAByQcBAMkNACECEgAAoRAAIMkHAQDJDQAhAhIAAKMQACDJBwEAAAABFQoAALwRACAPAAC9EQAgEQAAvxEAIBMAAMARACAUAADBEQAgFQAAwhEAIBYAAMMRACC_BgEAAAAB0QYBAAAAAdgGAQAAAAHlBgAAANAHAowHQAAAAAGNB0AAAAABzgcBAAAAAdAHgAAAAAHRB0AAAAAB0gcBAAAAAdMHgAAAAAHUBwEAAAAB1gdAAAAAAdcHAQAAAAECAAAAQgAgSgAA7xYAIAMAAABCACBKAADvFgAgSwAA7hYAIAFFAAC6GAAwAgAAAEIAIEUAAO4WACACAAAA1BEAIEUAAO0WACAOvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0gcBAN0NACHTB4AAAAAB1AcBAN0NACHWB0AAwg0AIdcHAQDdDQAhFQoAAKkQACAPAACqEAAgEQAArBAAIBMAAK0QACAUAACuEAAgFQAArxAAIBYAALAQACC_BgEAyQ0AIdEGAQDJDQAh2AYBAN0NACHlBgAAqBDQByKMB0AAlw4AIY0HQADCDQAhzgcBAMkNACHQB4AAAAAB0QdAAJcOACHSBwEA3Q0AIdMHgAAAAAHUBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEVCgAAvBEAIA8AAL0RACARAAC_EQAgEwAAwBEAIBQAAMERACAVAADCEQAgFgAAwxEAIL8GAQAAAAHRBgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHSBwEAAAAB0weAAAAAAdQHAQAAAAHWB0AAAAAB1wcBAAAAARUKAAC8EQAgEAAAvhEAIBEAAL8RACATAADAEQAgFAAAwREAIBUAAMIRACAWAADDEQAgvwYBAAAAAdEGAQAAAAHYBgEAAAAB5QYAAADQBwKMB0AAAAABjQdAAAAAAdAHgAAAAAHRB0AAAAAB0gcBAAAAAdMHgAAAAAHUBwEAAAAB1QcBAAAAAdYHQAAAAAHXBwEAAAABAgAAAEIAIEoAAPgWACADAAAAQgAgSgAA-BYAIEsAAPcWACABRQAAuRgAMAIAAABCACBFAAD3FgAgAgAAANQRACBFAAD2FgAgDr8GAQDJDQAh0QYBAMkNACHYBgEA3Q0AIeUGAACoENAHIowHQACXDgAhjQdAAMINACHQB4AAAAAB0QdAAJcOACHSBwEA3Q0AIdMHgAAAAAHUBwEA3Q0AIdUHAQDdDQAh1gdAAMINACHXBwEA3Q0AIRUKAACpEAAgEAAAqxAAIBEAAKwQACATAACtEAAgFAAArhAAIBUAAK8QACAWAACwEAAgvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIdAHgAAAAAHRB0AAlw4AIdIHAQDdDQAh0weAAAAAAdQHAQDdDQAh1QcBAN0NACHWB0AAwg0AIdcHAQDdDQAhFQoAALwRACAQAAC-EQAgEQAAvxEAIBMAAMARACAUAADBEQAgFQAAwhEAIBYAAMMRACC_BgEAAAAB0QYBAAAAAdgGAQAAAAHlBgAAANAHAowHQAAAAAGNB0AAAAAB0AeAAAAAAdEHQAAAAAHSBwEAAAAB0weAAAAAAdQHAQAAAAHVBwEAAAAB1gdAAAAAAdcHAQAAAAERCwAA7xIAIA4AAPcQACATAgAAAAG_BgEAAAABywYBAAAAAdgGAQAAAAHlBgAAAOwHAowHQAAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAB6gcgAAAAAe0HQAAAAAECAAAAkwEAIEoAAIEXACADAAAAkwEAIEoAAIEXACBLAACAFwAgAUUAALgYADACAAAAkwEAIEUAAIAXACACAAAA7xAAIEUAAP8WACAPEwIAwQ0AIb8GAQDJDQAhywYBAMkNACHYBgEA3Q0AIeUGAADyEOwHIowHQADCDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACGzBwEAyQ0AIbQHAgDBDQAhtQcBAMkNACHqByAA8RAAIe0HQADCDQAhEQsAAO4SACAOAAD0EAAgEwIAwQ0AIb8GAQDJDQAhywYBAMkNACHYBgEA3Q0AIeUGAADyEOwHIowHQADCDQAhkAdAAJcOACGoBwEAyQ0AIa0HAQDJDQAhsgcBAMkNACGzBwEAyQ0AIbQHAgDBDQAhtQcBAMkNACHqByAA8RAAIe0HQADCDQAhEQsAAO8SACAOAAD3EAAgEwIAAAABvwYBAAAAAcsGAQAAAAHYBgEAAAAB5QYAAADsBwKMB0AAAAABkAdAAAAAAagHAQAAAAGtBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAeoHIAAAAAHtB0AAAAABEQsAAO8SACATAgAAAAEjAAD4EAAgvwYBAAAAAcsGAQAAAAHYBgEAAAAB5QYAAADsBwKMB0AAAAABkAdAAAAAAagHAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAB6gcgAAAAAewHAQAAAAHtB0AAAAABAgAAAJMBACBKAACKFwAgAwAAAJMBACBKAACKFwAgSwAAiRcAIAFFAAC3GAAwAgAAAJMBACBFAACJFwAgAgAAAO8QACBFAACIFwAgDxMCAMENACG_BgEAyQ0AIcsGAQDJDQAh2AYBAN0NACHlBgAA8hDsByKMB0AAwg0AIZAHQACXDgAhqAcBAMkNACGyBwEAyQ0AIbMHAQDJDQAhtAcCAMENACG1BwEAyQ0AIeoHIADxEAAh7AcBAN0NACHtB0AAwg0AIRELAADuEgAgEwIAwQ0AISMAAPUQACC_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_BgQAAAABkAdAAAAAAZEIAQAAAAGSCAEAAAABkwgBAAAAAZQIgAAAAAECAAAA3gEAIEoAAKgXACADAAAA3gEAIEoAAKgXACBLAACnFwAgAUUAALQYADALMgAA0AwAILwGAADSDAAwvQYAANwBABC-BgAA0gwAML8GBAAAAAGQB0AAqQsAIZAIAQC3CwAhkQgBALELACGSCAEAsQsAIZMIAQC3CwAhlAgAAMgLACACAAAA3gEAIEUAAKcXACACAAAApRcAIEUAAKYXACAKvAYAAKQXADC9BgAApRcAEL4GAACkFwAwvwYEAIIMACGQB0AAqQsAIZAIAQC3CwAhkQgBALELACGSCAEAsQsAIZMIAQC3CwAhlAgAAMgLACAKvAYAAKQXADC9BgAApRcAEL4GAACkFwAwvwYEAIIMACGQB0AAqQsAIZAIAQC3CwAhkQgBALELACGSCAEAsQsAIZMIAQC3CwAhlAgAAMgLACAGvwYEAKsSACGQB0AAlw4AIZEIAQDJDQAhkggBAMkNACGTCAEA3Q0AIZQIgAAAAAEGvwYEAKsSACGQB0AAlw4AIZEIAQDJDQAhkggBAMkNACGTCAEA3Q0AIZQIgAAAAAEGvwYEAAAAAZAHQAAAAAGRCAEAAAABkggBAAAAAZMIAQAAAAGUCIAAAAABDL8GAQAAAAGQB0AAAAABkQdAAAAAAYQIAQAAAAGFCAEAAAABhggBAAAAAYcIAQAAAAGICAEAAAABiQhAAAAAAYoIQAAAAAGLCAEAAAABjAgBAAAAAQIAAADaAQAgSgAAtBcAIAMAAADaAQAgSgAAtBcAIEsAALMXACABRQAAsxgAMBIDAAC8DAAgvAYAANQMADC9BgAA2AEAEL4GAADUDAAwvwYBAAAAAZAHQACpCwAhkQdAAKkLACHNBwEAsQsAIYQIAQCxCwAhhQgBALELACGGCAEAtwsAIYcIAQC3CwAhiAgBALcLACGJCEAAhgsAIYoIQACGCwAhiwgBALcLACGMCAEAtwsAIacIAADTDAAgAgAAANoBACBFAACzFwAgAgAAALEXACBFAACyFwAgELwGAACwFwAwvQYAALEXABC-BgAAsBcAML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIc0HAQCxCwAhhAgBALELACGFCAEAsQsAIYYIAQC3CwAhhwgBALcLACGICAEAtwsAIYkIQACGCwAhighAAIYLACGLCAEAtwsAIYwIAQC3CwAhELwGAACwFwAwvQYAALEXABC-BgAAsBcAML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIc0HAQCxCwAhhAgBALELACGFCAEAsQsAIYYIAQC3CwAhhwgBALcLACGICAEAtwsAIYkIQACGCwAhighAAIYLACGLCAEAtwsAIYwIAQC3CwAhDL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIYQIAQDJDQAhhQgBAMkNACGGCAEA3Q0AIYcIAQDdDQAhiAgBAN0NACGJCEAAwg0AIYoIQADCDQAhiwgBAN0NACGMCAEA3Q0AIQy_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGECAEAyQ0AIYUIAQDJDQAhhggBAN0NACGHCAEA3Q0AIYgIAQDdDQAhiQhAAMINACGKCEAAwg0AIYsIAQDdDQAhjAgBAN0NACEMvwYBAAAAAZAHQAAAAAGRB0AAAAABhAgBAAAAAYUIAQAAAAGGCAEAAAABhwgBAAAAAYgIAQAAAAGJCEAAAAABighAAAAAAYsIAQAAAAGMCAEAAAABB78GAQAAAAGQB0AAAAABkQdAAAAAAYMIQAAAAAGNCAEAAAABjggBAAAAAY8IAQAAAAECAAAA1gEAIEoAAMAXACADAAAA1gEAIEoAAMAXACBLAAC_FwAgAUUAALIYADAMAwAAvAwAILwGAADVDAAwvQYAANQBABC-BgAA1QwAML8GAQAAAAGQB0AAqQsAIZEHQACpCwAhzQcBALELACGDCEAAqQsAIY0IAQAAAAGOCAEAtwsAIY8IAQC3CwAhAgAAANYBACBFAAC_FwAgAgAAAL0XACBFAAC-FwAgC7wGAAC8FwAwvQYAAL0XABC-BgAAvBcAML8GAQCxCwAhkAdAAKkLACGRB0AAqQsAIc0HAQCxCwAhgwhAAKkLACGNCAEAsQsAIY4IAQC3CwAhjwgBALcLACELvAYAALwXADC9BgAAvRcAEL4GAAC8FwAwvwYBALELACGQB0AAqQsAIZEHQACpCwAhzQcBALELACGDCEAAqQsAIY0IAQCxCwAhjggBALcLACGPCAEAtwsAIQe_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGDCEAAlw4AIY0IAQDJDQAhjggBAN0NACGPCAEA3Q0AIQe_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGDCEAAlw4AIY0IAQDJDQAhjggBAN0NACGPCAEA3Q0AIQe_BgEAAAABkAdAAAAAAZEHQAAAAAGDCEAAAAABjQgBAAAAAY4IAQAAAAGPCAEAAAABCAUAALEVACAcAACwFQAgHwAAshUAIL8GAQAAAAHlBgAAAJ0IApQHAQAAAAGaCAEAAAABmwgCAAAAAQIAAADMAgAgSgAAwRcAIAMAAADSAQAgSgAAwRcAIEsAAMUXACAKAAAA0gEAIAUAAJIVACAcAACRFQAgHwAAkxUAIEUAAMUXACC_BgEAyQ0AIeUGAACPFZ0IIpQHAQDdDQAhmggBAMkNACGbCAIAwQ0AIQgFAACSFQAgHAAAkRUAIB8AAJMVACC_BgEAyQ0AIeUGAACPFZ0IIpQHAQDdDQAhmggBAMkNACGbCAIAwQ0AIQwFAADpFQAgCwAA6xUAIBwAAOoVACAhAADtFQAgLwAA7BUAIL8GAQAAAAGUBwEAAAABnQgBAAAAAZ4IAQAAAAGfCAEAAAABoAgBAAAAAaEIAQAAAAECAAAAtgIAIEoAAMYXACADAAAABwAgSgAAxhcAIEsAAMoXACAOAAAABwAgBQAAuhUAIAsAALwVACAcAAC7FQAgIQAAvhUAIC8AAL0VACBFAADKFwAgvwYBAMkNACGUBwEA3Q0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACEMBQAAuhUAIAsAALwVACAcAAC7FQAgIQAAvhUAIC8AAL0VACC_BgEAyQ0AIZQHAQDdDQAhnQgBAN0NACGeCAEA3Q0AIZ8IAQDdDQAhoAgBAN0NACGhCAEA3Q0AIQIEAAAAowgCkAdAAAAAAQIAAAAFACBKAADWFwAgAwAAAAUAIEoAANYXACBLAADVFwAgAUUAALEYADAIAwAAvAwAIAQAALoNowgivAYAALkNADC9BgAAAwAQvgYAALkNADCQB0AAqQsAIc0HAQCxCwAhwAgAALgNACACAAAABQAgRQAA1RcAIAIAAADTFwAgRQAA1BcAIAYEAAC6DaMIIrwGAADSFwAwvQYAANMXABC-BgAA0hcAMJAHQACpCwAhzQcBALELACEGBAAAug2jCCK8BgAA0hcAML0GAADTFwAQvgYAANIXADCQB0AAqQsAIc0HAQCxCwAhAgQAAPUVowgikAdAAJcOACECBAAA9RWjCCKQB0AAlw4AIQIEAAAAowgCkAdAAAAAAQRKAADLFwAwwwgAAMwXADDFCAAAzhcAIMkIAADPFwAwA0oAAMYXACDDCAAAxxcAIMkIAAC2AgAgA0oAAMEXACDDCAAAwhcAIMkIAADMAgAgBEoAALUXADDDCAAAthcAMMUIAAC4FwAgyQgAALkXADAESgAAqRcAMMMIAACqFwAwxQgAAKwXACDJCAAArRcAMARKAACdFwAwwwgAAJ4XADDFCAAAoBcAIMkIAAChFwAwBEoAAJQXADDDCAAAlRcAMMUIAACXFwAgyQgAAJcTADAESgAAixcAMMMIAACMFwAwxQgAAI4XACDJCAAAlxMAMARKAACCFwAwwwgAAIMXADDFCAAAhRcAIMkIAADrEAAwBEoAAPkWADDDCAAA-hYAMMUIAAD8FgAgyQgAAOsQADAESgAA8BYAMMMIAADxFgAwxQgAAPMWACDJCAAA0BEAMARKAADnFgAwwwgAAOgWADDFCAAA6hYAIMkIAADQEQAwBEoAAN4WADDDCAAA3xYAMMUIAADhFgAgyQgAAK8RADAESgAA1RYAMMMIAADWFgAwxQgAANgWACDJCAAAghIAMARKAADMFgAwwwgAAM0WADDFCAAAzxYAIMkIAACjEQAwBEoAAMMWADDDCAAAxBYAMMUIAADGFgAgyQgAALsWADAESgAAtxYAMMMIAAC4FgAwxQgAALoWACDJCAAAuxYAMARKAACuFgAwwwgAAK8WADDFCAAAsRYAIMkIAADzDwAwBEoAAKIWADDDCAAAoxYAMMUIAAClFgAgyQgAAKYWADAESgAAmRYAMMMIAACaFgAwxQgAAJwWACDJCAAArA8AMARKAACQFgAwwwgAAJEWADDFCAAAkxYAIMkIAACsDwAwAA0DAACzFQAgBQAA7hUAIAsAAO8VACAcAADUEgAgIQAAxg4AIC8AAPAVACCUBwAAuw0AIJ0IAAC7DQAgnggAALsNACCfCAAAuw0AIKAIAAC7DQAgoQgAALsNACDMCAAA8RUAIAYDAACzFQAgBQAAtBUAIBwAANUSACAfAADFDgAglAcAALsNACDMCAAAtRUAIAAAAAAAAAAAAAAB0AYBAAAAAQAAAdAGAQAAAAEKEwAAuw0AIBUAAPYXACAbAACzFQAgIgAAuw0AIDsAALMVACCOBwAAuw0AII8HAAC7DQAguAcAALsNACC6BwAAuw0AIMwIAAD_FwAgAdAGAQAAAAEB0AYBAAAAAQHQBgEAAAABAdAGAQAAAAEB0AYBAAAAAQcOAACzFQAgKQAA3g8AICsAAPgXACAsAAD6FwAgLQAA-xcAIKoHAAC7DQAgzAgAAPwXACAB0AYBAAAAAQHQBgEAAAABDhsAALMVACAoAAD6FwAgKgAAsxUAICsAAIMYACDYBgAAuw0AIIMHAAC7DQAghAcAALsNACCGBwAAuw0AIIcHAAC7DQAgjAcAALsNACCNBwAAuw0AII4HAAC7DQAgjwcAALsNACDMCAAAhRgAIAHQBgEAAAABBigAAN4PACCFBwAAuw0AII0HAAC7DQAgrwcAALsNACCwBwAAuw0AIMwIAADfDwAgAdAGAQAAAAETBQAAqRgAIAgAAMQOACAKAACfGAAgDAAA5RMAIA0AAKUYACASAACSEAAgGgAAsxUAIBsAALMVACAcAADWEgAgHQAA7xUAICQAAPIXACDvBgAAuw0AIIAHAAC7DQAgjgcAALsNACCPBwAAuw0AIMkHAAC7DQAg8gcAALsNACDzBwAAuw0AIMwIAACqGAAgCAcAAK0YACAIAADEDgAgCwAAqRgAICEAAMYOACAmAADuFQAgJwAAtBUAIP4HAAC7DQAgzAgAAK4YACAB0AYBAAAAAQHQBgEAAAABAdAGAQAAAAEHCAAAxA4AIB8AAMUOACAhAADGDgAgIgAAxw4AIPEGAAC7DQAg8gYAALsNACDMCAAAyA4AIAHQBgEAAAABAdAGAQAAAAEB0AYBAAAAAQHQBgEAAAABBQsAANYSACAdAADUEgAgHgAA1RIAIOcHAAC7DQAgzAgAANcSACAB0AYBAAAAAQHQBgEAAAABAdAGAQAAAAEB0AYBAAAAAQHQBgEAAAABBREAAI0SACASAACOEgAgFgAAjxIAIP8GAAC7DQAgzAgAAJASACAECgAAmhgAIA4AALMVACASAACOEgAgzAgAAJ4YACAGEgAAkhAAIMYHAAC7DQAgxwcAALsNACDIBwAAuw0AIMkHAAC7DQAgzAgAAJMQACAB0AYBAAAAAQHQBgEAAAABBQsAALoTACAMAAC4EwAgDQAAuRMAIBkAAI8SACDMCAAAuxMAIAHQBgEAAAABBwoAALkTACALAAClGAAgDAAApBgAINYGAAC7DQAg1wYAALsNACDYBgAAuw0AIMwIAACmGAAgAdAGAQAAAAEB0AYBAAAAAQQKAAC4EwAgCwAA5RMAIA0AAOYTACDMCAAA5xMAIAAB0AYBAAAAAQHQBgEAAAABAdAGAQAAAAEAAdAGAQAAAAECCAAAiBUAIMwIAACJFQAgAdAGAQAAAAECBQAAuxQAIMwIAAC8FAAgAdAGAQAAAAEB0AYBAAAAAQHQBgEAAAABAgQAAACjCAKQB0AAAAABB78GAQAAAAGQB0AAAAABkQdAAAAAAYMIQAAAAAGNCAEAAAABjggBAAAAAY8IAQAAAAEMvwYBAAAAAZAHQAAAAAGRB0AAAAABhAgBAAAAAYUIAQAAAAGGCAEAAAABhwgBAAAAAYgIAQAAAAGJCEAAAAABighAAAAAAYsIAQAAAAGMCAEAAAABBr8GBAAAAAGQB0AAAAABkQgBAAAAAZIIAQAAAAGTCAEAAAABlAiAAAAAAQ2_BgEAAAAB0QYBAAAAAe8GAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB8AcAAADwBwLyBwAAAPIHA_MHAgAAAAENvwYBAAAAAdEGAQAAAAHvBgEAAAAB-QYBAAAAAYAHAQAAAAGOB0AAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABDxMCAAAAAb8GAQAAAAHLBgEAAAAB2AYBAAAAAeUGAAAA7AcCjAdAAAAAAZAHQAAAAAGoBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAeoHIAAAAAHsBwEAAAAB7QdAAAAAAQ8TAgAAAAG_BgEAAAABywYBAAAAAdgGAQAAAAHlBgAAAOwHAowHQAAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAAB6gcgAAAAAe0HQAAAAAEOvwYBAAAAAdEGAQAAAAHYBgEAAAAB5QYAAADQBwKMB0AAAAABjQdAAAAAAdAHgAAAAAHRB0AAAAAB0gcBAAAAAdMHgAAAAAHUBwEAAAAB1QcBAAAAAdYHQAAAAAHXBwEAAAABDr8GAQAAAAHRBgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHSBwEAAAAB0weAAAAAAdQHAQAAAAHWB0AAAAAB1wcBAAAAAQHJBwEAAAABCRMCAAAAAb8GAQAAAAHRBgEAAAABkAdAAAAAAagHAQAAAAGyBwEAAAABtQcBAAAAAdAHgAAAAAHYB4AAAAABCiQCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAHJBwEAAAABzAcAAADMBwILEwEAAAABIgEAAAABvwYBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAbYHQAAAAAG3BwEAAAABuAdAAAAAAbkHAQAAAAG6B0AAAAABCxMBAAAAASIBAAAAAb8GAQAAAAGOB0AAAAABkAdAAAAAAbYHQAAAAAG3BwEAAAABuAdAAAAAAbkHAQAAAAG6B0AAAAABuwcBAAAAAQkkAgAAAAG_BgEAAAABkAdAAAAAAagHAQAAAAGxBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAQe_BgEAAAABkAdAAAAAAagHAQAAAAGpBwEAAAABqgcBAAAAAasHAgAAAAGsBwIAAAABEb8GAQAAAAHYBgEAAAAB5QYAAACKBwL5BgEAAAABgwcBAAAAAYQHAQAAAAGFB4AAAAABhgcBAAAAAYcHAQAAAAGIByAAAAABigcCAAAAAYwHQAAAAAGNB0AAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAARG_BgEAAAAB2AYBAAAAAeUGAAAAigcC-QYBAAAAAYMHAQAAAAGEBwEAAAABhQeAAAAAAYYHAQAAAAGHBwEAAAABiAcgAAAAAYoHAgAAAAGLBwEAAAABjAdAAAAAAY0HQAAAAAGOB0AAAAABkAdAAAAAAZEHQAAAAAEcCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADEGAAgAwAAAEQAIEoAAMQYACBLAADIGAAgHgAAAEQAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAAyBgAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAANcXACALAADdFwAgEQAA5BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDcAAOEXACA4AADiFwAgOQAA4xcAIDoAAOUXACA8AADmFwAgPQAA5xcAID4AAOgXACA_AADrFwAgvwYBAAAAAZAHQAAAAAGRB0AAAAABkwcBAAAAAeAHIAAAAAGjCAEAAAABpAggAAAAAaUIAQAAAAECAAAAAQAgSgAAyRgAIAHpBgEAAAABAuEHAQAAAAHiByAAAAABAcsGAQAAAAEGvwYBAAAAAd8GAQAAAAHoBgAAAOgGAukGAQAAAAHrBoAAAAAB7AYBAAAAAQMAAABEACBKAADJGAAgSwAA0RgAIB4AAABEACAEAAD7FQAgCwAAgRYAIBEAAIgWACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIEUAANEYACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAAPsVACALAACBFgAgEQAAiBYAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgKAAA6RcAICwAAOoXACAwAADaFwAgMQAA2xcAIDMAANwXACA0AADeFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAANIYACACBAEAAAAB4QcBAAAAAQHpBgEAAAABAt8GAQAAAAHuBgEAAAABAwAAAEQAIEoAANIYACBLAADZGAAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAA2RgAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhBQoAAACXCAK_BgEAAAABlwhAAAAAAZgIQAAAAAGZCCAAAAABAr8GAQAAAAHkBwIAAAABAgAAAOICACBKAADbGAAgBL8GAQAAAAHTBgEAAAAB_QcBAAAAAf4HQAAAAAENvwYBAAAAAdEGAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAwAAAOUCACBKAADbGAAgSwAA4RgAIAQAAADlAgAgRQAA4RgAIL8GAQDJDQAh5AcCAMENACECvwYBAMkNACHkBwIAwQ0AIRwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACA0AADeFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAOIYACADAAAARAAgSgAA4hgAIEsAAOYYACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACBFAADmGAAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADnGAAgAwAAAEQAIEoAAOcYACBLAADrGAAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAA6xgAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAANcXACALAADdFwAgEQAA5BcAIB0AANgXACAeAADZFwAgKAAA6RcAICwAAOoXACAwAADaFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDcAAOEXACA4AADiFwAgOQAA4xcAIDoAAOUXACA8AADmFwAgPQAA5xcAID4AAOgXACA_AADrFwAgvwYBAAAAAZAHQAAAAAGRB0AAAAABkwcBAAAAAeAHIAAAAAGjCAEAAAABpAggAAAAAaUIAQAAAAECAAAAAQAgSgAA7BgAIAMAAABEACBKAADsGAAgSwAA8BgAIB4AAABEACAEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIEUAAPAYACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIQS_BgEAAAAB0wYBAAAAAe8GAQAAAAH-B0AAAAABCQkAAPEUACAKAAAAlwgCCwAA8xQAICUAAPQUACC_BgEAAAABlQgBAAAAAZcIQAAAAAGYCEAAAAABmQggAAAAAQIAAAAUACBKAADyGAAgBr8GAQAAAAHTBgEAAAABngcgAAAAAdsHAQAAAAH_BwIAAAABgAgCAAAAAQIAAADgAwAgSgAA9BgAIAHqBgEAAAABAcsGAQAAAAEB7QYBAAAAAQa_BgEAAAAB3wYBAAAAAegGAAAA6AYC6gYBAAAAAesGgAAAAAHsBgEAAAABAwAAABIAIEoAAPIYACBLAAD8GAAgCwAAABIAIAkAANYUACAKAADVFJcIIgsAANgUACAlAADZFAAgRQAA_BgAIL8GAQDJDQAhlQgBAMkNACGXCEAAlw4AIZgIQACXDgAhmQggAPEQACEJCQAA1hQAIAoAANUUlwgiCwAA2BQAICUAANkUACC_BgEAyQ0AIZUIAQDJDQAhlwhAAJcOACGYCEAAlw4AIZkIIADxEAAhAwAAAOMDACBKAAD0GAAgSwAA_xgAIAgAAADjAwAgRQAA_xgAIL8GAQDJDQAh0wYBAMkNACGeByAA5g4AIdsHAQDJDQAh_wcCAMENACGACAIAwQ0AIQa_BgEAyQ0AIdMGAQDJDQAhngcgAOYOACHbBwEAyQ0AIf8HAgDBDQAhgAgCAMENACENAwAA6BUAIAsAAOsVACAcAADqFQAgIQAA7RUAIC8AAOwVACC_BgEAAAABlAcBAAAAAc0HAQAAAAGdCAEAAAABnggBAAAAAZ8IAQAAAAGgCAEAAAABoQgBAAAAAQIAAAC2AgAgSgAAgBkAIAoHAACiFAAgCAAAoxQAIAsAAKUUACAhAACnFAAgJwAAphQAIL8GAQAAAAHTBgEAAAAB7wYBAAAAAf0HAQAAAAH-B0AAAAABAgAAAA8AIEoAAIIZACADAAAABwAgSgAAgBkAIEsAAIYZACAPAAAABwAgAwAAuRUAIAsAALwVACAcAAC7FQAgIQAAvhUAIC8AAL0VACBFAACGGQAgvwYBAMkNACGUBwEA3Q0AIc0HAQDJDQAhnQgBAN0NACGeCAEA3Q0AIZ8IAQDdDQAhoAgBAN0NACGhCAEA3Q0AIQ0DAAC5FQAgCwAAvBUAIBwAALsVACAhAAC-FQAgLwAAvRUAIL8GAQDJDQAhlAcBAN0NACHNBwEAyQ0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACEDAAAADQAgSgAAghkAIEsAAIkZACAMAAAADQAgBwAA8hMAIAgAAPMTACALAAD1EwAgIQAA9xMAICcAAPYTACBFAACJGQAgvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_QcBAMkNACH-B0AAwg0AIQoHAADyEwAgCAAA8xMAIAsAAPUTACAhAAD3EwAgJwAA9hMAIL8GAQDJDQAh0wYBAMkNACHvBgEAyQ0AIf0HAQDJDQAh_gdAAMINACEB0QYBAAAAAQHLBgEAAAABBxMCAAAAASkCAAAAAdMGAQAAAAHUBgEAAAAB1gYAAADWBgPXBoAAAAAB2AYBAAAAAQHSBgIAAAABAcwGAgAAAAENvwYBAAAAAe8GAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAdkHAQAAAAEECwAA4xMAIA0AAOQTACATAgAAAAHTBgEAAAABAgAAAJ8EACBKAACRGQAgDgsAALYTACANAAC1EwAgGQAAtxMAIL8GAQAAAAHTBgEAAAAB-AYCAAAAAeAHIAAAAAH1BwAAAPUHAvYHIAAAAAH3BwAAAPAHAvgHIAAAAAH5ByAAAAAB-gcgAAAAAfsHIAAAAAECAAAAtgQAIEoAAJMZACADAAAAogQAIEoAAJEZACBLAACXGQAgBgAAAKIEACALAADCEwAgDQAAwxMAIBMCAMENACFFAACXGQAg0wYBAMkNACEECwAAwhMAIA0AAMMTACATAgDBDQAh0wYBAMkNACEDAAAAuQQAIEoAAJMZACBLAACaGQAgEAAAALkEACALAACIEwAgDQAAhxMAIBkAAIkTACBFAACaGQAgvwYBAMkNACHTBgEAyQ0AIfgGAgDBDQAh4AcgAOYOACH1BwAAhRP1ByL2ByAA5g4AIfcHAAC2EPAHIvgHIADmDgAh-QcgAOYOACH6ByAA5g4AIfsHIADmDgAhDgsAAIgTACANAACHEwAgGQAAiRMAIL8GAQDJDQAh0wYBAMkNACH4BgIAwQ0AIeAHIADmDgAh9QcAAIUT9Qci9gcgAOYOACH3BwAAthDwByL4ByAA5g4AIfkHIADmDgAh-gcgAOYOACH7ByAA5g4AIRYKAAC8EQAgDwAAvREAIBAAAL4RACARAAC_EQAgEwAAwBEAIBQAAMERACAVAADCEQAgvwYBAAAAAdEGAQAAAAHYBgEAAAAB5QYAAADQBwKMB0AAAAABjQdAAAAAAc4HAQAAAAHQB4AAAAAB0QdAAAAAAdIHAQAAAAHTB4AAAAAB1AcBAAAAAdUHAQAAAAHWB0AAAAAB1wcBAAAAAQIAAABCACBKAACbGQAgAwAAAEAAIEoAAJsZACBLAACfGQAgGAAAAEAAIAoAAKkQACAPAACqEAAgEAAAqxAAIBEAAKwQACATAACtEAAgFAAArhAAIBUAAK8QACBFAACfGQAgvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0gcBAN0NACHTB4AAAAAB1AcBAN0NACHVBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEWCgAAqRAAIA8AAKoQACAQAACrEAAgEQAArBAAIBMAAK0QACAUAACuEAAgFQAArxAAIL8GAQDJDQAh0QYBAMkNACHYBgEA3Q0AIeUGAACoENAHIowHQACXDgAhjQdAAMINACHOBwEAyQ0AIdAHgAAAAAHRB0AAlw4AIdIHAQDdDQAh0weAAAAAAdQHAQDdDQAh1QcBAN0NACHWB0AAwg0AIdcHAQDdDQAhGAUAAJwRACAIAACYEQAgCgAAlREAIAwAAJ0RACANAACeEQAgEgAA9hIAIBoAAJYRACAbAACXEQAgHAAAmREAIB0AAJoRACC_BgEAAAAB0QYBAAAAAe8GAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAgAAABoAIEoAAKAZACADAAAAGAAgSgAAoBkAIEsAAKQZACAaAAAAGAAgBQAAvxAAIAgAALsQACAKAAC4EAAgDAAAwBAAIA0AAMEQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAIEUAAKQZACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHJBwEA3Q0AIe4HAQDJDQAh8AcAALYQ8Aci8gcAALcQ8gcj8wcCAMMNACEYBQAAvxAAIAgAALsQACAKAAC4EAAgDAAAwBAAIA0AAMEQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAIL8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIRgIAACYEQAgCgAAlREAIAwAAJ0RACANAACeEQAgEgAA9hIAIBoAAJYRACAbAACXEQAgHAAAmREAIB0AAJoRACAkAACbEQAgvwYBAAAAAdEGAQAAAAHvBgEAAAAB-QYBAAAAAYAHAQAAAAGOB0AAAAABjwcBAAAAAZAHQAAAAAGRB0AAAAAByQcBAAAAAe4HAQAAAAHwBwAAAPAHAvIHAAAA8gcD8wcCAAAAAQIAAAAaACBKAAClGQAgAwAAABgAIEoAAKUZACBLAACpGQAgGgAAABgAIAgAALsQACAKAAC4EAAgDAAAwBAAIA0AAMEQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAICQAAL4QACBFAACpGQAgvwYBAMkNACHRBgEAyQ0AIe8GAQDdDQAh-QYBAMkNACGABwEA3Q0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhyQcBAN0NACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhGAgAALsQACAKAAC4EAAgDAAAwBAAIA0AAMEQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAICQAAL4QACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHJBwEA3Q0AIe4HAQDJDQAh8AcAALYQ8Aci8gcAALcQ8gcj8wcCAMMNACEYBQAAnBEAIAgAAJgRACAKAACVEQAgDAAAnREAIA0AAJ4RACASAAD2EgAgGgAAlhEAIBsAAJcRACAcAACZEQAgJAAAmxEAIL8GAQAAAAHRBgEAAAAB7wYBAAAAAfkGAQAAAAGABwEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAckHAQAAAAHuBwEAAAAB8AcAAADwBwLyBwAAAPIHA_MHAgAAAAECAAAAGgAgSgAAqhkAIAMAAAAYACBKAACqGQAgSwAArhkAIBoAAAAYACAFAAC_EAAgCAAAuxAAIAoAALgQACAMAADAEAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIBwAALwQACAkAAC-EAAgRQAArhkAIL8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIRgFAAC_EAAgCAAAuxAAIAoAALgQACAMAADAEAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIBwAALwQACAkAAC-EAAgvwYBAMkNACHRBgEAyQ0AIe8GAQDdDQAh-QYBAMkNACGABwEA3Q0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhyQcBAN0NACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhGAUAAJwRACAIAACYEQAgCgAAlREAIA0AAJ4RACASAAD2EgAgGgAAlhEAIBsAAJcRACAcAACZEQAgHQAAmhEAICQAAJsRACC_BgEAAAAB0QYBAAAAAe8GAQAAAAH5BgEAAAABgAcBAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAHJBwEAAAAB7gcBAAAAAfAHAAAA8AcC8gcAAADyBwPzBwIAAAABAgAAABoAIEoAAK8ZACADAAAAGAAgSgAArxkAIEsAALMZACAaAAAAGAAgBQAAvxAAIAgAALsQACAKAAC4EAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIBwAALwQACAdAAC9EAAgJAAAvhAAIEUAALMZACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHJBwEA3Q0AIe4HAQDJDQAh8AcAALYQ8Aci8gcAALcQ8gcj8wcCAMMNACEYBQAAvxAAIAgAALsQACAKAAC4EAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIBwAALwQACAdAAC9EAAgJAAAvhAAIL8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIQLqBgEAAAAB4gcgAAAAAQIEAQAAAAHtBgEAAAABAcsGAQAAAAENAwAA6BUAIAUAAOkVACALAADrFQAgIQAA7RUAIC8AAOwVACC_BgEAAAABlAcBAAAAAc0HAQAAAAGdCAEAAAABnggBAAAAAZ8IAQAAAAGgCAEAAAABoQgBAAAAAQIAAAC2AgAgSgAAtxkAIAwKAAAA5AcCCwAA0xIAIB4AANISACC_BgEAAAAB5QYAAADqBwL5BgEAAAABkAdAAAAAAZEHQAAAAAHkBwIAAAAB5gcAAADmBwLnBwEAAAAB6AcEAAAAAQIAAADFBQAgSgAAuRkAIAMAAAAHACBKAAC3GQAgSwAAvRkAIA8AAAAHACADAAC5FQAgBQAAuhUAIAsAALwVACAhAAC-FQAgLwAAvRUAIEUAAL0ZACC_BgEAyQ0AIZQHAQDdDQAhzQcBAMkNACGdCAEA3Q0AIZ4IAQDdDQAhnwgBAN0NACGgCAEA3Q0AIaEIAQDdDQAhDQMAALkVACAFAAC6FQAgCwAAvBUAICEAAL4VACAvAAC9FQAgvwYBAMkNACGUBwEA3Q0AIc0HAQDJDQAhnQgBAN0NACGeCAEA3Q0AIZ8IAQDdDQAhoAgBAN0NACGhCAEA3Q0AIQMAAADIBQAgSgAAuRkAIEsAAMAZACAOAAAAyAUAIAoAAKkS5AciCwAArxIAIB4AAK4SACBFAADAGQAgvwYBAMkNACHlBgAArBLqByL5BgEAyQ0AIZAHQACXDgAhkQdAAJcOACHkBwIAwQ0AIeYHAACqEuYHIucHAQDdDQAh6AcEAKsSACEMCgAAqRLkByILAACvEgAgHgAArhIAIL8GAQDJDQAh5QYAAKwS6gci-QYBAMkNACGQB0AAlw4AIZEHQACXDgAh5AcCAMENACHmBwAAqhLmByLnBwEA3Q0AIegHBACrEgAhCQMAAK8VACAFAACxFQAgHwAAshUAIL8GAQAAAAHlBgAAAJ0IApQHAQAAAAHNBwEAAAABmggBAAAAAZsIAgAAAAECAAAAzAIAIEoAAMEZACAMCgAAAOQHAgsAANMSACAdAADREgAgvwYBAAAAAeUGAAAA6gcC-QYBAAAAAZAHQAAAAAGRB0AAAAAB5AcCAAAAAeYHAAAA5gcC5wcBAAAAAegHBAAAAAECAAAAxQUAIEoAAMMZACADAAAA0gEAIEoAAMEZACBLAADHGQAgCwAAANIBACADAACQFQAgBQAAkhUAIB8AAJMVACBFAADHGQAgvwYBAMkNACHlBgAAjxWdCCKUBwEA3Q0AIc0HAQDJDQAhmggBAMkNACGbCAIAwQ0AIQkDAACQFQAgBQAAkhUAIB8AAJMVACC_BgEAyQ0AIeUGAACPFZ0IIpQHAQDdDQAhzQcBAMkNACGaCAEAyQ0AIZsIAgDBDQAhAwAAAMgFACBKAADDGQAgSwAAyhkAIA4AAADIBQAgCgAAqRLkByILAACvEgAgHQAArRIAIEUAAMoZACC_BgEAyQ0AIeUGAACsEuoHIvkGAQDJDQAhkAdAAJcOACGRB0AAlw4AIeQHAgDBDQAh5gcAAKoS5gci5wcBAN0NACHoBwQAqxIAIQwKAACpEuQHIgsAAK8SACAdAACtEgAgvwYBAMkNACHlBgAArBLqByL5BgEAyQ0AIZAHQACXDgAhkQdAAJcOACHkBwIAwQ0AIeYHAACqEuYHIucHAQDdDQAh6AcEAKsSACEYBQAAnBEAIAgAAJgRACAKAACVEQAgDAAAnREAIA0AAJ4RACASAAD2EgAgGgAAlhEAIBsAAJcRACAdAACaEQAgJAAAmxEAIL8GAQAAAAHRBgEAAAAB7wYBAAAAAfkGAQAAAAGABwEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAckHAQAAAAHuBwEAAAAB8AcAAADwBwLyBwAAAPIHA_MHAgAAAAECAAAAGgAgSgAAyxkAIAMAAAAYACBKAADLGQAgSwAAzxkAIBoAAAAYACAFAAC_EAAgCAAAuxAAIAoAALgQACAMAADAEAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIB0AAL0QACAkAAC-EAAgRQAAzxkAIL8GAQDJDQAh0QYBAMkNACHvBgEA3Q0AIfkGAQDJDQAhgAcBAN0NACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIckHAQDdDQAh7gcBAMkNACHwBwAAthDwByLyBwAAtxDyByPzBwIAww0AIRgFAAC_EAAgCAAAuxAAIAoAALgQACAMAADAEAAgDQAAwRAAIBIAAPUSACAaAAC5EAAgGwAAuhAAIB0AAL0QACAkAAC-EAAgvwYBAMkNACHRBgEAyQ0AIe8GAQDdDQAh-QYBAMkNACGABwEA3Q0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhyQcBAN0NACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhCRMCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABtQcBAAAAAdAHgAAAAAHYB4AAAAABDr8GAQAAAAHYBgEAAAAB5QYAAADQBwKMB0AAAAABjQdAAAAAAc4HAQAAAAHQB4AAAAAB0QdAAAAAAdIHAQAAAAHTB4AAAAAB1AcBAAAAAdUHAQAAAAHWB0AAAAAB1wcBAAAAAQHaBwEAAAABDgsAALYTACAMAAC0EwAgDQAAtRMAIL8GAQAAAAHTBgEAAAAB-AYCAAAAAeAHIAAAAAH1BwAAAPUHAvYHIAAAAAH3BwAAAPAHAvgHIAAAAAH5ByAAAAAB-gcgAAAAAfsHIAAAAAECAAAAtgQAIEoAANMZACAKEQAAihIAIBIAAIsSACC_BgEAAAAB0wYBAAAAAf8GAQAAAAHbBwEAAAAB3QcAAADdBwLeByAAAAAB3wcgAAAAAeAHIAAAAAECAAAAmAYAIEoAANUZACADAAAAuQQAIEoAANMZACBLAADZGQAgEAAAALkEACALAACIEwAgDAAAhhMAIA0AAIcTACBFAADZGQAgvwYBAMkNACHTBgEAyQ0AIfgGAgDBDQAh4AcgAOYOACH1BwAAhRP1ByL2ByAA5g4AIfcHAAC2EPAHIvgHIADmDgAh-QcgAOYOACH6ByAA5g4AIfsHIADmDgAhDgsAAIgTACAMAACGEwAgDQAAhxMAIL8GAQDJDQAh0wYBAMkNACH4BgIAwQ0AIeAHIADmDgAh9QcAAIUT9Qci9gcgAOYOACH3BwAAthDwByL4ByAA5g4AIfkHIADmDgAh-gcgAOYOACH7ByAA5g4AIQMAAACbBgAgSgAA1RkAIEsAANwZACAMAAAAmwYAIBEAAOYRACASAADnEQAgRQAA3BkAIL8GAQDJDQAh0wYBAMkNACH_BgEA3Q0AIdsHAQDJDQAh3QcAAOUR3Qci3gcgAOYOACHfByAA5g4AIeAHIADmDgAhChEAAOYRACASAADnEQAgvwYBAMkNACHTBgEAyQ0AIf8GAQDdDQAh2wcBAMkNACHdBwAA5RHdByLeByAA5g4AId8HIADmDgAh4AcgAOYOACEcBAAA1xcAIAsAAN0XACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADdGQAgChIAAIsSACAWAACMEgAgvwYBAAAAAdMGAQAAAAH_BgEAAAAB2wcBAAAAAd0HAAAA3QcC3gcgAAAAAd8HIAAAAAHgByAAAAABAgAAAJgGACBKAADfGQAgDr8GAQAAAAHRBgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHTB4AAAAAB1AcBAAAAAdUHAQAAAAHWB0AAAAAB1wcBAAAAAQMAAABEACBKAADdGQAgSwAA5BkAIB4AAABEACAEAAD7FQAgCwAAgRYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIEUAAOQZACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAAPsVACALAACBFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIQMAAACbBgAgSgAA3xkAIEsAAOcZACAMAAAAmwYAIBIAAOcRACAWAADoEQAgRQAA5xkAIL8GAQDJDQAh0wYBAMkNACH_BgEA3Q0AIdsHAQDJDQAh3QcAAOUR3Qci3gcgAOYOACHfByAA5g4AIeAHIADmDgAhChIAAOcRACAWAADoEQAgvwYBAMkNACHTBgEAyQ0AIf8GAQDdDQAh2wcBAMkNACHdBwAA5RHdByLeByAA5g4AId8HIADmDgAh4AcgAOYOACEMCgAA2BEAIA4AANkRACATAgAAAAG_BgEAAAAB0QYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAG1BwEAAAAB0AeAAAAAAdgHgAAAAAECAAAAPgAgSgAA6BkAIBwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAOoZACAcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADsGQAgChEAAIoSACAWAACMEgAgvwYBAAAAAdMGAQAAAAH_BgEAAAAB2wcBAAAAAd0HAAAA3QcC3gcgAAAAAd8HIAAAAAHgByAAAAABAgAAAJgGACBKAADuGQAgAc0HAQAAAAEKJAIAAAABvwYBAAAAAZAHQAAAAAGoBwEAAAABrQcBAAAAAbIHAQAAAAGzBwEAAAABtAcCAAAAAbUHAQAAAAHMBwAAAMwHAgkFAADyFAAgCQAA8RQAIAoAAACXCAIlAAD0FAAgvwYBAAAAAZUIAQAAAAGXCEAAAAABmAhAAAAAAZkIIAAAAAECAAAAFAAgSgAA8hkAIBwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAPQZACAcBAAA1xcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAAD2GQAgDgwAALQTACANAAC1EwAgGQAAtxMAIL8GAQAAAAHTBgEAAAAB-AYCAAAAAeAHIAAAAAH1BwAAAPUHAvYHIAAAAAH3BwAAAPAHAvgHIAAAAAH5ByAAAAAB-gcgAAAAAfsHIAAAAAECAAAAtgQAIEoAAPgZACAMCgAAAOQHAh0AANESACAeAADSEgAgvwYBAAAAAeUGAAAA6gcC-QYBAAAAAZAHQAAAAAGRB0AAAAAB5AcCAAAAAeYHAAAA5gcC5wcBAAAAAegHBAAAAAECAAAAxQUAIEoAAPoZACADAAAAyAUAIEoAAPoZACBLAAD-GQAgDgAAAMgFACAKAACpEuQHIh0AAK0SACAeAACuEgAgRQAA_hkAIL8GAQDJDQAh5QYAAKwS6gci-QYBAMkNACGQB0AAlw4AIZEHQACXDgAh5AcCAMENACHmBwAAqhLmByLnBwEA3Q0AIegHBACrEgAhDAoAAKkS5AciHQAArRIAIB4AAK4SACC_BgEAyQ0AIeUGAACsEuoHIvkGAQDJDQAhkAdAAJcOACGRB0AAlw4AIeQHAgDBDQAh5gcAAKoS5gci5wcBAN0NACHoBwQAqxIAIQHhBwEAAAABDQMAAOgVACAFAADpFQAgHAAA6hUAICEAAO0VACAvAADsFQAgvwYBAAAAAZQHAQAAAAHNBwEAAAABnQgBAAAAAZ4IAQAAAAGfCAEAAAABoAgBAAAAAaEIAQAAAAECAAAAtgIAIEoAAIAaACADAAAABwAgSgAAgBoAIEsAAIQaACAPAAAABwAgAwAAuRUAIAUAALoVACAcAAC7FQAgIQAAvhUAIC8AAL0VACBFAACEGgAgvwYBAMkNACGUBwEA3Q0AIc0HAQDJDQAhnQgBAN0NACGeCAEA3Q0AIZ8IAQDdDQAhoAgBAN0NACGhCAEA3Q0AIQ0DAAC5FQAgBQAAuhUAIBwAALsVACAhAAC-FQAgLwAAvRUAIL8GAQDJDQAhlAcBAN0NACHNBwEAyQ0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACEB6gYBAAAAARwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAIYaACAcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAACIGgAgAwAAAEQAIEoAAIYaACBLAACMGgAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAAjBoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhAwAAAEQAIEoAAIgaACBLAACPGgAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAAjxoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhDxMCAAAAAb8GAQAAAAHYBgEAAAAB5QYAAADsBwKMB0AAAAABkAdAAAAAAagHAQAAAAGtBwEAAAABsgcBAAAAAbMHAQAAAAG0BwIAAAABtQcBAAAAAeoHIAAAAAHsBwEAAAAB7QdAAAAAAQoHAACiFAAgCAAAoxQAICEAAKcUACAmAACkFAAgJwAAphQAIL8GAQAAAAHTBgEAAAAB7wYBAAAAAf0HAQAAAAH-B0AAAAABAgAAAA8AIEoAAJEaACADAAAADQAgSgAAkRoAIEsAAJUaACAMAAAADQAgBwAA8hMAIAgAAPMTACAhAAD3EwAgJgAA9BMAICcAAPYTACBFAACVGgAgvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_QcBAMkNACH-B0AAwg0AIQoHAADyEwAgCAAA8xMAICEAAPcTACAmAAD0EwAgJwAA9hMAIL8GAQDJDQAh0wYBAMkNACHvBgEAyQ0AIf0HAQDJDQAh_gdAAMINACEB6QYBAAAAAQQKAADiEwAgDQAA5BMAIBMCAAAAAdMGAQAAAAECAAAAnwQAIEoAAJcaACADAAAAogQAIEoAAJcaACBLAACbGgAgBgAAAKIEACAKAADBEwAgDQAAwxMAIBMCAMENACFFAACbGgAg0wYBAMkNACEECgAAwRMAIA0AAMMTACATAgDBDQAh0wYBAMkNACEB0gYCAAAAAQHMBgIAAAABAwAAABIAIEoAAPIZACBLAACgGgAgCwAAABIAIAUAANcUACAJAADWFAAgCgAA1RSXCCIlAADZFAAgRQAAoBoAIL8GAQDJDQAhlQgBAMkNACGXCEAAlw4AIZgIQACXDgAhmQggAPEQACEJBQAA1xQAIAkAANYUACAKAADVFJcIIiUAANkUACC_BgEAyQ0AIZUIAQDJDQAhlwhAAJcOACGYCEAAlw4AIZkIIADxEAAhAwAAAEQAIEoAAPQZACBLAACjGgAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAAoxoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhAwAAAEQAIEoAAPYZACBLAACmGgAgHgAAAEQAIAQAAPsVACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAAphoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhAwAAALkEACBKAAD4GQAgSwAAqRoAIBAAAAC5BAAgDAAAhhMAIA0AAIcTACAZAACJEwAgRQAAqRoAIL8GAQDJDQAh0wYBAMkNACH4BgIAwQ0AIeAHIADmDgAh9QcAAIUT9Qci9gcgAOYOACH3BwAAthDwByL4ByAA5g4AIfkHIADmDgAh-gcgAOYOACH7ByAA5g4AIQ4MAACGEwAgDQAAhxMAIBkAAIkTACC_BgEAyQ0AIdMGAQDJDQAh-AYCAMENACHgByAA5g4AIfUHAACFE_UHIvYHIADmDgAh9wcAALYQ8Aci-AcgAOYOACH5ByAA5g4AIfoHIADmDgAh-wcgAOYOACEDAAAAPAAgSgAA6BkAIEsAAKwaACAOAAAAPAAgCgAAyREAIA4AAMoRACATAgDBDQAhRQAArBoAIL8GAQDJDQAh0QYBAMkNACGQB0AAlw4AIagHAQDJDQAhrQcBAMkNACGyBwEAyQ0AIbUHAQDJDQAh0AeAAAAAAdgHgAAAAAEMCgAAyREAIA4AAMoRACATAgDBDQAhvwYBAMkNACHRBgEAyQ0AIZAHQACXDgAhqAcBAMkNACGtBwEAyQ0AIbIHAQDJDQAhtQcBAMkNACHQB4AAAAAB2AeAAAAAAQMAAABEACBKAADqGQAgSwAArxoAIB4AAABEACAEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIEUAAK8aACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIQMAAABEACBKAADsGQAgSwAAshoAIB4AAABEACAEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIEUAALIaACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACA_AACPFgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIQMAAACbBgAgSgAA7hkAIEsAALUaACAMAAAAmwYAIBEAAOYRACAWAADoEQAgRQAAtRoAIL8GAQDJDQAh0wYBAMkNACH_BgEA3Q0AIdsHAQDJDQAh3QcAAOUR3Qci3gcgAOYOACHfByAA5g4AIeAHIADmDgAhChEAAOYRACAWAADoEQAgvwYBAMkNACHTBgEAyQ0AIf8GAQDdDQAh2wcBAMkNACHdBwAA5RHdByLeByAA5g4AId8HIADmDgAh4AcgAOYOACEcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDcAAOEXACA4AADiFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAAC2GgAgFgoAALwRACAPAAC9EQAgEAAAvhEAIBEAAL8RACATAADAEQAgFQAAwhEAIBYAAMMRACC_BgEAAAAB0QYBAAAAAdgGAQAAAAHlBgAAANAHAowHQAAAAAGNB0AAAAABzgcBAAAAAdAHgAAAAAHRB0AAAAAB0gcBAAAAAdMHgAAAAAHUBwEAAAAB1QcBAAAAAdYHQAAAAAHXBwEAAAABAgAAAEIAIEoAALgaACADAAAARAAgSgAAthoAIEsAALwaACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACBFAAC8GgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEDAAAAQAAgSgAAuBoAIEsAAL8aACAYAAAAQAAgCgAAqRAAIA8AAKoQACAQAACrEAAgEQAArBAAIBMAAK0QACAVAACvEAAgFgAAsBAAIEUAAL8aACC_BgEAyQ0AIdEGAQDJDQAh2AYBAN0NACHlBgAAqBDQByKMB0AAlw4AIY0HQADCDQAhzgcBAMkNACHQB4AAAAAB0QdAAJcOACHSBwEA3Q0AIdMHgAAAAAHUBwEA3Q0AIdUHAQDdDQAh1gdAAMINACHXBwEA3Q0AIRYKAACpEAAgDwAAqhAAIBAAAKsQACARAACsEAAgEwAArRAAIBUAAK8QACAWAACwEAAgvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0gcBAN0NACHTB4AAAAAB1AcBAN0NACHVBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDcAAOEXACA4AADiFwAgOQAA4xcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADAGgAgFgoAALwRACAPAAC9EQAgEAAAvhEAIBEAAL8RACATAADAEQAgFAAAwREAIBYAAMMRACC_BgEAAAAB0QYBAAAAAdgGAQAAAAHlBgAAANAHAowHQAAAAAGNB0AAAAABzgcBAAAAAdAHgAAAAAHRB0AAAAAB0gcBAAAAAdMHgAAAAAHUBwEAAAAB1QcBAAAAAdYHQAAAAAHXBwEAAAABAgAAAEIAIEoAAMIaACADAAAARAAgSgAAwBoAIEsAAMYaACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACBFAADGGgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEDAAAAQAAgSgAAwhoAIEsAAMkaACAYAAAAQAAgCgAAqRAAIA8AAKoQACAQAACrEAAgEQAArBAAIBMAAK0QACAUAACuEAAgFgAAsBAAIEUAAMkaACC_BgEAyQ0AIdEGAQDJDQAh2AYBAN0NACHlBgAAqBDQByKMB0AAlw4AIY0HQADCDQAhzgcBAMkNACHQB4AAAAAB0QdAAJcOACHSBwEA3Q0AIdMHgAAAAAHUBwEA3Q0AIdUHAQDdDQAh1gdAAMINACHXBwEA3Q0AIRYKAACpEAAgDwAAqhAAIBAAAKsQACARAACsEAAgEwAArRAAIBQAAK4QACAWAACwEAAgvwYBAMkNACHRBgEAyQ0AIdgGAQDdDQAh5QYAAKgQ0AcijAdAAJcOACGNB0AAwg0AIc4HAQDJDQAh0AeAAAAAAdEHQACXDgAh0gcBAN0NACHTB4AAAAAB1AcBAN0NACHVBwEA3Q0AIdYHQADCDQAh1wcBAN0NACEWCgAAvBEAIA8AAL0RACAQAAC-EQAgEQAAvxEAIBQAAMERACAVAADCEQAgFgAAwxEAIL8GAQAAAAHRBgEAAAAB2AYBAAAAAeUGAAAA0AcCjAdAAAAAAY0HQAAAAAHOBwEAAAAB0AeAAAAAAdEHQAAAAAHSBwEAAAAB0weAAAAAAdQHAQAAAAHVBwEAAAAB1gdAAAAAAdcHAQAAAAECAAAAQgAgSgAAyhoAIAMAAABAACBKAADKGgAgSwAAzhoAIBgAAABAACAKAACpEAAgDwAAqhAAIBAAAKsQACARAACsEAAgFAAArhAAIBUAAK8QACAWAACwEAAgRQAAzhoAIL8GAQDJDQAh0QYBAMkNACHYBgEA3Q0AIeUGAACoENAHIowHQACXDgAhjQdAAMINACHOBwEAyQ0AIdAHgAAAAAHRB0AAlw4AIdIHAQDdDQAh0weAAAAAAdQHAQDdDQAh1QcBAN0NACHWB0AAwg0AIdcHAQDdDQAhFgoAAKkQACAPAACqEAAgEAAAqxAAIBEAAKwQACAUAACuEAAgFQAArxAAIBYAALAQACC_BgEAyQ0AIdEGAQDJDQAh2AYBAN0NACHlBgAAqBDQByKMB0AAlw4AIY0HQADCDQAhzgcBAMkNACHQB4AAAAAB0QdAAJcOACHSBwEA3Q0AIdMHgAAAAAHUBwEA3Q0AIdUHAQDdDQAh1gdAAMINACHXBwEA3Q0AIRwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAM8aACAcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgLAAA6hcAIDAAANoXACAxAADbFwAgMwAA3BcAIDQAAN4XACA1AADfFwAgNgAA4BcAIDcAAOEXACA4AADiFwAgOQAA4xcAIDoAAOUXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAADRGgAgCSQCAAAAAb8GAQAAAAGQB0AAAAABqAcBAAAAAa0HAQAAAAGyBwEAAAABswcBAAAAAbQHAgAAAAG1BwEAAAABAwAAAEQAIEoAAM8aACBLAADWGgAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID4AAIwWACA_AACPFgAgRQAA1hoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhAwAAAEQAIEoAANEaACBLAADZGgAgHgAAAEQAIAQAAPsVACALAACBFgAgEQAAiBYAIB0AAPwVACAeAAD9FQAgKAAAjRYAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPQAAixYAID4AAIwWACA_AACPFgAgRQAA2RoAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEcBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA9AACLFgAgPgAAjBYAID8AAI8WACC_BgEAyQ0AIZAHQACXDgAhkQdAAJcOACGTBwEAyQ0AIeAHIADmDgAhowgBAMkNACGkCCAA5g4AIaUIAQDdDQAhHAQAANcXACALAADdFwAgEQAA5BcAIB0AANgXACAeAADZFwAgKAAA6RcAICwAAOoXACAwAADaFwAgMQAA2xcAIDMAANwXACA0AADeFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA_AADrFwAgvwYBAAAAAZAHQAAAAAGRB0AAAAABkwcBAAAAAeAHIAAAAAGjCAEAAAABpAggAAAAAaUIAQAAAAECAAAAAQAgSgAA2hoAIA4TAQAAAAEbAAD8DwAgIgEAAAABOwAA-w8AIL8GAQAAAAGOB0AAAAABjwcBAAAAAZAHQAAAAAG2B0AAAAABtwcBAAAAAbgHQAAAAAG5BwEAAAABugdAAAAAAbsHAQAAAAECAAAA7AEAIEoAANwaACADAAAARAAgSgAA2hoAIEsAAOAaACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID8AAI8WACBFAADgGgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEDAAAA6gEAIEoAANwaACBLAADjGgAgEAAAAOoBACATAQDdDQAhGwAA7Q8AICIBAN0NACE7AADsDwAgRQAA4xoAIL8GAQDJDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhtgdAAJcOACG3BwEAyQ0AIbgHQADCDQAhuQcBAMkNACG6B0AAwg0AIbsHAQDJDQAhDhMBAN0NACEbAADtDwAgIgEA3Q0AITsAAOwPACC_BgEAyQ0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIbYHQACXDgAhtwcBAMkNACG4B0AAwg0AIbkHAQDJDQAhugdAAMINACG7BwEAyQ0AIQKCBwEAAAABpwcgAAAAARwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICwAAOoXACAwAADaFwAgMQAA2xcAIDMAANwXACA0AADeFwAgNQAA3xcAIDYAAOAXACA3AADhFwAgOAAA4hcAIDkAAOMXACA6AADlFwAgPAAA5hcAID0AAOcXACA-AADoFwAgPwAA6xcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAOUaACACpgcBAAAAAacHIAAAAAEBgQcBAAAAARG_BgEAAAAB2AYBAAAAAeUGAAAAigcC-QYBAAAAAYMHAQAAAAGEBwEAAAABhQeAAAAAAYcHAQAAAAGIByAAAAABigcCAAAAAYsHAQAAAAGMB0AAAAABjQdAAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAEL6gYBAAAAAfgGAgAAAAGDBwEAAAABnQcgAAAAAZ4HIAAAAAGfBwEAAAABoAcBAAAAAaEHAQAAAAGiBwEAAAABowcBAAAAAaQHIAAAAAEDAAAARAAgSgAA5RoAIEsAAO0aACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACBFAADtGgAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICwAAI4WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEMDgAAyQ8AICsAAMwPACAsAADLDwAgLQAAzQ8AIL8GAQAAAAGQB0AAAAABqAcBAAAAAakHAQAAAAGqBwEAAAABqwcCAAAAAawHAgAAAAGtBwEAAAABAgAAAPcBACBKAADuGgAgCPgGAgAAAAH5BgEAAAABgwcBAAAAAYUHgAAAAAGNB0AAAAABrgcBAAAAAa8HgAAAAAGwB0AAAAABAgAAAP8HACBKAADwGgAgAwAAALIBACBKAADuGgAgSwAA9BoAIA4AAACyAQAgDgAAlw8AICsAAJoPACAsAACZDwAgLQAAmw8AIEUAAPQaACC_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIa0HAQDJDQAhDA4AAJcPACArAACaDwAgLAAAmQ8AIC0AAJsPACC_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIa0HAQDJDQAhAwAAAIIIACBKAADwGgAgSwAA9xoAIAoAAACCCAAgRQAA9xoAIPgGAgDBDQAh-QYBAMkNACGDBwEAyQ0AIYUHgAAAAAGNB0AAwg0AIa4HAQDJDQAhrweAAAAAAbAHQADCDQAhCPgGAgDBDQAh-QYBAMkNACGDBwEAyQ0AIYUHgAAAAAGNB0AAwg0AIa4HAQDJDQAhrweAAAAAAbAHQADCDQAhDA4AAMkPACApAADKDwAgKwAAzA8AICwAAMsPACC_BgEAAAABkAdAAAAAAagHAQAAAAGpBwEAAAABqgcBAAAAAasHAgAAAAGsBwIAAAABrQcBAAAAAQIAAAD3AQAgSgAA-BoAIA0DAADoFQAgBQAA6RUAIAsAAOsVACAcAADqFQAgIQAA7RUAIL8GAQAAAAGUBwEAAAABzQcBAAAAAZ0IAQAAAAGeCAEAAAABnwgBAAAAAaAIAQAAAAGhCAEAAAABAgAAALYCACBKAAD6GgAgAwAAALIBACBKAAD4GgAgSwAA_hoAIA4AAACyAQAgDgAAlw8AICkAAJgPACArAACaDwAgLAAAmQ8AIEUAAP4aACC_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIa0HAQDJDQAhDA4AAJcPACApAACYDwAgKwAAmg8AICwAAJkPACC_BgEAyQ0AIZAHQACXDgAhqAcBAMkNACGpBwEAyQ0AIaoHAQDdDQAhqwcCAMENACGsBwIAwQ0AIa0HAQDJDQAhAwAAAAcAIEoAAPoaACBLAACBGwAgDwAAAAcAIAMAALkVACAFAAC6FQAgCwAAvBUAIBwAALsVACAhAAC-FQAgRQAAgRsAIL8GAQDJDQAhlAcBAN0NACHNBwEAyQ0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACENAwAAuRUAIAUAALoVACALAAC8FQAgHAAAuxUAICEAAL4VACC_BgEAyQ0AIZQHAQDdDQAhzQcBAMkNACGdCAEA3Q0AIZ4IAQDdDQAhnwgBAN0NACGgCAEA3Q0AIaEIAQDdDQAhDA4AAMkPACApAADKDwAgLAAAyw8AIC0AAM0PACC_BgEAAAABkAdAAAAAAagHAQAAAAGpBwEAAAABqgcBAAAAAasHAgAAAAGsBwIAAAABrQcBAAAAAQIAAAD3AQAgSgAAghsAIBwEAADXFwAgCwAA3RcAIBEAAOQXACAdAADYFwAgHgAA2RcAICgAAOkXACAsAADqFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAIL8GAQAAAAGQB0AAAAABkQdAAAAAAZMHAQAAAAHgByAAAAABowgBAAAAAaQIIAAAAAGlCAEAAAABAgAAAAEAIEoAAIQbACAcBAAA1xcAIAsAAN0XACARAADkFwAgHQAA2BcAIB4AANkXACAoAADpFwAgMAAA2hcAIDEAANsXACAzAADcFwAgNAAA3hcAIDUAAN8XACA2AADgFwAgNwAA4RcAIDgAAOIXACA5AADjFwAgOgAA5RcAIDwAAOYXACA9AADnFwAgPgAA6BcAID8AAOsXACC_BgEAAAABkAdAAAAAAZEHQAAAAAGTBwEAAAAB4AcgAAAAAaMIAQAAAAGkCCAAAAABpQgBAAAAAQIAAAABACBKAACGGwAgAYIHAQAAAAEDAAAAsgEAIEoAAIIbACBLAACLGwAgDgAAALIBACAOAACXDwAgKQAAmA8AICwAAJkPACAtAACbDwAgRQAAixsAIL8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIakHAQDJDQAhqgcBAN0NACGrBwIAwQ0AIawHAgDBDQAhrQcBAMkNACEMDgAAlw8AICkAAJgPACAsAACZDwAgLQAAmw8AIL8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIakHAQDJDQAhqgcBAN0NACGrBwIAwQ0AIawHAgDBDQAhrQcBAMkNACEDAAAARAAgSgAAhBsAIEsAAI4bACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgLAAAjhYAIDAAAP4VACAxAAD_FQAgMwAAgBYAIDQAAIIWACA1AACDFgAgNgAAhBYAIDcAAIUWACA4AACGFgAgOQAAhxYAIDoAAIkWACA8AACKFgAgPQAAixYAID4AAIwWACBFAACOGwAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAsAACOFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEDAAAARAAgSgAAhhsAIEsAAJEbACAeAAAARAAgBAAA-xUAIAsAAIEWACARAACIFgAgHQAA_BUAIB4AAP0VACAoAACNFgAgMAAA_hUAIDEAAP8VACAzAACAFgAgNAAAghYAIDUAAIMWACA2AACEFgAgNwAAhRYAIDgAAIYWACA5AACHFgAgOgAAiRYAIDwAAIoWACA9AACLFgAgPgAAjBYAID8AAI8WACBFAACRGwAgvwYBAMkNACGQB0AAlw4AIZEHQACXDgAhkwcBAMkNACHgByAA5g4AIaMIAQDJDQAhpAggAOYOACGlCAEA3Q0AIRwEAAD7FQAgCwAAgRYAIBEAAIgWACAdAAD8FQAgHgAA_RUAICgAAI0WACAwAAD-FQAgMQAA_xUAIDMAAIAWACA0AACCFgAgNQAAgxYAIDYAAIQWACA3AACFFgAgOAAAhhYAIDkAAIcWACA6AACJFgAgPAAAihYAID0AAIsWACA-AACMFgAgPwAAjxYAIL8GAQDJDQAhkAdAAJcOACGRB0AAlw4AIZMHAQDJDQAh4AcgAOYOACGjCAEAyQ0AIaQIIADmDgAhpQgBAN0NACEMDgAAyQ8AICkAAMoPACArAADMDwAgLQAAzQ8AIL8GAQAAAAGQB0AAAAABqAcBAAAAAakHAQAAAAGqBwEAAAABqwcCAAAAAawHAgAAAAGtBwEAAAABAgAAAPcBACBKAACSGwAgFRsAAPkOACAqAAD4DgAgKwAA-g4AIL8GAQAAAAHYBgEAAAAB5QYAAACKBwL5BgEAAAABgwcBAAAAAYQHAQAAAAGFB4AAAAABhgcBAAAAAYcHAQAAAAGIByAAAAABigcCAAAAAYsHAQAAAAGMB0AAAAABjQdAAAAAAY4HQAAAAAGPBwEAAAABkAdAAAAAAZEHQAAAAAECAAAAxAEAIEoAAJQbACADAAAAsgEAIEoAAJIbACBLAACYGwAgDgAAALIBACAOAACXDwAgKQAAmA8AICsAAJoPACAtAACbDwAgRQAAmBsAIL8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIakHAQDJDQAhqgcBAN0NACGrBwIAwQ0AIawHAgDBDQAhrQcBAMkNACEMDgAAlw8AICkAAJgPACArAACaDwAgLQAAmw8AIL8GAQDJDQAhkAdAAJcOACGoBwEAyQ0AIakHAQDJDQAhqgcBAN0NACGrBwIAwQ0AIawHAgDBDQAhrQcBAMkNACEDAAAAwgEAIEoAAJQbACBLAACbGwAgFwAAAMIBACAbAADpDgAgKgAA6A4AICsAAOoOACBFAACbGwAgvwYBAMkNACHYBgEA3Q0AIeUGAADnDooHIvkGAQDJDQAhgwcBAN0NACGEBwEA3Q0AIYUHgAAAAAGGBwEA3Q0AIYcHAQDdDQAhiAcgAOYOACGKBwIAwQ0AIYsHAQDJDQAhjAdAAMINACGNB0AAwg0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhFRsAAOkOACAqAADoDgAgKwAA6g4AIL8GAQDJDQAh2AYBAN0NACHlBgAA5w6KByL5BgEAyQ0AIYMHAQDdDQAhhAcBAN0NACGFB4AAAAABhgcBAN0NACGHBwEA3Q0AIYgHIADmDgAhigcCAMENACGLBwEAyQ0AIYwHQADCDQAhjQdAAMINACGOB0AAwg0AIY8HAQDdDQAhkAdAAJcOACGRB0AAlw4AIQkDAACvFQAgHAAAsBUAIB8AALIVACC_BgEAAAAB5QYAAACdCAKUBwEAAAABzQcBAAAAAZoIAQAAAAGbCAIAAAABAgAAAMwCACBKAACcGwAgCgcAAKIUACAIAACjFAAgCwAApRQAICEAAKcUACAmAACkFAAgvwYBAAAAAdMGAQAAAAHvBgEAAAAB_QcBAAAAAf4HQAAAAAECAAAADwAgSgAAnhsAIAMAAADSAQAgSgAAnBsAIEsAAKIbACALAAAA0gEAIAMAAJAVACAcAACRFQAgHwAAkxUAIEUAAKIbACC_BgEAyQ0AIeUGAACPFZ0IIpQHAQDdDQAhzQcBAMkNACGaCAEAyQ0AIZsIAgDBDQAhCQMAAJAVACAcAACRFQAgHwAAkxUAIL8GAQDJDQAh5QYAAI8VnQgilAcBAN0NACHNBwEAyQ0AIZoIAQDJDQAhmwgCAMENACEDAAAADQAgSgAAnhsAIEsAAKUbACAMAAAADQAgBwAA8hMAIAgAAPMTACALAAD1EwAgIQAA9xMAICYAAPQTACBFAAClGwAgvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_QcBAMkNACH-B0AAwg0AIQoHAADyEwAgCAAA8xMAIAsAAPUTACAhAAD3EwAgJgAA9BMAIL8GAQDJDQAh0wYBAMkNACHvBgEAyQ0AIf0HAQDJDQAh_gdAAMINACEJBQAA8hQAIAkAAPEUACAKAAAAlwgCCwAA8xQAIL8GAQAAAAGVCAEAAAABlwhAAAAAAZgIQAAAAAGZCCAAAAABAgAAABQAIEoAAKYbACAC7QYBAAAAAe4GAQAAAAEGvwYBAAAAAegGAAAA6AYC6QYBAAAAAeoGAQAAAAHrBoAAAAAB7AYBAAAAAQXhBgAAAOEGAuIGAQAAAAHjBgEAAAAB5QYAAADlBgLmBgEAAAABAwAAABIAIEoAAKYbACBLAACtGwAgCwAAABIAIAUAANcUACAJAADWFAAgCgAA1RSXCCILAADYFAAgRQAArRsAIL8GAQDJDQAhlQgBAMkNACGXCEAAlw4AIZgIQACXDgAhmQggAPEQACEJBQAA1xQAIAkAANYUACAKAADVFJcIIgsAANgUACC_BgEAyQ0AIZUIAQDJDQAhlwhAAJcOACGYCEAAlw4AIZkIIADxEAAhCQMAAK8VACAFAACxFQAgHAAAsBUAIL8GAQAAAAHlBgAAAJ0IApQHAQAAAAHNBwEAAAABmggBAAAAAZsIAgAAAAECAAAAzAIAIEoAAK4bACAJCAAAwA4AICEAAMIOACAiAADDDgAgvwYBAAAAAe8GAQAAAAHwBkAAAAAB8QZAAAAAAfIGQAAAAAHzBoAAAAABAgAAANMJACBKAACwGwAgAwAAANIBACBKAACuGwAgSwAAtBsAIAsAAADSAQAgAwAAkBUAIAUAAJIVACAcAACRFQAgRQAAtBsAIL8GAQDJDQAh5QYAAI8VnQgilAcBAN0NACHNBwEAyQ0AIZoIAQDJDQAhmwgCAMENACEJAwAAkBUAIAUAAJIVACAcAACRFQAgvwYBAMkNACHlBgAAjxWdCCKUBwEA3Q0AIc0HAQDJDQAhmggBAMkNACGbCAIAwQ0AIQMAAACiAQAgSgAAsBsAIEsAALcbACALAAAAogEAIAgAAJgOACAhAACaDgAgIgAAmw4AIEUAALcbACC_BgEAyQ0AIe8GAQDJDQAh8AZAAJcOACHxBkAAwg0AIfIGQADCDQAh8waAAAAAAQkIAACYDgAgIQAAmg4AICIAAJsOACC_BgEAyQ0AIe8GAQDJDQAh8AZAAJcOACHxBkAAwg0AIfIGQADCDQAh8waAAAAAAQ0DAADoFQAgBQAA6RUAIAsAAOsVACAcAADqFQAgLwAA7BUAIL8GAQAAAAGUBwEAAAABzQcBAAAAAZ0IAQAAAAGeCAEAAAABnwgBAAAAAaAIAQAAAAGhCAEAAAABAgAAALYCACBKAAC4GwAgCgcAAKIUACAIAACjFAAgCwAApRQAICYAAKQUACAnAACmFAAgvwYBAAAAAdMGAQAAAAHvBgEAAAAB_QcBAAAAAf4HQAAAAAECAAAADwAgSgAAuhsAIAkIAADADgAgHwAAwQ4AICIAAMMOACC_BgEAAAAB7wYBAAAAAfAGQAAAAAHxBkAAAAAB8gZAAAAAAfMGgAAAAAECAAAA0wkAIEoAALwbACADAAAABwAgSgAAuBsAIEsAAMAbACAPAAAABwAgAwAAuRUAIAUAALoVACALAAC8FQAgHAAAuxUAIC8AAL0VACBFAADAGwAgvwYBAMkNACGUBwEA3Q0AIc0HAQDJDQAhnQgBAN0NACGeCAEA3Q0AIZ8IAQDdDQAhoAgBAN0NACGhCAEA3Q0AIQ0DAAC5FQAgBQAAuhUAIAsAALwVACAcAAC7FQAgLwAAvRUAIL8GAQDJDQAhlAcBAN0NACHNBwEAyQ0AIZ0IAQDdDQAhnggBAN0NACGfCAEA3Q0AIaAIAQDdDQAhoQgBAN0NACEDAAAADQAgSgAAuhsAIEsAAMMbACAMAAAADQAgBwAA8hMAIAgAAPMTACALAAD1EwAgJgAA9BMAICcAAPYTACBFAADDGwAgvwYBAMkNACHTBgEAyQ0AIe8GAQDJDQAh_QcBAMkNACH-B0AAwg0AIQoHAADyEwAgCAAA8xMAIAsAAPUTACAmAAD0EwAgJwAA9hMAIL8GAQDJDQAh0wYBAMkNACHvBgEAyQ0AIf0HAQDJDQAh_gdAAMINACEDAAAAogEAIEoAALwbACBLAADGGwAgCwAAAKIBACAIAACYDgAgHwAAmQ4AICIAAJsOACBFAADGGwAgvwYBAMkNACHvBgEAyQ0AIfAGQACXDgAh8QZAAMINACHyBkAAwg0AIfMGgAAAAAEJCAAAmA4AIB8AAJkOACAiAACbDgAgvwYBAMkNACHvBgEAyQ0AIfAGQACXDgAh8QZAAMINACHyBkAAwg0AIfMGgAAAAAEJCAAAwA4AIB8AAMEOACAhAADCDgAgvwYBAAAAAe8GAQAAAAHwBkAAAAAB8QZAAAAAAfIGQAAAAAHzBoAAAAABAgAAANMJACBKAADHGwAgAwAAAKIBACBKAADHGwAgSwAAyxsAIAsAAACiAQAgCAAAmA4AIB8AAJkOACAhAACaDgAgRQAAyxsAIL8GAQDJDQAh7wYBAMkNACHwBkAAlw4AIfEGQADCDQAh8gZAAMINACHzBoAAAAABCQgAAJgOACAfAACZDgAgIQAAmg4AIL8GAQDJDQAh7wYBAMkNACHwBkAAlw4AIfEGQADCDQAh8gZAAMINACHzBoAAAAABBAoAAOITACALAADjEwAgEwIAAAAB0wYBAAAAAQIAAACfBAAgSgAAzBsAIAHRBgEAAAABAcsGAQAAAAEDAAAAogQAIEoAAMwbACBLAADSGwAgBgAAAKIEACAKAADBEwAgCwAAwhMAIBMCAMENACFFAADSGwAg0wYBAMkNACEECgAAwRMAIAsAAMITACATAgDBDQAh0wYBAMkNACEKCwAA-w0AIAwAAPkNACATAgAAAAEpAgAAAAHSBgIAAAAB0wYBAAAAAdQGAQAAAAHWBgAAANYGA9cGgAAAAAHYBgEAAAABAgAAACcAIEoAANMbACAOCwAAthMAIAwAALQTACAZAAC3EwAgvwYBAAAAAdMGAQAAAAH4BgIAAAAB4AcgAAAAAfUHAAAA9QcC9gcgAAAAAfcHAAAA8AcC-AcgAAAAAfkHIAAAAAH6ByAAAAAB-wcgAAAAAQIAAAC2BAAgSgAA1RsAIAMAAAAlACBKAADTGwAgSwAA2RsAIAwAAAAlACALAADgDQAgDAAA3g0AIBMCAMENACEpAgDBDQAhRQAA2RsAINIGAgDBDQAh0wYBAMkNACHUBgEAyQ0AIdYGAADcDdYGI9cGgAAAAAHYBgEA3Q0AIQoLAADgDQAgDAAA3g0AIBMCAMENACEpAgDBDQAh0gYCAMENACHTBgEAyQ0AIdQGAQDJDQAh1gYAANwN1gYj1waAAAAAAdgGAQDdDQAhAwAAALkEACBKAADVGwAgSwAA3BsAIBAAAAC5BAAgCwAAiBMAIAwAAIYTACAZAACJEwAgRQAA3BsAIL8GAQDJDQAh0wYBAMkNACH4BgIAwQ0AIeAHIADmDgAh9QcAAIUT9Qci9gcgAOYOACH3BwAAthDwByL4ByAA5g4AIfkHIADmDgAh-gcgAOYOACH7ByAA5g4AIQ4LAACIEwAgDAAAhhMAIBkAAIkTACC_BgEAyQ0AIdMGAQDJDQAh-AYCAMENACHgByAA5g4AIfUHAACFE_UHIvYHIADmDgAh9wcAALYQ8Aci-AcgAOYOACH5ByAA5g4AIfoHIADmDgAh-wcgAOYOACEKCgAA-g0AIAwAAPkNACATAgAAAAEpAgAAAAHSBgIAAAAB0wYBAAAAAdQGAQAAAAHWBgAAANYGA9cGgAAAAAHYBgEAAAABAgAAACcAIEoAAN0bACAYBQAAnBEAIAgAAJgRACAKAACVEQAgDAAAnREAIBIAAPYSACAaAACWEQAgGwAAlxEAIBwAAJkRACAdAACaEQAgJAAAmxEAIL8GAQAAAAHRBgEAAAAB7wYBAAAAAfkGAQAAAAGABwEAAAABjgdAAAAAAY8HAQAAAAGQB0AAAAABkQdAAAAAAckHAQAAAAHuBwEAAAAB8AcAAADwBwLyBwAAAPIHA_MHAgAAAAECAAAAGgAgSgAA3xsAIAMAAAAlACBKAADdGwAgSwAA4xsAIAwAAAAlACAKAADfDQAgDAAA3g0AIBMCAMENACEpAgDBDQAhRQAA4xsAINIGAgDBDQAh0wYBAMkNACHUBgEAyQ0AIdYGAADcDdYGI9cGgAAAAAHYBgEA3Q0AIQoKAADfDQAgDAAA3g0AIBMCAMENACEpAgDBDQAh0gYCAMENACHTBgEAyQ0AIdQGAQDJDQAh1gYAANwN1gYj1waAAAAAAdgGAQDdDQAhAwAAABgAIEoAAN8bACBLAADmGwAgGgAAABgAIAUAAL8QACAIAAC7EAAgCgAAuBAAIAwAAMAQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAICQAAL4QACBFAADmGwAgvwYBAMkNACHRBgEAyQ0AIe8GAQDdDQAh-QYBAMkNACGABwEA3Q0AIY4HQADCDQAhjwcBAN0NACGQB0AAlw4AIZEHQACXDgAhyQcBAN0NACHuBwEAyQ0AIfAHAAC2EPAHIvIHAAC3EPIHI_MHAgDDDQAhGAUAAL8QACAIAAC7EAAgCgAAuBAAIAwAAMAQACASAAD1EgAgGgAAuRAAIBsAALoQACAcAAC8EAAgHQAAvRAAICQAAL4QACC_BgEAyQ0AIdEGAQDJDQAh7wYBAN0NACH5BgEAyQ0AIYAHAQDdDQAhjgdAAMINACGPBwEA3Q0AIZAHQACXDgAhkQdAAJcOACHJBwEA3Q0AIe4HAQDJDQAh8AcAALYQ8Aci8gcAALcQ8gcj8wcCAMMNACEWBAYCBgBDC-EBCxHoARcdCAMe0wEkKPgBNCz5ATkw1wE9MdsBPjPfAT804gELNeMBLjbkAS435QEYOOYBGDnnARo66QEbPO0BQD30AUA-9QFBP_oBOQEDAAEHAwABBQwEBgA8C68BLRyuASIhzQEoL7EBMwIFAAUdAAMHBgAyBwAGCAAIC6cBLyGpASgmpgEEJ6gBJQIFEAUGAAcBBREABQUXBQYAMQkACQsbCyWjAScCBgAKCBUIAQgWAAwFmQEvBgAwCGEICgAMDJoBDw2bARISYhgaAAEbYAEcZiAdkAEtJJQBLgUGAB8LNwsMHw0NNhEZOxUCCgAMDAAOBAYAFAogDQskDw0oEAILAAsMAA4EBgATCiwRCzASDAAOAgoADA0AEAILAAsNABACCjEACzIAAwozAAs0AA01AAIXABYYAAwEBgAeET8XElcYFlgVBAYAHQoAFg4AARJDGAkGABwKABYPAAEQRQERRhcTSBkUTRoVURsWUwsBEkkYAgMAARIAGAIOUgESABgCFFQAFVUAARJWAAMRWQASWgAWWwAEC14ADFwADV0AGV8AAgsACxwAIQQGACwLiQEgHWoiHm4jAhwAIR0AAwIcACEeACQFAwABBXMlBgArHG8jH3cmAgUABR4AJAIeACQgACcFBgAqCAAIH3gmIXwoIoIBKQMFfQUdfgMgACcBIAAnAx-DAQAhhAEAIoUBAAMFhwEAHIYBAB-IAQADC4wBAB2KAQAeiwEAAgsACx0AAwMLAAsOAAEjlQEBAgUABQsACwYFnwEADKABAA2hAQAcnAEAHZ0BACSeAQACBaQBAAulAQAEC6sBACGtAQAmqgEAJ6wBAAIdAAMuswE0BgYAOw4AASm3ATUrxQE5LL0BOC3IATMCKAA0KQA2AgYANyi4ATUBKLkBAAIoADQsADkFBgA6G74BASjAATgqAAErvwE0ASjBAQAEKckBACvLAQAsygEALcwBAAQFzgEAC9ABABzPAQAh0QEAAQMAAQEDAAEBMuABAQQGAEIV8gFBG-4BATsAAQIOAAE8AEABFfMBABME-wEAC_8BABGGAgAoiwIALIwCADD8AQAx_QEAM_4BADSAAgA1gQIANoICADeDAgA4hAIAOYUCADqHAgA8iAIAPYkCAD6KAgA_jQIAAAMGAEZQAEdRAEgAAAADBgBGUABHUQBIAwYAS1AATFEATQAAAAMGAEtQAExRAE0DBgBQUABRUQBSAAAAAwYAUFAAUVEAUgUGAFVQAFhRAFl8AFZ9AFcAAAAAAAUGAFVQAFhRAFl8AFZ9AFcFBgBcUABfUQBgfABdfQBeAAAAAAAFBgBcUABfUQBgfABdfQBeAwYAY1AAZFEAZQAAAAMGAGNQAGRRAGUFBgBoUABrUQBsfABpfQBqAAAAAAAFBgBoUABrUQBsfABpfQBqAwYAb1AAcFEAcQAAAAMGAG9QAHBRAHEDBgB0UAB1UQB2AAAAAwYAdFAAdVEAdgADBgB6UAB7UQB8AAAAAwYAelAAe1EAfAUGAH9QAIIBUQCDAXwAgAF9AIEBAAAAAAAFBgB_UACCAVEAgwF8AIABfQCBAQMGAIYBUACHAVEAiAEAAAADBgCGAVAAhwFRAIgBAwYAiwFQAIwBUQCNAQAAAAMGAIsBUACMAVEAjQEFBgCQAVAAkwFRAJQBfACRAX0AkgEAAAAAAAUGAJABUACTAVEAlAF8AJEBfQCSAQUGAJcBUACaAVEAmwF8AJgBfQCZAQAAAAAABQYAlwFQAJoBUQCbAXwAmAF9AJkBBQYAngFQAKEBUQCiAXwAnwF9AKABAAAAAAAFBgCeAVAAoQFRAKIBfACfAX0AoAEFBgClAVAAqAFRAKkBfACmAX0ApwEAAAAAAAUGAKUBUACoAVEAqQF8AKYBfQCnAQUGAKwBUACvAVEAsAF8AK0BfQCuAQAAAAAABQYArAFQAK8BUQCwAXwArQF9AK4BAwYAswFQALQBUQC1AQAAAAMGALMBUAC0AVEAtQEDBgC4AVAAuQFRALoBAAAAAwYAuAFQALkBUQC6AQUGAL0BUADAAVEAwQF8AL4BfQC_AQAAAAAABQYAvQFQAMABUQDBAXwAvgF9AL8BBQYAxAFQAMcBUQDIAXwAxQF9AMYBAAAAAAAFBgDEAVAAxwFRAMgBfADFAX0AxgEDBgDLAVAAzAFRAM0BAAAAAwYAywFQAMwBUQDNAQMGANABUADRAVEA0gEAAAADBgDQAVAA0QFRANIBAwYA1QFQANYBUQDXAQAAAAMGANUBUADWAVEA1wEDBgDaAVAA2wFRANwBAAAAAwYA2gFQANsBUQDcAQMGAN8BUADgAVEA4QEAAAADBgDfAVAA4AFRAOEBBQYA5AFQAOcBUQDoAXwA5QF9AOYBAAAAAAAFBgDkAVAA5wFRAOgBfADlAX0A5gEDBgDrAVAA7AFRAO0BAAAAAwYA6wFQAOwBUQDtAQMGAPABUADxAVEA8gEAAAADBgDwAVAA8QFRAPIBBQYA9QFQAPgBUQD5AXwA9gF9APcBAAAAAAAFBgD1AVAA-AFRAPkBfAD2AX0A9wEFBgD8AVAA_wFRAIACfAD9AX0A_gEAAAAAAAUGAPwBUAD_AVEAgAJ8AP0BfQD-AQAFBgCEAlAAhwJRAIgCfACFAn0AhgIAAAAAAAUGAIQCUACHAlEAiAJ8AIUCfQCGAgAFBgCMAlAAjwJRAJACfACNAn0AjgIAAAAAAAUGAIwCUACPAlEAkAJ8AI0CfQCOAgMGAJMCUACUAlEAlQIAAAADBgCTAlAAlAJRAJUCBQYAmAJQAJsCUQCcAnwAmQJ9AJoCAAAAAAAFBgCYAlAAmwJRAJwCfACZAn0AmgIFBgCfAlAAogJRAKMCfACgAn0AoQIAAAAAAAUGAJ8CUACiAlEAowJ8AKACfQChAgUGAKYCUACpAlEAqgJ8AKcCfQCoAgAAAAAABQYApgJQAKkCUQCqAnwApwJ9AKgCAwYArQJQAK4CUQCvAgAAAAMGAK0CUACuAlEArwIFBgCyAlAAtQJRALYCfACzAn0AtAIAAAAAAAUGALICUAC1AlEAtgJ8ALMCfQC0AgAFBgC6AlAAvQJRAL4CfAC7An0AvAIAAAAAAAUGALoCUAC9AlEAvgJ8ALsCfQC8AgUGAMECUADEAlEAxQJ8AMICfQDDAgAAAAAABQYAwQJQAMQCUQDFAnwAwgJ9AMMCAwYAyAJQAMkCUQDKAgAAAAMGAMgCUADJAlEAygIAAwYAzgJQAM8CUQDQAgAAAAMGAM4CUADPAlEA0AIDBgDTAlAA1AJRANUCAAAAAwYA0wJQANQCUQDVAgAFBgDZAlAA3AJRAN0CfADaAn0A2wIAAAAAAAUGANkCUADcAlEA3QJ8ANoCfQDbAgMGAOACUADhAlEA4gIAAAADBgDgAlAA4QJRAOICAwYA5QJQAOYCUQDnAgAAAAMGAOUCUADmAlEA5wIDBgDqAlAA6wJRAOwCAAAAAwYA6gJQAOsCUQDsAgMGAO8CUADwAlEA8QIAAAADBgDvAlAA8AJRAPECBQYA9AJQAPcCUQD4AnwA9QJ9APYCAAAAAAAFBgD0AlAA9wJRAPgCfAD1An0A9gIFBgD7AlAA_gJRAP8CfAD8An0A_QIAAAAAAAUGAPsCUAD-AlEA_wJ8APwCfQD9AgUGAIIDUACFA1EAhgN8AIMDfQCEAwAAAAAABQYAggNQAIUDUQCGA3wAgwN9AIQDAAUGAIoDUACNA1EAjgN8AIsDfQCMAwAAAAAABQYAigNQAI0DUQCOA3wAiwN9AIwDQAIBQY4CAUKQAgFDkQIBRJICAUaUAgFHlgJESJgCAUmaAkRMmwIBTZwCAU6dAkRSoAJFU6ECSVSiAgJVowICVqQCAlelAgJYpgICWagCAlqqAkRbrAICXK4CRF2vAgJesAICX7ECRGC0AkphtQJOYrcCA2O4AgNkugIDZbsCA2a8AgNnvgIDaMACRGnCAgNqxAJEa8UCA2zGAgNtxwJEbsoCT2_LAlNwzQIkcc4CJHLQAiRz0QIkdNICJHXUAiR21gJEd9gCJHjaAkR52wIketwCJHvdAkR-4AJUf-ECWoAB4wIJgQHkAgmCAecCCYMB6AIJhAHpAgmFAesCCYYB7QJEhwHvAgmIAfECRIkB8gIJigHzAgmLAfQCRIwB9wJbjQH4AmGOAfkCCI8B-gIIkAH7AgiRAfwCCJIB_QIIkwH_AgiUAYEDRJUBgwMIlgGFA0SXAYYDCJgBhwMImQGIA0SaAYsDYpsBjANmnAGNAz-dAY4DP54BjwM_nwGQAz-gAZEDP6EBkwM_ogGVA0SjAZcDP6QBmQNEpQGaAz-mAZsDP6cBnANEqAGfA2epAaADbaoBoQM9qwGiAz2sAaMDPa0BpAM9rgGlAz2vAacDPbABqQNEsQGrAz2yAa0DRLMBrgM9tAGvAz21AbADRLYBswNutwG0A3K4AbUDPrkBtgM-ugG3Az67AbgDPrwBuQM-vQG7Az6-Ab0DRL8BvwM-wAHBA0TBAcIDPsIBwwM-wwHEA0TEAccDc8UByAN3xgHKA3jHAcsDeMgBzgN4yQHPA3jKAdADeMsB0gN4zAHUA0TNAdYDeM4B2ANEzwHZA3jQAdoDeNEB2wNE0gHeA3nTAd8DfdQB4QMG1QHiAwbWAeUDBtcB5gMG2AHnAwbZAekDBtoB6wNE2wHtAwbcAe8DRN0B8AMG3gHxAwbfAfIDROAB9QN-4QH2A4QB4gH3AwXjAfgDBeQB-QMF5QH6AwXmAfsDBecB_QMF6AH_A0TpAYEEBeoBgwRE6wGEBAXsAYUEBe0BhgRE7gGJBIUB7wGKBIkB8AGLBATxAYwEBPIBjQQE8wGOBAT0AY8EBPUBkQQE9gGTBET3AZUEBPgBlwRE-QGYBAT6AZkEBPsBmgRE_AGdBIoB_QGeBI4B_gGgBA7_AaEEDoACpAQOgQKlBA6CAqYEDoMCqAQOhAKqBESFAqwEDoYCrgREhwKvBA6IArAEDokCsQREigK0BI8BiwK1BJUBjAK3BAyNArgEDI4CuwQMjwK8BAyQAr0EDJECvwQMkgLBBESTAsMEDJQCxQRElQLGBAyWAscEDJcCyAREmALLBJYBmQLMBJwBmgLNBA2bAs4EDZwCzwQNnQLQBA2eAtEEDZ8C0wQNoALVBEShAtcEDaIC2QREowLaBA2kAtsEDaUC3AREpgLfBJ0BpwLgBKMBqALhBAupAuIEC6oC4wQLqwLkBAusAuUEC60C5wQLrgLpBESvAusEC7AC7QREsQLuBAuyAu8EC7MC8AREtALzBKQBtQL0BKoBtgL1BC63AvYELrgC9wQuuQL4BC66AvkELrsC-wQuvAL9BES9Av8ELr4CgQVEvwKCBS7AAoMFLsEChAVEwgKHBasBwwKIBbEBxAKJBS_FAooFL8YCiwUvxwKMBS_IAo0FL8kCjwUvygKRBUTLApMFL8wClQVEzQKWBS_OApcFL88CmAVE0AKbBbIB0QKcBbYB0gKdBS3TAp4FLdQCnwUt1QKgBS3WAqEFLdcCowUt2AKlBUTZAqcFLdoCqQVE2wKqBS3cAqsFLd0CrAVE3gKvBbcB3wKwBbsB4AKxBQ_hArIFD-ICswUP4wK0BQ_kArUFD-UCtwUP5gK5BUTnArsFD-gCvQVE6QK-BQ_qAr8FD-sCwAVE7ALDBbwB7QLEBcIB7gLGBSHvAscFIfACygUh8QLLBSHyAswFIfMCzgUh9ALQBUT1AtIFIfYC1AVE9wLVBSH4AtYFIfkC1wVE-gLaBcMB-wLbBckB_ALcBSL9At0FIv4C3gUi_wLfBSKAA-AFIoED4gUiggPkBUSDA-YFIoQD6AVEhQPpBSKGA-oFIocD6wVEiAPuBcoBiQPvBc4BigPwBSOLA_EFI4wD8gUjjQPzBSOOA_QFI48D9gUjkAP4BUSRA_oFI5ID_AVEkwP9BSOUA_4FI5UD_wVElgOCBs8BlwODBtMBmAOEBiCZA4UGIJoDhgYgmwOHBiCcA4gGIJ0DigYgngOMBkSfA44GIKADkAZEoQORBiCiA5IGIKMDkwZEpAOWBtQBpQOXBtgBpgOZBhanA5oGFqgDnQYWqQOeBhaqA58GFqsDoQYWrAOjBkStA6UGFq4DpwZErwOoBhawA6kGFrEDqgZEsgOtBtkBswOuBt0BtAOvBhW1A7AGFbYDsQYVtwOyBhW4A7MGFbkDtQYVugO3BkS7A7kGFbwDuwZEvQO8BhW-A70GFb8DvgZEwAPBBt4BwQPCBuIBwgPDBhfDA8QGF8QDxQYXxQPGBhfGA8cGF8cDyQYXyAPLBkTJA80GF8oDzwZEywPQBhfMA9EGF80D0gZEzgPVBuMBzwPWBukB0APXBhjRA9gGGNID2QYY0wPaBhjUA9sGGNUD3QYY1gPfBkTXA-EGGNgD4wZE2QPkBhjaA-UGGNsD5gZE3APpBuoB3QPqBu4B3gPrBhrfA-wGGuAD7QYa4QPuBhriA-8GGuMD8QYa5APzBkTlA_UGGuYD9wZE5wP4BhroA_kGGukD-gZE6gP9Bu8B6wP-BvMB7AP_BhvtA4AHG-4DgQcb7wOCBxvwA4MHG_EDhQcb8gOHB0TzA4kHG_QDiwdE9QOMBxv2A40HG_cDjgdE-AORB_QB-QOSB_oB-gOUBxn7A5UHGfwDlwcZ_QOYBxn-A5kHGf8DmwcZgASdB0SBBJ8HGYIEoQdEgwSiBxmEBKMHGYUEpAdEhgSnB_sBhwSoB4ECiASqB4ICiQSrB4ICigSuB4ICiwSvB4ICjASwB4ICjQSyB4ICjgS0B0SPBLYHggKQBLgHRJEEuQeCApIEugeCApMEuwdElAS-B4MClQS_B4kClgTBB4oClwTCB4oCmATFB4oCmQTGB4oCmgTHB4oCmwTJB4oCnATLB0SdBM0HigKeBM8HRJ8E0AeKAqAE0QeKAqEE0gdEogTVB4sCowTWB5ECpATXB0ClBNgHQKYE2QdApwTaB0CoBNsHQKkE3QdAqgTfB0SrBOEHQKwE4wdErQTkB0CuBOUHQK8E5gdEsATpB5ICsQTqB5YCsgTrB0GzBOwHQbQE7QdBtQTuB0G2BO8HQbcE8QdBuATzB0S5BPUHQboE9wdEuwT4B0G8BPkHQb0E-gdEvgT9B5cCvwT-B50CwASACDbBBIEINsIEhAg2wwSFCDbEBIYINsUEiAg2xgSKCETHBIwINsgEjghEyQSPCDbKBJAINssEkQhEzASUCJ4CzQSVCKQCzgSWCDTPBJcINNAEmAg00QSZCDTSBJoINNMEnAg01ASeCETVBKAINNYEoghE1wSjCDTYBKQINNkEpQhE2gSoCKUC2wSpCKsC3ASqCDXdBKsINd4ErAg13wStCDXgBK4INeEEsAg14gSyCETjBLQINeQEtghE5QS3CDXmBLgINecEuQhE6AS8CKwC6QS9CLAC6gS-CDPrBL8IM-wEwAgz7QTBCDPuBMIIM-8ExAgz8ATGCETxBMgIM_IEyghE8wTLCDP0BMwIM_UEzQhE9gTQCLEC9wTRCLcC-ATTCLgC-QTUCLgC-gTXCLgC-wTYCLgC_ATZCLgC_QTbCLgC_gTdCET_BN8IuAKABeEIRIEF4gi4AoIF4wi4AoMF5AhEhAXnCLkChQXoCL8ChgXpCDmHBeoIOYgF6wg5iQXsCDmKBe0IOYsF7wg5jAXxCESNBfMIOY4F9QhEjwX2CDmQBfcIOZEF-AhEkgX7CMACkwX8CMYClAX9CDiVBf4IOJYF_wg4lwWACTiYBYEJOJkFgwk4mgWFCUSbBYcJOJwFiQlEnQWKCTieBYsJOJ8FjAlEoAWPCccCoQWQCcsCogWSCcwCowWTCcwCpAWWCcwCpQWXCcwCpgWYCcwCpwWaCcwCqAWcCUSpBZ4JzAKqBaAJRKsFoQnMAqwFognMAq0FowlErgWmCc0CrwWnCdECsAWoCSWxBakJJbIFqgklswWrCSW0BawJJbUFrgkltgWwCUS3BbIJJbgFtAlEuQW1CSW6BbYJJbsFtwlEvAW6CdICvQW7CdYCvgW9CdcCvwW-CdcCwAXBCdcCwQXCCdcCwgXDCdcCwwXFCdcCxAXHCUTFBckJ1wLGBcsJRMcFzAnXAsgFzQnXAskFzglEygXRCdgCywXSCd4CzAXUCSfNBdUJJ84F1wknzwXYCSfQBdkJJ9EF2wkn0gXdCUTTBd8JJ9QF4QlE1QXiCSfWBeMJJ9cF5AlE2AXnCd8C2QXoCeMC2gXpCSbbBeoJJtwF6wkm3QXsCSbeBe0JJt8F7wkm4AXxCUThBfMJJuIF9QlE4wX2CSbkBfcJJuUF-AlE5gX7CeQC5wX8CegC6AX9CSjpBf4JKOoF_wko6wWACijsBYEKKO0Fgwoo7gWFCkTvBYcKKPAFiQpE8QWKCijyBYsKKPMFjApE9AWPCukC9QWQCu0C9gWRCin3BZIKKfgFkwop-QWUCin6BZUKKfsFlwop_AWZCkT9BZsKKf4FnQpE_wWeCimABp8KKYEGoApEggajCu4CgwakCvIChAalChCFBqYKEIYGpwoQhwaoChCIBqkKEIkGqwoQigatCkSLBq8KEIwGsQpEjQayChCOBrMKEI8GtApEkAa3CvMCkQa4CvkCkga5ChGTBroKEZQGuwoRlQa8ChGWBr0KEZcGvwoRmAbBCkSZBsMKEZoGxQpEmwbGChGcBscKEZ0GyApEngbLCvoCnwbMCoADoAbNChKhBs4KEqIGzwoSowbQChKkBtEKEqUG0woSpgbVCkSnBtcKEqgG2QpEqQbaChKqBtsKEqsG3ApErAbfCoEDrQbgCocDrgbiCogDrwbjCogDsAbmCogDsQbnCogDsgboCogDswbqCogDtAbsCkS1Bu4KiAO2BvAKRLcG8QqIA7gG8gqIA7kG8wpEugb2CokDuwb3Co8D"
};
async function decodeBase64AsWasm(wasmBase64) {
  const { Buffer: Buffer2 } = await import("node:buffer");
  const wasmArray = Buffer2.from(wasmBase64, "base64");
  return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
  getRuntime: async () => await import("@prisma/client/runtime/query_compiler_fast_bg.mysql.mjs"),
  getQueryCompilerWasmModule: async () => {
    const { wasm } = await import("@prisma/client/runtime/query_compiler_fast_bg.mysql.wasm-base64.mjs");
    return await decodeBase64AsWasm(wasm);
  },
  importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
  return runtime.getPrismaClient(config);
}

// src/generated/prisma/internal/prismaNamespace.ts
var prismaNamespace_exports = {};
__export(prismaNamespace_exports, {
  AccountOrderByRelevanceFieldEnum: () => AccountOrderByRelevanceFieldEnum,
  AccountScalarFieldEnum: () => AccountScalarFieldEnum,
  AgendaOrderByRelevanceFieldEnum: () => AgendaOrderByRelevanceFieldEnum,
  AgendaScalarFieldEnum: () => AgendaScalarFieldEnum,
  AnggotaDosenOrderByRelevanceFieldEnum: () => AnggotaDosenOrderByRelevanceFieldEnum,
  AnggotaDosenScalarFieldEnum: () => AnggotaDosenScalarFieldEnum,
  AnggotaMahasiswaOrderByRelevanceFieldEnum: () => AnggotaMahasiswaOrderByRelevanceFieldEnum,
  AnggotaMahasiswaScalarFieldEnum: () => AnggotaMahasiswaScalarFieldEnum,
  AnyNull: () => AnyNull2,
  ArsipSuratOrderByRelevanceFieldEnum: () => ArsipSuratOrderByRelevanceFieldEnum,
  ArsipSuratScalarFieldEnum: () => ArsipSuratScalarFieldEnum,
  BeritaOrderByRelevanceFieldEnum: () => BeritaOrderByRelevanceFieldEnum,
  BeritaScalarFieldEnum: () => BeritaScalarFieldEnum,
  DbNull: () => DbNull2,
  Decimal: () => Decimal2,
  DokumenDosenOrderByRelevanceFieldEnum: () => DokumenDosenOrderByRelevanceFieldEnum,
  DokumenDosenScalarFieldEnum: () => DokumenDosenScalarFieldEnum,
  DokumenElemenOrderByRelevanceFieldEnum: () => DokumenElemenOrderByRelevanceFieldEnum,
  DokumenElemenScalarFieldEnum: () => DokumenElemenScalarFieldEnum,
  DokumenKegiatanOrderByRelevanceFieldEnum: () => DokumenKegiatanOrderByRelevanceFieldEnum,
  DokumenKegiatanScalarFieldEnum: () => DokumenKegiatanScalarFieldEnum,
  DokumenKelasOrderByRelevanceFieldEnum: () => DokumenKelasOrderByRelevanceFieldEnum,
  DokumenKelasScalarFieldEnum: () => DokumenKelasScalarFieldEnum,
  DokumenKriteriaOrderByRelevanceFieldEnum: () => DokumenKriteriaOrderByRelevanceFieldEnum,
  DokumenKriteriaScalarFieldEnum: () => DokumenKriteriaScalarFieldEnum,
  DokumenOrderByRelevanceFieldEnum: () => DokumenOrderByRelevanceFieldEnum,
  DokumenScalarFieldEnum: () => DokumenScalarFieldEnum,
  DosenOrderByRelevanceFieldEnum: () => DosenOrderByRelevanceFieldEnum,
  DosenScalarFieldEnum: () => DosenScalarFieldEnum,
  ElemenAkreditasiOrderByRelevanceFieldEnum: () => ElemenAkreditasiOrderByRelevanceFieldEnum,
  ElemenAkreditasiScalarFieldEnum: () => ElemenAkreditasiScalarFieldEnum,
  FileSuratMasukOrderByRelevanceFieldEnum: () => FileSuratMasukOrderByRelevanceFieldEnum,
  FileSuratMasukScalarFieldEnum: () => FileSuratMasukScalarFieldEnum,
  FileSuratOrderByRelevanceFieldEnum: () => FileSuratOrderByRelevanceFieldEnum,
  FileSuratScalarFieldEnum: () => FileSuratScalarFieldEnum,
  GambarBeritaOrderByRelevanceFieldEnum: () => GambarBeritaOrderByRelevanceFieldEnum,
  GambarBeritaScalarFieldEnum: () => GambarBeritaScalarFieldEnum,
  GambarHalamanOrderByRelevanceFieldEnum: () => GambarHalamanOrderByRelevanceFieldEnum,
  GambarHalamanScalarFieldEnum: () => GambarHalamanScalarFieldEnum,
  GambarOrderByRelevanceFieldEnum: () => GambarOrderByRelevanceFieldEnum,
  GambarScalarFieldEnum: () => GambarScalarFieldEnum,
  HalamanWebsiteOrderByRelevanceFieldEnum: () => HalamanWebsiteOrderByRelevanceFieldEnum,
  HalamanWebsiteScalarFieldEnum: () => HalamanWebsiteScalarFieldEnum,
  JawabanKuesionerOrderByRelevanceFieldEnum: () => JawabanKuesionerOrderByRelevanceFieldEnum,
  JawabanKuesionerScalarFieldEnum: () => JawabanKuesionerScalarFieldEnum,
  JenisDokumenOrderByRelevanceFieldEnum: () => JenisDokumenOrderByRelevanceFieldEnum,
  JenisDokumenScalarFieldEnum: () => JenisDokumenScalarFieldEnum,
  JenisElemenOrderByRelevanceFieldEnum: () => JenisElemenOrderByRelevanceFieldEnum,
  JenisElemenScalarFieldEnum: () => JenisElemenScalarFieldEnum,
  JenisKriteriaOrderByRelevanceFieldEnum: () => JenisKriteriaOrderByRelevanceFieldEnum,
  JenisKriteriaScalarFieldEnum: () => JenisKriteriaScalarFieldEnum,
  JenisSuratOrderByRelevanceFieldEnum: () => JenisSuratOrderByRelevanceFieldEnum,
  JenisSuratScalarFieldEnum: () => JenisSuratScalarFieldEnum,
  JsonNull: () => JsonNull2,
  JsonNullValueFilter: () => JsonNullValueFilter,
  JsonNullValueInput: () => JsonNullValueInput,
  KegiatanOrderByRelevanceFieldEnum: () => KegiatanOrderByRelevanceFieldEnum,
  KegiatanScalarFieldEnum: () => KegiatanScalarFieldEnum,
  KelasOrderByRelevanceFieldEnum: () => KelasOrderByRelevanceFieldEnum,
  KelasScalarFieldEnum: () => KelasScalarFieldEnum,
  KriteriaAkreditasiOrderByRelevanceFieldEnum: () => KriteriaAkreditasiOrderByRelevanceFieldEnum,
  KriteriaAkreditasiScalarFieldEnum: () => KriteriaAkreditasiScalarFieldEnum,
  MahasiswaOrderByRelevanceFieldEnum: () => MahasiswaOrderByRelevanceFieldEnum,
  MahasiswaScalarFieldEnum: () => MahasiswaScalarFieldEnum,
  MataKuliahOrderByRelevanceFieldEnum: () => MataKuliahOrderByRelevanceFieldEnum,
  MataKuliahScalarFieldEnum: () => MataKuliahScalarFieldEnum,
  ModelName: () => ModelName,
  NomorSuratOrderByRelevanceFieldEnum: () => NomorSuratOrderByRelevanceFieldEnum,
  NomorSuratScalarFieldEnum: () => NomorSuratScalarFieldEnum,
  NullTypes: () => NullTypes2,
  NullableJsonNullValueInput: () => NullableJsonNullValueInput,
  NullsOrder: () => NullsOrder,
  PengampuKelasOrderByRelevanceFieldEnum: () => PengampuKelasOrderByRelevanceFieldEnum,
  PengampuKelasScalarFieldEnum: () => PengampuKelasScalarFieldEnum,
  PengaturanAkreditasiScalarFieldEnum: () => PengaturanAkreditasiScalarFieldEnum,
  PengaturanNomorOrderByRelevanceFieldEnum: () => PengaturanNomorOrderByRelevanceFieldEnum,
  PengaturanNomorScalarFieldEnum: () => PengaturanNomorScalarFieldEnum,
  PengaturanWebsiteOrderByRelevanceFieldEnum: () => PengaturanWebsiteOrderByRelevanceFieldEnum,
  PengaturanWebsiteScalarFieldEnum: () => PengaturanWebsiteScalarFieldEnum,
  PengisianKuesionerOrderByRelevanceFieldEnum: () => PengisianKuesionerOrderByRelevanceFieldEnum,
  PengisianKuesionerScalarFieldEnum: () => PengisianKuesionerScalarFieldEnum,
  PeranPenggunaOrderByRelevanceFieldEnum: () => PeranPenggunaOrderByRelevanceFieldEnum,
  PeranPenggunaScalarFieldEnum: () => PeranPenggunaScalarFieldEnum,
  PeriodeKuesionerOrderByRelevanceFieldEnum: () => PeriodeKuesionerOrderByRelevanceFieldEnum,
  PeriodeKuesionerScalarFieldEnum: () => PeriodeKuesionerScalarFieldEnum,
  PertanyaanKuesionerOrderByRelevanceFieldEnum: () => PertanyaanKuesionerOrderByRelevanceFieldEnum,
  PertanyaanKuesionerScalarFieldEnum: () => PertanyaanKuesionerScalarFieldEnum,
  PesertaKelasOrderByRelevanceFieldEnum: () => PesertaKelasOrderByRelevanceFieldEnum,
  PesertaKelasScalarFieldEnum: () => PesertaKelasScalarFieldEnum,
  PrismaClientInitializationError: () => PrismaClientInitializationError2,
  PrismaClientKnownRequestError: () => PrismaClientKnownRequestError2,
  PrismaClientRustPanicError: () => PrismaClientRustPanicError2,
  PrismaClientUnknownRequestError: () => PrismaClientUnknownRequestError2,
  PrismaClientValidationError: () => PrismaClientValidationError2,
  ProfilPublikOrderByRelevanceFieldEnum: () => ProfilPublikOrderByRelevanceFieldEnum,
  ProfilPublikScalarFieldEnum: () => ProfilPublikScalarFieldEnum,
  QueryMode: () => QueryMode,
  RiwayatAktivitasOrderByRelevanceFieldEnum: () => RiwayatAktivitasOrderByRelevanceFieldEnum,
  RiwayatAktivitasScalarFieldEnum: () => RiwayatAktivitasScalarFieldEnum,
  SemesterOrderByRelevanceFieldEnum: () => SemesterOrderByRelevanceFieldEnum,
  SemesterScalarFieldEnum: () => SemesterScalarFieldEnum,
  SessionOrderByRelevanceFieldEnum: () => SessionOrderByRelevanceFieldEnum,
  SessionScalarFieldEnum: () => SessionScalarFieldEnum,
  SortOrder: () => SortOrder,
  Sql: () => Sql2,
  SuratMasukOrderByRelevanceFieldEnum: () => SuratMasukOrderByRelevanceFieldEnum,
  SuratMasukScalarFieldEnum: () => SuratMasukScalarFieldEnum,
  SuratOrderByRelevanceFieldEnum: () => SuratOrderByRelevanceFieldEnum,
  SuratScalarFieldEnum: () => SuratScalarFieldEnum,
  SuratUntukOrderByRelevanceFieldEnum: () => SuratUntukOrderByRelevanceFieldEnum,
  SuratUntukScalarFieldEnum: () => SuratUntukScalarFieldEnum,
  TahunAkademikOrderByRelevanceFieldEnum: () => TahunAkademikOrderByRelevanceFieldEnum,
  TahunAkademikScalarFieldEnum: () => TahunAkademikScalarFieldEnum,
  TemplateSuratOrderByRelevanceFieldEnum: () => TemplateSuratOrderByRelevanceFieldEnum,
  TemplateSuratScalarFieldEnum: () => TemplateSuratScalarFieldEnum,
  TindakLanjutKepuasanOrderByRelevanceFieldEnum: () => TindakLanjutKepuasanOrderByRelevanceFieldEnum,
  TindakLanjutKepuasanScalarFieldEnum: () => TindakLanjutKepuasanScalarFieldEnum,
  TransactionIsolationLevel: () => TransactionIsolationLevel,
  UrutanNomorOrderByRelevanceFieldEnum: () => UrutanNomorOrderByRelevanceFieldEnum,
  UrutanNomorScalarFieldEnum: () => UrutanNomorScalarFieldEnum,
  UserOrderByRelevanceFieldEnum: () => UserOrderByRelevanceFieldEnum,
  UserScalarFieldEnum: () => UserScalarFieldEnum,
  VerificationOrderByRelevanceFieldEnum: () => VerificationOrderByRelevanceFieldEnum,
  VerificationScalarFieldEnum: () => VerificationScalarFieldEnum,
  VersiDokumenOrderByRelevanceFieldEnum: () => VersiDokumenOrderByRelevanceFieldEnum,
  VersiDokumenScalarFieldEnum: () => VersiDokumenScalarFieldEnum,
  defineExtension: () => defineExtension,
  empty: () => empty2,
  getExtensionContext: () => getExtensionContext,
  join: () => join2,
  prismaVersion: () => prismaVersion,
  raw: () => raw2,
  sql: () => sql
});
import * as runtime2 from "@prisma/client/runtime/client";
var PrismaClientKnownRequestError2 = runtime2.PrismaClientKnownRequestError;
var PrismaClientUnknownRequestError2 = runtime2.PrismaClientUnknownRequestError;
var PrismaClientRustPanicError2 = runtime2.PrismaClientRustPanicError;
var PrismaClientInitializationError2 = runtime2.PrismaClientInitializationError;
var PrismaClientValidationError2 = runtime2.PrismaClientValidationError;
var sql = runtime2.sqltag;
var empty2 = runtime2.empty;
var join2 = runtime2.join;
var raw2 = runtime2.raw;
var Sql2 = runtime2.Sql;
var Decimal2 = runtime2.Decimal;
var getExtensionContext = runtime2.Extensions.getExtensionContext;
var prismaVersion = {
  client: "7.10.1",
  engine: "d1b3f377ca835d73fd50954a5e22128b9ebdd6b8"
};
var NullTypes2 = {
  DbNull: runtime2.NullTypes.DbNull,
  JsonNull: runtime2.NullTypes.JsonNull,
  AnyNull: runtime2.NullTypes.AnyNull
};
var DbNull2 = runtime2.DbNull;
var JsonNull2 = runtime2.JsonNull;
var AnyNull2 = runtime2.AnyNull;
var ModelName = {
  User: "User",
  PeranPengguna: "PeranPengguna",
  Dosen: "Dosen",
  Mahasiswa: "Mahasiswa",
  TahunAkademik: "TahunAkademik",
  Semester: "Semester",
  RiwayatAktivitas: "RiwayatAktivitas",
  Session: "Session",
  Account: "Account",
  Verification: "Verification",
  MataKuliah: "MataKuliah",
  Kelas: "Kelas",
  PengampuKelas: "PengampuKelas",
  KriteriaAkreditasi: "KriteriaAkreditasi",
  JenisDokumen: "JenisDokumen",
  JenisKriteria: "JenisKriteria",
  Dokumen: "Dokumen",
  VersiDokumen: "VersiDokumen",
  DokumenKelas: "DokumenKelas",
  DokumenDosen: "DokumenDosen",
  DokumenKriteria: "DokumenKriteria",
  Kegiatan: "Kegiatan",
  AnggotaDosen: "AnggotaDosen",
  AnggotaMahasiswa: "AnggotaMahasiswa",
  DokumenKegiatan: "DokumenKegiatan",
  JenisSurat: "JenisSurat",
  ArsipSurat: "ArsipSurat",
  TemplateSurat: "TemplateSurat",
  Surat: "Surat",
  SuratUntuk: "SuratUntuk",
  FileSurat: "FileSurat",
  NomorSurat: "NomorSurat",
  UrutanNomor: "UrutanNomor",
  PengaturanNomor: "PengaturanNomor",
  SuratMasuk: "SuratMasuk",
  FileSuratMasuk: "FileSuratMasuk",
  HalamanWebsite: "HalamanWebsite",
  Gambar: "Gambar",
  GambarHalaman: "GambarHalaman",
  ProfilPublik: "ProfilPublik",
  PengaturanWebsite: "PengaturanWebsite",
  Berita: "Berita",
  GambarBerita: "GambarBerita",
  Agenda: "Agenda",
  PesertaKelas: "PesertaKelas",
  PertanyaanKuesioner: "PertanyaanKuesioner",
  PeriodeKuesioner: "PeriodeKuesioner",
  PengisianKuesioner: "PengisianKuesioner",
  JawabanKuesioner: "JawabanKuesioner",
  TindakLanjutKepuasan: "TindakLanjutKepuasan",
  ElemenAkreditasi: "ElemenAkreditasi",
  JenisElemen: "JenisElemen",
  DokumenElemen: "DokumenElemen",
  PengaturanAkreditasi: "PengaturanAkreditasi"
};
var TransactionIsolationLevel = runtime2.makeStrictEnum({
  ReadUncommitted: "ReadUncommitted",
  ReadCommitted: "ReadCommitted",
  RepeatableRead: "RepeatableRead",
  Serializable: "Serializable"
});
var UserScalarFieldEnum = {
  id: "id",
  name: "name",
  email: "email",
  emailVerified: "emailVerified",
  image: "image",
  aktif: "aktif",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var PeranPenggunaScalarFieldEnum = {
  userId: "userId",
  peran: "peran",
  createdAt: "createdAt"
};
var DosenScalarFieldEnum = {
  id: "id",
  userId: "userId",
  nip: "nip",
  nidn: "nidn",
  nuptk: "nuptk",
  gelarDepan: "gelarDepan",
  gelarBelakang: "gelarBelakang",
  telepon: "telepon"
};
var MahasiswaScalarFieldEnum = {
  id: "id",
  userId: "userId",
  nim: "nim",
  angkatan: "angkatan",
  status: "status",
  telepon: "telepon"
};
var TahunAkademikScalarFieldEnum = {
  id: "id",
  tahunMulai: "tahunMulai"
};
var SemesterScalarFieldEnum = {
  id: "id",
  tahunAkademikId: "tahunAkademikId",
  jenis: "jenis",
  tanggalMulai: "tanggalMulai",
  tanggalSelesai: "tanggalSelesai",
  penandaAktif: "penandaAktif"
};
var RiwayatAktivitasScalarFieldEnum = {
  id: "id",
  pelakuId: "pelakuId",
  aksi: "aksi",
  objek: "objek",
  objekId: "objekId",
  rincian: "rincian",
  createdAt: "createdAt"
};
var SessionScalarFieldEnum = {
  id: "id",
  token: "token",
  expiresAt: "expiresAt",
  ipAddress: "ipAddress",
  userAgent: "userAgent",
  userId: "userId",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var AccountScalarFieldEnum = {
  id: "id",
  accountId: "accountId",
  providerId: "providerId",
  userId: "userId",
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  idToken: "idToken",
  accessTokenExpiresAt: "accessTokenExpiresAt",
  refreshTokenExpiresAt: "refreshTokenExpiresAt",
  scope: "scope",
  password: "password",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var VerificationScalarFieldEnum = {
  id: "id",
  identifier: "identifier",
  value: "value",
  expiresAt: "expiresAt",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var MataKuliahScalarFieldEnum = {
  id: "id",
  kode: "kode",
  nama: "nama",
  sks: "sks",
  semesterKe: "semesterKe",
  disembunyikan: "disembunyikan"
};
var KelasScalarFieldEnum = {
  id: "id",
  mataKuliahId: "mataKuliahId",
  semesterId: "semesterId",
  nama: "nama",
  nilaiDiumumkanPada: "nilaiDiumumkanPada"
};
var PengampuKelasScalarFieldEnum = {
  kelasId: "kelasId",
  dosenId: "dosenId"
};
var KriteriaAkreditasiScalarFieldEnum = {
  nomor: "nomor",
  nama: "nama"
};
var JenisDokumenScalarFieldEnum = {
  id: "id",
  modul: "modul",
  nama: "nama",
  urutan: "urutan",
  daftarPeriksa: "daftarPeriksa",
  aksesBawaan: "aksesBawaan",
  perSemester: "perSemester",
  selaluRahasia: "selaluRahasia",
  terlihatMahasiswa: "terlihatMahasiswa",
  aktif: "aktif",
  publikasi: "publikasi"
};
var JenisKriteriaScalarFieldEnum = {
  jenisId: "jenisId",
  kriteriaNomor: "kriteriaNomor"
};
var DokumenScalarFieldEnum = {
  id: "id",
  judul: "judul",
  jenisId: "jenisId",
  pemilikId: "pemilikId",
  semesterId: "semesterId",
  tautan: "tautan",
  akses: "akses",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  dihapusPada: "dihapusPada",
  dihapusOlehId: "dihapusOlehId",
  mediaPublikasi: "mediaPublikasi",
  tahunTerbit: "tahunTerbit",
  suratId: "suratId"
};
var VersiDokumenScalarFieldEnum = {
  id: "id",
  dokumenId: "dokumenId",
  nomor: "nomor",
  penandaTerbaru: "penandaTerbaru",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  ukuran: "ukuran",
  sha256: "sha256",
  status: "status",
  catatan: "catatan",
  penguploadId: "penguploadId",
  createdAt: "createdAt",
  diajukanPada: "diajukanPada",
  pemeriksaId: "pemeriksaId",
  diperiksaPada: "diperiksaPada"
};
var DokumenKelasScalarFieldEnum = {
  dokumenId: "dokumenId",
  kelasId: "kelasId"
};
var DokumenDosenScalarFieldEnum = {
  dokumenId: "dokumenId",
  dosenId: "dosenId"
};
var DokumenKriteriaScalarFieldEnum = {
  dokumenId: "dokumenId",
  kriteriaNomor: "kriteriaNomor"
};
var KegiatanScalarFieldEnum = {
  id: "id",
  jenis: "jenis",
  judul: "judul",
  tahunMulai: "tahunMulai",
  sumberDana: "sumberDana",
  namaPendana: "namaPendana",
  dana: "dana",
  status: "status",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var AnggotaDosenScalarFieldEnum = {
  kegiatanId: "kegiatanId",
  dosenId: "dosenId",
  penandaKetua: "penandaKetua"
};
var AnggotaMahasiswaScalarFieldEnum = {
  kegiatanId: "kegiatanId",
  mahasiswaId: "mahasiswaId",
  peran: "peran"
};
var DokumenKegiatanScalarFieldEnum = {
  dokumenId: "dokumenId",
  kegiatanId: "kegiatanId"
};
var JenisSuratScalarFieldEnum = {
  id: "id",
  nama: "nama",
  kode: "kode",
  jalur: "jalur",
  untukMahasiswa: "untukMahasiswa",
  untukDosen: "untukDosen",
  keterangan: "keterangan",
  aktif: "aktif"
};
var ArsipSuratScalarFieldEnum = {
  jenisSuratId: "jenisSuratId",
  jenisDokumenId: "jenisDokumenId"
};
var TemplateSuratScalarFieldEnum = {
  id: "id",
  jenisId: "jenisId",
  nomor: "nomor",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  sha256: "sha256",
  isian: "isian",
  otomatis: "otomatis",
  penguploadId: "penguploadId",
  createdAt: "createdAt"
};
var SuratScalarFieldEnum = {
  id: "id",
  jenisId: "jenisId",
  pemohonId: "pemohonId",
  status: "status",
  isian: "isian",
  catatan: "catatan",
  diajukanPada: "diajukanPada",
  berubahPada: "berubahPada",
  templateId: "templateId",
  cetakan: "cetakan",
  kodeCek: "kodeCek",
  penyetujuId: "penyetujuId",
  disetujuiPada: "disetujuiPada",
  terbitPada: "terbitPada",
  nomorFakultas: "nomorFakultas"
};
var SuratUntukScalarFieldEnum = {
  suratId: "suratId",
  userId: "userId"
};
var FileSuratScalarFieldEnum = {
  id: "id",
  suratId: "suratId",
  sumber: "sumber",
  versi: "versi",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  ukuran: "ukuran",
  sha256: "sha256",
  penguploadId: "penguploadId",
  createdAt: "createdAt"
};
var NomorSuratScalarFieldEnum = {
  id: "id",
  urutan: "urutan",
  urut: "urut",
  nomor: "nomor",
  kodeJenis: "kodeJenis",
  tanggal: "tanggal",
  perihal: "perihal",
  tujuan: "tujuan",
  batalPada: "batalPada",
  alasanBatal: "alasanBatal",
  suratId: "suratId"
};
var UrutanNomorScalarFieldEnum = {
  kunci: "kunci",
  terakhir: "terakhir"
};
var PengaturanNomorScalarFieldEnum = {
  id: "id",
  format: "format",
  kodeProdi: "kodeProdi",
  ulang: "ulang",
  perJenis: "perJenis",
  digit: "digit",
  diaturPada: "diaturPada"
};
var SuratMasukScalarFieldEnum = {
  id: "id",
  tanggalTerima: "tanggalTerima",
  asal: "asal",
  nomor: "nomor",
  tanggalSurat: "tanggalSurat",
  perihal: "perihal",
  tindakLanjut: "tindakLanjut",
  selesaiPada: "selesaiPada",
  pencatatId: "pencatatId",
  createdAt: "createdAt",
  dihapusPada: "dihapusPada",
  dihapusOlehId: "dihapusOlehId"
};
var FileSuratMasukScalarFieldEnum = {
  id: "id",
  suratMasukId: "suratMasukId",
  versi: "versi",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  ukuran: "ukuran",
  sha256: "sha256",
  penguploadId: "penguploadId",
  createdAt: "createdAt"
};
var HalamanWebsiteScalarFieldEnum = {
  alamat: "alamat",
  judul: "judul",
  petunjuk: "petunjuk",
  urutan: "urutan",
  isi: "isi",
  draf: "draf",
  terbitPada: "terbitPada",
  diubahPada: "diubahPada"
};
var GambarScalarFieldEnum = {
  id: "id",
  lokasi: "lokasi",
  lokasiKecil: "lokasiKecil",
  lokasiPratinjau: "lokasiPratinjau",
  lebar: "lebar",
  tinggi: "tinggi",
  penguploadId: "penguploadId",
  createdAt: "createdAt"
};
var GambarHalamanScalarFieldEnum = {
  halamanAlamat: "halamanAlamat",
  gambarId: "gambarId",
  terbit: "terbit"
};
var ProfilPublikScalarFieldEnum = {
  dosenId: "dosenId",
  alamat: "alamat",
  tampil: "tampil",
  disembunyikan: "disembunyikan",
  urutan: "urutan",
  bidang: "bidang",
  riwayat: "riwayat",
  sinta: "sinta",
  scholar: "scholar",
  orcid: "orcid",
  emailTampil: "emailTampil",
  fotoId: "fotoId"
};
var PengaturanWebsiteScalarFieldEnum = {
  id: "id",
  pengantar: "pengantar",
  alamat: "alamat",
  email: "email",
  telepon: "telepon",
  jamLayanan: "jamLayanan",
  peta: "peta",
  instagram: "instagram",
  youtube: "youtube",
  tampilKurikulum: "tampilKurikulum",
  pengantarKurikulum: "pengantarKurikulum",
  tampilDokumen: "tampilDokumen",
  tampilKepuasan: "tampilKepuasan"
};
var BeritaScalarFieldEnum = {
  id: "id",
  alamat: "alamat",
  judul: "judul",
  ringkasan: "ringkasan",
  isi: "isi",
  sampulId: "sampulId",
  sampulAlt: "sampulAlt",
  atasNamaProdi: "atasNamaProdi",
  status: "status",
  catatan: "catatan",
  revisi: "revisi",
  penulisId: "penulisId",
  diajukanPada: "diajukanPada",
  terbitPada: "terbitPada",
  dihapusPada: "dihapusPada",
  dihapusOlehId: "dihapusOlehId",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var GambarBeritaScalarFieldEnum = {
  beritaId: "beritaId",
  gambarId: "gambarId"
};
var AgendaScalarFieldEnum = {
  id: "id",
  judul: "judul",
  tanggal: "tanggal",
  sampai: "sampai",
  jamMulai: "jamMulai",
  jamSelesai: "jamSelesai",
  tempat: "tempat",
  keterangan: "keterangan",
  tautan: "tautan"
};
var PesertaKelasScalarFieldEnum = {
  kelasId: "kelasId",
  mahasiswaId: "mahasiswaId"
};
var PertanyaanKuesionerScalarFieldEnum = {
  id: "id",
  bagian: "bagian",
  aspek: "aspek",
  teks: "teks",
  urutan: "urutan"
};
var PeriodeKuesionerScalarFieldEnum = {
  id: "id",
  semesterId: "semesterId",
  tutup: "tutup",
  ditutupPada: "ditutupPada",
  hasilPada: "hasilPada",
  pertanyaan: "pertanyaan"
};
var PengisianKuesionerScalarFieldEnum = {
  periodeId: "periodeId",
  mahasiswaId: "mahasiswaId",
  kunci: "kunci"
};
var JawabanKuesionerScalarFieldEnum = {
  id: "id",
  periodeId: "periodeId",
  bagian: "bagian",
  kelasId: "kelasId",
  dosenId: "dosenId",
  nilai: "nilai",
  komentar: "komentar"
};
var TindakLanjutKepuasanScalarFieldEnum = {
  periodeId: "periodeId",
  aspek: "aspek",
  rencana: "rencana",
  penanggungJawab: "penanggungJawab",
  status: "status",
  pelaksanaan: "pelaksanaan"
};
var ElemenAkreditasiScalarFieldEnum = {
  nomor: "nomor",
  kriteriaNomor: "kriteriaNomor",
  nama: "nama",
  bukti: "bukti",
  halaman: "halaman",
  penilaian: "penilaian",
  dinilaiDari: "dinilaiDari",
  catatan: "catatan"
};
var JenisElemenScalarFieldEnum = {
  jenisId: "jenisId",
  elemenNomor: "elemenNomor"
};
var DokumenElemenScalarFieldEnum = {
  dokumenId: "dokumenId",
  elemenNomor: "elemenNomor"
};
var PengaturanAkreditasiScalarFieldEnum = {
  id: "id",
  tanggalPengajuan: "tanggalPengajuan",
  targetBukti: "targetBukti",
  tsMulai: "tsMulai"
};
var SortOrder = {
  asc: "asc",
  desc: "desc"
};
var NullableJsonNullValueInput = {
  DbNull: DbNull2,
  JsonNull: JsonNull2
};
var JsonNullValueInput = {
  JsonNull: JsonNull2
};
var NullsOrder = {
  first: "first",
  last: "last"
};
var UserOrderByRelevanceFieldEnum = {
  id: "id",
  name: "name",
  email: "email",
  image: "image"
};
var PeranPenggunaOrderByRelevanceFieldEnum = {
  userId: "userId"
};
var DosenOrderByRelevanceFieldEnum = {
  id: "id",
  userId: "userId",
  nip: "nip",
  nidn: "nidn",
  nuptk: "nuptk",
  gelarDepan: "gelarDepan",
  gelarBelakang: "gelarBelakang",
  telepon: "telepon"
};
var MahasiswaOrderByRelevanceFieldEnum = {
  id: "id",
  userId: "userId",
  nim: "nim",
  telepon: "telepon"
};
var TahunAkademikOrderByRelevanceFieldEnum = {
  id: "id"
};
var SemesterOrderByRelevanceFieldEnum = {
  id: "id",
  tahunAkademikId: "tahunAkademikId"
};
var JsonNullValueFilter = {
  DbNull: DbNull2,
  JsonNull: JsonNull2,
  AnyNull: AnyNull2
};
var QueryMode = {
  default: "default",
  insensitive: "insensitive"
};
var RiwayatAktivitasOrderByRelevanceFieldEnum = {
  pelakuId: "pelakuId",
  aksi: "aksi",
  objek: "objek",
  objekId: "objekId"
};
var SessionOrderByRelevanceFieldEnum = {
  id: "id",
  token: "token",
  ipAddress: "ipAddress",
  userAgent: "userAgent",
  userId: "userId"
};
var AccountOrderByRelevanceFieldEnum = {
  id: "id",
  accountId: "accountId",
  providerId: "providerId",
  userId: "userId",
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  idToken: "idToken",
  scope: "scope",
  password: "password"
};
var VerificationOrderByRelevanceFieldEnum = {
  id: "id",
  identifier: "identifier",
  value: "value"
};
var MataKuliahOrderByRelevanceFieldEnum = {
  id: "id",
  kode: "kode",
  nama: "nama"
};
var KelasOrderByRelevanceFieldEnum = {
  id: "id",
  mataKuliahId: "mataKuliahId",
  semesterId: "semesterId",
  nama: "nama"
};
var PengampuKelasOrderByRelevanceFieldEnum = {
  kelasId: "kelasId",
  dosenId: "dosenId"
};
var KriteriaAkreditasiOrderByRelevanceFieldEnum = {
  nama: "nama"
};
var JenisDokumenOrderByRelevanceFieldEnum = {
  id: "id",
  nama: "nama"
};
var JenisKriteriaOrderByRelevanceFieldEnum = {
  jenisId: "jenisId"
};
var DokumenOrderByRelevanceFieldEnum = {
  id: "id",
  judul: "judul",
  jenisId: "jenisId",
  pemilikId: "pemilikId",
  semesterId: "semesterId",
  tautan: "tautan",
  dihapusOlehId: "dihapusOlehId",
  suratId: "suratId"
};
var VersiDokumenOrderByRelevanceFieldEnum = {
  id: "id",
  dokumenId: "dokumenId",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  sha256: "sha256",
  catatan: "catatan",
  penguploadId: "penguploadId",
  pemeriksaId: "pemeriksaId"
};
var DokumenKelasOrderByRelevanceFieldEnum = {
  dokumenId: "dokumenId",
  kelasId: "kelasId"
};
var DokumenDosenOrderByRelevanceFieldEnum = {
  dokumenId: "dokumenId",
  dosenId: "dosenId"
};
var DokumenKriteriaOrderByRelevanceFieldEnum = {
  dokumenId: "dokumenId"
};
var KegiatanOrderByRelevanceFieldEnum = {
  id: "id",
  judul: "judul",
  namaPendana: "namaPendana"
};
var AnggotaDosenOrderByRelevanceFieldEnum = {
  kegiatanId: "kegiatanId",
  dosenId: "dosenId"
};
var AnggotaMahasiswaOrderByRelevanceFieldEnum = {
  kegiatanId: "kegiatanId",
  mahasiswaId: "mahasiswaId",
  peran: "peran"
};
var DokumenKegiatanOrderByRelevanceFieldEnum = {
  dokumenId: "dokumenId",
  kegiatanId: "kegiatanId"
};
var JenisSuratOrderByRelevanceFieldEnum = {
  id: "id",
  nama: "nama",
  kode: "kode",
  keterangan: "keterangan"
};
var ArsipSuratOrderByRelevanceFieldEnum = {
  jenisSuratId: "jenisSuratId",
  jenisDokumenId: "jenisDokumenId"
};
var TemplateSuratOrderByRelevanceFieldEnum = {
  id: "id",
  jenisId: "jenisId",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  sha256: "sha256",
  penguploadId: "penguploadId"
};
var SuratOrderByRelevanceFieldEnum = {
  id: "id",
  jenisId: "jenisId",
  pemohonId: "pemohonId",
  catatan: "catatan",
  templateId: "templateId",
  kodeCek: "kodeCek",
  penyetujuId: "penyetujuId",
  nomorFakultas: "nomorFakultas"
};
var SuratUntukOrderByRelevanceFieldEnum = {
  suratId: "suratId",
  userId: "userId"
};
var FileSuratOrderByRelevanceFieldEnum = {
  id: "id",
  suratId: "suratId",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  sha256: "sha256",
  penguploadId: "penguploadId"
};
var NomorSuratOrderByRelevanceFieldEnum = {
  id: "id",
  urutan: "urutan",
  nomor: "nomor",
  kodeJenis: "kodeJenis",
  perihal: "perihal",
  tujuan: "tujuan",
  alasanBatal: "alasanBatal",
  suratId: "suratId"
};
var UrutanNomorOrderByRelevanceFieldEnum = {
  kunci: "kunci"
};
var PengaturanNomorOrderByRelevanceFieldEnum = {
  format: "format",
  kodeProdi: "kodeProdi"
};
var SuratMasukOrderByRelevanceFieldEnum = {
  id: "id",
  asal: "asal",
  nomor: "nomor",
  perihal: "perihal",
  tindakLanjut: "tindakLanjut",
  pencatatId: "pencatatId",
  dihapusOlehId: "dihapusOlehId"
};
var FileSuratMasukOrderByRelevanceFieldEnum = {
  id: "id",
  suratMasukId: "suratMasukId",
  namaAsli: "namaAsli",
  lokasi: "lokasi",
  mime: "mime",
  sha256: "sha256",
  penguploadId: "penguploadId"
};
var HalamanWebsiteOrderByRelevanceFieldEnum = {
  alamat: "alamat",
  judul: "judul",
  petunjuk: "petunjuk"
};
var GambarOrderByRelevanceFieldEnum = {
  id: "id",
  lokasi: "lokasi",
  lokasiKecil: "lokasiKecil",
  lokasiPratinjau: "lokasiPratinjau",
  penguploadId: "penguploadId"
};
var GambarHalamanOrderByRelevanceFieldEnum = {
  halamanAlamat: "halamanAlamat",
  gambarId: "gambarId"
};
var ProfilPublikOrderByRelevanceFieldEnum = {
  dosenId: "dosenId",
  alamat: "alamat",
  bidang: "bidang",
  riwayat: "riwayat",
  sinta: "sinta",
  scholar: "scholar",
  orcid: "orcid",
  fotoId: "fotoId"
};
var PengaturanWebsiteOrderByRelevanceFieldEnum = {
  pengantar: "pengantar",
  alamat: "alamat",
  email: "email",
  telepon: "telepon",
  jamLayanan: "jamLayanan",
  peta: "peta",
  instagram: "instagram",
  youtube: "youtube",
  pengantarKurikulum: "pengantarKurikulum"
};
var BeritaOrderByRelevanceFieldEnum = {
  id: "id",
  alamat: "alamat",
  judul: "judul",
  ringkasan: "ringkasan",
  sampulId: "sampulId",
  sampulAlt: "sampulAlt",
  catatan: "catatan",
  penulisId: "penulisId",
  dihapusOlehId: "dihapusOlehId"
};
var GambarBeritaOrderByRelevanceFieldEnum = {
  beritaId: "beritaId",
  gambarId: "gambarId"
};
var AgendaOrderByRelevanceFieldEnum = {
  id: "id",
  judul: "judul",
  jamMulai: "jamMulai",
  jamSelesai: "jamSelesai",
  tempat: "tempat",
  keterangan: "keterangan",
  tautan: "tautan"
};
var PesertaKelasOrderByRelevanceFieldEnum = {
  kelasId: "kelasId",
  mahasiswaId: "mahasiswaId"
};
var PertanyaanKuesionerOrderByRelevanceFieldEnum = {
  id: "id",
  teks: "teks"
};
var PeriodeKuesionerOrderByRelevanceFieldEnum = {
  id: "id",
  semesterId: "semesterId"
};
var PengisianKuesionerOrderByRelevanceFieldEnum = {
  periodeId: "periodeId",
  mahasiswaId: "mahasiswaId",
  kunci: "kunci"
};
var JawabanKuesionerOrderByRelevanceFieldEnum = {
  id: "id",
  periodeId: "periodeId",
  kelasId: "kelasId",
  dosenId: "dosenId",
  komentar: "komentar"
};
var TindakLanjutKepuasanOrderByRelevanceFieldEnum = {
  periodeId: "periodeId",
  rencana: "rencana",
  penanggungJawab: "penanggungJawab",
  pelaksanaan: "pelaksanaan"
};
var ElemenAkreditasiOrderByRelevanceFieldEnum = {
  nama: "nama",
  bukti: "bukti",
  catatan: "catatan"
};
var JenisElemenOrderByRelevanceFieldEnum = {
  jenisId: "jenisId"
};
var DokumenElemenOrderByRelevanceFieldEnum = {
  dokumenId: "dokumenId"
};
var defineExtension = runtime2.Extensions.defineExtension;

// src/generated/prisma/client.ts
globalThis["__dirname"] = path.dirname(fileURLToPath(import.meta.url));
var PrismaClient = getPrismaClientClass();

// src/konfigurasi.ts
import { existsSync } from "node:fs";
import { isAbsolute } from "node:path";
import { z as z8 } from "zod";
if (existsSync(".env")) process.loadEnvFile(".env");
var hasil = z8.object({
  NODE_ENV: z8.enum(["development", "test", "production"]).default("development"),
  API_PORT: z8.coerce.number().int().default(4e3),
  APP_URL: z8.url().transform((u) => new URL(u).origin),
  DATABASE_URL: z8.string().startsWith("mysql://"),
  STORAGE_DIR: z8.string().refine(isAbsolute, "harus alamat folder lengkap, diawali /"),
  /** Program LibreOffice untuk mengubah Word menjadi PDF. Kosong berarti surat hanya tersedia dalam Word. */
  SOFFICE_BIN: z8.string().refine((v) => !v || isAbsolute(v), "harus alamat program lengkap, diawali /").default(""),
  /** Folder hasil build web. Kosong saat pengembangan, karena halamannya disajikan Vite. */
  WEB_DIST: z8.string().refine((v) => !v || isAbsolute(v), "harus alamat folder lengkap, diawali /").default(""),
  /** File keadaan cadangan yang ditulis scripts/cadangkan.mjs. Kosong berarti tidak dipantau. */
  CADANGAN_STATUS: z8.string().refine((v) => !v || isAbsolute(v), "harus alamat file lengkap, diawali /").default(""),
  /** Nyalakan hanya setelah domainnya tetap dan isinya bukan contoh. */
  TAMPIL_DI_GOOGLE: z8.enum(["ya", "tidak"]).default("tidak"),
  BETTER_AUTH_SECRET: z8.string().min(32, "minimal 32 karakter")
}).refine((v) => v.NODE_ENV !== "production" || v.APP_URL.startsWith("https://"), {
  path: ["APP_URL"],
  message: "wajib https di produksi"
}).safeParse(process.env);
if (!hasil.success) {
  const daftar2 = hasil.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Konfigurasi belum benar, periksa apps/api/.env:
${daftar2}`);
}
var konfigurasi = hasil.data;

// src/db.ts
var url = new URL(konfigurasi.DATABASE_URL);
var db = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5
    // cukup untuk belasan pengguna, hemat memori VPS
  })
});

// src/layanan/riwayat.ts
function catat(tx, data) {
  return tx.riwayatAktivitas.create({ data });
}
var PER_HALAMAN = 30;
async function daftarRiwayat(sebelum) {
  const baris = await db.riwayatAktivitas.findMany({
    where: sebelum ? { id: { lt: sebelum } } : void 0,
    orderBy: { id: "desc" },
    take: PER_HALAMAN + 1,
    include: { pelaku: { select: { name: true } } }
  });
  const halaman2 = baris.slice(0, PER_HALAMAN);
  const pengguna = await db.user.findMany({
    where: { id: { in: halaman2.filter((b) => b.objek === "pengguna" && b.objekId).map((b) => b.objekId) } },
    select: { id: true, name: true }
  });
  const nama2 = new Map(pengguna.map((p) => [p.id, p.name]));
  const catatan = halaman2.map((b) => ({
    id: String(b.id),
    aksi: b.aksi,
    pelaku: b.pelaku?.name ?? null,
    objek: b.objek,
    namaObjek: b.objekId && nama2.get(b.objekId) || null,
    rincian: b.rincian,
    waktu: b.createdAt.toISOString()
  }));
  return { catatan, berikutnya: baris.length > PER_HALAMAN ? catatan.at(-1).id : null };
}

// src/auth.ts
var HARI = 60 * 60 * 24;
var auth = betterAuth({
  baseURL: konfigurasi.APP_URL,
  basePath: "/api/v1/auth",
  secret: konfigurasi.BETTER_AUTH_SECRET,
  trustedOrigins: [konfigurasi.APP_URL],
  database: prismaAdapter(db, { provider: "mysql", transaction: true }),
  telemetry: { enabled: false },
  user: { additionalFields: { aktif: { type: "boolean", input: false, defaultValue: true } } },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: PANJANG_SANDI_MIN,
    maxPasswordLength: PANJANG_SANDI_MAKS,
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: async ({ user }) => {
      await catat(db, { pelakuId: user.id, aksi: "pengguna.sandi_dibuat", objek: "pengguna", objekId: user.id });
    }
  },
  // Token tautan sandi disimpan dalam bentuk hash, jadi isi database tidak bisa dipakai untuk masuk
  verification: { storeIdentifier: "hashed" },
  // cookieCache sengaja tidak dipakai: sesi yang dicabut harus langsung tidak berlaku
  session: { expiresIn: 7 * HARI, updateAge: HARI },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: { "/sign-in/email": { window: 60, max: 8 }, "/reset-password": { window: 60, max: 8 } }
  },
  advanced: {
    cookiePrefix: "pkim",
    useSecureCookies: konfigurasi.APP_URL.startsWith("https://"),
    ipAddress: { ipAddressHeaders: ["x-real-ip"] }
    // selalu ditimpa di app.ts
  },
  databaseHooks: {
    session: {
      create: {
        before: async (sesi) => {
          const pengguna = await db.user.findUnique({ where: { id: sesi.userId }, select: { aktif: true } });
          if (!pengguna?.aktif) throw new APIError("UNAUTHORIZED", { code: "INVALID_EMAIL_OR_PASSWORD" });
        }
      }
    }
  }
});

// src/galat.ts
var GalatAplikasi = class extends Error {
  constructor(status2, kode, pesan, isian3, tambahan) {
    super(pesan);
    this.status = status2;
    this.kode = kode;
    this.isian = isian3;
    this.tambahan = tambahan;
  }
  status;
  kode;
  isian;
  tambahan;
};
var tidakDitemukan = (apa) => new GalatAplikasi(404, "TIDAK_DITEMUKAN", `${apa} tidak ditemukan.`);

// src/middleware/akses.ts
import { fromNodeHeaders } from "better-auth/node";
var wajibMasuk = async (req, res, next) => {
  const sesi = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  const pengguna = sesi && await db.user.findUnique({
    where: { id: sesi.user.id, aktif: true },
    select: { id: true, peran: { select: { peran: true } } }
  });
  if (!pengguna) throw new GalatAplikasi(401, "BELUM_MASUK", "Sesi Anda sudah berakhir. Silakan login lagi.");
  res.locals.pengguna = { id: pengguna.id, peran: pengguna.peran.map((p) => p.peran) };
  next();
};
var wajibPeran = (...boleh2) => (_req, res, next) => {
  if (!res.locals.pengguna.peran.some((p) => boleh2.includes(p)))
    throw new GalatAplikasi(403, "TIDAK_BERHAK", "Akun Anda tidak punya akses ke bagian ini.");
  next();
};

// src/middleware/galat.ts
import { ZodError } from "zod";
var KOLOM_UNIK = [
  ["User_email_key", "email", "Email ini sudah dipakai akun lain"],
  ["Mahasiswa_nim_key", "mahasiswa.nim", "NIM ini sudah terdaftar"],
  ["Dosen_nip_key", "dosen.nip", "NIP ini sudah terdaftar"],
  ["Dosen_nidn_key", "dosen.nidn", "NIDN ini sudah terdaftar"],
  ["Dosen_nuptk_key", "dosen.nuptk", "NUPTK ini sudah terdaftar"],
  ["TahunAkademik_tahunMulai_key", "tahunMulai", "Tahun akademik ini sudah ada"],
  ["MataKuliah_kode_key", "kode", "Kode mata kuliah ini sudah dipakai"],
  ["Kelas_mataKuliahId_semesterId_nama_key", "nama", "Kelas dengan nama ini sudah ada di semester yang sama"],
  ["JenisDokumen_modul_nama_key", "nama", "Jenis dokumen ini sudah ada"],
  ["JenisSurat_nama_key", "nama", "Jenis surat ini sudah ada"],
  ["JenisSurat_kode_key", "kode", "Kode ini sudah dipakai jenis surat lain"]
];
function keGalatAplikasi(err) {
  if (err instanceof GalatAplikasi) return err;
  if (err instanceof ZodError) {
    const isian3 = {};
    for (const i of err.issues) isian3[i.path.join(".")] ??= i.message;
    return new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", isian3);
  }
  if (err instanceof prismaNamespace_exports.PrismaClientKnownRequestError && err.code === "P2002") {
    const rincian = JSON.stringify(err.meta) + err.message;
    const cocok = KOLOM_UNIK.find(([pola]) => rincian.includes(pola));
    return cocok ? new GalatAplikasi(409, "SUDAH_ADA", `${cocok[2]}.`, { [cocok[1]]: cocok[2] }) : new GalatAplikasi(409, "SUDAH_ADA", "Data ini bentrok dengan data yang sudah ada. Muat ulang lalu coba lagi.");
  }
  const status2 = err?.status;
  if (typeof status2 === "number" && status2 >= 400 && status2 < 500)
    return new GalatAplikasi(status2, "PERMINTAAN_DITOLAK", "Permintaan tidak bisa diproses.");
  return null;
}
var tanganiGalat = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const galat = keGalatAplikasi(err);
  if (!galat) console.error(`${req.method} ${req.path}`, err);
  const isi = galat ? { kode: galat.kode, pesan: galat.message, ...galat.isian && { isian: galat.isian }, ...galat.tambahan } : { kode: "GALAT_SERVER", pesan: "Terjadi gangguan di server. Coba lagi beberapa saat." };
  res.status(galat?.status ?? 500).json(isi);
};

// src/rute/halaman.ts
import express, { Router } from "express";
import { readFile as readFile2 } from "node:fs/promises";
import { join as join4 } from "node:path";

// src/layanan/akses-website.ts
var profilTerlihat = {
  tampil: true,
  disembunyikan: false,
  dosen: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } }
};
var beritaTerbit = { status: "TERBIT", dihapusPada: null };
function beritaTerlihat(p) {
  return p.peran.includes("ADMIN") ? { dihapusPada: null } : { dihapusPada: null, OR: [{ penulisId: p.id }, beritaTerbit] };
}
var gambarPublik = {
  OR: [{ halaman: { some: { terbit: true } } }, { profil: { some: profilTerlihat } }, { berita: { some: { berita: beritaTerbit } } }]
};
function gambarTerlihat(p) {
  if (p.peran.includes("ADMIN")) return {};
  return { OR: [{ penguploadId: p.id }, gambarPublik, { berita: { some: { berita: { penulisId: p.id, dihapusPada: null } } } }] };
}

// src/layanan/gambar.ts
import sharp from "sharp";

// src/layanan/penyimpanan.ts
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { copyFile, mkdir, open, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname as dirname2, join as join3 } from "node:path";
import { pipeline } from "node:stream/promises";
import { fromFd } from "yauzl";
var AKAR = konfigurasi.STORAGE_DIR;
var SEMENTARA = join3(AKAR, ".sementara");
var galatFile = (status2, kode, pesan) => new GalatAplikasi(status2, kode, `${pesan}.`, { file: pesan });
var fileTerlaluBesar = () => galatFile(413, "FILE_TERLALU_BESAR", `Ukuran file paling besar ${UKURAN_FILE_MAKS_MB} MB`);
async function siapkanPenyimpanan() {
  await mkdir(SEMENTARA, { recursive: true, mode: 448 });
  const batas = Date.now() - 24 * 60 * 60 * 1e3;
  for (const nama2 of await readdir(SEMENTARA)) {
    const jalur = join3(SEMENTARA, nama2);
    if ((await stat(jalur)).mtimeMs < batas) await rm(jalur, { force: true });
  }
}
function rapikanNama(nama2) {
  const bersih = basename(nama2.replaceAll("%22", '"').replaceAll("\\", "/")).normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
  const akhiran = akhiranFile(bersih);
  const badan = akhiran ? bersih.slice(0, -akhiran.length - 1) : bersih;
  return `${badan.slice(0, 150) || "file"}${akhiran && `.${akhiran}`}`;
}
function isiZip(fd) {
  return new Promise((ok, gagal) => {
    fromFd(fd, { lazyEntries: true, autoClose: false }, (galat, zip) => {
      if (galat) return gagal(galat);
      const nama2 = [];
      zip.on("entry", (e) => {
        nama2.push(e.fileName);
        if (nama2.length > 2e4) return gagal(new Error("terlalu banyak entri"));
        zip.readEntry();
      });
      zip.on("error", gagal);
      zip.on("end", () => ok(nama2));
      zip.readEntry();
    });
  });
}
var FOLDER_OFFICE = { docx: "word/", xlsx: "xl/", pptx: "ppt/" };
async function periksaIsi(jalur, akhiran) {
  const f = await open(jalur);
  try {
    const awal = Buffer.alloc(8);
    await f.read(awal, 0, 8, 0);
    const diawali = (...byte) => awal.subarray(0, byte.length).equals(Buffer.from(byte));
    if (akhiran === "pdf") return awal.toString("latin1").startsWith("%PDF-");
    if (akhiran === "png") return diawali(137, 80, 78, 71, 13, 10, 26, 10);
    if (akhiran === "jpg" || akhiran === "jpeg") return diawali(255, 216, 255);
    if (!diawali(80, 75, 3, 4)) return false;
    const isi = await isiZip(f.fd).catch(() => []);
    return isi.includes("[Content_Types].xml") && isi.some((n) => n.startsWith(FOLDER_OFFICE[akhiran])) && !isi.some((n) => /vbaProject\.bin$/i.test(n));
  } finally {
    await f.close();
  }
}
async function terimaFile(aliran, namaMentah) {
  const namaAsli = rapikanNama(namaMentah);
  const akhiran = akhiranFile(namaAsli);
  const mime = TIPE_FILE[akhiran];
  if (!mime) throw galatFile(415, "TIPE_DITOLAK", `File harus berupa ${LABEL_TIPE_FILE}`);
  const jalur = join3(SEMENTARA, randomUUID());
  const hash = createHash("sha256");
  let ukuran = 0;
  try {
    await pipeline(
      aliran,
      async function* (sumber) {
        for await (const potongan of sumber) {
          ukuran += potongan.length;
          if (ukuran > UKURAN_FILE_MAKS) throw fileTerlaluBesar();
          hash.update(potongan);
          yield potongan;
        }
      },
      createWriteStream(jalur, { flags: "wx", mode: 384, flush: true })
    );
    if (ukuran === 0) throw galatFile(422, "FILE_KOSONG", "File ini kosong");
    if (!await periksaIsi(jalur, akhiran))
      throw galatFile(415, "ISI_TIDAK_SESUAI", `Isi file tidak sesuai dengan akhiran .${akhiran}, rusak, atau memuat makro`);
  } catch (e) {
    await rm(jalur, { force: true });
    throw e;
  }
  return { jalur, namaAsli, mime, ukuran, sha256: hash.digest("hex") };
}
var buangSementara = (f) => rm(f.jalur, { force: true });
async function dariBuffer(isi, namaAsli) {
  const jalur = join3(SEMENTARA, randomUUID());
  await writeFile(jalur, isi, { flag: "wx", mode: 384, flush: true });
  return { jalur, namaAsli: rapikanNama(namaAsli), mime: TIPE_FILE[akhiranFile(namaAsli)], ukuran: isi.length, sha256: createHash("sha256").update(isi).digest("hex") };
}
async function tempatBaru(folder = "dokumen") {
  const nama2 = randomUUID();
  const lokasi = join3(folder, nama2.slice(0, 2), nama2);
  await mkdir(dirname2(join3(AKAR, lokasi)), { recursive: true, mode: 448 });
  return lokasi;
}
async function simpanTetap(f, folder) {
  const lokasi = await tempatBaru(folder);
  await rename(f.jalur, join3(AKAR, lokasi));
  return lokasi;
}
async function simpanBuffer(isi, folder) {
  const lokasi = await tempatBaru(folder);
  await writeFile(join3(AKAR, lokasi), isi, { flag: "wx", mode: 384, flush: true });
  return lokasi;
}
async function salinTetap(asal, folder) {
  const lokasi = await tempatBaru(folder);
  await copyFile(join3(AKAR, asal), join3(AKAR, lokasi));
  return lokasi;
}
var bacaTetap = (lokasi) => readFile(join3(AKAR, lokasi));
var hapusTetap = (lokasi) => rm(join3(AKAR, lokasi), { force: true });
var jalurTetap = (lokasi) => join3(AKAR, lokasi);

// src/layanan/gambar.ts
sharp.concurrency(1);
sharp.cache(false);
var LEBAR = 1800;
var LEBAR_KECIL = 800;
var PIKSEL_MAKS = 64e6;
var ANTREAN_MAKS = 10;
var tolak = (status2, pesan) => new GalatAplikasi(status2, "FOTO_DITOLAK", `${pesan}.`, { file: pesan });
async function olah(jalur) {
  try {
    const asal = () => sharp(jalur, { limitInputPixels: PIKSEL_MAKS }).autoOrient();
    const besar = await asal().resize({ width: LEBAR, height: LEBAR, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const kecil = await sharp(besar.data).resize({ width: LEBAR_KECIL, height: LEBAR_KECIL, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    const pratinjau3 = await sharp(besar.data).resize({ width: 1200, height: 630, fit: "cover", position: "attention" }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
    return { besar: besar.data, kecil, pratinjau: pratinjau3, lebar: besar.info.width, tinggi: besar.info.height };
  } catch (e) {
    if (/pixel limit/i.test(String(e))) throw tolak(422, "Ukuran foto ini terlalu besar. Kecilkan dulu, paling besar 64 megapiksel");
    throw tolak(415, "Foto ini rusak atau tidak bisa dibaca");
  }
}
var antrean = Promise.resolve();
var menunggu = 0;
async function bergiliran(kerja) {
  if (menunggu >= ANTREAN_MAKS) throw new GalatAplikasi(503, "SEDANG_SIBUK", "Server sedang mengolah banyak foto. Coba lagi sebentar lagi.");
  menunggu++;
  const giliran = antrean.then(kerja);
  antrean = giliran.catch(() => {
  });
  try {
    return await giliran;
  } finally {
    menunggu--;
  }
}
async function simpanGambar(p, file) {
  if (!["image/jpeg", "image/png"].includes(file.mime)) throw tolak(415, "Foto harus berupa JPG atau PNG");
  const { besar, kecil, pratinjau: pratinjau3, lebar, tinggi } = await bergiliran(() => olah(file.jalur));
  const tersimpan = [];
  try {
    for (const isi of [besar, kecil, pratinjau3]) tersimpan.push(await simpanBuffer(isi, "gambar"));
    return await db.$transaction(async (tx) => {
      const g = await tx.gambar.create({ data: { lokasi: tersimpan[0], lokasiKecil: tersimpan[1], lokasiPratinjau: tersimpan[2], lebar, tinggi, penguploadId: p.id } });
      await catat(tx, { pelakuId: p.id, aksi: "gambar.diupload", objek: "gambar", objekId: g.id });
      return { id: g.id, lebar, tinggi };
    });
  } catch (e) {
    await Promise.all(tersimpan.map(hapusTetap));
    throw e;
  }
}
async function bukaGambar(where, id5, ukuran) {
  const g = await db.gambar.findFirst({ where: { AND: [{ id: id5 }, where] } });
  if (!g) throw tidakDitemukan("Foto");
  if (ukuran === "pratinjau" && g.lokasiPratinjau) return { lokasi: g.lokasiPratinjau, mime: "image/jpeg" };
  return { lokasi: ukuran === "kecil" ? g.lokasiKecil : g.lokasi, mime: "image/webp" };
}
async function lengkapiGambar(tx, p, t) {
  const ada = new Map((await tx.gambar.findMany({ where: { AND: [{ id: { in: gambarDi(t) } }, gambarTerlihat(p)] } })).map((g) => [g.id, g]));
  return {
    ...t,
    content: t.content.map((b) => {
      if (b.type !== "gambar") return b;
      const g = ada.get(b.attrs.id);
      if (!g) throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Ada foto di tulisan ini yang tidak ditemukan. Hapus foto itu, lalu upload lagi.");
      return { ...b, attrs: { ...b.attrs, lebar: g.lebar, tinggi: g.tinggi } };
    })
  };
}
async function buangGambarTakTerpakai(tx, id5) {
  const sisa = await tx.gambar.findMany({ where: { id: { in: id5 }, halaman: { none: {} }, berita: { none: {} }, sampul: { none: {} }, profil: { none: {} } } });
  await tx.gambar.deleteMany({ where: { id: { in: sisa.map((g) => g.id) } } });
  return sisa.flatMap((g) => [g.lokasi, g.lokasiKecil, ...g.lokasiPratinjau ? [g.lokasiPratinjau] : []]);
}

// src/layanan/agenda.ts
var keTanggal = (s) => /* @__PURE__ */ new Date(`${s}T00:00:00Z`);
var hari = (d) => d.toISOString().slice(0, 10);
var keluar = (a) => ({ ...a, tanggal: hari(a.tanggal), sampai: a.sampai && hari(a.sampai) });
async function agendaAkanDatang(take) {
  const kini = keTanggal(hariIni());
  const daftar2 = await db.agenda.findMany({
    where: { OR: [{ tanggal: { gte: kini } }, { sampai: { gte: kini } }] },
    orderBy: [{ tanggal: "asc" }, { jamMulai: "asc" }, { judul: "asc" }],
    take
  });
  return daftar2.map(keluar);
}
async function agendaLewat(take) {
  const kini = keTanggal(hariIni());
  const daftar2 = await db.agenda.findMany({
    where: { tanggal: { lt: kini }, OR: [{ sampai: null }, { sampai: { lt: kini } }] },
    orderBy: [{ tanggal: "desc" }, { judul: "asc" }],
    take
  });
  return daftar2.map(keluar);
}
async function simpanAgenda(pelakuId, id5, isi) {
  const data = { ...isi, tanggal: keTanggal(isi.tanggal), sampai: isi.sampai ? keTanggal(isi.sampai) : null };
  await db.$transaction(async (tx) => {
    if (id5 && !await tx.agenda.findUnique({ where: { id: id5 } })) throw tidakDitemukan("Agenda");
    const a = id5 ? await tx.agenda.update({ where: { id: id5 }, data }) : await tx.agenda.create({ data });
    await catat(tx, { pelakuId, aksi: id5 ? "agenda.diubah" : "agenda.dibuat", objek: "agenda", objekId: a.id, rincian: { nama: a.judul } });
  });
}
async function hapusAgenda(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const a = await tx.agenda.findUnique({ where: { id: id5 } });
    if (!a) throw tidakDitemukan("Agenda");
    await tx.agenda.delete({ where: { id: id5 } });
    await catat(tx, { pelakuId, aksi: "agenda.dihapus", objek: "agenda", objekId: id5, rincian: { nama: a.judul } });
  });
}

// src/layanan/akses-dokumen.ts
function kelasKelolaan(p) {
  if (p.peran.includes("ADMIN")) return {};
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return { pengampu: { some: { dosen: { userId: p.id } } } };
}
function kegiatanKelolaan(p) {
  if (p.peran.includes("ADMIN")) return {};
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return { dosen: { some: { dosen: { userId: p.id } } } };
}
function dokumenKelolaan(p) {
  if (p.peran.includes("ADMIN")) return { dihapusPada: null };
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return {
    dihapusPada: null,
    suratId: null,
    // salinan surat mengikuti suratnya, jadi hanya kaprodi yang bisa mengubahnya
    OR: [
      // Dokumen prodi melekat pada jabatan: kaprodi yang sudah diganti tidak lagi mengelolanya
      { pemilikId: p.id, jenis: { modul: { not: "PRODI" } } },
      { kelas: { some: { kelas: kelasKelolaan(p) } } },
      { kegiatan: { some: { kegiatan: kegiatanKelolaan(p) } } }
    ]
  };
}
var dokumenPublik = {
  dihapusPada: null,
  akses: "PUBLIK",
  suratId: null,
  jenis: { selaluRahasia: false },
  versi: { some: { status: "TERVERIFIKASI" } }
};
var dokumenMilik = (p) => ({ OR: [{ pemilikId: p.id }, { dosen: { some: { dosen: { userId: p.id } } } }] });
function versiTerlihat(p) {
  const tidakRahasia = { dihapusPada: null, akses: { not: "RAHASIA" } };
  const boleh2 = [{ dokumen: dokumenKelolaan(p) }];
  if (p.peran.includes("DOSEN"))
    boleh2.push(
      { status: "TERVERIFIKASI", dokumen: { ...tidakRahasia, jenis: { selaluRahasia: false } } },
      // Salinan surat terbuka bagi yang tercantum dan tim kegiatannya, walaupun rahasia
      { status: "TERVERIFIKASI", dokumen: { dihapusPada: null, suratId: { not: null }, OR: [dokumenMilik(p), { kegiatan: { some: { kegiatan: kegiatanKelolaan(p) } } }] } }
    );
  if (p.peran.includes("MAHASISWA"))
    boleh2.push({
      status: "TERVERIFIKASI",
      dokumen: {
        ...tidakRahasia,
        jenis: { selaluRahasia: false },
        OR: [{ akses: "PUBLIK" }, { jenis: { terlihatMahasiswa: true } }]
      }
    });
  return { OR: boleh2 };
}
var dokumenTerlihat = (p) => ({
  dihapusPada: null,
  versi: { some: versiTerlihat(p) }
});

// src/layanan/akses-evaluasi.ts
var hasilTerbit = { hasilPada: { not: null } };
var masihTerbuka = (p) => !p.ditutupPada && !p.hasilPada && hariIni() <= p.tutup.toISOString().slice(0, 10);
var dokumenNilai = {
  dokumen: { jenisId: "jenis-nilai", dihapusPada: null, versi: { some: { status: "TERVERIFIKASI" } } }
};

// src/layanan/semester.ts
var tanggal2 = (d) => d.toISOString().slice(0, 10);
var keTanggal2 = (s) => /* @__PURE__ */ new Date(`${s}T00:00:00.000Z`);
var semesterRingkas = (s, tahunMulai) => ({
  id: s.id,
  jenis: s.jenis,
  tahunMulai,
  tanggalMulai: tanggal2(s.tanggalMulai),
  tanggalSelesai: tanggal2(s.tanggalSelesai),
  aktif: s.penandaAktif === true
});
async function semesterAktif(tx = db) {
  const s = await tx.semester.findUnique({ where: { penandaAktif: true }, include: { tahunAkademik: true } });
  return s && semesterRingkas(s, s.tahunAkademik.tahunMulai);
}
async function daftarSemester() {
  const daftar2 = await db.semester.findMany({ include: { tahunAkademik: true }, orderBy: { tanggalMulai: "desc" } });
  return daftar2.map((s) => semesterRingkas(s, s.tahunAkademik.tahunMulai));
}
async function daftarTahunAkademik() {
  const daftar2 = await db.tahunAkademik.findMany({
    orderBy: { tahunMulai: "desc" },
    include: { semester: { orderBy: { tanggalMulai: "asc" } } }
  });
  return daftar2.map((t) => ({
    id: t.id,
    tahunMulai: t.tahunMulai,
    semester: t.semester.map((s) => semesterRingkas(s, t.tahunMulai))
  }));
}
async function buatTahunAkademik(pelakuId, data) {
  await db.$transaction(async (tx) => {
    const tahun = await tx.tahunAkademik.create({
      data: {
        tahunMulai: data.tahunMulai,
        semester: {
          create: ["GANJIL", "GENAP"].map((jenis) => {
            const r = jenis === "GANJIL" ? data.ganjil : data.genap;
            return { jenis, tanggalMulai: keTanggal2(r.tanggalMulai), tanggalSelesai: keTanggal2(r.tanggalSelesai) };
          })
        }
      }
    });
    await catat(tx, {
      pelakuId,
      aksi: "tahun_akademik.dibuat",
      objek: "tahun_akademik",
      objekId: tahun.id,
      rincian: { nama: `${data.tahunMulai}/${data.tahunMulai + 1}` }
    });
  });
}
var namaSemester = (s) => `${s.jenis === "GANJIL" ? "Ganjil" : "Genap"} ${s.tahunAkademik.tahunMulai}/${s.tahunAkademik.tahunMulai + 1}`;
async function ubahSemester(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    const lama = await tx.semester.findUnique({
      where: { id: id5 },
      include: { tahunAkademik: { include: { semester: true } } }
    });
    if (!lama) throw tidakDitemukan("Semester");
    const mulai = keTanggal2(data.tanggalMulai);
    const selesai = keTanggal2(data.tanggalSelesai);
    const lain = lama.tahunAkademik.semester.find((s) => s.id !== id5);
    if (lain && (lama.jenis === "GANJIL" ? selesai >= lain.tanggalMulai : mulai <= lain.tanggalSelesai))
      throw new GalatAplikasi(409, "TANGGAL_BENTROK", "Tanggal ini bertumpuk dengan semester lain di tahun yang sama.");
    await tx.semester.update({ where: { id: id5 }, data: { tanggalMulai: mulai, tanggalSelesai: selesai } });
    await catat(tx, {
      pelakuId,
      aksi: "semester.diubah",
      objek: "semester",
      objekId: id5,
      rincian: { nama: namaSemester(lama) }
    });
  });
}
async function aktifkanSemester(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const target = await tx.semester.findUnique({ where: { id: id5 }, include: { tahunAkademik: true } });
    if (!target) throw tidakDitemukan("Semester");
    if (target.penandaAktif) return;
    await tx.semester.updateMany({ where: { penandaAktif: true }, data: { penandaAktif: null } });
    await tx.semester.update({ where: { id: id5 }, data: { penandaAktif: true } });
    await catat(tx, {
      pelakuId,
      aksi: "semester.diaktifkan",
      objek: "semester",
      objekId: id5,
      rincian: { nama: namaSemester(target) }
    });
  });
}

// src/layanan/hasil-kuesioner.ts
var relasi = {
  semester: { include: { tahunAkademik: true } },
  tindakLanjut: true,
  pengisian: { select: { mahasiswaId: true } },
  jawaban: {
    select: {
      bagian: true,
      nilai: true,
      kelasId: true,
      dosenId: true,
      komentar: true,
      kelas: { select: { nama: true, mataKuliah: { select: { nama: true } }, _count: { select: { peserta: true } } } },
      dosen: { select: { userId: true, gelarDepan: true, gelarBelakang: true, user: { select: { name: true } } } }
    },
    orderBy: { id: "asc" }
    // acak, jadi urutannya tidak menceritakan siapa yang lebih dulu mengisi
  }
};
var bacaTerbit = (where = {}) => db.periodeKuesioner.findMany({ where: { AND: [hasilTerbit, where] }, include: relasi, orderBy: { semester: { tanggalMulai: "desc" } } });
var pertanyaan = (p) => p.pertanyaan;
function sebaran(nilai) {
  const jumlah = SKALA.map((_, i) => nilai.filter((n) => n === i + 1).length);
  return { jumlah, persen: jumlah.map((n) => nilai.length ? Math.round(n / nilai.length * 1e3) / 10 : 0) };
}
var nilaiUntuk = (jawaban, kode) => jawaban.flatMap((j) => j.nilai[kode] ?? []);
var rekap = (p, bagian, jawaban) => pertanyaan(p).filter((x) => x.bagian === bagian).map((x) => ({ teks: x.teks, ...sebaran(nilaiUntuk(jawaban, x.kode)) }));
function perKelas(p) {
  const kelompok = /* @__PURE__ */ new Map();
  for (const j of p.jawaban.filter((x) => x.bagian === "DOSEN")) {
    const kunci6 = `${j.kelasId}:${j.dosenId}`;
    kelompok.set(kunci6, [...kelompok.get(kunci6) ?? [], j]);
  }
  return [...kelompok.values()];
}
var hasilKelas = (p, jawaban) => {
  const { kelas, dosen, kelasId } = jawaban[0];
  return {
    kelasId,
    kelas: labelKelas(kelas),
    dosen: namaLengkap(dosen.user.name, dosen),
    pengisi: jawaban.length,
    peserta: kelas._count.peserta,
    pertanyaan: jawaban.length >= MIN_PENGISI ? rekap(p, "DOSEN", jawaban) : null
  };
};
async function hasilProdi(p) {
  const layanan = p.jawaban.filter((j) => j.bagian === "LAYANAN");
  const fasilitas = p.jawaban.filter((j) => j.bagian === "FASILITAS");
  const kelas = perKelas(p);
  const tampil = kelas.filter((k) => k.length >= MIN_PENGISI).flat();
  const ditahan = kelas.filter((k) => k.length < MIN_PENGISI).flat();
  const ikut = ditahan.length >= MIN_PENGISI ? ditahan : [];
  const dihitung = [...tampil, ...ikut, ...layanan, ...fasilitas];
  const peserta = await db.pesertaKelas.findMany({ where: { kelas: { semesterId: p.semesterId } }, distinct: ["mahasiswaId"], select: { mahasiswaId: true } });
  return {
    periodeId: p.id,
    semester: semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai),
    terbitPada: p.hasilPada.toISOString(),
    pengisi: new Set(p.pengisian.map((x) => x.mahasiswaId)).size,
    peserta: peserta.length,
    tidakDihitung: ditahan.length - ikut.length,
    aspek: DAFTAR_ASPEK.map((aspek) => {
      const t = p.tindakLanjut.find((x) => x.aspek === aspek);
      return {
        aspek,
        ...sebaran(pertanyaan(p).filter((x) => x.aspek === aspek).flatMap((x) => nilaiUntuk(dihitung, x.kode))),
        tindakLanjut: t ? { rencana: t.rencana, penanggungJawab: t.penanggungJawab, status: t.status, pelaksanaan: t.pelaksanaan } : null
      };
    }),
    layanan: rekap(p, "LAYANAN", layanan),
    fasilitas: rekap(p, "FASILITAS", fasilitas)
  };
}
var cukupPengisi = (p) => ["LAYANAN", "FASILITAS"].every((b) => p.jawaban.filter((j) => j.bagian === b).length >= MIN_PENGISI);
async function hasilLengkap(id5) {
  const [p] = await bacaTerbit({ id: id5 });
  if (!p) return null;
  return {
    ...await hasilProdi(p),
    kelas: perKelas(p).map((j) => hasilKelas(p, j)).sort((a, b) => a.kelas.localeCompare(b.kelas) || a.dosen.localeCompare(b.dosen)),
    komentar: p.jawaban.flatMap((j) => j.komentar ? [{ bagian: j.bagian, isi: j.komentar }] : [])
  };
}
async function hasilUmum() {
  return Promise.all((await bacaTerbit()).filter(cukupPengisi).map(hasilProdi));
}
async function evaluasiSaya(pelaku) {
  const daftar2 = await bacaTerbit({ jawaban: { some: { dosen: { userId: pelaku.id } } } });
  return daftar2.map((p) => ({
    semester: semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai),
    kelas: perKelas(p).filter((j) => j[0].dosen.userId === pelaku.id).map((j) => hasilKelas(p, j)).sort((a, b) => a.kelas.localeCompare(b.kelas))
  }));
}
async function kepuasanUntukUmum() {
  const daftar2 = (await bacaTerbit()).filter(cukupPengisi);
  return Promise.all(daftar2.map(async (p) => {
    const h = await hasilProdi(p);
    return {
      semester: namaSemester(p.semester),
      pengisi: h.pengisi,
      peserta: h.peserta,
      aspek: h.aspek.filter((a) => a.jumlah.some(Boolean)).map((a) => ({ nama: LABEL_ASPEK[a.aspek], uraian: URAIAN_ASPEK[a.aspek], persen: a.persen, rencana: a.tindakLanjut?.rencana ?? null }))
    };
  }));
}
var adaKepuasan = async () => (await bacaTerbit()).some(cukupPengisi);
async function kepuasanTahun(tahunMulai) {
  const daftar2 = await Promise.all((await bacaTerbit({ semester: { tahunAkademik: { tahunMulai } } })).filter(cukupPengisi).map(hasilProdi));
  if (!daftar2.length) return null;
  return DAFTAR_ASPEK.map((aspek) => {
    const isi = daftar2.map((h) => h.aspek.find((a) => a.aspek === aspek));
    const jumlah = SKALA.map((_, i) => isi.reduce((n, a) => n + a.jumlah[i], 0));
    const semua = jumlah.reduce((a, b) => a + b, 0);
    return {
      aspek,
      persen: jumlah.map((n) => semua ? Math.round(n / semua * 1e3) / 10 : 0),
      rencana: [...new Set(isi.flatMap((a) => a.tindakLanjut?.rencana ?? []))].join("\n")
    };
  });
}

// src/layanan/website-publik.ts
var pengaturan = () => db.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } });
var terbit = { terbitPada: { not: null } };
async function kerangkaWebsite() {
  const [p, profil2, dosen, mataKuliah, dokumen, berita, [agenda]] = await Promise.all([
    pengaturan(),
    db.halamanWebsite.findMany({ where: terbit, orderBy: { urutan: "asc" }, select: { alamat: true, judul: true } }),
    db.profilPublik.count({ where: profilTerlihat }),
    db.mataKuliah.count({ where: { disembunyikan: false } }),
    db.dokumen.count({ where: dokumenPublik }),
    db.berita.count({ where: beritaTerbit }),
    agendaAkanDatang(1)
  ]);
  const kepuasan = p.tampilKepuasan && await adaKepuasan();
  const kontak = { alamat: p.alamat, email: p.email, telepon: p.telepon, jamLayanan: p.jamLayanan, peta: p.peta, instagram: p.instagram, youtube: p.youtube };
  return {
    pengantar: p.pengantar,
    kontak: Object.values(kontak).some(Boolean) ? kontak : null,
    profil: profil2,
    menu: { dosen: dosen > 0, kurikulum: p.tampilKurikulum && mataKuliah > 0, dokumen: p.tampilDokumen && dokumen > 0, berita: berita > 0, agenda: !!agenda, kepuasan },
    agendaTerdekat: agenda ?? null
  };
}
async function halamanPublik(alamat) {
  const h = await db.halamanWebsite.findFirst({ where: { alamat, ...terbit } });
  if (!h) throw tidakDitemukan("Halaman");
  return { alamat: h.alamat, judul: h.judul, isi: h.isi };
}
var kolomDosen = {
  alamat: true,
  bidang: true,
  foto: { select: { id: true, lebar: true, tinggi: true } },
  dosen: { select: { gelarDepan: true, gelarBelakang: true, user: { select: { name: true } } } }
};
var dosenRingkas = (d) => ({
  alamat: d.alamat,
  nama: namaLengkap(d.dosen.user.name, d.dosen),
  bidang: d.bidang,
  foto: d.foto
});
async function daftarDosenPublik() {
  const daftar2 = await db.profilPublik.findMany({ where: profilTerlihat, select: { ...kolomDosen, urutan: true } });
  return daftar2.sort((a, b) => a.urutan - b.urutan || a.dosen.user.name.localeCompare(b.dosen.user.name)).map(dosenRingkas);
}
async function dosenPublik(alamat) {
  const where = { alamat, ...profilTerlihat };
  const d = await db.profilPublik.findFirst({ where, select: { ...kolomDosen, riwayat: true, sinta: true, scholar: true, orcid: true, emailTampil: true } });
  if (!d) throw tidakDitemukan("Dosen");
  const email2 = d.emailTampil ? (await db.user.findFirst({ where: { dosen: { profilPublik: where } }, select: { email: true } }))?.email ?? null : null;
  return { ...dosenRingkas(d), riwayat: d.riwayat, sinta: d.sinta, scholar: d.scholar, orcid: d.orcid, email: email2 };
}
var PER_HALAMAN2 = 10;
var kolomBerita = {
  alamat: true,
  judul: true,
  ringkasan: true,
  terbitPada: true,
  sampulAlt: true,
  sampul: { select: { id: true, lebar: true, tinggi: true } }
};
var beritaRingkas = (b) => ({
  alamat: b.alamat,
  judul: b.judul,
  ringkasan: b.ringkasan ?? "",
  terbitPada: b.terbitPada.toISOString(),
  sampul: b.sampul && { ...b.sampul, alt: b.sampulAlt ?? "" }
});
var urutBerita = [{ terbitPada: "desc" }, { id: "desc" }];
async function daftarBeritaPublik(halaman2 = 1) {
  const daftar2 = await db.berita.findMany({ where: beritaTerbit, select: kolomBerita, orderBy: urutBerita, skip: (halaman2 - 1) * PER_HALAMAN2, take: PER_HALAMAN2 + 1 });
  return { berita: daftar2.slice(0, PER_HALAMAN2).map(beritaRingkas), halaman: halaman2, adaLagi: daftar2.length > PER_HALAMAN2 };
}
async function beritaPublik(alamat) {
  const b = await db.berita.findFirst({ where: { alamat, ...beritaTerbit }, select: { ...kolomBerita, isi: true, atasNamaProdi: true, penulisId: true } });
  if (!b) throw tidakDitemukan("Berita");
  const [lain, penulis] = await Promise.all([
    db.berita.findMany({ where: { ...beritaTerbit, alamat: { not: alamat } }, select: kolomBerita, orderBy: urutBerita, take: 2 }),
    // Nama dosen hanya disebut bila profilnya memang ditampilkan
    b.atasNamaProdi ? null : db.profilPublik.findFirst({ where: { ...profilTerlihat, dosen: { ...profilTerlihat.dosen, userId: b.penulisId } }, select: kolomDosen })
  ]);
  const d = penulis && dosenRingkas(penulis);
  return { ...beritaRingkas(b), isi: b.isi, penulis: d && { nama: d.nama, alamat: d.alamat }, lain: lain.map(beritaRingkas) };
}
async function agendaPublik() {
  const [akanDatang, lewat] = await Promise.all([agendaAkanDatang(), agendaLewat(10)]);
  return { akanDatang, lewat };
}
async function kepuasanPublik() {
  const daftar2 = (await pengaturan()).tampilKepuasan ? await kepuasanUntukUmum() : [];
  if (!daftar2.length) throw tidakDitemukan("Kepuasan mahasiswa");
  return daftar2;
}
async function kurikulumPublik() {
  const p = await pengaturan();
  if (!p.tampilKurikulum) throw tidakDitemukan("Kurikulum");
  const mataKuliah = await db.mataKuliah.findMany({
    where: { disembunyikan: false },
    orderBy: [{ semesterKe: "asc" }, { kode: "asc" }],
    select: {
      kode: true,
      nama: true,
      sks: true,
      semesterKe: true,
      kelas: {
        orderBy: { semester: { tanggalMulai: "desc" } },
        select: { dokumen: { where: { dokumen: { ...dokumenPublik, jenisId: "jenis-rps" } }, select: { dokumenId: true } } }
      }
    }
  });
  return {
    pengantar: p.pengantarKurikulum,
    mataKuliah: mataKuliah.map(({ kelas, ...m }) => ({ ...m, rpsId: p.tampilDokumen && kelas.flatMap((k) => k.dokumen)[0]?.dokumenId || null }))
  };
}
var versiTampil = { where: { status: "TERVERIFIKASI" }, orderBy: { nomor: "desc" }, take: 1 };
async function daftarDokumenPublik() {
  const daftar2 = await db.dokumen.findMany({
    where: dokumenPublik,
    orderBy: [{ jenis: { modul: "asc" } }, { jenis: { urutan: "asc" } }, { judul: "asc" }],
    select: { id: true, judul: true, tautan: true, jenis: { select: { nama: true, modul: true } }, versi: { ...versiTampil, select: { mime: true, ukuran: true } } }
  });
  return daftar2.map((d) => ({ id: d.id, judul: d.judul, jenis: d.jenis.nama, modul: d.jenis.modul, tautan: d.tautan, ...d.versi[0] }));
}
async function dokumenWebsite() {
  if (!(await pengaturan()).tampilDokumen) throw tidakDitemukan("Halaman dokumen");
  return daftarDokumenPublik();
}
async function bukaDokumenPublik(id5) {
  const [p, d] = await Promise.all([pengaturan(), db.dokumen.findFirst({ where: { AND: [{ id: id5 }, dokumenPublik] }, select: { versi: versiTampil } })]);
  const v = d?.versi[0];
  if (!p.tampilDokumen || !v) throw tidakDitemukan("Dokumen");
  return { lokasi: v.lokasi, namaAsli: v.namaAsli, mime: v.mime };
}
async function petaSitus() {
  const [w, halaman2, dosen, berita] = await Promise.all([
    kerangkaWebsite(),
    db.halamanWebsite.findMany({ where: terbit, select: { alamat: true, terbitPada: true } }),
    db.profilPublik.findMany({ where: profilTerlihat, select: { alamat: true } }),
    db.berita.findMany({ where: beritaTerbit, select: { alamat: true, updatedAt: true }, orderBy: urutBerita })
  ]);
  return [
    { jalur: "/" },
    ...["berita", "agenda", "dosen", "kurikulum", "dokumen"].filter((m) => w.menu[m]).map((m) => ({ jalur: `/${m}` })),
    ...w.menu.kepuasan ? [{ jalur: "/kepuasan-mahasiswa" }] : [],
    ...w.kontak ? [{ jalur: "/kontak" }] : [],
    ...halaman2.map((h) => ({ jalur: `/profil/${h.alamat}`, diubah: h.terbitPada })),
    ...dosen.map((d) => ({ jalur: `/dosen/${d.alamat}` })),
    ...berita.map((b) => ({ jalur: `/berita/${b.alamat}`, diubah: b.updatedAt }))
  ];
}

// src/layanan/website.ts
var ringkas = (h) => ({
  alamat: h.alamat,
  judul: h.judul,
  petunjuk: h.petunjuk,
  terbitPada: h.terbitPada?.toISOString() ?? null,
  adaDraf: h.draf !== null,
  diubahPada: h.diubahPada?.toISOString() ?? null
});
async function bacaWebsite() {
  const [{ id: _, tampilKurikulum, pengantarKurikulum, tampilDokumen, tampilKepuasan, ...pengaturan2 }, halaman2, dosen, mataKuliah, dokumen] = await Promise.all([
    db.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } }),
    db.halamanWebsite.findMany({ orderBy: { urutan: "asc" } }),
    db.dosen.findMany({ where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } }, include: { user: { select: { name: true } }, profilPublik: true } }),
    db.mataKuliah.findMany({ orderBy: [{ semesterKe: "asc" }, { kode: "asc" }] }),
    daftarDokumenPublik()
  ]);
  return {
    pengaturan: pengaturan2,
    halaman: halaman2.map(ringkas),
    dosen: dosen.sort((a, b) => (a.profilPublik?.urutan ?? 100) - (b.profilPublik?.urutan ?? 100) || a.user.name.localeCompare(b.user.name)).map((d) => ({
      dosenId: d.id,
      nama: namaLengkap(d.user.name, d),
      alamat: d.profilPublik?.alamat ?? null,
      bidang: d.profilPublik?.bidang ?? null,
      tampil: d.profilPublik?.tampil ?? false,
      disembunyikan: d.profilPublik?.disembunyikan ?? false
    })),
    kurikulum: { tampil: tampilKurikulum, pengantar: pengantarKurikulum, mataKuliah },
    dokumen: { tampil: tampilDokumen, daftar: dokumen },
    kepuasan: { tampil: tampilKepuasan }
  };
}
async function ubahPengaturan(tx, pelakuId, baru) {
  const lama = await tx.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } });
  const kolom = Object.keys(baru).filter((k) => lama[k] !== baru[k]);
  if (!kolom.length) return;
  await tx.pengaturanWebsite.update({ where: { id: 1 }, data: baru });
  await catat(tx, { pelakuId, aksi: "website.diatur", objek: "website", objekId: "1", rincian: { kolom } });
}
async function aturWebsite(pelakuId, data) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, data));
  return bacaWebsite();
}
async function aturDokumenWebsite(pelakuId, tampil) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, { tampilDokumen: tampil }));
  return bacaWebsite();
}
async function aturKepuasanWebsite(pelakuId, tampil) {
  await db.$transaction((tx) => ubahPengaturan(tx, pelakuId, { tampilKepuasan: tampil }));
  return bacaWebsite();
}
async function aturKurikulum(pelakuId, data) {
  await db.$transaction(async (tx) => {
    await ubahPengaturan(tx, pelakuId, { tampilKurikulum: data.tampil, pengantarKurikulum: data.pengantar });
    const sembunyi = await tx.mataKuliah.updateMany({ where: { id: { in: data.disembunyikan }, disembunyikan: false }, data: { disembunyikan: true } });
    const muncul = await tx.mataKuliah.updateMany({ where: { id: { notIn: data.disembunyikan }, disembunyikan: true }, data: { disembunyikan: false } });
    if (sembunyi.count + muncul.count) await catat(tx, { pelakuId, aksi: "website.kurikulum_diatur", objek: "website", objekId: "1" });
  });
  return bacaWebsite();
}
async function bacaHalaman(alamat) {
  const h = await db.halamanWebsite.findUnique({ where: { alamat } });
  if (!h) throw tidakDitemukan("Halaman");
  return { ...ringkas(h), isi: h.draf ?? h.isi };
}
async function kunciHalaman(tx, alamat) {
  await tx.$queryRaw`SELECT alamat FROM HalamanWebsite WHERE alamat = ${alamat} FOR UPDATE`;
  const h = await tx.halamanWebsite.findUnique({ where: { alamat } });
  if (!h) throw tidakDitemukan("Halaman");
  return h;
}
var keJson = (t) => t ? t : prismaNamespace_exports.DbNull;
async function tulisHalaman(tx, alamat, { isi, draf, terbitPada }) {
  await tx.halamanWebsite.update({ where: { alamat }, data: { isi: keJson(isi), draf: keJson(draf), terbitPada, diubahPada: /* @__PURE__ */ new Date() } });
  const terbit2 = new Set(gambarDi(isi));
  await tx.gambarHalaman.deleteMany({ where: { halamanAlamat: alamat } });
  await tx.gambarHalaman.createMany({
    data: [.../* @__PURE__ */ new Set([...terbit2, ...gambarDi(draf)])].map((gambarId) => ({ halamanAlamat: alamat, gambarId, terbit: terbit2.has(gambarId) }))
  });
}
var catatHalaman = (tx, p, aksi, h) => catat(tx, { pelakuId: p.id, aksi: `halaman.${aksi}`, objek: "halaman", objekId: h.alamat, rincian: { nama: h.judul } });
async function simpanHalaman(p, alamat, { isi, terbitkan }) {
  if (terbitkan && tulisanKosong(isi)) throw new GalatAplikasi(422, "TULISAN_KOSONG", "Halaman ini masih kosong. Tulis isinya dulu sebelum diterbitkan.");
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    const lengkap5 = await lengkapiGambar(tx, p, isi);
    await tulisHalaman(tx, alamat, terbitkan ? { isi: lengkap5, draf: null, terbitPada: /* @__PURE__ */ new Date() } : { isi: h.isi, draf: lengkap5, terbitPada: h.terbitPada });
    await catatHalaman(tx, p, terbitkan ? "diterbitkan" : "draf_disimpan", h);
  });
  return bacaHalaman(alamat);
}
async function tarikHalaman(p, alamat) {
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    if (!h.isi) return;
    await tulisHalaman(tx, alamat, { isi: null, draf: h.draf ?? h.isi, terbitPada: null });
    await catatHalaman(tx, p, "ditarik", h);
  });
  return bacaHalaman(alamat);
}
async function buangDraf(p, alamat) {
  await db.$transaction(async (tx) => {
    const h = await kunciHalaman(tx, alamat);
    if (!h.draf) return;
    if (!h.isi) throw new GalatAplikasi(409, "BELUM_TERBIT", "Halaman ini belum pernah terbit, jadi drafnya satu-satunya isi yang ada.");
    await tulisHalaman(tx, alamat, { isi: h.isi, draf: null, terbitPada: h.terbitPada });
    await catatHalaman(tx, p, "draf_dibuang", h);
  });
  return bacaHalaman(alamat);
}
var keAlamat = (nama2, bawaan) => nama2.normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 90).replace(/^-|-$/g, "") || bawaan;
async function pastikanProfil(tx, dosenId) {
  await tx.$queryRaw`SELECT id FROM Dosen WHERE id = ${dosenId} FOR UPDATE`;
  const d = await tx.dosen.findUnique({ where: { id: dosenId }, include: { user: { select: { name: true } }, profilPublik: true } });
  if (!d) throw tidakDitemukan("Dosen");
  if (d.profilPublik) return d.profilPublik;
  const dasar = keAlamat(d.user.name, "dosen");
  const dipakai = new Set((await tx.profilPublik.findMany({ where: { alamat: { startsWith: dasar } }, select: { alamat: true } })).map((x) => x.alamat));
  let alamat = dasar;
  for (let n = 2; dipakai.has(alamat); n++) alamat = `${dasar}-${n}`;
  return tx.profilPublik.create({ data: { dosenId, alamat } });
}
var KOSONG = {
  tampil: false,
  emailTampil: false,
  fotoId: null,
  bidang: null,
  riwayat: null,
  sinta: null,
  scholar: null,
  orcid: null,
  alamat: null,
  disembunyikan: false
};
async function dosenSaya(p) {
  const d = p.peran.includes("DOSEN") ? await db.dosen.findUnique({ where: { userId: p.id }, include: { profilPublik: true } }) : null;
  if (!d) throw new GalatAplikasi(403, "TIDAK_BERHAK", "Profil di website hanya untuk dosen.");
  return d;
}
async function profilPublikSaya(p) {
  const { profilPublik } = await dosenSaya(p);
  if (!profilPublik) return KOSONG;
  const { dosenId: _d, urutan: _u, ...profil2 } = profilPublik;
  return profil2;
}
async function simpanProfilPublik(p, data) {
  const d = await dosenSaya(p);
  await db.$transaction(async (tx) => {
    const lama = await pastikanProfil(tx, d.id);
    if (data.fotoId && data.fotoId !== lama.fotoId && !await tx.gambar.findFirst({ where: { id: data.fotoId, penguploadId: p.id } }))
      throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Foto tidak ditemukan. Upload lagi fotonya.");
    const kolom = Object.keys(data).filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return;
    await tx.profilPublik.update({ where: { dosenId: d.id }, data });
    const aksi = !kolom.includes("tampil") ? "diubah" : data.tampil ? "ditampilkan" : "dimatikan";
    await catat(tx, { pelakuId: p.id, aksi: `profil_publik.${aksi}`, objek: "profil_publik", objekId: d.id, rincian: { kolom: kolom.filter((k) => k !== "tampil") } });
  });
  return profilPublikSaya(p);
}
async function aturDosen(pelakuId, dosenId, data) {
  await db.$transaction(async (tx) => {
    const lama = await pastikanProfil(tx, dosenId);
    if (lama.disembunyikan === data.disembunyikan) return;
    await tx.profilPublik.update({ where: { dosenId }, data });
    const { user } = await tx.dosen.findUniqueOrThrow({ where: { id: dosenId }, include: { user: { select: { name: true } } } });
    await catat(tx, { pelakuId, aksi: `profil_publik.${data.disembunyikan ? "disembunyikan" : "dibuka"}`, objek: "profil_publik", objekId: dosenId, rincian: { nama: user.name } });
  });
  return bacaWebsite();
}
async function urutkanDosen(pelakuId, dosenId) {
  await db.$transaction(async (tx) => {
    for (const [i, d] of dosenId.entries()) {
      await pastikanProfil(tx, d);
      await tx.profilPublik.update({ where: { dosenId: d }, data: { urutan: i + 1 } });
    }
    await catat(tx, { pelakuId, aksi: "website.dosen_diurutkan", objek: "website", objekId: "1" });
  });
  return bacaWebsite();
}

// src/layanan/berita.ts
var NAMA_PRODI = "Program Studi Pendidikan Kimia";
var orang = { select: { id: true, name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } };
var lengkap = (u) => namaLengkap(u.name, u.dosen);
var kolomRingkas = {
  id: true,
  judul: true,
  ringkasan: true,
  status: true,
  catatan: true,
  alamat: true,
  terbitPada: true,
  updatedAt: true,
  diajukanPada: true,
  penulis: orang
};
var ringkas2 = (p, b) => ({
  id: b.id,
  judul: b.judul,
  ringkasan: b.ringkasan,
  status: b.status,
  catatan: b.catatan,
  alamat: b.alamat,
  penulis: lengkap(b.penulis),
  milikSaya: b.penulis.id === p.id,
  terbitPada: b.terbitPada?.toISOString() ?? null,
  diubahPada: b.updatedAt.toISOString(),
  diajukanPada: b.diajukanPada?.toISOString() ?? null
});
function hak(p, b) {
  const admin = p.peran.includes("ADMIN");
  const milik = b.penulisId === p.id;
  const siap = admin && (milik || b.status !== "DRAF" || !!b.terbitPada);
  const sedangDitulis = b.status === "DRAF" || b.status === "DIKEMBALIKAN";
  return {
    bolehUbah: siap || milik && sedangDitulis,
    bolehPutuskan: admin && !milik && b.status === "DIAJUKAN",
    bolehTarik: b.status === "TERBIT" ? admin : milik && b.status === "DIAJUKAN",
    bolehBuang: siap || milik && sedangDitulis
  };
}
var ditolak = () => new GalatAplikasi(409, "TIDAK_BISA_DIUBAH", "Berita ini tidak bisa diubah pada tahap ini. Muat ulang untuk melihat statusnya.");
async function daftarBerita(p, milikSaya) {
  const daftar2 = await db.berita.findMany({
    where: { AND: [beritaTerlihat(p), milikSaya || !p.peran.includes("ADMIN") ? { penulisId: p.id } : {}] },
    select: kolomRingkas,
    orderBy: { updatedAt: "desc" }
  });
  return daftar2.map((b) => ringkas2(p, b));
}
async function rinciBerita(p, id5) {
  const b = await db.berita.findFirst({
    where: { AND: [{ id: id5 }, beritaTerlihat(p)] },
    select: { ...kolomRingkas, penulisId: true, isi: true, sampulAlt: true, atasNamaProdi: true, revisi: true, sampul: { select: { id: true, lebar: true, tinggi: true } } }
  });
  if (!b) throw tidakDitemukan("Berita");
  const tampil = !b.atasNamaProdi && await db.profilPublik.count({ where: { ...profilTerlihat, dosen: { ...profilTerlihat.dosen, userId: b.penulisId } } });
  return {
    ...ringkas2(p, b),
    ...hak(p, b),
    isi: b.isi,
    atasNamaProdi: b.atasNamaProdi,
    revisi: b.revisi,
    sampul: b.sampul && { ...b.sampul, alt: b.sampulAlt ?? "" },
    tertulis: tampil ? lengkap(b.penulis) : NAMA_PRODI
  };
}
async function kunci(tx, p, id5, revisi2) {
  await tx.$queryRaw`SELECT id FROM Berita WHERE id = ${id5} FOR UPDATE`;
  const b = await tx.berita.findFirst({ where: { AND: [{ id: id5 }, beritaTerlihat(p)] } });
  if (!b) throw tidakDitemukan("Berita");
  if (revisi2 !== void 0 && b.revisi !== revisi2)
    throw new GalatAplikasi(409, "SUDAH_BERUBAH", "Berita ini baru saja diubah di tempat lain. Muat ulang untuk melihat isinya yang terbaru.");
  return b;
}
var catatBerita = (tx, p, aksi, b, kolom) => catat(tx, { pelakuId: p.id, aksi: `berita.${aksi}`, objek: "berita", objekId: b.id, rincian: { nama: b.judul, ...kolom?.length && { kolom } } });
async function alamatBaru(tx, judul2) {
  const dasar = keAlamat(judul2, "berita");
  const dipakai = new Set((await tx.berita.findMany({ where: { alamat: { startsWith: dasar } }, select: { alamat: true } })).map((x) => x.alamat));
  let alamat = dasar;
  for (let n = 2; dipakai.has(alamat); n++) alamat = `${dasar}-${n}`;
  return alamat;
}
var saatTerbit = async (tx, b) => ({ status: "TERBIT", catatan: null, alamat: b.alamat ?? await alamatBaru(tx, b.judul), terbitPada: b.terbitPada ?? /* @__PURE__ */ new Date() });
async function simpanBerita(p, id5, { lalu, revisi: revisi2, ...data }) {
  if (lalu === "TERBITKAN" && !p.peran.includes("ADMIN")) throw new GalatAplikasi(403, "TIDAK_BERHAK", "Berita dosen diajukan dulu, lalu diterbitkan kaprodi.");
  const hasil2 = await db.$transaction(async (tx) => {
    const lama = id5 ? await kunci(tx, p, id5, revisi2) : null;
    if (lama && !hak(p, lama).bolehUbah) throw ditolak();
    if (lama?.status === "TERBIT") {
      if (lalu === "AJUKAN") throw ditolak();
      const kurang = kekuranganBerita(data);
      if (Object.keys(kurang).length) throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Berita yang sudah terbit harus tetap lengkap.", kurang);
    }
    const isi = await lengkapiGambar(tx, p, data.isi);
    if (data.sampulId && data.sampulId !== lama?.sampulId && !await tx.gambar.findFirst({ where: { AND: [{ id: data.sampulId }, gambarTerlihat(p)] } }))
      throw new GalatAplikasi(422, "FOTO_TIDAK_ADA", "Foto utama tidak ditemukan. Upload lagi fotonya.", { sampulId: "Upload lagi fotonya" });
    const kolom = lama ? ["judul", "ringkasan", "sampulId", "atasNamaProdi"].filter((k) => lama[k] !== data[k]) : [];
    if (lama && JSON.stringify(lama.isi) !== JSON.stringify(isi)) kolom.push("isi");
    const langkah = lalu === "TERBITKAN" ? await saatTerbit(tx, { ...lama, judul: data.judul }) : lalu === "AJUKAN" ? { status: "DIAJUKAN", diajukanPada: /* @__PURE__ */ new Date(), catatan: null } : {};
    const isiBaris = { ...data, sampulAlt: data.sampulId ? data.sampulAlt : null, isi, ...langkah };
    const b = lama ? await tx.berita.update({ where: { id: lama.id }, data: { ...isiBaris, revisi: { increment: 1 } } }) : await tx.berita.create({ data: { ...isiBaris, penulisId: p.id } });
    await tx.gambarBerita.deleteMany({ where: { beritaId: b.id } });
    await tx.gambarBerita.createMany({ data: [.../* @__PURE__ */ new Set([...gambarDi(isi), ...data.sampulId ? [data.sampulId] : []])].map((gambarId) => ({ beritaId: b.id, gambarId })) });
    const aksi = lalu === "TERBITKAN" && lama?.status !== "TERBIT" ? "diterbitkan" : lalu === "AJUKAN" ? "diajukan" : lama ? "diubah" : "ditulis";
    await catatBerita(tx, p, aksi, b, kolom);
    return b.id;
  });
  return rinciBerita(p, hasil2);
}
async function putuskanBerita(p, id5, putusan) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id5, putusan.revisi);
    if (b.status !== "DIAJUKAN") throw ditolak();
    const terbitkan = putusan.putusan === "TERBITKAN";
    await tx.berita.update({
      where: { id: id5 },
      data: { ...terbitkan ? await saatTerbit(tx, b) : { status: "DIKEMBALIKAN", catatan: putusan.catatan }, revisi: { increment: 1 } }
    });
    await catatBerita(tx, p, terbitkan ? "diterbitkan" : "dikembalikan", b);
  });
  return rinciBerita(p, id5);
}
async function tarikBerita(p, id5) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id5);
    if (!hak(p, b).bolehTarik) throw ditolak();
    await tx.berita.update({ where: { id: id5 }, data: { status: "DRAF", revisi: { increment: 1 } } });
    await catatBerita(tx, p, b.status === "TERBIT" ? "ditarik" : "batal_diajukan", b);
  });
  return rinciBerita(p, id5);
}
async function buangBerita(p, id5) {
  await db.$transaction(async (tx) => {
    const b = await kunci(tx, p, id5);
    if (!hak(p, b).bolehBuang) throw ditolak();
    await tx.berita.update({ where: { id: id5 }, data: { dihapusPada: /* @__PURE__ */ new Date(), dihapusOlehId: p.id, revisi: { increment: 1 } } });
    await catatBerita(tx, p, "dibuang", b);
  });
}
async function sampahBerita() {
  const daftar2 = await db.berita.findMany({
    where: { dihapusPada: { not: null } },
    select: { id: true, judul: true, dihapusPada: true, penulis: orang, dihapusOleh: orang },
    orderBy: { dihapusPada: "desc" }
  });
  return daftar2.map((b) => ({ id: b.id, judul: b.judul, penulis: lengkap(b.penulis), dihapusOleh: b.dihapusOleh && lengkap(b.dihapusOleh), dihapusPada: b.dihapusPada.toISOString() }));
}
async function pulihkanBerita(p, id5) {
  await db.$transaction(async (tx) => {
    const b = await tx.berita.findFirst({ where: { id: id5, dihapusPada: { not: null } } });
    if (!b) throw tidakDitemukan("Berita");
    await tx.berita.update({ where: { id: id5 }, data: { dihapusPada: null, dihapusOlehId: null, status: "DRAF", revisi: { increment: 1 } } });
    await catatBerita(tx, p, "dipulihkan", b);
  });
}
async function hapusBerita(p, id5) {
  const lokasi = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Berita WHERE id = ${id5} FOR UPDATE`;
    const b = await tx.berita.findFirst({ where: { id: id5, dihapusPada: { not: null } }, include: { gambar: true } });
    if (!b) throw tidakDitemukan("Berita");
    await tx.berita.delete({ where: { id: id5 } });
    await catatBerita(tx, p, "dihapus_permanen", b);
    return buangGambarTakTerpakai(tx, b.gambar.map((g) => g.gambarId));
  });
  await Promise.all(lokasi.map(hapusTetap));
}

// src/rute/halaman.ts
var SITUS = "Pendidikan Kimia, Universitas Bandung";
var RINGKASAN = `${NAMA_PRODI}, Universitas Bandung.`;
var pendek = (s, maks = 200) => s.length <= maks ? s : `${s.slice(0, maks).replace(/\s+\S*$/, "")}\u2026`;
var pratinjau = (g) => g ? `/api/v1/publik/gambar/${g.id}?ukuran=pratinjau` : void 0;
var TETAP = {
  "/": async () => {
    const [w, berita] = await Promise.all([kerangkaWebsite(), daftarBeritaPublik()]);
    return { ringkasan: w.pengantar ?? void 0, data: [{ kunci: ["berita", "1"], isi: berita }] };
  },
  "/berita": async () => ({ judul: "Berita", ringkasan: "Kabar terbaru dari prodi.", data: [{ kunci: ["berita", "1"], isi: await daftarBeritaPublik() }] }),
  "/agenda": async () => ({ judul: "Agenda", ringkasan: "Kegiatan prodi yang akan datang.", data: [{ kunci: ["agenda"], isi: await agendaPublik() }] }),
  "/dosen": async () => ({ judul: "Dosen", data: [{ kunci: ["dosen"], isi: await daftarDosenPublik() }] }),
  "/kurikulum": async () => {
    const isi = await kurikulumPublik();
    return { judul: "Kurikulum", ringkasan: isi.pengantar ?? `${isi.mataKuliah.length} mata kuliah, ${isi.mataKuliah.reduce((n, m) => n + m.sks, 0)} SKS.`, data: [{ kunci: ["kurikulum"], isi }] };
  },
  "/dokumen": async () => ({ judul: "Dokumen", ringkasan: "Dokumen prodi yang terbuka untuk umum.", data: [{ kunci: ["dokumen"], isi: await dokumenWebsite() }] }),
  "/kepuasan-mahasiswa": async () => ({
    judul: "Kepuasan mahasiswa",
    ringkasan: "Hasil kuesioner akhir semester dan rencana tindak lanjutnya.",
    data: [{ kunci: ["kepuasan"], isi: await kepuasanPublik() }]
  }),
  "/kontak": async () => ({ judul: "Kontak" }),
  "/profil": async () => ({ judul: "Profil" }),
  "/cek": async () => ({ judul: "Cek keaslian surat", ringkasan: "Cara memastikan surat dari prodi ini asli." })
};
async function kepalaUntuk(jalur) {
  if (/^\/(portal(\/.*)?|login|atur-password|cek\/[^/]+)$/.test(jalur)) return { judul: jalur.startsWith("/cek") ? "Cek keaslian surat" : "Portal", tertutup: true };
  if (Object.hasOwn(TETAP, jalur)) return TETAP[jalur]();
  const [, bagian, alamat] = /^\/(berita|profil|dosen)\/([^/]+)$/.exec(jalur) ?? [];
  if (bagian === "berita") {
    const b = await beritaPublik(alamat);
    return { judul: b.judul, ringkasan: b.ringkasan, gambar: pratinjau(b.sampul), jenis: "article", terbit: b.terbitPada, data: [{ kunci: ["berita", "rinci", alamat], isi: b }] };
  }
  if (bagian === "profil") {
    const h = await halamanPublik(alamat);
    return { judul: h.judul, ringkasan: pendek(teksTulisan(h.isi)), data: [{ kunci: ["halaman", alamat], isi: h }] };
  }
  if (bagian === "dosen") {
    const d = await dosenPublik(alamat);
    return { judul: d.nama, ringkasan: d.bidang ?? void 0, gambar: pratinjau(d.foto), data: [{ kunci: ["dosen", alamat], isi: d }] };
  }
  throw tidakDitemukan("Halaman");
}
var aman = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
var lengkap2 = (jalur) => konfigurasi.APP_URL + jalur;
function susunHtml(kerangka, jalur, k) {
  const judul2 = k.judul ? `${k.judul} | ${SITUS}` : SITUS;
  const meta = (nama2, isi) => isi ? `<meta ${nama2.startsWith("og:") || nama2.startsWith("article:") ? "property" : "name"}="${nama2}" content="${aman(isi)}" />` : "";
  const ringkasan = k.ringkasan || RINGKASAN;
  const kepala = [
    `<title>${aman(judul2)}</title>`,
    meta("description", ringkasan),
    ...k.tertutup ? [meta("robots", "noindex")] : [
      `<link rel="canonical" href="${aman(lengkap2(jalur))}" />`,
      meta("og:site_name", SITUS),
      meta("og:locale", "id_ID"),
      meta("og:type", k.jenis ?? "website"),
      meta("og:title", k.judul ?? SITUS),
      meta("og:description", ringkasan),
      meta("og:url", lengkap2(jalur)),
      meta("og:image", lengkap2(k.gambar ?? "/pratinjau.jpg")),
      meta("og:image:width", "1200"),
      meta("og:image:height", "630"),
      meta("article:published_time", k.terbit),
      meta("twitter:card", "summary_large_image")
    ],
    // Tanda "<" disandikan supaya isi tulisan tidak bisa menutup elemen ini lebih awal
    k.data ? `<script type="application/json" id="data-awal">${JSON.stringify(k.data).replace(/</g, "\\u003c")}</script>` : ""
  ].filter(Boolean).join("\n    ");
  return kerangka.replace(/\s*<meta name="description"[^>]*>/, "").replace(/<title>[^<]*<\/title>/, () => kepala);
}
function buatRuteHalaman(folder) {
  const rute = Router();
  rute.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send(["User-agent: *", "Allow: /api/v1/publik/", "Disallow: /api/", ...konfigurasi.TAMPIL_DI_GOOGLE === "ya" ? ["", `Sitemap: ${lengkap2("/sitemap.xml")}`] : []].join("\n") + "\n");
  });
  rute.get("/sitemap.xml", async (_req, res) => {
    if (konfigurasi.TAMPIL_DI_GOOGLE !== "ya") throw tidakDitemukan("Peta situs");
    const isi = (await petaSitus()).map(({ jalur, diubah }) => `<url><loc>${aman(lengkap2(jalur))}</loc>${diubah ? `<lastmod>${diubah.toISOString()}</lastmod>` : ""}</url>`);
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${isi.join("")}</urlset>
`);
  });
  rute.use(express.static(folder, {
    index: false,
    redirect: false,
    setHeaders: (res, file) => res.setHeader("Cache-Control", file.startsWith(join4(folder, "assets")) ? "public, max-age=31536000, immutable" : "public, max-age=3600")
  }));
  const kirim = async (req, res) => {
    const jalur = req.path.replace(/(.)\/+$/, "$1");
    if (/\.[a-z0-9]{2,5}$/i.test(jalur)) throw tidakDitemukan("File");
    const kerangka = await readFile2(join4(folder, "index.html"), "utf8");
    let status2 = 200;
    let kepala;
    try {
      kepala = await kepalaUntuk(jalur);
    } catch (e) {
      status2 = e instanceof GalatAplikasi ? e.status : 503;
      if (status2 === 503) console.error(`GET ${jalur}`, e);
      kepala = { judul: status2 === 404 ? "Halaman tidak ditemukan" : void 0, tertutup: true };
    }
    if (status2 !== 503 && (!kepala.tertutup || status2 === 404))
      kepala.data = [{ kunci: ["kerangka"], isi: await kerangkaWebsite() }, ...kepala.data ?? []];
    res.status(status2).setHeader("Cache-Control", "no-cache");
    res.type("html").send(susunHtml(kerangka, jalur, kepala));
  };
  rute.get("/{*jalur}", kirim);
  return rute;
}

// src/rute/v1/admin.ts
import { Router as Router2 } from "express";
import { z as z10 } from "zod";

// src/layanan/cari.ts
var kataCari = (cari2) => cari2.split(/\s+/).filter(Boolean).map((k) => k.replace(/[\\%_]/g, "\\$&"));

// src/layanan/perkuliahan.ts
async function daftarMataKuliah() {
  const daftar2 = await db.mataKuliah.findMany({
    orderBy: [{ semesterKe: "asc" }, { nama: "asc" }],
    include: { _count: { select: { kelas: true } } }
  });
  return daftar2.map(({ _count, ...m }) => ({ ...m, jumlahKelas: _count.kelas }));
}
async function simpanMataKuliah(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    if (id5 && !await tx.mataKuliah.findUnique({ where: { id: id5 } })) throw tidakDitemukan("Mata kuliah");
    const m = id5 ? await tx.mataKuliah.update({ where: { id: id5 }, data }) : await tx.mataKuliah.create({ data });
    await catat(tx, {
      pelakuId,
      aksi: id5 ? "mata_kuliah.diubah" : "mata_kuliah.dibuat",
      objek: "mata_kuliah",
      objekId: m.id,
      rincian: { nama: m.nama }
    });
  });
}
async function hapusMataKuliah(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const m = await tx.mataKuliah.findUnique({ where: { id: id5 }, include: { _count: { select: { kelas: true } } } });
    if (!m) throw tidakDitemukan("Mata kuliah");
    if (m._count.kelas) throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Mata kuliah ini sudah punya kelas, jadi tidak bisa dihapus.");
    await tx.mataKuliah.delete({ where: { id: id5 } });
    await catat(tx, { pelakuId, aksi: "mata_kuliah.dihapus", objek: "mata_kuliah", objekId: id5, rincian: { nama: m.nama } });
  });
}
var relasiKelas = {
  mataKuliah: { select: { id: true, kode: true, nama: true, sks: true } },
  semester: { include: { tahunAkademik: true } },
  pengampu: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  dokumen: {
    where: { dokumen: { dihapusPada: null } },
    select: { dokumen: { select: { jenisId: true, versi: { select: { status: true, penandaTerbaru: true } } } } }
  }
};
async function daftarKelas(where) {
  const [daftar2, wajib] = await Promise.all([
    db.kelas.findMany({
      where,
      include: relasiKelas,
      orderBy: [{ mataKuliah: { semesterKe: "asc" } }, { mataKuliah: { nama: "asc" } }, { nama: "asc" }]
    }),
    db.jenisDokumen.findMany({ where: { modul: "KELAS", aktif: true, daftarPeriksa: true }, orderBy: [{ urutan: "asc" }, { nama: "asc" }] })
  ]);
  return daftar2.map((k) => {
    const punya = (jenisId, ...status2) => k.dokumen.some((d) => d.dokumen.jenisId === jenisId && d.dokumen.versi.some((v) => status2.includes(v.status)));
    const belum = wajib.filter((j) => !punya(j.id, "DIAJUKAN", "TERVERIFIKASI"));
    return {
      id: k.id,
      nama: k.nama,
      mataKuliah: k.mataKuliah,
      semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai),
      pengampu: k.pengampu.map((p) => ({ dosenId: p.dosenId, nama: namaLengkap(p.dosen.user.name, p.dosen) })).sort((a, b) => a.nama.localeCompare(b.nama)),
      wajib: wajib.length,
      masuk: wajib.length - belum.length,
      terverifikasi: wajib.filter((j) => punya(j.id, "TERVERIFIKASI")).length,
      belum: belum.map((j) => j.nama)
    };
  });
}
async function daftarDosenAktif() {
  const dosen = await db.dosen.findMany({
    where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } },
    include: { user: { select: { name: true } } },
    orderBy: { user: { name: "asc" } }
  });
  return dosen.map((d) => ({ dosenId: d.id, nama: namaLengkap(d.user.name, d) }));
}
async function pastikanDosen(tx, ids) {
  const ada = await tx.dosen.count({ where: { id: { in: ids }, user: { peran: { some: { peran: "DOSEN" } } } } });
  if (ada !== ids.length)
    throw new GalatAplikasi(422, "DOSEN_TIDAK_ADA", "Ada dosen pilihan yang tidak terdaftar. Muat ulang halaman ini.");
}
async function buatKelas(pelakuId, data) {
  return db.$transaction(async (tx) => {
    const [mk, semester] = await Promise.all([
      tx.mataKuliah.findUnique({ where: { id: data.mataKuliahId } }),
      tx.semester.findUnique({ where: { id: data.semesterId } })
    ]);
    if (!mk) throw tidakDitemukan("Mata kuliah");
    if (!semester) throw tidakDitemukan("Semester");
    await pastikanDosen(tx, data.pengampu);
    const k = await tx.kelas.create({
      data: {
        mataKuliahId: mk.id,
        semesterId: semester.id,
        nama: data.nama,
        pengampu: { create: data.pengampu.map((dosenId) => ({ dosenId })) }
      }
    });
    await catat(tx, { pelakuId, aksi: "kelas.dibuat", objek: "kelas", objekId: k.id, rincian: { nama: `${mk.nama} (${k.nama})` } });
    return { id: k.id };
  });
}
async function ubahKelas(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    const lama = await tx.kelas.findUnique({ where: { id: id5 }, include: { mataKuliah: true, pengampu: true } });
    if (!lama) throw tidakDitemukan("Kelas");
    const idLama = lama.pengampu.map((p) => p.dosenId);
    const baru = data.pengampu.filter((d) => !idLama.includes(d));
    await pastikanDosen(tx, baru);
    const kolom = [
      ...lama.nama !== data.nama ? ["nama"] : [],
      ...baru.length || idLama.length !== data.pengampu.length ? ["pengampu"] : []
    ];
    if (!kolom.length) return;
    await tx.kelas.update({ where: { id: id5 }, data: { nama: data.nama } });
    await tx.pengampuKelas.deleteMany({ where: { kelasId: id5, dosenId: { notIn: data.pengampu } } });
    await tx.pengampuKelas.createMany({ data: baru.map((dosenId) => ({ kelasId: id5, dosenId })) });
    await catat(tx, {
      pelakuId,
      aksi: "kelas.diubah",
      objek: "kelas",
      objekId: id5,
      rincian: { nama: `${lama.mataKuliah.nama} (${data.nama})`, kolom }
    });
  });
}
async function hapusKelas(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const k = await tx.kelas.findUnique({ where: { id: id5 }, include: { mataKuliah: true, _count: { select: { dokumen: true, jawaban: true } } } });
    if (!k) throw tidakDitemukan("Kelas");
    if (k._count.dokumen)
      throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Kelas ini punya dokumen, termasuk yang ada di tempat sampah, jadi tidak bisa dihapus.");
    if (k._count.jawaban) throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Kelas ini sudah dinilai di kuesioner, jadi tidak bisa dihapus.");
    await tx.kelas.delete({ where: { id: id5 } });
    await catat(tx, { pelakuId, aksi: "kelas.dihapus", objek: "kelas", objekId: id5, rincian: { nama: `${k.mataKuliah.nama} (${k.nama})` } });
  });
}
async function daftarJenis(where = {}) {
  const daftar2 = await db.jenisDokumen.findMany({
    where,
    include: { kriteria: { orderBy: { kriteriaNomor: "asc" } } },
    orderBy: [{ modul: "asc" }, { urutan: "asc" }, { nama: "asc" }]
  });
  return daftar2.map(({ urutan: _u, kriteria, ...j }) => ({ ...j, kriteria: kriteria.map((k) => k.kriteriaNomor) }));
}
var daftarKriteria = () => db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" } });
async function simpanJenis(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    const lama = id5 ? await tx.jenisDokumen.findUnique({ where: { id: id5 } }) : null;
    if (id5 && !lama) throw tidakDitemukan("Jenis dokumen");
    if (lama?.selaluRahasia && !data.selaluRahasia)
      throw new GalatAplikasi(409, "TERKUNCI_RAHASIA", "Jenis ini sudah dikunci rahasia dan tidak bisa dibuka lagi.");
    if (lama && lama.modul !== data.modul)
      throw new GalatAplikasi(409, "MODUL_TETAP", "Jenis dokumen tidak bisa dipindah ke bagian lain. Buat jenis baru di bagian itu.");
    const { kriteria, ...isi } = data;
    for (const sifat of ["daftarPeriksa", "perSemester", "terlihatMahasiswa"]) isi[sifat] &&= SIFAT_MODUL[sifat](isi.modul);
    if (isi.selaluRahasia) {
      isi.aksesBawaan = "RAHASIA";
      isi.terlihatMahasiswa = false;
    }
    const j = lama ? await tx.jenisDokumen.update({ where: { id: lama.id }, data: isi }) : await tx.jenisDokumen.create({ data: isi });
    await tx.jenisKriteria.deleteMany({ where: { jenisId: j.id } });
    await tx.jenisKriteria.createMany({ data: kriteria.map((kriteriaNomor) => ({ jenisId: j.id, kriteriaNomor })) });
    if (j.selaluRahasia && lama && !lama.selaluRahasia)
      await tx.dokumen.updateMany({ where: { jenisId: j.id }, data: { akses: "RAHASIA" } });
    await catat(tx, {
      pelakuId,
      aksi: lama ? "jenis_dokumen.diubah" : "jenis_dokumen.dibuat",
      objek: "jenis_dokumen",
      objekId: j.id,
      rincian: { nama: j.nama }
    });
  });
}

// src/layanan/kegiatan.ts
var relasi2 = {
  dosen: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  mahasiswa: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } },
  _count: { select: { dokumen: { where: { dokumen: { dihapusPada: null } } } } }
};
var ringkas3 = (k) => ({
  id: k.id,
  jenis: k.jenis,
  judul: k.judul,
  tahunMulai: k.tahunMulai,
  status: k.status,
  sumberDana: k.sumberDana,
  namaPendana: k.namaPendana,
  dana: Number(k.dana),
  dosen: k.dosen.map((d) => ({ dosenId: d.dosenId, nama: namaLengkap(d.dosen.user.name, d.dosen), ketua: d.penandaKetua === true })).sort((a, b) => Number(b.ketua) - Number(a.ketua) || a.nama.localeCompare(b.nama)),
  mahasiswa: k.mahasiswa.map((m) => ({ mahasiswaId: m.mahasiswaId, nama: m.mahasiswa.user.name, nim: m.mahasiswa.nim, peran: m.peran })).sort((a, b) => a.nama.localeCompare(b.nama)),
  jumlahDokumen: k._count.dokumen
});
async function daftarKegiatan(p, jenis, milikSaya) {
  const daftar2 = await db.kegiatan.findMany({
    // Di ruang dosen, kaprodi hanya melihat kegiatan yang diikutinya sendiri
    where: { AND: [{ jenis }, kegiatanKelolaan(p), milikSaya ? { dosen: { some: { dosen: { userId: p.id } } } } : {}] },
    include: relasi2,
    orderBy: [{ tahunMulai: "desc" }, { judul: "asc" }]
  });
  return daftar2.map(ringkas3);
}
var adalahKetua = (p) => p.peran.includes("ADMIN") ? {} : { dosen: { some: { penandaKetua: true, dosen: { userId: p.id } } } };
async function bacaKegiatan(p, id5) {
  const [k, bolehHapus] = await Promise.all([
    db.kegiatan.findFirst({ where: { AND: [{ id: id5 }, kegiatanKelolaan(p)] }, include: relasi2 }),
    // Dokumen di tempat sampah ikut dihitung, karena masih bisa dipulihkan
    db.kegiatan.count({ where: { AND: [{ id: id5 }, kegiatanKelolaan(p), adalahKetua(p), { dokumen: { none: {} } }] } })
  ]);
  if (!k) throw tidakDitemukan("Kegiatan");
  return { kegiatan: ringkas3(k), bolehHapus: bolehHapus > 0 };
}
async function pilihanAnggota(p) {
  const [dosen, mahasiswa, saya2] = await Promise.all([
    daftarDosenAktif(),
    db.mahasiswa.findMany({
      where: { user: { aktif: true } },
      select: { id: true, nim: true, user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } }
    }),
    db.dosen.findUnique({ where: { userId: p.id }, select: { id: true } })
  ]);
  return { dosen, mahasiswa: mahasiswa.map((m) => ({ mahasiswaId: m.id, nama: m.user.name, nim: m.nim })), saya: saya2?.id ?? null };
}
var isiTim = (d) => ({
  dosen: [...d.ketuaId ? [{ dosenId: d.ketuaId, penandaKetua: true }] : [], ...d.anggota.map((dosenId) => ({ dosenId, penandaKetua: null }))],
  mahasiswa: d.mahasiswa
});
async function periksaTim(tx, p, data, lama) {
  const { dosen, mahasiswa } = isiTim(data);
  const idDosen = dosen.map((d) => d.dosenId);
  if (!p.peran.includes("ADMIN") && !await tx.dosen.count({ where: { userId: p.id, id: { in: idDosen } } }))
    throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", {
      anggota: "Anda harus tetap ada di tim, sebagai ketua atau anggota"
    });
  await pastikanDosen(tx, idDosen.filter((d) => !lama.dosen.includes(d)));
  const mhsBaru = mahasiswa.map((m) => m.mahasiswaId).filter((m) => !lama.mahasiswa.includes(m));
  if (await tx.mahasiswa.count({ where: { id: { in: mhsBaru } } }) !== mhsBaru.length)
    throw new GalatAplikasi(422, "MAHASISWA_TIDAK_ADA", "Ada mahasiswa pilihan yang tidak terdaftar. Muat ulang halaman ini.");
}
var isiKolom = ({ judul: judul2, tahunMulai, sumberDana, namaPendana, dana, status: status2 }) => ({ judul: judul2, tahunMulai, sumberDana, namaPendana, dana: BigInt(dana), status: status2 });
async function buatKegiatan(p, data) {
  return db.$transaction(async (tx) => {
    await periksaTim(tx, p, data, { dosen: [], mahasiswa: [] });
    const { dosen, mahasiswa } = isiTim(data);
    const k = await tx.kegiatan.create({
      data: { jenis: data.jenis, ...isiKolom(data), dosen: { create: dosen }, mahasiswa: { create: mahasiswa } }
    });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.dibuat", objek: "kegiatan", objekId: k.id, rincian: { nama: k.judul } });
    return { id: k.id };
  });
}
var kunciBaris = (tx, id5) => tx.$queryRaw`SELECT id FROM Kegiatan WHERE id = ${id5} FOR UPDATE`;
async function ubahKegiatan(p, id5, data) {
  await db.$transaction(async (tx) => {
    await kunciBaris(tx, id5);
    const lama = await tx.kegiatan.findFirst({
      where: { AND: [{ id: id5 }, kegiatanKelolaan(p)] },
      include: { dosen: true, mahasiswa: true }
    });
    if (!lama) throw tidakDitemukan("Kegiatan");
    if (lama.jenis !== data.jenis)
      throw new GalatAplikasi(409, "JENIS_TETAP", "Penelitian tidak bisa diubah menjadi PkM, atau sebaliknya. Buat catatan baru.");
    await periksaTim(tx, p, data, { dosen: lama.dosen.map((d) => d.dosenId), mahasiswa: lama.mahasiswa.map((m) => m.mahasiswaId) });
    const { dosen, mahasiswa } = isiTim(data);
    const kolomBaru = isiKolom(data);
    const kolom = Object.keys(kolomBaru).filter((k) => lama[k] !== kolomBaru[k]);
    const sidik = (daftar2) => daftar2.sort().join();
    const timDosen = (d) => sidik(d.map((x) => `${x.dosenId}:${x.penandaKetua}`));
    const timMhs = (m) => sidik(m.map((x) => JSON.stringify([x.mahasiswaId, x.peran])));
    if (timDosen(lama.dosen) !== timDosen(dosen)) {
      await tx.anggotaDosen.deleteMany({ where: { kegiatanId: id5 } });
      await tx.anggotaDosen.createMany({ data: dosen.map((d) => ({ kegiatanId: id5, ...d })) });
      kolom.push("dosen");
    }
    if (timMhs(lama.mahasiswa) !== timMhs(mahasiswa)) {
      await tx.anggotaMahasiswa.deleteMany({ where: { kegiatanId: id5 } });
      await tx.anggotaMahasiswa.createMany({ data: mahasiswa.map((m) => ({ kegiatanId: id5, ...m })) });
      kolom.push("mahasiswa");
    }
    if (!kolom.length) return;
    await tx.kegiatan.update({ where: { id: id5 }, data: kolomBaru });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.diubah", objek: "kegiatan", objekId: id5, rincian: { nama: data.judul, kolom } });
  });
}
async function hapusKegiatan(p, id5) {
  await db.$transaction(async (tx) => {
    await kunciBaris(tx, id5);
    const k = await tx.kegiatan.findFirst({
      where: { AND: [{ id: id5 }, kegiatanKelolaan(p)] },
      include: { _count: { select: { dokumen: true } } }
    });
    if (!k) throw tidakDitemukan("Kegiatan");
    if (!await tx.kegiatan.count({ where: { AND: [{ id: id5 }, adalahKetua(p)] } }))
      throw new GalatAplikasi(403, "KHUSUS_KETUA", "Hanya ketua tim atau admin prodi yang bisa menghapus.");
    if (k._count.dokumen)
      throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Masih ada dokumennya, termasuk yang ada di tempat sampah, jadi tidak bisa dihapus.");
    await tx.kegiatan.delete({ where: { id: id5 } });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.dihapus", objek: "kegiatan", objekId: id5, rincian: { nama: k.judul } });
  });
}

// src/layanan/simpan-file.ts
async function simpanDenganFile(file, kerja, folder) {
  const lokasi = await simpanTetap(file, folder);
  try {
    return await db.$transaction((tx) => kerja(tx, lokasi));
  } catch (e) {
    await hapusTetap(lokasi);
    throw e;
  }
}

// src/layanan/dokumen.ts
var namaPengguna = { select: { name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } };
var lengkap3 = (u) => namaLengkap(u.name, u.dosen);
var relasi3 = (p) => ({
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
    include: { pengupload: namaPengguna, pemeriksa: namaPengguna }
  },
  kriteria: { include: { kriteria: true }, orderBy: { kriteriaNomor: "asc" } }
});
var versiRingkas = (v) => ({
  id: v.id,
  nomor: v.nomor,
  namaAsli: v.namaAsli,
  mime: v.mime,
  ukuran: v.ukuran,
  status: v.status,
  catatan: v.status === "DIKEMBALIKAN" ? v.catatan : null,
  waktu: v.createdAt.toISOString()
});
var ringkas4 = (d) => ({
  id: d.id,
  judul: d.judul,
  jenis: { id: d.jenis.id, nama: d.jenis.nama, modul: d.jenis.modul },
  pemilik: lengkap3(d.pemilik),
  akses: d.akses,
  kelas: d.kelas.map(({ kelas: k }) => ({
    id: k.id,
    label: labelKelas(k),
    semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai)
  })),
  kegiatan: d.kegiatan.map((k) => k.kegiatan),
  semester: d.semester && semesterRingkas(d.semester, d.semester.tahunAkademik.tahunMulai),
  versi: versiRingkas(d.versi[0]),
  // dokumenTerlihat menjamin minimal satu
  versiSah: d.versi.find((v) => v.status === "TERVERIFIKASI")?.nomor ?? null
});
var PER_HALAMAN3 = 20;
async function cariDokumen(p, s) {
  const syarat = [dokumenTerlihat(p)];
  for (const kata of kataCari(s.cari))
    syarat.push({
      OR: [
        { judul: { contains: kata } },
        { jenis: { nama: { contains: kata } } },
        { pemilik: { name: { contains: kata } } },
        { kelas: { some: { kelas: { mataKuliah: { OR: [{ nama: { contains: kata } }, { kode: { contains: kata } }] } } } } },
        { kegiatan: { some: { kegiatan: { judul: { contains: kata } } } } }
      ]
    });
  if (s.modul) syarat.push({ jenis: { modul: s.modul } });
  if (s.jenisId) syarat.push({ jenisId: s.jenisId });
  if (s.semesterId) syarat.push({ OR: [{ semesterId: s.semesterId }, { kelas: { some: { kelas: { semesterId: s.semesterId } } } }] });
  if (s.milikSaya) syarat.push(dokumenMilik(p));
  if (s.status)
    syarat.push({
      versi: { some: { AND: [versiTerlihat(p), { status: s.status }, s.status === "TERVERIFIKASI" ? {} : { penandaTerbaru: true }] } }
    });
  const where = { AND: syarat };
  const [jumlah, daftar2] = await Promise.all([
    db.dokumen.count({ where }),
    db.dokumen.findMany({
      where,
      include: relasi3(p),
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: PER_HALAMAN3,
      skip: (s.halaman - 1) * PER_HALAMAN3
    })
  ]);
  return { dokumen: daftar2.map(ringkas4), jumlah, halaman: s.halaman, perHalaman: PER_HALAMAN3 };
}
async function pilihanSaringan(p) {
  const [jenis, semester] = await Promise.all([
    db.jenisDokumen.findMany({
      where: { dokumen: { some: dokumenTerlihat(p) } },
      select: { id: true, nama: true, modul: true },
      orderBy: [{ modul: "asc" }, { urutan: "asc" }, { nama: "asc" }]
    }),
    db.semester.findMany({
      where: { OR: [{ dokumen: { some: dokumenTerlihat(p) } }, { kelas: { some: { dokumen: { some: { dokumen: dokumenTerlihat(p) } } } } }] },
      include: { tahunAkademik: true },
      orderBy: { tanggalMulai: "desc" }
    })
  ]);
  return { jenis, semester: semester.map((s) => semesterRingkas(s, s.tahunAkademik.tahunMulai)) };
}
var namaElemen = { include: { elemen: { select: { nomor: true, nama: true } } } };
async function rinciDokumen(p, id5) {
  const [d, kelola] = await Promise.all([
    db.dokumen.findFirst({
      where: { AND: [{ id: id5 }, dokumenTerlihat(p)] },
      include: { ...relasi3(p), elemen: namaElemen, jenis: { include: { elemen: namaElemen } } }
    }),
    db.dokumen.count({ where: { AND: [{ id: id5 }, dokumenKelolaan(p)] } })
  ]);
  if (!d) throw tidakDitemukan("Dokumen");
  return {
    ...ringkas4(d),
    versiSemua: d.versi.map((v) => ({
      ...versiRingkas(v),
      catatan: kelola ? v.catatan : null,
      // catatan pemeriksa bukan untuk pembaca umum
      pengupload: lengkap3(v.pengupload),
      pemeriksa: v.pemeriksa && lengkap3(v.pemeriksa),
      diperiksaPada: v.diperiksaPada?.toISOString() ?? null
    })),
    kriteria: d.kriteria.map((k) => k.kriteria),
    elemen: [
      ...d.jenis.elemen.map((e) => ({ ...e.elemen, tambahan: false })),
      ...d.elemen.map((e) => ({ ...e.elemen, tambahan: true }))
    ].sort((a, b) => a.nomor - b.nomor),
    publikasi: d.jenis.publikasi ? { media: d.mediaPublikasi, tahunTerbit: d.tahunTerbit } : null,
    tautan: d.tautan,
    aksesDikunci: d.jenis.selaluRahasia,
    untukMahasiswa: d.jenis.terlihatMahasiswa,
    bolehKelola: kelola > 0,
    dariSurat: d.surat && { id: d.surat.id, nomor: d.surat.nomor?.nomor ?? d.surat.nomorFakultas },
    dosenLain: d.dosen.map((x) => namaLengkap(x.dosen.user.name, x.dosen)).sort((a, b) => a.localeCompare(b))
  };
}
async function perJenis(p, modul, where) {
  const [jenis, dokumen] = await Promise.all([
    daftarJenis({ modul }),
    db.dokumen.findMany({
      where: { AND: [{ jenis: { modul } }, where, dokumenTerlihat(p)] },
      include: relasi3(p),
      orderBy: { createdAt: "asc" }
    })
  ]);
  return jenis.map((j) => ({ jenis: j, dokumen: dokumen.filter((d) => d.jenisId === j.id).map(ringkas4) })).filter((d) => d.jenis.aktif || d.dokumen.length).sort((a, b) => Number(b.jenis.daftarPeriksa) - Number(a.jenis.daftarPeriksa));
}
async function rinciKelas(p, id5) {
  const [kelas] = await daftarKelas({ AND: [{ id: id5 }, kelasKelolaan(p)] });
  if (!kelas) throw tidakDitemukan("Kelas");
  return { kelas, daftar: await perJenis(p, "KELAS", { kelas: { some: { kelasId: id5 } } }) };
}
async function rinciKegiatan(p, id5) {
  const { kegiatan, bolehHapus } = await bacaKegiatan(p, id5);
  return { kegiatan, bolehHapus, daftar: await perJenis(p, kegiatan.jenis, { kegiatan: { some: { kegiatanId: id5 } } }) };
}
var dokumenSaya = (p) => perJenis(p, "DOSEN", dokumenMilik(p));
var dokumenProdi = (p) => perJenis(p, "PRODI", {});
async function bukaFile(p, versiId) {
  const v = await db.versiDokumen.findFirst({ where: { AND: [{ id: versiId }, versiTerlihat(p)] }, include: { dokumen: true } });
  if (!v) throw tidakDitemukan("File");
  if (v.dokumen.akses === "RAHASIA") await catatDokumen(db, p, "dokumen.dibuka", v.dokumen);
  return { lokasi: v.lokasi, namaAsli: v.namaAsli, mime: v.mime };
}
var catatDokumen = (tx, p, aksi, d, kolom) => catat(tx, { pelakuId: p.id, aksi, objek: "dokumen", objekId: d.id, rincian: { nama: d.judul, ...kolom && { kolom } } });
async function kunci2(tx, p, id5) {
  await tx.$queryRaw`SELECT id FROM Dokumen WHERE id = ${id5} FOR UPDATE`;
  const d = await tx.dokumen.findFirst({
    where: { AND: [{ id: id5 }, dokumenKelolaan(p)] },
    include: { jenis: true, versi: { where: { penandaTerbaru: true } } }
  });
  if (!d) throw tidakDitemukan("Dokumen");
  return { ...d, terbaru: d.versi[0] };
}
function tolakSalinanSurat(d) {
  if (d.suratId) throw new GalatAplikasi(409, "DARI_SURAT", "Dokumen ini salinan surat. Ganti file atau batalkan dari halaman suratnya.");
}
async function pastikanKelolaDokumen(p, id5) {
  if (!await db.dokumen.count({ where: { AND: [{ id: id5 }, dokumenKelolaan(p)] } })) throw tidakDitemukan("Dokumen");
}
async function tujuanKelas(p, kelasId, tx = db) {
  if (!await tx.kelas.count({ where: { AND: [{ id: kelasId }, kelasKelolaan(p)] } })) throw tidakDitemukan("Kelas");
  return { modul: "KELAS", kelasId };
}
async function tujuanKegiatan(p, kegiatanId, tx = db) {
  const k = await tx.kegiatan.findFirst({ where: { AND: [{ id: kegiatanId }, kegiatanKelolaan(p)] }, select: { jenis: true } });
  if (!k) throw tidakDitemukan("Kegiatan");
  return { modul: k.jenis, kegiatanId };
}
async function peringatkanBilaSama(p, file, tujuan) {
  const sama = await db.dokumen.findFirst({
    where: { AND: [dokumenTerlihat(p), { versi: { some: { AND: [versiTerlihat(p), { sha256: file.sha256 }] } } }] },
    include: { kelas: true, kegiatan: true },
    orderBy: { createdAt: "asc" }
  });
  if (!sama) return;
  const sudahDiSana = (t) => "kelasId" in t ? sama.kelas.some((k) => k.kelasId === t.kelasId) : "kegiatanId" in t ? sama.kegiatan.some((k) => k.kegiatanId === t.kegiatanId) : true;
  const bisaDipakai = !!tujuan && sama.jenisId === tujuan.jenisId && !sudahDiSana(tujuan) && await db.dokumen.count({ where: { AND: [{ id: sama.id }, dokumenKelolaan(p)] } }) > 0;
  throw new GalatAplikasi(409, "FILE_SUDAH_ADA", `File yang sama persis sudah ada di \u201C${sama.judul}\u201D.`, void 0, {
    dokumenSama: { id: sama.id, judul: sama.judul, bisaDipakai }
  });
}
var dataVersi = (p, file, lokasi, ajukan2) => ({
  penandaTerbaru: true,
  namaAsli: file.namaAsli,
  lokasi,
  mime: file.mime,
  ukuran: file.ukuran,
  sha256: file.sha256,
  penguploadId: p.id,
  status: ajukan2 ? "DIAJUKAN" : "DRAF",
  diajukanPada: ajukan2 ? /* @__PURE__ */ new Date() : null
});
async function pastikanSemester(tx, id5) {
  if (!id5) throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", { semesterId: "Pilih semester" });
  if (!await tx.semester.count({ where: { id: id5 } })) throw tidakDitemukan("Semester");
  return id5;
}
async function buatDokumen(p, tujuan, isi, file) {
  const jenis = await db.jenisDokumen.findFirst({
    where: { id: isi.jenisId, modul: tujuan.modul, aktif: true },
    include: { kriteria: true, elemen: true }
  });
  if (!jenis) throw tidakDitemukan("Jenis dokumen");
  const semesterId2 = jenis.perSemester ? await pastikanSemester(db, isi.semesterId) : null;
  const elemenTambahan = tujuan.modul === "PRODI" && isi.elemen && !jenis.elemen.some((e) => e.elemenNomor === isi.elemen) ? isi.elemen : null;
  if (!isi.tetapUpload) await peringatkanBilaSama(p, file, { ...tujuan, jenisId: jenis.id });
  const id5 = await simpanDenganFile(file, async (tx, lokasi) => {
    if ("kelasId" in tujuan) await tujuanKelas(p, tujuan.kelasId, tx);
    if ("kegiatanId" in tujuan) await tujuanKegiatan(p, tujuan.kegiatanId, tx);
    const d = await tx.dokumen.create({
      data: {
        judul: isi.judul,
        jenisId: jenis.id,
        pemilikId: p.id,
        akses: jenis.selaluRahasia ? "RAHASIA" : jenis.aksesBawaan,
        semesterId: semesterId2,
        tautan: isi.tautan ?? null,
        ...jenis.publikasi && { mediaPublikasi: isi.mediaPublikasi ?? null, tahunTerbit: isi.tahunTerbit ?? null },
        ...elemenTambahan && { elemen: { create: { elemenNomor: elemenTambahan } } },
        ..."kelasId" in tujuan && { kelas: { create: { kelasId: tujuan.kelasId } } },
        ..."kegiatanId" in tujuan && { kegiatan: { create: { kegiatanId: tujuan.kegiatanId } } },
        kriteria: { create: jenis.kriteria.map(({ kriteriaNomor }) => ({ kriteriaNomor })) },
        versi: { create: { nomor: 1, ...dataVersi(p, file, lokasi, isi.ajukan) } }
      }
    });
    await catatDokumen(tx, p, "dokumen.diupload", d);
    if (isi.ajukan) await catatDokumen(tx, p, "dokumen.diajukan", d);
    return d.id;
  });
  return rinciDokumen(p, id5);
}
async function tambahVersi(p, id5, isi, file) {
  if (!isi.tetapUpload) await peringatkanBilaSama(p, file);
  await simpanDenganFile(file, async (tx, lokasi) => {
    const d = await kunci2(tx, p, id5);
    tolakSalinanSurat(d);
    await tx.versiDokumen.update({
      where: { id: d.terbaru.id },
      data: { penandaTerbaru: null, ...d.terbaru.status === "DIAJUKAN" && { status: "DRAF" } }
    });
    await tx.versiDokumen.create({ data: { dokumenId: id5, nomor: d.terbaru.nomor + 1, ...dataVersi(p, file, lokasi, isi.ajukan) } });
    await tx.dokumen.update({ where: { id: id5 }, data: { updatedAt: /* @__PURE__ */ new Date() } });
    await catatDokumen(tx, p, "dokumen.versi_baru", d);
    if (isi.ajukan) await catatDokumen(tx, p, "dokumen.diajukan", d);
  });
  return rinciDokumen(p, id5);
}
async function ajukan(p, id5) {
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, id5);
    if (d.terbaru.status === "DIAJUKAN") return;
    if (d.terbaru.status !== "DRAF")
      throw new GalatAplikasi(409, "BUKAN_DRAF", "Upload versi baru dulu sebelum mengajukan lagi.");
    await tx.versiDokumen.update({ where: { id: d.terbaru.id }, data: { status: "DIAJUKAN", diajukanPada: /* @__PURE__ */ new Date() } });
    await catatDokumen(tx, p, "dokumen.diajukan", d);
  });
  return rinciDokumen(p, id5);
}
async function ubahDokumen(p, id5, isi) {
  const admin = p.peran.includes("ADMIN");
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, id5);
    if (d.jenis.selaluRahasia && isi.akses !== "RAHASIA")
      throw new GalatAplikasi(409, "TERKUNCI_RAHASIA", `Dokumen jenis ${d.jenis.nama} selalu rahasia.`, { akses: `Jenis ${d.jenis.nama} selalu rahasia` });
    if (isi.akses === "PUBLIK" && d.suratId)
      throw new GalatAplikasi(409, "DARI_SURAT", "Salinan surat tidak bisa dibuat publik.", { akses: "Salinan surat tidak bisa dibuat publik" });
    if (isi.akses === "PUBLIK" && d.akses !== "PUBLIK" && !admin)
      throw new GalatAplikasi(403, "KHUSUS_ADMIN", "Hanya admin prodi yang bisa membuat dokumen menjadi publik.", {
        akses: "Hanya admin prodi yang bisa memilih publik"
      });
    const baru = {
      judul: isi.judul,
      akses: isi.akses,
      tautan: isi.tautan === void 0 ? d.tautan : isi.tautan,
      // Hanya dokumen yang memang dicatat per semester; dokumen kelas mengikuti kelasnya
      semesterId: d.semesterId && isi.semesterId ? await pastikanSemester(tx, isi.semesterId) : d.semesterId,
      mediaPublikasi: d.jenis.publikasi && isi.mediaPublikasi !== void 0 ? isi.mediaPublikasi : d.mediaPublikasi,
      tahunTerbit: d.jenis.publikasi && isi.tahunTerbit !== void 0 ? isi.tahunTerbit : d.tahunTerbit
    };
    const kolom = Object.keys(baru).filter((k) => d[k] !== baru[k]);
    if (kolom.length) await tx.dokumen.update({ where: { id: id5 }, data: baru });
    if (admin && isi.kriteria) {
      const lama = await tx.dokumenKriteria.findMany({ where: { dokumenId: id5 }, orderBy: { kriteriaNomor: "asc" } });
      if (lama.map((k) => k.kriteriaNomor).join() !== isi.kriteria.join()) {
        await tx.dokumenKriteria.deleteMany({ where: { dokumenId: id5 } });
        await tx.dokumenKriteria.createMany({ data: isi.kriteria.map((kriteriaNomor) => ({ dokumenId: id5, kriteriaNomor })) });
        kolom.push("kriteria");
      }
    }
    if (kolom.length) await catatDokumen(tx, p, "dokumen.diubah", { id: id5, judul: isi.judul }, kolom);
  });
  return rinciDokumen(p, id5);
}
async function kaitkan(p, id5, t) {
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, id5);
    if (d.jenis.modul !== t.modul)
      throw new GalatAplikasi(409, "BEDA_MODUL", `Dokumen jenis ${d.jenis.nama} tidak bisa dipakai di sini.`);
    if ("kelasId" in t) {
      const kaitan = { dokumenId: id5, kelasId: t.kelasId };
      if (await tx.dokumenKelas.count({ where: kaitan })) return;
      await tx.dokumenKelas.create({ data: kaitan });
    } else {
      const kaitan = { dokumenId: id5, kegiatanId: t.kegiatanId };
      if (await tx.dokumenKegiatan.count({ where: kaitan })) return;
      await tx.dokumenKegiatan.create({ data: kaitan });
    }
    await catatDokumen(tx, p, "dokumen.dikaitkan", d);
  });
  return rinciDokumen(p, id5);
}
async function lepas(p, id5, t) {
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, id5);
    const kelas = "kelasId" in t;
    const dihapus = kelas ? await tx.dokumenKelas.deleteMany({ where: { dokumenId: id5, kelasId: t.kelasId } }) : await tx.dokumenKegiatan.deleteMany({ where: { dokumenId: id5, kegiatanId: t.kegiatanId } });
    if (!dihapus.count) throw tidakDitemukan(kelas ? "Kelas" : "Kegiatan");
    const sisa = kelas ? await tx.dokumenKelas.count({ where: { dokumenId: id5 } }) : await tx.dokumenKegiatan.count({ where: { dokumenId: id5 } });
    if (!sisa)
      throw new GalatAplikasi(
        409,
        "KAITAN_TERAKHIR",
        `Dokumen ini hanya dipakai di satu ${kelas ? "kelas" : "kegiatan"}. Hapus dokumennya bila memang tidak diperlukan.`
      );
    await catatDokumen(tx, p, "dokumen.dilepas", d);
  });
}
async function buangDokumen(p, id5) {
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, id5);
    await tx.dokumen.update({ where: { id: id5 }, data: { dihapusPada: /* @__PURE__ */ new Date(), dihapusOlehId: p.id } });
    await catatDokumen(tx, p, "dokumen.dibuang", d);
  });
}
async function antreanPeriksa(p) {
  const daftar2 = await db.dokumen.findMany({
    where: { dihapusPada: null, versi: { some: { status: "DIAJUKAN", penandaTerbaru: true } } },
    include: relasi3(p)
  });
  return daftar2.sort((a, b) => Number(a.versi[0].diajukanPada) - Number(b.versi[0].diajukanPada)).map(ringkas4);
}
async function putuskan(p, versiId, { putusan, catatan }) {
  const versi = await db.versiDokumen.findUnique({ where: { id: versiId }, select: { dokumenId: true } });
  if (!versi) throw tidakDitemukan("Dokumen");
  await db.$transaction(async (tx) => {
    const d = await kunci2(tx, p, versi.dokumenId);
    tolakSalinanSurat(d);
    const boleh2 = putusan === "VERIFIKASI" ? ["DIAJUKAN", "DIKEMBALIKAN"] : ["DIAJUKAN", "TERVERIFIKASI"];
    if (d.terbaru.id !== versiId || !boleh2.includes(d.terbaru.status))
      throw new GalatAplikasi(409, "SUDAH_BERUBAH", "Dokumen ini baru saja berubah. Muat ulang, lalu periksa versi terbarunya.");
    await tx.versiDokumen.update({
      where: { id: versiId },
      data: {
        status: putusan === "VERIFIKASI" ? "TERVERIFIKASI" : "DIKEMBALIKAN",
        catatan: catatan || null,
        pemeriksaId: p.id,
        diperiksaPada: /* @__PURE__ */ new Date()
      }
    });
    await tx.dokumen.update({ where: { id: d.id }, data: { updatedAt: /* @__PURE__ */ new Date() } });
    await catatDokumen(tx, p, putusan === "VERIFIKASI" ? "dokumen.diverifikasi" : "dokumen.dikembalikan", d);
  });
  return rinciDokumen(p, versi.dokumenId);
}
async function daftarSampah() {
  const daftar2 = await db.dokumen.findMany({
    where: { dihapusPada: { not: null } },
    include: { jenis: true, pemilik: namaPengguna, dihapusOleh: namaPengguna, _count: { select: { versi: true } } },
    orderBy: { dihapusPada: "desc" }
  });
  return daftar2.map((d) => ({
    id: d.id,
    judul: d.judul,
    jenis: d.jenis.nama,
    pemilik: lengkap3(d.pemilik),
    dihapusOleh: d.dihapusOleh && lengkap3(d.dihapusOleh),
    dihapusPada: d.dihapusPada.toISOString(),
    jumlahVersi: d._count.versi
  }));
}
async function pulihkanDokumen(p, id5) {
  await db.$transaction(async (tx) => {
    const d = await tx.dokumen.findFirst({ where: { id: id5, dihapusPada: { not: null } }, include: { surat: { select: { status: true } } } });
    if (!d) throw tidakDitemukan("Dokumen");
    if (d.surat?.status === "BATAL") throw new GalatAplikasi(409, "SURAT_BATAL", "Suratnya sudah dibatalkan, jadi salinannya tidak bisa dipulihkan.");
    await tx.dokumen.update({ where: { id: id5 }, data: { dihapusPada: null, dihapusOlehId: null } });
    await catatDokumen(tx, p, "dokumen.dipulihkan", d);
  });
}
async function hapusPermanen(p, id5) {
  const lokasi = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Dokumen WHERE id = ${id5} FOR UPDATE`;
    const d = await tx.dokumen.findFirst({ where: { id: id5, dihapusPada: { not: null } }, include: { versi: { select: { lokasi: true } } } });
    if (!d) throw tidakDitemukan("Dokumen");
    await tx.dokumen.delete({ where: { id: id5 } });
    await catatDokumen(tx, p, "dokumen.dihapus_permanen", d);
    return d.versi.map((v) => v.lokasi);
  });
  await Promise.all(lokasi.map(hapusTetap));
}

// src/layanan/bukti.ts
var ELEMEN_KEPUASAN = 16;
var buktiUntuk = (elemen) => ({
  OR: [{ elemen: { some: { elemen } } }, { jenis: { elemen: { some: { elemen } } } }]
});
async function bacaBukti(p, elemen = {}, tx = db) {
  const dokumen = await tx.dokumen.findMany({
    where: { AND: [dokumenTerlihat(p), buktiUntuk(elemen)] },
    select: {
      id: true,
      elemen: { select: { elemenNomor: true } },
      jenis: { select: { elemen: { select: { elemenNomor: true } } } },
      versi: { where: { status: "TERVERIFIKASI" }, select: { id: true }, take: 1 }
    }
  });
  const kuesioner = await tx.periodeKuesioner.findMany({ where: hasilTerbit, select: { id: true } });
  const peta = /* @__PURE__ */ new Map();
  const ambil2 = (nomor) => {
    if (!peta.has(nomor)) peta.set(nomor, { terverifikasi: [], belum: 0 });
    return peta.get(nomor);
  };
  for (const d of dokumen)
    for (const nomor of new Set([...d.elemen, ...d.jenis.elemen].map((e) => e.elemenNomor))) {
      const b = ambil2(nomor);
      if (d.versi.length) b.terverifikasi.push(d.id);
      else b.belum++;
    }
  ambil2(ELEMEN_KEPUASAN).terverifikasi.push(...kuesioner.map((k) => k.id));
  return ambil2;
}
function elemenRingkas(e, b) {
  const masihAda = e.penilaian === "CUKUP" && e.dinilaiDari.some((id5) => b.terverifikasi.includes(id5));
  const status2 = e.penilaian === "BELUM_BERLAKU" ? "BELUM_BERLAKU" : masihAda ? "CUKUP" : b.terverifikasi.length ? "ADA_BUKTI" : "KOSONG";
  return {
    nomor: e.nomor,
    nama: e.nama,
    bukti: e.bukti,
    halaman: e.halaman,
    status: status2,
    catatan: e.catatan,
    perluDinilaiUlang: e.penilaian === "CUKUP" && !masihAda,
    terverifikasi: b.terverifikasi.length,
    belum: b.belum
  };
}
var tanggal3 = (d) => d && d.toISOString().slice(0, 10);
async function bacaPengaturan() {
  const a = await db.pengaturanAkreditasi.findUniqueOrThrow({ where: { id: 1 } });
  const tanggalPengajuan = tanggal3(a.tanggalPengajuan);
  return { tanggalPengajuan, targetBukti: tanggal3(a.targetBukti), tsMulai: a.tsMulai, ts: a.tsMulai ?? usulanTs(tanggalPengajuan ?? hariIni()) };
}
async function aturAkreditasi(pelakuId, data) {
  await db.$transaction(async (tx) => {
    const isi = {
      tanggalPengajuan: data.tanggalPengajuan ? new Date(data.tanggalPengajuan) : null,
      targetBukti: data.targetBukti ? new Date(data.targetBukti) : null,
      tsMulai: data.tsMulai
    };
    await tx.pengaturanAkreditasi.update({ where: { id: 1 }, data: isi });
    await catat(tx, { pelakuId, aksi: "akreditasi.diatur", objek: "akreditasi", objekId: "1" });
  });
  return bacaPengaturan();
}
async function petaBukti(p) {
  const [pengaturan2, bukti, kriteria] = await Promise.all([
    bacaPengaturan(),
    bacaBukti(p),
    db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" }, include: { elemen: { orderBy: { nomor: "asc" } } } })
  ]);
  return { pengaturan: pengaturan2, kriteria: kriteria.map(({ elemen, ...k }) => ({ ...k, elemen: elemen.map((e) => elemenRingkas(e, bukti(e.nomor))) })) };
}
async function rinciElemen(p, nomor) {
  const [e, bukti, dokumen, kuesioner] = await Promise.all([
    db.elemenAkreditasi.findUnique({
      where: { nomor },
      include: { kriteria: true, jenis: { where: { jenis: { modul: "PRODI", aktif: true } }, select: { jenisId: true } } }
    }),
    bacaBukti(p, { nomor }),
    db.dokumen.findMany({
      where: { AND: [dokumenTerlihat(p), buktiUntuk({ nomor })] },
      include: { ...relasi3(p), elemen: { where: { elemenNomor: nomor } } },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }]
    }),
    nomor === ELEMEN_KEPUASAN ? db.periodeKuesioner.findMany({ where: hasilTerbit, include: { semester: { include: { tahunAkademik: true } } }, orderBy: { semester: { tanggalMulai: "desc" } } }) : []
  ]);
  if (!e) throw tidakDitemukan("Elemen");
  return {
    ...elemenRingkas(e, bukti(nomor)),
    kriteria: e.kriteria,
    dokumen: dokumen.map((d) => ({ dokumen: ringkas4(d), tambahan: d.elemen.length > 0 })),
    kuesioner: kuesioner.map((k) => ({ id: k.id, semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai) })),
    jenisProdi: e.jenis.map((j) => j.jenisId)
  };
}
async function kunciElemen(tx, nomor) {
  await tx.$queryRaw`SELECT nomor FROM ElemenAkreditasi WHERE nomor = ${nomor} FOR UPDATE`;
  const e = await tx.elemenAkreditasi.findUnique({ where: { nomor } });
  if (!e) throw tidakDitemukan("Elemen");
  return e;
}
var catatElemen = (tx, p, aksi, e, dokumen) => catat(tx, { pelakuId: p.id, aksi, objek: "elemen", objekId: String(e.nomor), rincian: { nama: dokumen ? `${dokumen} (elemen ${e.nomor})` : `${e.nomor}. ${e.nama}` } });
async function nilaiElemen(p, nomor, { penilaian, catatan }) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    let dinilaiDari = [];
    if (penilaian === "CUKUP") {
      dinilaiDari = (await bacaBukti(p, { nomor }, tx))(nomor).terverifikasi;
      if (!dinilaiDari.length)
        throw new GalatAplikasi(409, "BELUM_ADA_BUKTI", "Elemen ini belum punya bukti terverifikasi, jadi belum bisa ditandai cukup.");
    }
    await tx.elemenAkreditasi.update({ where: { nomor }, data: { penilaian, catatan, dinilaiDari } });
    await catatElemen(tx, p, penilaian === "CUKUP" ? "elemen.cukup" : penilaian ? "elemen.belum_berlaku" : "elemen.dibuka_lagi", e);
  });
  return rinciElemen(p, nomor);
}
async function tambahBukti(p, nomor, dokumenId) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    const d = await tx.dokumen.findFirst({
      where: { AND: [{ id: dokumenId }, dokumenTerlihat(p)] },
      select: { judul: true, elemen: { where: { elemenNomor: nomor } }, jenis: { select: { elemen: { where: { elemenNomor: nomor } } } } }
    });
    if (!d) throw tidakDitemukan("Dokumen");
    if (d.elemen.length || d.jenis.elemen.length) throw new GalatAplikasi(409, "SUDAH_BUKTI", "Dokumen ini sudah menjadi bukti elemen itu.");
    await tx.dokumenElemen.create({ data: { dokumenId, elemenNomor: nomor } });
    await catatElemen(tx, p, "elemen.bukti_ditambah", e, d.judul);
  });
  return rinciElemen(p, nomor);
}
async function lepasBukti(p, nomor, dokumenId) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    const d = await tx.dokumen.findFirst({ where: { AND: [{ id: dokumenId, elemen: { some: { elemenNomor: nomor } } }, dokumenTerlihat(p)] }, select: { judul: true } });
    if (!d) throw tidakDitemukan("Bukti");
    await tx.dokumenElemen.delete({ where: { dokumenId_elemenNomor: { dokumenId, elemenNomor: nomor } } });
    await catatElemen(tx, p, "elemen.bukti_dilepas", e, d.judul);
  });
  return rinciElemen(p, nomor);
}

// src/layanan/ekspor.ts
import { createReadStream } from "node:fs";
import { stat as stat2 } from "node:fs/promises";
import { pipeline as pipeline2 } from "node:stream/promises";
import { ZipFile } from "yazl";

// src/layanan/dkps.ts
var kosong = (n) => Array(n).fill(null);
var linkDokumen = (id5) => `${konfigurasi.APP_URL}/portal/admin/arsip/${id5}`;
var denganGelar = { include: { user: { select: { name: true } } } };
var namaDosen = (d) => namaLengkap(d.user.name, d);
function tabel(nomor, nama2, isi) {
  const { kolom, baris, lengkapi = null, catatan, jumlah = false } = isi;
  const pembuka = [`Tabel ${nomor}. ${nama2}`, ...catatan ? [catatan] : [], ...lengkapi ? [`Kolom kuning dilengkapi sendiri: ${lengkapi}.`] : []];
  return { nomor, nama: nama2, jumlah: isi.banyak ?? baris.length, lengkapi, lembar: { nama: `Tabel ${nomor}`, pembuka, kolom, baris, jumlah } };
}
async function susunDkps(p, ts) {
  const tiga = [ts - 2, ts - 1, ts];
  const judulTiga = tiga.map((t, i) => [`${i === 2 ? "TS" : `TS-${2 - i}`} (${namaTahunAkademik(t)})`, 16]);
  const dokumen = (jenis) => db.dokumen.findMany({
    where: { AND: [dokumenTerlihat(p), { jenis, versi: { some: { status: "TERVERIFIKASI" } } }] },
    include: {
      pemilik: { select: { id: true, name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } },
      dosen: { include: { dosen: denganGelar } },
      semester: { include: { tahunAkademik: true } },
      kelas: { select: { kelas: { select: { mataKuliahId: true, semester: { select: { tanggalMulai: true } } } } } }
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }]
  });
  const bukti = (d) => [d.tautan, linkDokumen(d.id)].filter(Boolean).join("\n");
  const perDosen = (d) => [.../* @__PURE__ */ new Set([namaLengkap(d.pemilik.name, d.pemilik.dosen), ...d.dosen.map((x) => namaDosen(x.dosen))])];
  const [kerjaSama, prestasi, rekognisi, pelatihan, publikasi2, rps] = await Promise.all([
    dokumen({ id: "jenis-prodi-kerjasama" }),
    dokumen({ id: "jenis-prodi-prestasi" }),
    dokumen({ id: "jenis-dosen-rekognisi" }),
    dokumen({ id: "jenis-dosen-pelatihan" }),
    dokumen({ publikasi: true }),
    dokumen({ id: "jenis-rps" })
  ]);
  const [mahasiswa, dosen, mataKuliah, kegiatan, kepuasan] = await Promise.all([
    db.mahasiswa.findMany({ select: { angkatan: true, status: true } }),
    db.dosen.findMany({
      where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } },
      include: {
        user: { select: { name: true } },
        profilPublik: { select: { bidang: true } },
        kelas: {
          where: { kelas: { semester: { tahunAkademik: { tahunMulai: { in: tiga } } } } },
          include: { kelas: { include: { mataKuliah: true, semester: { include: { tahunAkademik: true } }, _count: { select: { pengampu: true } } } } }
        }
      },
      orderBy: { user: { name: "asc" } }
    }),
    db.mataKuliah.findMany({ orderBy: [{ semesterKe: "asc" }, { kode: "asc" }] }),
    db.kegiatan.findMany({
      where: { status: { not: "DIUSULKAN" }, tahunMulai: { in: tiga } },
      include: {
        dosen: { include: { dosen: denganGelar }, orderBy: { penandaKetua: "desc" } },
        mahasiswa: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } }
      },
      orderBy: [{ tahunMulai: "asc" }, { judul: "asc" }]
    }),
    kepuasanTahun(ts)
  ]);
  const hitungTiga = (kepala, cocok) => {
    const baris = kepala.map((k, i) => {
      const n = tiga.map((t) => cocok(i, t));
      return [...k, ...n, n.reduce((a, b) => a + b, 0)];
    });
    const total = [0, 1, 2, 3].map((i) => baris.reduce((a, b) => a + b[kepala[0].length + i], 0));
    return [...baris, [null, "Jumlah", ...total]];
  };
  const NOMOR_SUMBER = { PERGURUAN_TINGGI: "1a", MANDIRI: "1b", DALAM_NEGERI: "2", LUAR_NEGERI: "3" };
  const produktivitas = (nomor, jenis, nama2) => {
    const isi = kegiatan.filter((k) => k.jenis === jenis);
    return tabel(nomor, `Produktivitas ${nama2} DTPS`, {
      kolom: [["No.", 6], ["Sumber pembiayaan", 38], ...judulTiga, ["Jumlah", 10]],
      jumlah: true,
      banyak: isi.length,
      catatan: `Jumlah judul ${nama2} yang berjalan atau selesai. Yang masih diusulkan tidak dihitung.`,
      baris: hitungTiga(DAFTAR_SUMBER_DANA.map((s) => [NOMOR_SUMBER[s], LABEL_SUMBER_DANA[s]]), (i, t) => isi.filter((k) => k.sumberDana === DAFTAR_SUMBER_DANA[i] && k.tahunMulai === t).length)
    });
  };
  const pelibatan = (nomor, jenis, nama2) => {
    const baris = kegiatan.filter((k) => k.jenis === jenis).flatMap((k) => k.mahasiswa.map((m) => [
      k.dosen.map((d) => namaDosen(d.dosen)).join("\n"),
      k.judul,
      `${m.mahasiswa.user.name} (${m.mahasiswa.nim})`,
      m.peran,
      namaTahunAkademik(k.tahunMulai)
    ]));
    return tabel(nomor, `Pelibatan mahasiswa dalam ${nama2} DTPS`, {
      kolom: [["No.", 6], ["Nama dosen", 36], [`Judul atau tema ${nama2}`, 48], ["Nama mahasiswa dan NIM", 34], ["Judul kegiatan mahasiswa", 40], ["Tahun", 12]],
      baris: [...baris.map((b, i) => [i + 1, ...b]), [null, "Jumlah mahasiswa", null, baris.length]],
      jumlah: true,
      banyak: baris.length
    });
  };
  const rpsTerbaru = /* @__PURE__ */ new Map();
  for (const d of rps)
    for (const { kelas: k } of d.kelas) {
      const mulai = Number(k.semester.tanggalMulai);
      if (mulai >= (rpsTerbaru.get(k.mataKuliahId)?.mulai ?? 0)) rpsTerbaru.set(k.mataKuliahId, { id: d.id, mulai });
    }
  return [
    tabel(1, "Kerja sama tridharma", {
      kolom: [["No.", 6], ["Lembaga mitra", 32, true], ["Tingkat", 16, true], ["Judul kegiatan kerja sama", 48], ["Manfaat bagi prodi", 36, true], ["Waktu dan durasi", 20, true], ["Bukti kerja sama", 48], ["Pendidikan, penelitian, atau PkM", 22, true]],
      baris: kerjaSama.map((d, i) => [i + 1, null, null, d.judul, null, null, bukti(d), null]),
      lengkapi: "lembaga mitra, tingkat, manfaat, waktu, dan bidangnya"
    }),
    tabel(2, "Kualitas input mahasiswa", {
      kolom: [["Tahun akademik", 22], ["Daya tampung", 14, true], ["Pendaftar", 12, true], ["Lulus seleksi", 14, true], ["Mahasiswa baru reguler", 14], ["Mahasiswa baru transfer", 14, true], ["Mahasiswa aktif reguler", 14, true], ["Mahasiswa aktif transfer", 14, true]],
      baris: [4, 3, 2, 1, 0].map((n) => [
        `TS${n ? `-${n}` : ""} (${namaTahunAkademik(ts - n)})`,
        null,
        null,
        null,
        mahasiswa.filter((m) => m.angkatan === ts - n).length,
        null,
        null,
        null
      ]),
      catatan: `Mahasiswa baru dihitung dari angkatan akun di portal, termasuk bila ada yang pindahan. Yang berstatus aktif hari ini: ${mahasiswa.filter((m) => m.status === "AKTIF").length} orang.`,
      lengkapi: "daya tampung, pendaftar, hasil seleksi, mahasiswa transfer, dan mahasiswa aktif per tahun",
      banyak: mahasiswa.filter((m) => m.angkatan <= ts && m.angkatan >= ts - 4).length
    }),
    tabel(3, "Prestasi mahasiswa", {
      kolom: [["No.", 6], ["Nama kegiatan", 48], ["Tahun", 12, true], ["Jenis prestasi", 18, true], ["Tingkat", 18, true], ["Prestasi yang dicapai", 32, true], ["Bukti", 48]],
      baris: prestasi.map((d, i) => [i + 1, d.judul, null, null, null, null, bukti(d)]),
      lengkapi: "tahun, jenis, tingkat, dan prestasinya"
    }),
    tabel(5, "Kepuasan mahasiswa", {
      kolom: [["No.", 6], ["Aspek yang diukur", 56], ["Sangat baik (%)", 12], ["Baik (%)", 12], ["Cukup (%)", 12], ["Kurang (%)", 12], ["Rencana tindak lanjut", 56]],
      baris: (kepuasan ?? []).map((a, i) => [i + 1, `${LABEL_ASPEK[a.aspek]}: ${URAIAN_ASPEK[a.aspek]}`, ...a.persen.toReversed(), a.rencana]),
      catatan: kepuasan ? `Dari kuesioner yang sudah terbit di ${namaTahunAkademik(ts)}.` : `Belum ada hasil kuesioner yang bisa dipakai di ${namaTahunAkademik(ts)}.`
    }),
    tabel(6, "Profil dosen tetap prodi", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["NIDN atau NIDK", 16], ["NUPTK", 20], ["Magister", 28, true], ["Doktor", 28, true], ["Bidang keahlian", 32], ["Sesuai kompetensi inti prodi", 16, true], ["Jabatan akademik", 18, true], ["Sertifikat pendidik", 18, true], ["Mata kuliah di prodi (TS-2 s.d. TS)", 44], ["Sesuai bidang keahlian", 14, true], ["Mata kuliah di prodi lain", 28, true]],
      baris: dosen.map((d, i) => [
        i + 1,
        namaDosen(d),
        d.nidn,
        d.nuptk,
        null,
        null,
        d.profilPublik?.bidang ?? null,
        null,
        null,
        null,
        [...new Set(d.kelas.map((k) => k.kelas.mataKuliah.nama))].sort((a, b) => a.localeCompare(b)).join("\n"),
        null,
        null
      ]),
      catatan: "Bidang keahlian diambil dari profil website dosen.",
      lengkapi: "pendidikan, kesesuaian bidang, jabatan, sertifikat pendidik, dan mata kuliah di prodi lain"
    }),
    tabel(7, "Beban kerja dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["DTPS", 8], ["sks mengajar di prodi ini", 14], ["Prodi lain di kampus", 14, true], ["Prodi lain di luar kampus", 14, true], ["Penelitian", 12, true], ["PkM", 12, true], ["Tugas tambahan dan penunjang", 16, true], ["Jumlah sks", 12, true], ["Rata-rata per semester", 14, true]],
      baris: dosen.map((d, i) => {
        const sks = d.kelas.filter(({ kelas: k }) => k.semester.tahunAkademik.tahunMulai === ts).reduce((n, { kelas: k }) => n + k.mataKuliah.sks / k._count.pengampu, 0);
        return [i + 1, namaDosen(d), "V", Math.round(sks * 100) / 100, ...kosong(7)];
      }),
      catatan: `sks mengajar di ${namaTahunAkademik(ts)}, dibagi rata bila satu kelas diampu beberapa dosen. Cocokkan dengan BKD.`,
      lengkapi: "beban di luar mengajar di prodi ini, dari BKD"
    }),
    tabel(8, "Rekognisi dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["Bidang keahlian", 28, true], ["Rekognisi dan bukti", 56], ["Tahun", 12, true], ["Tingkat", 18, true]],
      baris: rekognisi.flatMap((d) => perDosen(d).map((nama2) => [nama2, null, `${d.judul}
${bukti(d)}`, null, null])).map((b, i) => [i + 1, ...b]),
      catatan: "Memuat semua rekognisi yang terverifikasi. Hapus yang berada di luar TS-2 sampai TS.",
      lengkapi: "bidang keahlian, tahun, dan tingkatnya"
    }),
    tabel(9, "Pengembangan kompetensi dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["Jenis kegiatan", 48], ["Tempat", 24, true], ["Waktu", 18, true], ["Manfaat", 36, true], ["Bukti", 48]],
      baris: pelatihan.flatMap((d) => perDosen(d).map((nama2) => [nama2, d.judul, null, null, null, bukti(d)])).map((b, i) => [i + 1, ...b]),
      catatan: "Memuat semua sertifikat pelatihan yang terverifikasi. Hapus yang berada di luar TS-2 sampai TS.",
      lengkapi: "tempat, waktu, dan manfaatnya"
    }),
    tabel(16, "Kurikulum dan rencana pembelajaran", {
      kolom: [["No.", 6], ["Semester", 10], ["Kode", 14], ["Nama mata kuliah", 40], ["Kompetensi inti", 12, true], ["Jumlah sks", 10], ["sks kuliah", 10, true], ["sks seminar", 10, true], ["sks praktikum", 10, true], ["Dokumen RPS", 48], ["Dokumen asesmen CPL", 32, true], ["Unit penyelenggara", 24, true]],
      baris: mataKuliah.map((m, i) => {
        const r = rpsTerbaru.get(m.id);
        return [i + 1, m.semesterKe, m.kode, m.nama, null, m.sks, null, null, null, r ? linkDokumen(r.id) : null, null, null];
      }),
      lengkapi: "kompetensi inti, pembagian sks, asesmen CPL, dan unit penyelenggara"
    }),
    produktivitas(27, "PENELITIAN", "penelitian"),
    pelibatan(28, "PENELITIAN", "penelitian"),
    tabel(29, "Publikasi ilmiah DTPS", {
      kolom: [["No.", 6], ["Jenis media", 62], ...judulTiga, ["Jumlah", 10]],
      jumlah: true,
      banyak: publikasi2.filter((d) => d.mediaPublikasi && tiga.includes(d.tahunTerbit)).length,
      catatan: "Dari dokumen publikasi yang terverifikasi, menurut jenis media dan tahun akademik terbitnya.",
      baris: hitungTiga(DAFTAR_MEDIA.map((m, i) => [String(i + 1), LABEL_MEDIA[m]]), (i, t) => publikasi2.filter((d) => d.mediaPublikasi === DAFTAR_MEDIA[i] && d.tahunTerbit === t).length)
    }),
    produktivitas(32, "PKM", "PkM"),
    pelibatan(33, "PKM", "PkM")
  ];
}

// src/layanan/excel.ts
import JSZip from "jszip";
var teksXml = (v) => v.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var kolomHuruf = (i) => (i < 26 ? "" : kolomHuruf(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + i % 26);
function sel(v, alamat, gaya2 = 3) {
  if (v === null || v === "") return "";
  if (typeof v === "number") return `<c r="${alamat}" s="${gaya2 === 3 ? 0 : gaya2}"><v>${v}</v></c>`;
  if (v instanceof Date) return `<c r="${alamat}" s="2"><v>${v.getTime() / 864e5 + 25569}</v></c>`;
  return `<c r="${alamat}" s="${gaya2}" t="inlineStr"><is><t xml:space="preserve">${teksXml(v)}</t></is></c>`;
}
var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
var ISI = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
var DOK = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
var PAKET = "http://schemas.openxmlformats.org/package/2006";
var JENIS = "application/vnd.openxmlformats-officedocument.spreadsheetml";
var huruf = (tebal) => `<font>${tebal}<sz val="11"/><name val="Calibri"/></font>`;
var gaya = (n, isi = "") => `<xf numFmtId="${n}" fontId="0" fillId="0" borderId="0" xfId="0"${n ? ' applyNumberFormat="1"' : ""} applyAlignment="1"><alignment vertical="top"${isi}/></xf>`;
function isiLembar({ pembuka = [], kolom, baris, jumlah }) {
  const kepala = pembuka.length ? pembuka.length + 2 : 1;
  const akhir = `${kolomHuruf(kolom.length - 1)}${kepala + baris.length}`;
  const isi = [
    ...pembuka.map((teks2, i) => `<row r="${i + 1}">${sel(teks2, `A${i + 1}`, i ? 5 : 1)}</row>`),
    `<row r="${kepala}">${kolom.map(([judul2, , lengkapi], i) => sel(judul2, `${kolomHuruf(i)}${kepala}`, lengkapi ? 4 : pembuka.length ? 6 : 1)).join("")}</row>`,
    ...baris.map((b, n) => {
      const r = kepala + n + 1;
      return `<row r="${r}">${b.map((v, i) => sel(v, `${kolomHuruf(i)}${r}`, jumlah && n === baris.length - 1 ? 1 : 3)).join("")}</row>`;
    })
  ].join("");
  return `${XML}<worksheet xmlns="${ISI}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${kepala}" topLeftCell="A${kepala + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${kolom.map(([, lebar], i) => `<col min="${i + 1}" max="${i + 1}" width="${lebar}" customWidth="1"/>`).join("")}</cols><sheetData>${isi}</sheetData>${pembuka.length ? "" : `<autoFilter ref="A1:${akhir}"/>`}</worksheet>`;
}
var isian2 = (warna) => `<fill><patternFill patternType="solid"><fgColor rgb="${warna}"/><bgColor indexed="64"/></patternFill></fill>`;
var kepalaBerwarna = (fill) => `<xf numFmtId="0" fontId="1" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
async function buatBukuExcel(lembar) {
  const zip = new JSZip();
  const tiap = (f) => lembar.map((l, i) => f(l, i + 1)).join("");
  zip.file("[Content_Types].xml", `${XML}<Types xmlns="${PAKET}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${JENIS}.sheet.main+xml"/>${tiap((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${JENIS}.worksheet+xml"/>`)}<Override PartName="/xl/styles.xml" ContentType="${JENIS}.styles+xml"/></Types>`);
  zip.file("_rels/.rels", `${XML}<Relationships xmlns="${PAKET}/relationships"><Relationship Id="rId1" Type="${DOK}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PAKET}/relationships">${tiap((_, n) => `<Relationship Id="rId${n}" Type="${DOK}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${lembar.length + 1}" Type="${DOK}/styles" Target="styles.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `${XML}<workbook xmlns="${ISI}" xmlns:r="${DOK}"><sheets>${tiap((l, n) => `<sheet name="${teksXml(l.nama)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`);
  zip.file("xl/styles.xml", `${XML}<styleSheet xmlns="${ISI}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2">${huruf("")}${huruf("<b/>")}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${isian2("FFFFF2CC")}${isian2("FFDCE8F4")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${gaya(0)}<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>${gaya(164)}${gaya(0, ' wrapText="1"')}${kepalaBerwarna(2)}${gaya(0)}${kepalaBerwarna(3)}</cellXfs></styleSheet>`);
  lembar.forEach((l, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, isiLembar(l)));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
var buatExcel = (nama2, kolom, baris) => buatBukuExcel([{ nama: nama2, kolom, baris }]);

// src/layanan/ekspor.ts
var catatEkspor = (p, aksi, nama2) => catat(db, { pelakuId: p.id, aksi, objek: "akreditasi", objekId: "ekspor", rincian: { nama: nama2 } });
async function bacaBerkas(p) {
  const daftar2 = await db.dokumen.findMany({
    where: { AND: [dokumenTerlihat(p), { versi: { some: { status: "TERVERIFIKASI" } } }, { OR: [{ kriteria: { some: {} } }, buktiUntuk({})] }] },
    include: {
      jenis: { include: { elemen: { include: { elemen: true } } } },
      elemen: { include: { elemen: true } },
      kriteria: { orderBy: { kriteriaNomor: "asc" } },
      pemilik: { select: { name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } },
      semester: { include: { tahunAkademik: true } },
      kelas: { select: { kelas: { select: { semester: { include: { tahunAkademik: true } } } } } },
      versi: { where: { status: "TERVERIFIKASI" }, orderBy: { nomor: "desc" }, take: 1 }
    },
    orderBy: [{ jenis: { urutan: "asc" } }, { judul: "asc" }, { id: "asc" }]
  });
  return daftar2.map((d) => {
    const elemen = [...new Map([...d.jenis.elemen, ...d.elemen].map((e) => [e.elemenNomor, e.elemen])).values()].sort((a, b) => a.nomor - b.nomor);
    const milik = d.kriteria.map((k) => k.kriteriaNomor);
    return {
      id: d.id,
      judul: d.judul,
      jenis: d.jenis.nama,
      tautan: d.tautan,
      rahasia: d.akses === "RAHASIA",
      pemilik: namaLengkap(d.pemilik.name, d.pemilik.dosen),
      semester: [...new Set([d.semester, ...d.kelas.map((k) => k.kelas.semester)].flatMap((s) => s ? [namaSemester(s)] : []))].join(", "),
      elemen,
      kriteria: [.../* @__PURE__ */ new Set([...milik, ...elemen.map((e) => e.kriteriaNomor)])],
      // yang pertama menjadi foldernya
      versi: d.versi[0]
    };
  });
}
function hitungFile(isi) {
  const ukuran = (b) => b.reduce((n, x) => n + x.versi.ukuran, 0);
  const [rahasia, biasa] = [isi.filter((b) => b.rahasia), isi.filter((b) => !b.rahasia)];
  return { jumlah: biasa.length, ukuran: ukuran(biasa), rahasia: rahasia.length, ukuranRahasia: ukuran(rahasia) };
}
var sedangDibuat = false;
async function isiEkspor(p, pilihan) {
  const ts = pilihan ?? (await bacaPengaturan()).ts;
  const [tabel2, berkas, kriteria, publikasiTanpaMedia] = await Promise.all([
    susunDkps(p, ts),
    bacaBerkas(p),
    db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" } }),
    db.dokumen.findMany({
      where: { AND: [dokumenTerlihat(p), { jenis: { publikasi: true }, mediaPublikasi: null, versi: { some: { status: "TERVERIFIKASI" } } }] },
      select: { id: true, judul: true },
      orderBy: { judul: "asc" }
    })
  ]);
  return {
    ts,
    tabel: tabel2.map(({ lembar: _l, ...t }) => t),
    publikasiTanpaMedia,
    zip: { semua: hitungFile(berkas), kriteria: kriteria.map((k) => ({ ...k, ...hitungFile(berkas.filter((b) => b.kriteria.includes(k.nomor))) })), sedangDibuat }
  };
}
async function eksporDkps(p, pilihan) {
  const ts = pilihan ?? (await bacaPengaturan()).ts;
  const isi = await buatBukuExcel((await susunDkps(p, ts)).map((t) => t.lembar));
  const nama2 = `Rekap DKPS TS ${ts}-${ts + 1}`;
  await catatEkspor(p, "ekspor.dkps", nama2);
  return { isi, nama: `${nama2}.xlsx` };
}
var namaAman = (nama2) => nama2.normalize("NFC").replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 110).replace(/[. ]+$/, "") || "Dokumen";
var BATAS_DIAM = 10 * 6e4;
async function alirkanBukti(p, pilihan, res) {
  if (sedangDibuat) throw new GalatAplikasi(409, "SEDANG_DIBUAT", "ZIP lain masih di-download. Tunggu sampai selesai, lalu coba lagi.");
  sedangDibuat = true;
  let terbuka;
  try {
    const [semua, peta] = await Promise.all([bacaBerkas(p), petaBukti(p)]);
    const kriteria = peta.kriteria.filter((k) => !pilihan.kriteria || k.nomor === pilihan.kriteria);
    const berkas = semua.filter((b) => !pilihan.kriteria || b.kriteria.includes(pilihan.kriteria));
    if (!berkas.length) throw new GalatAplikasi(409, "BELUM_ADA_BUKTI", "Belum ada dokumen terverifikasi untuk di-download.");
    const zip = new ZipFile();
    const terpakai = /* @__PURE__ */ new Set();
    const baris = [];
    const file = [];
    let rahasia = 0;
    for (const b of berkas) {
      const k = peta.kriteria.find((x) => x.nomor === (pilihan.kriteria ?? b.kriteria[0]));
      const jalur = jalurTetap(b.versi.lokasi);
      let letak = "Tidak disertakan karena rahasia";
      if (!b.rahasia || pilihan.rahasia) {
        const ukuran2 = await stat2(jalur).then((s) => s.size, () => null);
        letak = "File tidak ditemukan di server";
        if (ukuran2 !== null) {
          const badan = `${k.nomor} ${namaAman(k.nama)}/${namaAman(b.judul)}`;
          const nama2 = (n2) => `${badan}${n2 > 1 ? ` (${n2})` : ""}.${akhiranFile(b.versi.namaAsli)}`;
          let n = 1;
          while (terpakai.has(nama2(n).toLowerCase())) n++;
          letak = nama2(n);
          terpakai.add(letak.toLowerCase());
          file.push({ nama: letak, jalur, ukuran: ukuran2, waktu: b.versi.diperiksaPada ?? b.versi.createdAt });
          if (b.rahasia) rahasia++;
        }
      }
      baris.push([
        b.kriteria.join(", "),
        b.elemen.map((e) => `${e.nomor}. ${e.nama}`).join("\n"),
        b.judul,
        b.jenis,
        b.semester,
        b.pemilik,
        letak,
        linkDokumen(b.id),
        b.tautan
      ]);
    }
    const daftar2 = await buatBukuExcel([
      {
        nama: "Daftar bukti",
        baris,
        kolom: [["Kriteria", 9], ["Elemen", 48], ["Judul", 48], ["Jenis", 26], ["Semester", 20], ["Pemilik", 32], ["Letak di ZIP", 52], ["Link portal", 48], ["Link lain", 40]]
      },
      {
        nama: "Status elemen",
        kolom: [["Kriteria", 9], ["No.", 6], ["Elemen", 56], ["Status", 16], ["Bukti terverifikasi", 12], ["Catatan", 56]],
        baris: kriteria.flatMap((k) => k.elemen.map((e) => [k.nomor, e.nomor, e.nama, LABEL_STATUS_ELEMEN[e.status], e.terverifikasi, e.catatan]))
      }
    ]);
    zip.addBuffer(daftar2, "Daftar bukti.xlsx", { compress: false });
    for (const f of file)
      zip.addReadStreamLazy(f.nama, { compress: false, size: f.ukuran, mtime: f.waktu }, (siap) => {
        terbuka = createReadStream(f.jalur);
        siap(null, terbuka);
      });
    zip.on("error", (galat) => zip.outputStream.destroy(galat));
    const ukuran = await new Promise((ok, gagal) => {
      zip.once("error", gagal);
      zip.end({ comment: "", forceZip64Format: false }, ok);
    });
    await catatEkspor(p, "ekspor.bukti", `${pilihan.kriteria ? `kriteria ${pilihan.kriteria}` : "semua kriteria"}, ${file.length} file${rahasia ? `, termasuk ${rahasia} rahasia` : ""}`);
    res.attachment(`Bukti akreditasi${pilihan.kriteria ? ` kriteria ${pilihan.kriteria}` : ""} ${hariIni()}.zip`).type("application/zip");
    if (ukuran > 0) res.setHeader("Content-Length", ukuran);
    res.setTimeout(BATAS_DIAM, () => res.destroy());
    await pipeline2(zip.outputStream, res);
  } catch (galat) {
    if (!res.headersSent && !res.destroyed) throw galat;
    if (galat.code !== "ERR_STREAM_PREMATURE_CLOSE") console.error("ZIP bukti gagal:", galat);
  } finally {
    terbuka?.destroy();
    res.socket?.setTimeout(0);
    sedangDibuat = false;
  }
}

// src/layanan/kuesioner.ts
import { randomUUID as randomUUID2 } from "node:crypto";
var keTanggal3 = (s) => /* @__PURE__ */ new Date(`${s}T00:00:00Z`);
var hari2 = (d) => d.toISOString().slice(0, 10);
var relasi4 = {
  semester: { include: { tahunAkademik: true } },
  pengisian: { select: { mahasiswaId: true, kunci: true } }
};
var relasiKelas2 = {
  mataKuliah: { select: { nama: true } },
  pengampu: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  peserta: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } }
};
var kelasSemester = (tx, semesterId2) => tx.kelas.findMany({ where: { semesterId: semesterId2 }, include: relasiKelas2, orderBy: [{ mataKuliah: { semesterKe: "asc" } }, { mataKuliah: { nama: "asc" } }, { nama: "asc" }] });
function formulirUntuk(mahasiswaId, kelas) {
  const ikut = kelas.filter((k) => k.peserta.some((p) => p.mahasiswaId === mahasiswaId));
  if (!ikut.length) return [];
  return [
    ...ikut.flatMap((k) => k.pengampu.map((p) => ({ kunci: `DOSEN:${k.id}:${p.dosenId}`, bagian: "DOSEN", kelas: labelKelas(k), dosen: namaLengkap(p.dosen.user.name, p.dosen) })).sort((a, b) => a.dosen.localeCompare(b.dosen))),
    { kunci: "LAYANAN", bagian: "LAYANAN", kelas: null, dosen: null },
    { kunci: "FASILITAS", bagian: "FASILITAS", kelas: null, dosen: null }
  ];
}
var status = (p) => p.hasilPada ? "TERBIT" : masihTerbuka(p) ? "TERBUKA" : "DITUTUP";
var pertanyaanDari = (p) => p.pertanyaan;
var semesterDari = (p) => semesterRingkas(p.semester, p.semester.tahunAkademik.tahunMulai);
async function kunciPeriode(tx, id5, cara) {
  await (cara === "UPDATE" ? tx.$queryRaw`SELECT id FROM PeriodeKuesioner WHERE id = ${id5} FOR UPDATE` : tx.$queryRaw`SELECT id FROM PeriodeKuesioner WHERE id = ${id5} LOCK IN SHARE MODE`);
  const p = await tx.periodeKuesioner.findUnique({ where: { id: id5 }, include: relasi4 });
  if (!p) throw tidakDitemukan("Kuesioner");
  return p;
}
var catatPeriode = (tx, pelakuId, aksi, p) => catat(tx, { pelakuId, aksi: `kuesioner.${aksi}`, objek: "kuesioner", objekId: p.id, rincian: { nama: namaSemester(p.semester) } });
async function pesertaKelas(kelasId) {
  const kelas = await db.kelas.findUnique({ where: { id: kelasId }, include: { peserta: true } });
  if (!kelas) throw tidakDitemukan("Kelas");
  const ikut = new Set(kelas.peserta.map((p) => p.mahasiswaId));
  const daftar2 = await db.mahasiswa.findMany({
    where: { OR: [{ status: "AKTIF", user: { aktif: true } }, { id: { in: [...ikut] } }] },
    include: { user: { select: { name: true } } },
    orderBy: [{ angkatan: "desc" }, { nim: "asc" }]
  });
  return daftar2.map((m) => ({ mahasiswaId: m.id, nama: m.user.name, nim: m.nim, angkatan: m.angkatan, ikut: ikut.has(m.id) }));
}
async function aturPeserta(pelakuId, kelasId, baru) {
  const periodeId = (await db.kelas.findUnique({ where: { id: kelasId }, select: { semester: { select: { kuesioner: { select: { id: true } } } } } }))?.semester.kuesioner?.id;
  await db.$transaction(async (tx) => {
    const p = periodeId ? await kunciPeriode(tx, periodeId, "UPDATE") : null;
    const kelas = await tx.kelas.findUnique({ where: { id: kelasId }, include: { mataKuliah: true, peserta: true } });
    if (!kelas) throw tidakDitemukan("Kelas");
    const lama = kelas.peserta.map((p2) => p2.mahasiswaId);
    const tambah = baru.filter((m) => !lama.includes(m));
    const lepas2 = lama.filter((m) => !baru.includes(m));
    if (!tambah.length && !lepas2.length) return;
    if (p?.hasilPada) throw new GalatAplikasi(409, "SUDAH_TERBIT", "Hasil kuesioner semester ini sudah terbit, jadi pesertanya tidak bisa diubah.");
    if (p?.pengisian.some((x) => lepas2.includes(x.mahasiswaId) && x.kunci.startsWith(`DOSEN:${kelasId}:`)))
      throw new GalatAplikasi(409, "SUDAH_MENGISI", "Ada peserta yang sudah mengisi kuesioner kelas ini, jadi tidak bisa dikeluarkan.");
    if (await tx.mahasiswa.count({ where: { id: { in: tambah } } }) !== tambah.length)
      throw new GalatAplikasi(422, "MAHASISWA_TIDAK_ADA", "Ada mahasiswa pilihan yang tidak terdaftar. Muat ulang halaman ini.");
    await tx.pesertaKelas.deleteMany({ where: { kelasId, mahasiswaId: { in: lepas2 } } });
    await tx.pesertaKelas.createMany({ data: tambah.map((mahasiswaId) => ({ kelasId, mahasiswaId })) });
    await catat(tx, { pelakuId, aksi: "kelas.peserta_diubah", objek: "kelas", objekId: kelasId, rincian: { nama: labelKelas(kelas) } });
  });
  return pesertaKelas(kelasId);
}
async function tandaiNilai(pelakuId, kelasId, diumumkan) {
  await db.$transaction(async (tx) => {
    const kelas = await tx.kelas.findUnique({ where: { id: kelasId }, include: { mataKuliah: true } });
    if (!kelas) throw tidakDitemukan("Kelas");
    if (!!kelas.nilaiDiumumkanPada === diumumkan) return;
    await tx.kelas.update({ where: { id: kelasId }, data: { nilaiDiumumkanPada: diumumkan ? /* @__PURE__ */ new Date() : null } });
    await catat(tx, { pelakuId, aksi: diumumkan ? "kelas.nilai_ditandai" : "kelas.nilai_batal_ditandai", objek: "kelas", objekId: kelasId, rincian: { nama: labelKelas(kelas) } });
  });
}
var daftarPertanyaan = (tx = db) => tx.pertanyaanKuesioner.findMany({ select: { bagian: true, aspek: true, teks: true }, orderBy: { urutan: "asc" } });
async function simpanPertanyaan(pelakuId, baru) {
  await db.$transaction(async (tx) => {
    await tx.pertanyaanKuesioner.deleteMany();
    await tx.pertanyaanKuesioner.createMany({ data: baru.map((p, urutan) => ({ ...p, urutan })) });
    await catat(tx, { pelakuId, aksi: "kuesioner.pertanyaan_diubah", objek: "kuesioner", objekId: "pertanyaan" });
  });
  return daftarPertanyaan();
}
function progres(p, kelas) {
  const orang3 = new Map(kelas.flatMap((k) => k.peserta).map((x) => [x.mahasiswaId, x.mahasiswa]));
  return [...orang3.values()].sort((a, b) => a.nim.localeCompare(b.nim)).map((m) => {
    const wajib = formulirUntuk(m.id, kelas).map((f) => f.kunci);
    const sudah = new Set(p.pengisian.filter((x) => x.mahasiswaId === m.id).map((x) => x.kunci));
    return { nama: m.user.name, nim: m.nim, terisi: wajib.filter((k) => sudah.has(k)).length, total: wajib.length };
  });
}
var ringkas5 = (p, orang3) => ({
  id: p.id,
  semester: semesterDari(p),
  tutup: hari2(p.tutup),
  status: status(p),
  terisi: orang3.reduce((n, m) => n + m.terisi, 0),
  total: orang3.reduce((n, m) => n + m.total, 0)
});
async function daftarKuesioner() {
  const [periode, semester] = await Promise.all([
    db.periodeKuesioner.findMany({ include: relasi4, orderBy: { semester: { tanggalMulai: "desc" } } }),
    db.semester.findMany({ where: { kuesioner: null }, include: { tahunAkademik: true, kelas: { include: relasiKelas2, orderBy: { mataKuliah: { nama: "asc" } } } }, orderBy: { tanggalMulai: "desc" } })
  ]);
  return {
    periode: await Promise.all(periode.map(async (p) => ringkas5(p, progres(p, await kelasSemester(db, p.semesterId))))),
    persiapan: semester.map((s) => ({
      semester: semesterRingkas(s, s.tahunAkademik.tahunMulai),
      kelas: s.kelas.map((k) => ({ id: k.id, nama: labelKelas(k), pengampu: k.pengampu.length, peserta: k.peserta.length }))
    }))
  };
}
async function periksaSyarat(tx, p) {
  const kelas = await tx.kelas.findMany({
    where: { semesterId: p.semesterId, OR: [{ peserta: { some: {} }, pengampu: { some: {} } }, { jawaban: { some: { periodeId: p.id } } }] },
    include: { mataKuliah: { select: { nama: true } }, dokumen: { where: dokumenNilai, select: { dokumenId: true } } },
    orderBy: [{ mataKuliah: { nama: "asc" } }, { nama: "asc" }]
  });
  return {
    ditutup: !masihTerbuka(p),
    semesterBerakhir: hariIni() > hari2(p.semester.tanggalSelesai),
    kelas: kelas.map((k) => ({ id: k.id, nama: labelKelas(k), nilai: k.dokumen.length ? "TERVERIFIKASI" : k.nilaiDiumumkanPada ? "DIUMUMKAN" : null }))
  };
}
var syaratTerpenuhi = (s, p) => s.ditutup && s.semesterBerakhir && s.kelas.every((k) => k.nilai) && p.pengisian.length > 0;
async function rinciPeriode(id5) {
  const p = await db.periodeKuesioner.findUnique({ where: { id: id5 }, include: relasi4 });
  if (!p) throw tidakDitemukan("Kuesioner");
  const [kelas, syarat] = await Promise.all([kelasSemester(db, p.semesterId), periksaSyarat(db, p)]);
  const mahasiswa = progres(p, kelas);
  return { ...ringkas5(p, mahasiswa), mahasiswa, syarat, bolehTerbit: !p.hasilPada && syaratTerpenuhi(syarat, p), hasil: p.hasilPada && await hasilLengkap(id5) };
}
var pastikanTutup = (tutup) => {
  if (tutup < hariIni()) throw new GalatAplikasi(422, "TANGGAL_LEWAT", "Tanggal tutup sudah lewat.", { tutup: "Pilih hari ini atau setelahnya" });
  return keTanggal3(tutup);
};
async function bukaKuesioner(pelakuId, { semesterId: semesterId2, tutup }) {
  return db.$transaction(async (tx) => {
    const semester = await tx.semester.findUnique({ where: { id: semesterId2 }, include: { tahunAkademik: true, kuesioner: true } });
    if (!semester) throw tidakDitemukan("Semester");
    if (semester.kuesioner) throw new GalatAplikasi(409, "SUDAH_ADA", "Kuesioner semester ini sudah pernah dibuka. Muat ulang halaman ini.");
    if (!await tx.kelas.count({ where: { semesterId: semesterId2, peserta: { some: {} }, pengampu: { some: {} } } }))
      throw new GalatAplikasi(409, "BELUM_ADA_PESERTA", "Belum ada kelas yang pesertanya diisi, jadi belum ada yang bisa mengisi kuesioner.");
    const pertanyaan2 = await daftarPertanyaan(tx);
    const salinan = DAFTAR_BAGIAN.flatMap((b) => pertanyaan2.filter((x) => x.bagian === b)).map((x, i) => ({ kode: `p${i + 1}`, ...x }));
    const p = await tx.periodeKuesioner.create({ data: { semesterId: semesterId2, tutup: pastikanTutup(tutup), pertanyaan: salinan } });
    await catatPeriode(tx, pelakuId, "dibuka", { id: p.id, semester });
    return { id: p.id };
  });
}
async function ubahTutup(pelakuId, id5, tutup) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id5, "UPDATE");
    if (p.hasilPada) throw new GalatAplikasi(409, "SUDAH_TERBIT", "Hasilnya sudah terbit, jadi kuesioner tidak bisa dibuka lagi.");
    await tx.periodeKuesioner.update({ where: { id: id5 }, data: { tutup: pastikanTutup(tutup), ditutupPada: null } });
    await catatPeriode(tx, pelakuId, "tanggal_diubah", p);
  });
  return rinciPeriode(id5);
}
async function tutupSekarang(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id5, "UPDATE");
    if (!masihTerbuka(p)) return;
    await tx.periodeKuesioner.update({ where: { id: id5 }, data: { ditutupPada: /* @__PURE__ */ new Date() } });
    await catatPeriode(tx, pelakuId, "ditutup", p);
  });
  return rinciPeriode(id5);
}
async function batalkanKuesioner(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id5, "UPDATE");
    if (p.pengisian.length) throw new GalatAplikasi(409, "SUDAH_DIISI", "Sudah ada yang mengisi, jadi kuesioner ini tidak bisa dibatalkan. Tutup saja lebih awal.");
    await tx.periodeKuesioner.delete({ where: { id: id5 } });
    await catatPeriode(tx, pelakuId, "dibatalkan", p);
  });
}
async function terbitkanHasil(pelakuId, id5) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id5, "UPDATE");
    if (p.hasilPada) return;
    if (!syaratTerpenuhi(await periksaSyarat(tx, p), p))
      throw new GalatAplikasi(409, "SYARAT_BELUM_TERPENUHI", "Hasil belum bisa dibuka. Kuesioner harus sudah ditutup, semester berakhir, dan nilai semua kelas keluar.");
    await tx.periodeKuesioner.update({ where: { id: id5 }, data: { hasilPada: /* @__PURE__ */ new Date() } });
    await catatPeriode(tx, pelakuId, "diterbitkan", p);
  });
  return rinciPeriode(id5);
}
async function simpanRencana(pelakuId, id5, aspek, isi) {
  await db.$transaction(async (tx) => {
    const p = await kunciPeriode(tx, id5, "UPDATE");
    if (!p.hasilPada) throw new GalatAplikasi(409, "BELUM_TERBIT", "Rencana tindak lanjut ditulis setelah hasilnya terbit.");
    await tx.tindakLanjutKepuasan.upsert({ where: { periodeId_aspek: { periodeId: id5, aspek } }, create: { periodeId: id5, aspek, ...isi }, update: isi });
    await catatPeriode(tx, pelakuId, "tindak_lanjut", p);
  });
  return rinciPeriode(id5);
}
var mahasiswaDari = async (tx, p) => {
  const m = await tx.mahasiswa.findUnique({ where: { userId: p.id }, select: { id: true } });
  if (!m) throw tidakDitemukan("Data mahasiswa");
  return m.id;
};
async function kuesionerSaya(p) {
  const mahasiswaId = await mahasiswaDari(db, p);
  const terbuka = (await db.periodeKuesioner.findMany({ where: { hasilPada: null, ditutupPada: null }, include: relasi4, orderBy: { tutup: "asc" } })).filter(masihTerbuka);
  const daftar2 = await Promise.all(terbuka.map(async (x) => {
    const sudah = new Set(x.pengisian.filter((i) => i.mahasiswaId === mahasiswaId).map((i) => i.kunci));
    const formulir2 = formulirUntuk(mahasiswaId, await kelasSemester(db, x.semesterId)).map((f) => ({ ...f, sudah: sudah.has(f.kunci) }));
    return { id: x.id, semester: semesterDari(x), tutup: hari2(x.tutup), formulir: formulir2, pertanyaan: pertanyaanDari(x) };
  }));
  return daftar2.filter((x) => x.formulir.length);
}
async function kirimJawaban(p, periodeId, { kunci: kunci6, nilai, komentar }) {
  await db.$transaction(async (tx) => {
    const periode = await kunciPeriode(tx, periodeId, "SHARE");
    const mahasiswaId = await mahasiswaDari(tx, p);
    if (!masihTerbuka(periode)) throw new GalatAplikasi(409, "SUDAH_DITUTUP", "Kuesioner ini sudah ditutup.");
    const formulir2 = formulirUntuk(mahasiswaId, await kelasSemester(tx, periode.semesterId)).find((f) => f.kunci === kunci6);
    if (!formulir2) throw tidakDitemukan("Formulir kuesioner");
    if (periode.pengisian.some((x) => x.mahasiswaId === mahasiswaId && x.kunci === kunci6)) throw sudahDiisi();
    const kode = pertanyaanDari(periode).filter((x) => x.bagian === formulir2.bagian).map((x) => x.kode);
    const kosong2 = kode.filter((k) => !nilai[k]);
    if (kosong2.length) throw new GalatAplikasi(422, "BELUM_LENGKAP", `Masih ada ${kosong2.length} pertanyaan yang belum dijawab.`, Object.fromEntries(kosong2.map((k) => [k, "Pilih salah satu"])));
    const [, kelasId = null, dosenId = null] = kunci6.split(":");
    await tx.pengisianKuesioner.create({ data: { periodeId, mahasiswaId, kunci: kunci6 } }).catch((e) => {
      throw e.code === "P2002" ? sudahDiisi() : e;
    });
    await tx.jawabanKuesioner.create({
      data: {
        id: randomUUID2(),
        periodeId,
        bagian: formulir2.bagian,
        kelasId,
        dosenId,
        nilai: Object.fromEntries(kode.map((k) => [k, nilai[k]])),
        // Gaya tulisan mudah dikenali, jadi komentar tidak diterima untuk dosen
        komentar: formulir2.bagian === "DOSEN" ? null : komentar
      }
    });
  });
}
var sudahDiisi = () => new GalatAplikasi(409, "SUDAH_DIISI", "Formulir ini sudah Anda isi. Jawaban yang sudah dikirim tidak bisa diubah.");

// src/layanan/nomor-surat.ts
import { randomUUID as randomUUID3 } from "node:crypto";
function tanggalWib(d = /* @__PURE__ */ new Date()) {
  const w = new Date(d.getTime() + 7 * 60 * 60 * 1e3);
  return { tahun: w.getUTCFullYear(), bulan: w.getUTCMonth() + 1, iso: w.toISOString().slice(0, 10) };
}
async function kunciAturan(tx) {
  const [a] = await tx.$queryRaw`
    SELECT format, kodeProdi, ulang, perJenis, digit, diaturPada FROM PengaturanNomor WHERE id = 1 FOR UPDATE`;
  return { ...a, perJenis: Boolean(a.perJenis) };
}
var kunciUrutan = (a, kodeJenis, t) => (a.ulang === "TIDAK" ? "semua" : a.ulang === "TAHUN" ? String(t.tahun) : t.iso.slice(0, 7)) + (a.perJenis ? `|${kodeJenis}` : "");
async function tertinggi(tx, a, kodeJenis, t) {
  const [awal, akhir] = a.ulang === "TIDAK" ? ["1000-01-01", "9999-12-31"] : a.ulang === "TAHUN" ? [`${t.tahun}-01-01`, `${t.tahun}-12-31`] : [`${t.iso.slice(0, 7)}-01`, new Date(Date.UTC(t.tahun, t.bulan, 0)).toISOString().slice(0, 10)];
  const [baris] = await tx.$queryRaw`
    SELECT MAX(urut) AS maks FROM NomorSurat
    WHERE tanggal BETWEEN ${awal} AND ${akhir} AND (${a.perJenis ? 0 : 1} = 1 OR kodeJenis = ${kodeJenis}) LOCK IN SHARE MODE`;
  return Number(baris?.maks ?? 0);
}
async function terakhir(tx, a, kodeJenis, t) {
  const [baris] = await tx.$queryRaw`
    SELECT terakhir FROM UrutanNomor WHERE kunci = ${kunciUrutan(a, kodeJenis, t)} FOR UPDATE`;
  return Math.max(Number(baris?.terakhir ?? 0), await tertinggi(tx, a, kodeJenis, t));
}
var simpanTerakhir = (tx, kunci6, terakhir2) => tx.$executeRaw`
  INSERT INTO UrutanNomor (kunci, terakhir) VALUES (${kunci6}, ${terakhir2}) ON DUPLICATE KEY UPDATE terakhir = VALUES(terakhir)`;
async function ambilNomor(tx, isi, waktu2 = /* @__PURE__ */ new Date()) {
  const a = await kunciAturan(tx);
  if (!a.diaturPada)
    throw new GalatAplikasi(409, "NOMOR_BELUM_DIATUR", "Format nomor surat belum diatur. Simpan dulu di Pengaturan, bagian Nomor surat.");
  const t = tanggalWib(waktu2);
  const urutan = kunciUrutan(a, isi.kodeJenis, t);
  const urut = await terakhir(tx, a, isi.kodeJenis, t) + 1;
  const nomor = susunNomor(a, { urut, jenis: isi.kodeJenis, ...t });
  const [kembar] = await tx.$queryRaw`SELECT id FROM NomorSurat WHERE nomor = ${nomor} LOCK IN SHARE MODE`;
  if (kembar)
    throw new GalatAplikasi(409, "NOMOR_SUDAH_ADA", `Nomor ${nomor} sudah pernah dipakai. Periksa nomor terakhir di Pengaturan, bagian Nomor surat.`);
  await simpanTerakhir(tx, urutan, urut);
  const { id: id5 } = await tx.nomorSurat.create({
    data: {
      urutan,
      urut,
      nomor,
      kodeJenis: isi.kodeJenis,
      tanggal: new Date(t.iso),
      perihal: isi.perihal.slice(0, 300),
      tujuan: isi.tujuan?.slice(0, 250) || null,
      suratId: isi.suratId
    }
  });
  return { id: id5, nomor, tanggal: t.iso };
}
async function bacaPengaturanNomor() {
  return db.$transaction(async (tx) => {
    const { diaturPada, ...a } = await kunciAturan(tx);
    const jenis = await tx.jenisSurat.findMany({ where: { jalur: "PRODI", aktif: true }, orderBy: { nama: "asc" } });
    const t = tanggalWib();
    const baris = async (jenisId, nama2, kode) => {
      const n = await terakhir(tx, { ...a, diaturPada }, kode, t);
      return { jenisId, nama: nama2, terakhir: n, berikutnya: susunNomor(a, { urut: n + 1, jenis: kode, ...t }) };
    };
    const urutan = [];
    if (a.perJenis) for (const j of jenis) urutan.push(await baris(j.id, j.nama, j.kode));
    else urutan.push(await baris(null, "Semua surat", jenis[0]?.kode ?? "ST"));
    return { ...a, sudahDiatur: diaturPada !== null, urutan };
  });
}
async function aturFormatNomor(pelakuId, data) {
  await db.$transaction(async (tx) => {
    const lama = await kunciAturan(tx);
    const kolom = Object.keys(data).filter((k) => lama[k] !== data[k]);
    if (!kolom.length && lama.diaturPada) return;
    await tx.pengaturanNomor.update({ where: { id: 1 }, data: { ...data, diaturPada: /* @__PURE__ */ new Date() } });
    await catat(tx, { pelakuId, aksi: "nomor_surat.diatur", objek: "nomor_surat", objekId: "format", rincian: { kolom } });
  });
  return bacaPengaturanNomor();
}
async function aturNomorTerakhir(pelakuId, isi) {
  await db.$transaction(async (tx) => {
    const a = await kunciAturan(tx);
    if (a.perJenis !== (isi.jenisId !== null))
      throw new GalatAplikasi(409, "PENGATURAN_BERUBAH", "Pengaturan nomor baru saja berubah. Muat ulang halaman ini.");
    const jenis = isi.jenisId ? await tx.jenisSurat.findUnique({ where: { id: isi.jenisId } }) : null;
    if (isi.jenisId && !jenis) throw tidakDitemukan("Jenis surat");
    const t = tanggalWib();
    const kunci6 = kunciUrutan(a, jenis?.kode ?? "", t);
    const maks = await tertinggi(tx, a, jenis?.kode ?? "", t);
    if (isi.terakhir < maks) {
      const pesan = `Nomor ${maks} sudah dipakai, jadi tidak bisa kurang dari itu`;
      throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { terakhir: pesan });
    }
    await simpanTerakhir(tx, kunci6, isi.terakhir);
    await catat(tx, { pelakuId, aksi: "nomor_surat.disambung", objek: "nomor_surat", objekId: kunci6, rincian: { nama: jenis?.nama ?? "semua surat" } });
  });
  return bacaPengaturanNomor();
}
var PER_HALAMAN4 = 50;
var catatBuku = (tx, pelakuId, aksi, id5, nama2, kolom) => catat(tx, { pelakuId, aksi: `buku_nomor.${aksi}`, objek: "buku_nomor", objekId: id5, rincian: { nama: nama2, ...kolom && { kolom } } });
var nomorRingkas = (n) => ({
  id: n.id,
  nomor: n.nomor,
  urut: n.urut,
  kode: n.kodeJenis,
  tanggal: n.tanggal.toISOString().slice(0, 10),
  perihal: n.perihal,
  tujuan: n.tujuan,
  suratId: n.suratId,
  batal: n.batalPada && { waktu: n.batalPada.toISOString(), alasan: n.alasanBatal }
});
var saringNomor = (s) => ({
  AND: kataCari(s.cari).map((k) => ({ OR: [{ nomor: { contains: k } }, { perihal: { contains: k } }, { tujuan: { contains: k } }] })),
  ...s.tahun && { tanggal: { gte: new Date(Date.UTC(s.tahun, 0, 1)), lte: new Date(Date.UTC(s.tahun, 11, 31)) } },
  ...s.kode && { kodeJenis: s.kode },
  ...s.status && { batalPada: s.status === "BATAL" ? { not: null } : null }
});
var TERBARU = [{ tanggal: "desc" }, { urut: "desc" }, { id: "asc" }];
async function bukuNomor(s) {
  const where = saringNomor(s);
  const [jumlah, baris, tahun, kode] = await Promise.all([
    db.nomorSurat.count({ where }),
    db.nomorSurat.findMany({ where, orderBy: TERBARU, take: PER_HALAMAN4, skip: (s.halaman - 1) * PER_HALAMAN4 }),
    db.$queryRaw`SELECT DISTINCT YEAR(tanggal) AS tahun FROM NomorSurat ORDER BY tahun DESC`,
    db.nomorSurat.findMany({ distinct: ["kodeJenis"], select: { kodeJenis: true }, orderBy: { kodeJenis: "asc" } })
  ]);
  return {
    baris: baris.map(nomorRingkas),
    jumlah,
    halaman: s.halaman,
    perHalaman: PER_HALAMAN4,
    tahun: tahun.map((t) => Number(t.tahun)),
    kode: kode.map((k) => k.kodeJenis)
  };
}
async function eksporBuku(pelakuId, s) {
  const baris = await db.nomorSurat.findMany({ where: saringNomor(s), orderBy: [{ tanggal: "asc" }, { urut: "asc" }, { id: "asc" }] });
  const isi = await buatExcel("Buku nomor surat", [
    ["No. urut", 9],
    ["Nomor surat", 30],
    ["Tanggal", 14],
    ["Kode", 9],
    ["Perihal", 55],
    ["Tujuan", 40],
    ["Asal catatan", 16],
    ["Status", 11],
    ["Alasan batal", 40]
  ], baris.map((n) => [
    n.urut,
    n.nomor,
    n.tanggal,
    n.kodeJenis,
    n.perihal,
    n.tujuan,
    n.suratId ? "Portal" : "Luar portal",
    n.batalPada ? "Batal" : "Berlaku",
    n.alasanBatal
  ]));
  const nama2 = ["Buku nomor surat", s.tahun, s.kode].filter(Boolean).join(" ");
  await catatBuku(db, pelakuId, "diekspor", "ekspor", nama2);
  return { isi, nama: `${nama2}.xlsx` };
}
var salahIsi = (isian3, pesan) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { [isian3]: pesan });
async function catatNomor(pelakuId, data) {
  const id5 = await db.$transaction(async (tx) => {
    const baru = data.cara === "BERIKUTNYA" ? await ambilNomor(tx, { suratId: null, kodeJenis: data.kode, perihal: data.perihal, tujuan: data.tujuan }) : await salinNomor(tx, data);
    await catatBuku(tx, pelakuId, "dicatat", baru.id, baru.nomor);
    return baru.id;
  }, { maxWait: 15e3, timeout: 15e3 });
  return nomorRingkas(await db.nomorSurat.findUniqueOrThrow({ where: { id: id5 } }));
}
async function salinNomor(tx, data) {
  const a = await kunciAturan(tx);
  const [kembar] = await tx.$queryRaw`SELECT id FROM NomorSurat WHERE nomor = ${data.nomor} LOCK IN SHARE MODE`;
  if (kembar) throw salahIsi("nomor", "Nomor ini sudah ada di buku");
  const tanggal5 = new Date(data.tanggal);
  const t = { tahun: tanggal5.getUTCFullYear(), bulan: tanggal5.getUTCMonth() + 1, iso: data.tanggal };
  let urutan = kunciUrutan(a, data.kode, t);
  if (urutan === kunciUrutan(a, data.kode, tanggalWib())) {
    const batas = await terakhir(tx, a, data.kode, t);
    if (data.urut > batas)
      throw salahIsi("urut", batas ? `Nomor urut terakhir baru ${batas}. Naikkan dulu di Pengaturan, bagian Nomor surat, supaya nomor berikutnya tidak bentrok` : "Nomor terakhir belum diisi. Isi dulu di Pengaturan, bagian Nomor surat, supaya nomor berikutnya tidak bentrok");
    const [ada] = await tx.$queryRaw`
      SELECT nomor FROM NomorSurat WHERE urutan = ${urutan} AND urut = ${data.urut} LOCK IN SHARE MODE`;
    if (ada) throw salahIsi("urut", `Nomor urut ${data.urut} sudah dipakai ${ada.nomor}`);
  } else {
    urutan = `lama|${randomUUID3()}`;
  }
  return tx.nomorSurat.create({
    data: { urutan, urut: data.urut, nomor: data.nomor, kodeJenis: data.kode, tanggal: tanggal5, perihal: data.perihal, tujuan: data.tujuan }
  });
}
async function kunciNomorManual(tx, id5) {
  await tx.$queryRaw`SELECT id FROM NomorSurat WHERE id = ${id5} FOR UPDATE`;
  const n = await tx.nomorSurat.findUnique({ where: { id: id5 } });
  if (!n) throw tidakDitemukan("Nomor surat");
  if (n.suratId) throw new GalatAplikasi(409, "DARI_PORTAL", "Nomor ini milik surat di portal. Buka suratnya untuk mengubah atau membatalkan.");
  if (n.batalPada) throw new GalatAplikasi(409, "SUDAH_BATAL", "Nomor ini sudah dibatalkan.");
  return n;
}
async function ubahNomor(pelakuId, id5, data) {
  return db.$transaction(async (tx) => {
    const lama = await kunciNomorManual(tx, id5);
    const kolom = ["perihal", "tujuan"].filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return nomorRingkas(lama);
    await catatBuku(tx, pelakuId, "diubah", id5, lama.nomor, kolom);
    return nomorRingkas(await tx.nomorSurat.update({ where: { id: id5 }, data }));
  });
}
async function batalkanNomor(pelakuId, id5, alasan) {
  return db.$transaction(async (tx) => {
    const lama = await kunciNomorManual(tx, id5);
    await catatBuku(tx, pelakuId, "dibatalkan", id5, lama.nomor);
    return nomorRingkas(await tx.nomorSurat.update({ where: { id: id5 }, data: { batalPada: /* @__PURE__ */ new Date(), alasanBatal: alasan } }));
  });
}

// src/layanan/pengguna.ts
import { randomUUID as randomUUID4 } from "node:crypto";

// src/layanan/tautan-sandi.ts
import { randomBytes } from "node:crypto";
var MASA_BERLAKU_MS = 24 * 60 * 60 * 1e3;
var batalkanTautanSandi = (tx, userId) => tx.verification.deleteMany({ where: { value: userId } });
async function buatTautanSandi(userId) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MASA_BERLAKU_MS);
  await batalkanTautanSandi(db, userId);
  const { internalAdapter } = await auth.$context;
  await internalAdapter.createVerificationValue({ identifier: `reset-password:${token}`, value: userId, expiresAt });
  return { tautan: `${konfigurasi.APP_URL}/atur-password#${token}`, berlakuSampai: expiresAt.toISOString() };
}

// src/layanan/pengguna.ts
var relasi5 = {
  peran: { select: { peran: true } },
  dosen: { select: { nip: true, nidn: true, nuptk: true, gelarDepan: true, gelarBelakang: true, telepon: true } },
  mahasiswa: { select: { nim: true, angkatan: true, status: true, telepon: true } },
  // Hanya untuk tahu apakah sandi sudah dibuat; hash-nya tidak pernah diambil
  accounts: { where: { password: { not: null } }, select: { id: true } }
};
var rinci = (u) => {
  const peran = u.peran.map((p) => p.peran);
  return {
    id: u.id,
    nama: u.name,
    email: u.email,
    aktif: u.aktif,
    sudahAktivasi: u.accounts.length > 0,
    peran,
    // Data profil tetap disimpan saat perannya dicabut, tetapi tidak ditampilkan
    dosen: peran.includes("DOSEN") ? u.dosen : null,
    mahasiswa: peran.includes("MAHASISWA") ? u.mahasiswa : null
  };
};
async function daftarPengguna() {
  return (await db.user.findMany({ include: relasi5, orderBy: { name: "asc" } })).map(rinci);
}
async function ambil(id5, tx = db) {
  const u = await tx.user.findUnique({ where: { id: id5 }, include: relasi5 });
  if (!u) throw tidakDitemukan("Pengguna");
  return rinci(u);
}
var ambilPengguna = (id5) => ambil(id5);
async function saya(id5) {
  const [{ aktif: _a, sudahAktivasi: _s, ...u }, semester] = await Promise.all([ambil(id5), semesterAktif()]);
  return { ...u, semesterAktif: semester };
}
async function simpanProfil(tx, userId, data) {
  if (data.peran.includes("DOSEN") && data.dosen)
    await tx.dosen.upsert({ where: { userId }, create: { userId, ...data.dosen }, update: data.dosen });
  if (data.peran.includes("MAHASISWA") && data.mahasiswa)
    await tx.mahasiswa.upsert({ where: { userId }, create: { userId, ...data.mahasiswa }, update: data.mahasiswa });
}
async function buatPengguna(pelakuId, data) {
  const id5 = randomUUID4();
  await db.$transaction(async (tx) => {
    await tx.user.create({
      data: { id: id5, name: data.nama, email: data.email, peran: { create: data.peran.map((peran) => ({ peran })) } }
    });
    await simpanProfil(tx, id5, data);
    await catat(tx, {
      pelakuId,
      aksi: "pengguna.dibuat",
      objek: "pengguna",
      objekId: id5,
      rincian: { peran: data.peran }
    });
  });
  return { id: id5, ...await buatTautanSandi(id5) };
}
async function pastikanMasihAdaAdmin(tx, selainId) {
  const admin = await tx.$queryRaw`
    SELECT u.id FROM PeranPengguna p JOIN User u ON u.id = p.userId
    WHERE p.peran = 'ADMIN' AND u.aktif = 1 FOR UPDATE`;
  if (!admin.some((a) => a.id !== selainId))
    throw new GalatAplikasi(
      409,
      "ADMIN_TERAKHIR",
      "Ini satu-satunya admin aktif. Beri peran admin ke akun lain terlebih dahulu."
    );
}
function kolomBerubah(lama, baru) {
  const kolom = [];
  if (lama.nama !== baru.nama) kolom.push("nama");
  if (lama.email !== baru.email) kolom.push("email");
  if ([...lama.peran].sort().join() !== [...baru.peran].sort().join()) kolom.push("peran");
  return [...kolom, ...profilBerubah(lama, baru)];
}
function profilBerubah(lama, baru) {
  return ["dosen", "mahasiswa"].flatMap((bagian) => {
    const l = lama[bagian];
    return Object.entries(baru[bagian] ?? {}).filter(([k, v]) => (l?.[k] ?? null) !== v).map(([k]) => k);
  });
}
async function ubahPengguna(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    if (!data.peran.includes("ADMIN")) {
      const jadiAdmin = await tx.peranPengguna.findUnique({ where: { userId_peran: { userId: id5, peran: "ADMIN" } } });
      if (jadiAdmin) await pastikanMasihAdaAdmin(tx, id5);
    }
    const lama = await ambil(id5, tx);
    const kolom = kolomBerubah(lama, data);
    if (kolom.length === 0) return;
    await tx.user.update({ where: { id: id5 }, data: { name: data.nama, email: data.email } });
    await tx.peranPengguna.deleteMany({ where: { userId: id5, peran: { notIn: data.peran } } });
    await tx.peranPengguna.createMany({
      data: data.peran.filter((p) => !lama.peran.includes(p)).map((peran) => ({ userId: id5, peran }))
    });
    await simpanProfil(tx, id5, data);
    await catat(tx, {
      pelakuId,
      aksi: "pengguna.diubah",
      objek: "pengguna",
      objekId: id5,
      rincian: kolom.includes("peran") ? { kolom, peran: data.peran } : { kolom }
    });
  });
  return ambil(id5);
}
async function aturStatusAkun(pelakuId, id5, aktif) {
  await db.$transaction(async (tx) => {
    if (!aktif) await pastikanMasihAdaAdmin(tx, id5);
    const lama = await ambil(id5, tx);
    if (lama.aktif === aktif) return;
    await tx.user.update({ where: { id: id5 }, data: { aktif } });
    if (!aktif) {
      await tx.session.deleteMany({ where: { userId: id5 } });
      await batalkanTautanSandi(tx, id5);
    }
    await catat(tx, {
      pelakuId,
      aksi: aktif ? "pengguna.diaktifkan" : "pengguna.dinonaktifkan",
      objek: "pengguna",
      objekId: id5
    });
  });
  return ambil(id5);
}
async function tautanSandiBaru(pelakuId, id5) {
  const { aktif } = await ambil(id5);
  if (!aktif) throw new GalatAplikasi(409, "AKUN_NONAKTIF", "Aktifkan akun ini dulu sebelum membuat link password.");
  const tautan2 = await buatTautanSandi(id5);
  await catat(db, { pelakuId, aksi: "pengguna.tautan_sandi", objek: "pengguna", objekId: id5 });
  return tautan2;
}
async function ubahProfilSendiri(id5, data) {
  await db.$transaction(async (tx) => {
    const lama = await ambil(id5, tx);
    const boleh2 = {
      dosen: lama.dosen ? data.dosen : void 0,
      mahasiswa: lama.mahasiswa ? data.mahasiswa : void 0
    };
    const kolom = profilBerubah(lama, boleh2);
    if (kolom.length === 0) return;
    if (boleh2.dosen) await tx.dosen.update({ where: { userId: id5 }, data: boleh2.dosen });
    if (boleh2.mahasiswa) await tx.mahasiswa.update({ where: { userId: id5 }, data: { telepon: boleh2.mahasiswa.telepon } });
    await catat(tx, { pelakuId: id5, aksi: "profil.diubah", objek: "pengguna", objekId: id5, rincian: { kolom } });
  });
  return saya(id5);
}

// src/layanan/surat.ts
import { createHash as createHash2, randomInt } from "node:crypto";

// src/layanan/template-surat.ts
import { MimeType, TemplateHandler } from "easy-template-x";
import JSZip2 from "jszip";
import { readFile as readFile4 } from "node:fs/promises";
import QRCode from "qrcode";

// src/layanan/konversi.ts
import { spawn } from "node:child_process";
import { mkdir as mkdir2, mkdtemp, readFile as readFile3, rm as rm2, writeFile as writeFile2 } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join as join5 } from "node:path";
import { pathToFileURL } from "node:url";
var BATAS_WAKTU = 6e4;
var ANTREAN_MAKS2 = 10;
var bisaKePdf = () => !!konfigurasi.SOFFICE_BIN;
function jalankan(folder, profil2) {
  return new Promise((ok, gagal) => {
    const proses = spawn(
      konfigurasi.SOFFICE_BIN,
      [
        `-env:UserInstallation=${pathToFileURL(profil2).href}`,
        "--headless",
        "--norestore",
        "--nolockcheck",
        "--nodefault",
        "--nofirststartwizard",
        "--convert-to",
        "pdf:writer_pdf_Export",
        "--outdir",
        folder,
        join5(folder, "surat.docx")
      ],
      // Kelompok proses sendiri, supaya anak prosesnya ikut berhenti. Rahasia server tidak diteruskan lewat env
      { cwd: folder, stdio: "ignore", detached: true, env: { PATH: "/usr/bin:/bin", HOME: profil2, LANG: "C.UTF-8" } }
    );
    const waktu2 = setTimeout(() => {
      try {
        process.kill(-proses.pid, "SIGKILL");
      } catch {
      }
      gagal(new Error("LibreOffice melewati batas waktu"));
    }, BATAS_WAKTU);
    proses.on("error", (e) => {
      clearTimeout(waktu2);
      gagal(e);
    });
    proses.on("exit", (kode) => {
      clearTimeout(waktu2);
      kode === 0 ? ok() : gagal(new Error(`LibreOffice berhenti dengan kode ${kode}`));
    });
  });
}
var profil;
async function ubah(docx) {
  const folder = await mkdtemp(join5(tmpdir(), "pkim-surat-"));
  try {
    await writeFile2(join5(folder, "surat.docx"), docx, { mode: 384 });
    profil ??= mkdtemp(join5(tmpdir(), "pkim-soffice-"));
    const p = await profil;
    await mkdir2(p, { recursive: true, mode: 448 });
    try {
      await jalankan(folder, p);
      return await readFile3(join5(folder, "surat.pdf"));
    } catch (e) {
      profil = void 0;
      await rm2(p, { recursive: true, force: true });
      throw e;
    }
  } finally {
    await rm2(folder, { recursive: true, force: true });
  }
}
var antrean2 = Promise.resolve();
var menunggu2 = 0;
async function kePdf(docx) {
  if (menunggu2 >= ANTREAN_MAKS2) throw new GalatAplikasi(503, "ANTREAN_PENUH", "Masih banyak surat yang sedang dibuat. Coba lagi sebentar.");
  menunggu2++;
  const giliran = antrean2.then(() => ubah(docx));
  antrean2 = giliran.catch(() => {
  });
  try {
    return await giliran;
  } finally {
    menunggu2--;
  }
}

// src/layanan/template-surat.ts
var UKURAN_TEMPLATE_MAKS = 5 * 1024 * 1024;
var JUMLAH_ISIAN_MAKS = 40;
var POLA_KODE = /^[a-z][a-z0-9_]{0,49}$/;
var tolak2 = (pesan) => new GalatAplikasi(422, "TEMPLATE_DITOLAK", `${pesan}.`, { file: pesan });
var pengisi = () => new TemplateHandler({ preferParagraphLoops: true });
function periksaKurung(xml) {
  for (const paragraf2 of xml.split("</w:p>")) {
    const teks2 = [...paragraf2.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
    const sisa = teks2.replace(/\{[^{}]*\}/g, "").match(/.{0,20}[{}].{0,20}/);
    if (sisa) throw tolak2(`Ada kurung kurawal yang tidak berpasangan di dekat "${sisa[0].trim()}"`);
  }
}
async function periksaIsi2(docx) {
  const zip = await JSZip2.loadAsync(docx);
  for (const [nama2, entri] of Object.entries(zip.files)) {
    if (nama2.endsWith(".rels")) {
      for (const [kaitan] of (await entri.async("text")).matchAll(/<(?:\w+:)?Relationship\b[^>]*>/g))
        if (/TargetMode\s*=\s*["']External["']/i.test(kaitan) && !/Type\s*=\s*["'][^"']*\/hyperlink["']/i.test(kaitan))
          throw tolak2("Template mengambil gambar atau isi dari luar file. Sisipkan gambarnya langsung di Word, bukan sebagai link");
    } else if (/^word\/[^/]+\.xml$/.test(nama2)) {
      const isi = await entri.async("text");
      const perintah = [...isi.matchAll(/<w:instrText\b[^>]*>([^<]*)|w:instr="([^"]*)"/g)].map((m) => m[1] ?? ` ${m[2]} `).join("");
      if (/\b(INCLUDEPICTURE|INCLUDETEXT|DDE|DDEAUTO|LINK)\b/i.test(perintah))
        throw tolak2("Template memuat isi yang terhubung ke file lain. Putuskan hubungannya di Word, lalu simpan lagi");
      periksaKurung(isi);
    }
  }
}
async function bacaKode(docx) {
  await periksaIsi2(docx);
  const tag = await pengisi().parseTags(docx).catch((e) => {
    console.error("Template tidak terbaca:", e.message);
    throw tolak2("Ada kode yang kurung kurawalnya tidak lengkap. Periksa lagi setiap { dan } di template");
  });
  const isian3 = /* @__PURE__ */ new Map();
  const otomatis = /* @__PURE__ */ new Set();
  let daftar2 = null;
  for (const t of tag) {
    if (t.disposition === "Close") {
      if (daftar2 === null) throw tolak2(`Kode ${t.rawText} menutup daftar yang belum dibuka`);
      daftar2 = null;
      continue;
    }
    if (!POLA_KODE.test(t.name)) throw tolak2(`Kode ${t.rawText.slice(0, 60)} tidak bisa dipakai. Pakai huruf kecil, angka, dan garis bawah, misalnya {tempat_penelitian}`);
    const pembuka = t.disposition === "Open";
    if (pembuka && daftar2 !== null) throw tolak2(`Daftar {#${t.name}} tidak bisa berada di dalam daftar {#${daftar2}}`);
    if (pembuka && t.name in KODE_OTOMATIS) throw tolak2(`Kode {#${t.name}} sudah dipakai sistem. Beri nama lain untuk daftar ini`);
    if (!pembuka && daftar2 !== null && t.name in KODE_ORANG) continue;
    if (t.name in KODE_OTOMATIS) {
      otomatis.add(t.name);
      continue;
    }
    if (isian3.has(t.name) && isian3.get(t.name) !== pembuka) throw tolak2(`Kode {${t.name}} dipakai sebagai daftar dan sebagai teks biasa. Pakai dua nama yang berbeda`);
    isian3.set(t.name, pembuka);
    if (pembuka) daftar2 = t.name;
  }
  if (daftar2 !== null) throw tolak2(`Daftar {#${daftar2}} belum ditutup dengan {/${daftar2}}`);
  if (isian3.size > JUMLAH_ISIAN_MAKS) throw tolak2(`Paling banyak ${JUMLAH_ISIAN_MAKS} isian dalam satu surat`);
  return { isian: [...isian3].map(([kode, berulang]) => ({ kode, berulang })), otomatis: [...otomatis] };
}
var label = (kode) => (kode.charAt(0).toUpperCase() + kode.slice(1)).replaceAll("_", " ");
var gabung = (kode, lama) => kode.map((k) => {
  const ada = lama.find((l) => l.kode === k.kode);
  if (ada && (!k.berulang || berisiOrang(ada.tipe))) return { ...ada, berulang: k.berulang };
  const tipe = k.berulang ? k.kode.includes("mahasiswa") ? "MAHASISWA" : "DOSEN" : k.kode.startsWith("tanggal") ? "TANGGAL" : "TEKS";
  return { ...k, label: label(k.kode), tipe, wajib: true, petunjuk: null, pilihan: [] };
});
async function isiTemplate(docx, isi, isiQr) {
  const gambar2 = await QRCode.toBuffer(isiQr, { type: "png", errorCorrectionLevel: "M", margin: 1, width: 480 });
  const qr = { _type: "image", source: gambar2, format: MimeType.Png, width: 92, height: 92, altText: "Kode QR untuk mengecek keaslian surat" };
  const teks2 = Object.fromEntries(Object.entries(isi).map(([k, v]) => [k, typeof v === "string" ? v.replaceAll("\n", "	\n") : v]));
  return pengisi().process(await lengkapiAwalan(docx), { ...teks2, qr });
}
async function lengkapiAwalan(docx) {
  const zip = await JSZip2.loadAsync(docx);
  for (const nama2 of Object.keys(zip.files).filter((n) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n))) {
    const isi = await zip.file(nama2).async("text");
    if (/\sxmlns:wp=/.test(isi)) continue;
    zip.file(nama2, isi.replace(/<w:(document|hdr|ftr)\b/, '$& xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"'));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
async function cobaCetak(docx, kode) {
  const orang3 = Object.fromEntries(Object.keys(KODE_ORANG).map((k) => [k, "Contoh"]));
  const isi = Object.fromEntries([
    ...kode.otomatis.map((k) => [k, "Contoh"]),
    ...kode.isian.map((i) => [i.kode, i.berulang ? [orang3, orang3] : "Contoh"])
  ]);
  try {
    const jadi = await isiTemplate(docx, isi, "CONTOH");
    if (bisaKePdf()) await kePdf(jadi);
  } catch (e) {
    if (e instanceof GalatAplikasi) throw e;
    console.error("Template gagal dicoba:", e.message);
    throw tolak2("Template tidak bisa diubah menjadi PDF. Buka dan simpan lagi di Word sebagai .docx, lalu coba upload lagi");
  }
}
var relasi6 = {
  template: { orderBy: { nomor: "desc" }, take: 1 },
  arsip: true,
  _count: { select: { surat: true } }
};
var definisi = (t) => t.isian;
var rinci2 = ({ template: [t], arsip, _count, ...j }) => ({
  ...j,
  template: t ? { nomor: t.nomor, namaAsli: t.namaAsli, waktu: t.createdAt.toISOString() } : null,
  isian: t ? definisi(t) : [],
  arsip: arsip.map((a) => a.jenisDokumenId),
  otomatis: t ? t.otomatis : [],
  jumlahSurat: _count.surat
});
var daftarJenisSurat = async () => (await db.jenisSurat.findMany({ include: relasi6, orderBy: [{ aktif: "desc" }, { nama: "asc" }] })).map(rinci2);
async function bacaJenisSurat(id5) {
  const j = await db.jenisSurat.findUnique({ where: { id: id5 }, include: relasi6 });
  if (!j) throw tidakDitemukan("Jenis surat");
  return rinci2(j);
}
async function simpanJenisSurat(pelakuId, id5, data) {
  const baris = await db.$transaction(async (tx) => {
    if (!id5) {
      const j = await tx.jenisSurat.create({ data });
      await catat(tx, { pelakuId, aksi: "jenis_surat.dibuat", objek: "jenis_surat", objekId: j.id, rincian: { nama: j.nama } });
      return j;
    }
    const lama = await tx.jenisSurat.findUnique({ where: { id: id5 } });
    if (!lama) throw tidakDitemukan("Jenis surat");
    const kolom = Object.keys(data).filter((k) => lama[k] !== data[k]);
    if (!kolom.length) return lama;
    await catat(tx, { pelakuId, aksi: "jenis_surat.diubah", objek: "jenis_surat", objekId: id5, rincian: { nama: data.nama, kolom } });
    return tx.jenisSurat.update({ where: { id: id5 }, data });
  });
  return bacaJenisSurat(baris.id);
}
var kunci3 = (tx, id5) => tx.$queryRaw`SELECT id FROM JenisSurat WHERE id = ${id5} FOR UPDATE`;
async function gantiTemplate(pelakuId, id5, file) {
  if (!file.namaAsli.toLowerCase().endsWith(".docx")) throw tolak2("Template harus berupa file Word (.docx)");
  if (file.ukuran > UKURAN_TEMPLATE_MAKS) throw tolak2("Ukuran template paling besar 5 MB");
  const docx = await readFile4(file.jalur);
  const kode = await bacaKode(docx);
  await cobaCetak(docx, kode);
  await simpanDenganFile(file, async (tx, lokasi) => {
    await kunci3(tx, id5);
    const j = await tx.jenisSurat.findUnique({ where: { id: id5 }, include: relasi6 });
    if (!j) throw tidakDitemukan("Jenis surat");
    const lama = j.template[0];
    await tx.templateSurat.create({
      data: {
        jenisId: id5,
        nomor: (lama?.nomor ?? 0) + 1,
        namaAsli: file.namaAsli,
        lokasi,
        sha256: file.sha256,
        penguploadId: pelakuId,
        isian: gabung(kode.isian, lama ? definisi(lama) : []),
        otomatis: kode.otomatis
      }
    });
    await catat(tx, { pelakuId, aksi: "jenis_surat.template", objek: "jenis_surat", objekId: id5, rincian: { nama: j.nama } });
  }, "template");
  return bacaJenisSurat(id5);
}
async function aturIsian(pelakuId, id5, { isian: isian3 }) {
  await db.$transaction(async (tx) => {
    await kunci3(tx, id5);
    const t = await tx.templateSurat.findFirst({ where: { jenisId: id5 }, orderBy: { nomor: "desc" }, include: { jenis: true } });
    if (!t) throw tidakDitemukan("Template");
    const lama = definisi(t);
    if (lama.length !== isian3.length || lama.some((l) => !isian3.some((i) => i.kode === l.kode)))
      throw new GalatAplikasi(409, "TEMPLATE_BERUBAH", "Template baru saja diganti. Muat ulang halaman ini.");
    const baru = isian3.map((i, n) => {
      const { berulang } = lama.find((l) => l.kode === i.kode);
      if (berulang && !berisiOrang(i.tipe)) {
        const pesan = "Kode ini diulang di template, jadi tipenya harus beberapa dosen atau mahasiswa";
        throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", { [`isian.${n}.tipe`]: pesan });
      }
      return { ...i, berulang };
    });
    await tx.templateSurat.update({ where: { id: t.id }, data: { isian: baru } });
    await catat(tx, { pelakuId, aksi: "jenis_surat.isian", objek: "jenis_surat", objekId: id5, rincian: { nama: t.jenis.nama } });
  });
  return bacaJenisSurat(id5);
}
async function fileTemplate(id5) {
  const t = await db.templateSurat.findFirst({ where: { jenisId: id5 }, orderBy: { nomor: "desc" } });
  if (!t) throw tidakDitemukan("Template");
  return { lokasi: t.lokasi, namaAsli: t.namaAsli, mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
}
async function aturArsip(pelakuId, id5, { arsip }) {
  await db.$transaction(async (tx) => {
    await kunci3(tx, id5);
    const j = await tx.jenisSurat.findUnique({ where: { id: id5 }, include: { arsip: true } });
    if (!j) throw tidakDitemukan("Jenis surat");
    const tujuan = await tx.jenisDokumen.findMany({ where: { id: { in: arsip }, aktif: true, modul: { in: [...MODUL_ARSIP_SURAT] } } });
    if (tujuan.length !== arsip.length) throw tidakDitemukan("Jenis dokumen");
    if (new Set(tujuan.map((t) => t.modul)).size !== tujuan.length)
      throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Pilih paling banyak satu jenis dokumen di tiap bagian.");
    if (j.arsip.map((a) => a.jenisDokumenId).sort().join() === [...arsip].sort().join()) return;
    await tx.arsipSurat.deleteMany({ where: { jenisSuratId: id5 } });
    await tx.arsipSurat.createMany({ data: arsip.map((jenisDokumenId) => ({ jenisSuratId: id5, jenisDokumenId })) });
    await catat(tx, { pelakuId, aksi: "jenis_surat.arsip", objek: "jenis_surat", objekId: id5, rincian: { nama: j.nama } });
  });
  return bacaJenisSurat(id5);
}

// src/layanan/arsip-surat.ts
async function cariTujuan(tx, s, template) {
  const pilihan = await tx.arsipSurat.findMany({ where: { jenisSuratId: s.jenisId, jenisDokumen: { aktif: true } }, include: { jenisDokumen: { include: { kriteria: true } } } });
  if (!pilihan.length) return null;
  const menurut = (modul) => pilihan.find((a) => a.jenisDokumen.modul === modul)?.jenisDokumen;
  const nilai = s.isian;
  const idDari = (tipe) => definisi(template).filter((d) => d.tipe === tipe).flatMap((d) => nilai[d.kode] ?? []).filter(Boolean);
  const pemohon = await tx.user.findUniqueOrThrow({ where: { id: s.pemohonId }, include: { dosen: true } });
  const kegiatan = await tx.kegiatan.findMany({ where: { id: { in: idDari("KEGIATAN") } }, select: { id: true, jenis: true } });
  for (const modul of ["PKM", "PENELITIAN"]) {
    const jenis2 = menurut(modul);
    const cocok = kegiatan.filter((k) => k.jenis === modul);
    if (jenis2 && cocok.length) return { jenis: jenis2, pemilikId: pemohon.dosen && pemohon.id, kegiatanId: cocok.map((k) => k.id), dosenId: [] };
  }
  const jenis = menurut("DOSEN");
  if (!jenis) return { masalah: `Tidak masuk arsip, karena surat ini tidak menyebut ${pilihan.map((a) => LABEL_MODUL[a.jenisDokumen.modul]).join(" atau ")}.` };
  const urutan = idDari("DOSEN");
  const tercantum = (await tx.dosen.findMany({ where: { id: { in: urutan } } })).sort((a, b) => urutan.indexOf(a.id) - urutan.indexOf(b.id));
  const dosen = tercantum.length ? tercantum : pemohon.dosen ? [pemohon.dosen] : [];
  const pemilik = dosen.find((d) => d.userId === s.pemohonId) ?? dosen[0];
  if (!pemilik) return { masalah: "Tidak masuk arsip, karena tidak ada dosen yang tercantum." };
  return { jenis, pemilikId: pemilik.userId, kegiatanId: [], dosenId: dosen.filter((d) => d !== pemilik).map((d) => d.id) };
}
var namaTujuan = (j) => `${LABEL_MODUL[j.modul]}, bagian ${j.nama}`;
async function keteranganArsip(s, template) {
  const d = await db.dokumen.findUnique({ where: { suratId: s.id }, include: { jenis: true } });
  if (d) return d.dihapusPada ? { dokumenId: null, tujuan: null, masalah: "Salinannya di arsip ada di tempat sampah." } : { dokumenId: d.id, tujuan: namaTujuan(d.jenis), masalah: null };
  if (s.status !== "DIAJUKAN" && s.status !== "DISETUJUI") return null;
  const t = await cariTujuan(db, s, template);
  return t && ("masalah" in t ? { dokumenId: null, tujuan: null, masalah: t.masalah } : { dokumenId: null, tujuan: namaTujuan(t.jenis), masalah: null });
}
var versiSurat = (p, { namaAsli, mime, ukuran, sha256 }, lokasi) => {
  const kini = /* @__PURE__ */ new Date();
  return {
    penandaTerbaru: true,
    namaAsli,
    mime,
    ukuran,
    sha256,
    lokasi,
    penguploadId: p.id,
    status: "TERVERIFIKASI",
    diajukanPada: kini,
    pemeriksaId: p.id,
    diperiksaPada: kini
    // kaprodi sendiri yang menerbitkannya
  };
};
var catatArsip = (tx, p, aksi, d) => catat(tx, { pelakuId: p.id, aksi: `dokumen.${aksi}`, objek: "dokumen", objekId: d.id, rincian: { nama: d.judul } });
async function masukkanArsip(tx, p, s, template, file, salin) {
  const t = await cariTujuan(tx, s, template);
  if (!t || "masalah" in t) return;
  const semester = t.jenis.perSemester ? await semesterSurat(tx, s.disetujuiPada ?? /* @__PURE__ */ new Date()) : null;
  const d = await tx.dokumen.create({
    data: {
      suratId: s.id,
      judul: s.judul.slice(0, 180),
      jenisId: t.jenis.id,
      pemilikId: t.pemilikId ?? p.id,
      semesterId: semester,
      akses: "RAHASIA",
      // sama tertutupnya dengan suratnya; kaprodi bisa membukanya dari halaman dokumen
      kegiatan: { create: t.kegiatanId.map((kegiatanId) => ({ kegiatanId })) },
      dosen: { create: t.dosenId.map((dosenId) => ({ dosenId })) },
      kriteria: { create: t.jenis.kriteria.map(({ kriteriaNomor }) => ({ kriteriaNomor })) },
      versi: { create: { nomor: 1, ...versiSurat(p, file, await salin()) } }
    }
  });
  await catatArsip(tx, p, "dari_surat", d);
}
async function semesterSurat(tx, waktu2) {
  const s = await tx.semester.findFirst({ where: { tanggalMulai: { lte: waktu2 }, tanggalSelesai: { gte: waktu2 } }, orderBy: { tanggalMulai: "desc" } });
  return s?.id ?? (await semesterAktif(tx))?.id ?? null;
}
var kunciArsip = async (tx, suratId) => {
  await tx.$queryRaw`SELECT id FROM Dokumen WHERE suratId = ${suratId} FOR UPDATE`;
  return tx.dokumen.findUnique({ where: { suratId }, include: { versi: { where: { penandaTerbaru: true } } } });
};
async function gantiFileArsip(tx, p, suratId, file, salin) {
  const d = await kunciArsip(tx, suratId);
  if (!d) return;
  await tx.versiDokumen.updateMany({ where: { dokumenId: d.id, penandaTerbaru: true }, data: { penandaTerbaru: null } });
  await tx.versiDokumen.create({ data: { dokumenId: d.id, nomor: d.versi[0].nomor + 1, ...versiSurat(p, file, await salin()) } });
  await tx.dokumen.update({ where: { id: d.id }, data: { updatedAt: /* @__PURE__ */ new Date() } });
  await catatArsip(tx, p, "versi_baru", d);
}
async function buangArsip(tx, p, suratId) {
  const d = await kunciArsip(tx, suratId);
  if (!d || d.dihapusPada) return;
  await tx.dokumen.update({ where: { id: d.id }, data: { dihapusPada: /* @__PURE__ */ new Date(), dihapusOlehId: p.id } });
  await catatArsip(tx, p, "dibuang", d);
}

// src/layanan/akses-surat.ts
var sudahTerbit = (p) => ({ terbitPada: { not: null }, untuk: { some: { userId: p.id } } });
function suratTerlihat(p) {
  if (p.peran.includes("ADMIN")) return {};
  return { OR: [{ pemohonId: p.id }, sudahTerbit(p)] };
}
function fileSuratTerlihat(p) {
  if (p.peran.includes("ADMIN")) return {};
  return { sumber: "BERTANDA_TANGAN", surat: { AND: [{ status: "TERBIT" }, suratTerlihat(p)] } };
}
function jenisSuratDitawarkan(p) {
  const untuk = [];
  if (p.peran.includes("ADMIN")) untuk.push({});
  if (p.peran.includes("DOSEN")) untuk.push({ untukDosen: true });
  if (p.peran.includes("MAHASISWA")) untuk.push({ untukMahasiswa: true });
  return { aktif: true, template: { some: {} }, OR: untuk };
}

// src/layanan/surat.ts
var fTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
var tulisTanggal = (iso) => fTanggal.format(new Date(iso));
var TITIK = "\u2026\u2026\u2026\u2026\u2026\u2026\u2026\u2026";
var orang2 = { select: { id: true, name: true, dosen: true, mahasiswa: true } };
var lengkap4 = (u) => namaLengkap(u.name, u.dosen);
var relasi7 = {
  jenis: { include: { template: { orderBy: { nomor: "desc" }, take: 1 } } },
  pemohon: orang2,
  penyetuju: orang2,
  template: true,
  nomor: true,
  file: { orderBy: { versi: "desc" } }
};
var ringkas6 = (p, s) => ({
  id: s.id,
  jenis: s.jenis.nama,
  jalur: s.jenis.jalur,
  status: s.status,
  pemohon: lengkap4(s.pemohon),
  milikSaya: s.pemohonId === p.id,
  nomor: s.nomor?.nomor ?? s.nomorFakultas,
  waktu: s.berubahPada.toISOString(),
  catatan: s.catatan
});
var fileRingkas = (f) => ({
  id: f.id,
  versi: f.versi,
  namaAsli: f.namaAsli,
  mime: f.mime,
  ukuran: f.ukuran,
  waktu: f.createdAt.toISOString()
});
async function daftarSurat(p, saring) {
  const daftar2 = await db.surat.findMany({
    where: {
      AND: [
        suratTerlihat(p),
        // Di luar ruang admin, kaprodi hanya melihat suratnya sendiri
        saring.semua ? {} : suratTerlihat({ id: p.id, peran: [] }),
        saring.status ? { status: { in: saring.status } } : {}
      ]
    },
    include: { jenis: true, pemohon: orang2, nomor: true },
    orderBy: { berubahPada: "desc" },
    take: 300
  });
  return daftar2.map((s) => ({ ...ringkas6(p, s), catatan: saring.semua || s.pemohonId === p.id ? s.catatan : null }));
}
function pilihanJenis(p) {
  return db.jenisSurat.findMany({ where: jenisSuratDitawarkan(p), select: { id: true, nama: true, keterangan: true }, orderBy: { nama: "asc" } });
}
var kegiatanPemohon = (userId) => ({
  OR: [{ dosen: { some: { dosen: { userId } } } }, { mahasiswa: { some: { mahasiswa: { userId } } } }]
});
async function susunFormulir(jenis, pemohonId) {
  const isian3 = definisi(jenis.template[0]);
  const ada = (tipe) => isian3.some((d) => d.tipe === tipe);
  const [dosen, mahasiswa, kegiatan] = await Promise.all([
    ada("DOSEN") ? db.dosen.findMany({ where: { user: { aktif: true } }, include: { user: true }, orderBy: { user: { name: "asc" } } }) : [],
    ada("MAHASISWA") ? db.mahasiswa.findMany({ where: { user: { aktif: true } }, include: { user: true }, orderBy: { user: { name: "asc" } } }) : [],
    ada("KEGIATAN") ? db.kegiatan.findMany({ where: kegiatanPemohon(pemohonId), orderBy: [{ tahunMulai: "desc" }, { judul: "asc" }] }) : []
  ]);
  return {
    jenis: { id: jenis.id, nama: jenis.nama, keterangan: jenis.keterangan },
    isian: isian3,
    dosen: dosen.map((d) => ({ id: d.id, nama: namaLengkap(d.user.name, d), saya: d.userId === pemohonId })),
    mahasiswa: mahasiswa.map((m) => ({ id: m.id, nama: m.user.name, saya: m.userId === pemohonId })),
    // tanpa NIM, karena mahasiswa lain juga melihat pilihan ini
    kegiatan: kegiatan.map((k) => ({ id: k.id, judul: k.judul }))
  };
}
var denganTemplate = { template: { orderBy: { nomor: "desc" }, take: 1 } };
async function formulir(p, jenisId) {
  const jenis = await db.jenisSurat.findFirst({ where: { AND: [{ id: jenisId }, jenisSuratDitawarkan(p)] }, include: denganTemplate });
  if (!jenis) throw tidakDitemukan("Jenis surat");
  return susunFormulir(jenis, p.id);
}
async function formulirPerbaikan(p, id5) {
  const s = await db.surat.findFirst({ where: { id: id5, pemohonId: p.id, status: "DIKEMBALIKAN" }, include: { jenis: { include: denganTemplate } } });
  if (!s) throw tidakDitemukan("Surat yang perlu diperbaiki");
  return { ...await susunFormulir(s.jenis, p.id), nilai: s.isian, catatan: s.catatan };
}
var belumBenar = (isian3) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", isian3);
async function susunIsi(tx, template, mentah, pemohonId, kaprodiId) {
  const daftar2 = definisi(template);
  const hasil2 = skemaIsianSurat(daftar2).safeParse(mentah);
  if (!hasil2.success) throw belumBenar(Object.fromEntries(hasil2.error.issues.map((i) => [`isian.${i.path.join(".")}`, i.message]).reverse()));
  const nilai = hasil2.data;
  const semuaId = (tipe) => daftar2.filter((d) => d.tipe === tipe).flatMap((d) => nilai[d.kode]);
  const [pemohon, kaprodi, dosen, mahasiswa, kegiatan, semester] = await Promise.all([
    tx.user.findUniqueOrThrow({ where: { id: pemohonId }, ...orang2 }),
    kaprodiId ? tx.user.findUniqueOrThrow({ where: { id: kaprodiId }, ...orang2 }) : null,
    tx.dosen.findMany({ where: { id: { in: semuaId("DOSEN") } }, include: { user: true } }),
    tx.mahasiswa.findMany({ where: { id: { in: semuaId("MAHASISWA") } }, include: { user: true } }),
    tx.kegiatan.findMany({ where: { AND: [{ id: { in: semuaId("KEGIATAN") } }, kegiatanPemohon(pemohonId)] } }),
    semesterAktif(tx)
  ]);
  const untuk = /* @__PURE__ */ new Set();
  const cetak = {};
  const isi = [];
  for (const d of daftar2) {
    const v = nilai[d.kode];
    let teks2;
    if (berisiOrang(d.tipe)) {
      const baris = v.map((id5, i) => {
        const o = d.tipe === "DOSEN" ? dosen.find((x) => x.id === id5) : void 0;
        const m = d.tipe === "MAHASISWA" ? mahasiswa.find((x) => x.id === id5) : void 0;
        const orangnya = o ?? m;
        if (!orangnya) throw belumBenar({ [`isian.${d.kode}`]: "Ada pilihan yang sudah tidak terdaftar. Pilih lagi" });
        untuk.add(orangnya.userId);
        return {
          no: String(i + 1),
          nama: o ? namaLengkap(o.user.name, o) : orangnya.user.name,
          nidn: o?.nidn ?? "-",
          nip: o?.nip ?? "-",
          nim: m?.nim ?? "-",
          angkatan: m ? String(m.angkatan) : "-"
        };
      });
      teks2 = baris.map((b) => b.nama).join("; ");
      cetak[d.kode] = d.berulang ? baris : teks2;
    } else {
      teks2 = v;
      if (teks2 && d.tipe === "TANGGAL") teks2 = tulisTanggal(teks2);
      if (teks2 && d.tipe === "KEGIATAN") {
        const k = kegiatan.find((x) => x.id === teks2);
        if (!k) throw belumBenar({ [`isian.${d.kode}`]: "Pilih penelitian atau PkM yang Anda ikuti" });
        teks2 = k.judul;
      }
      cetak[d.kode] = teks2;
    }
    if (teks2) isi.push({ label: d.label, teks: teks2 });
  }
  Object.assign(cetak, {
    nama: lengkap4(pemohon),
    nim: pemohon.mahasiswa?.nim ?? "-",
    angkatan: pemohon.mahasiswa ? String(pemohon.mahasiswa.angkatan) : "-",
    nidn: pemohon.dosen?.nidn ?? "-",
    nip: pemohon.dosen?.nip ?? "-",
    semester: semester ? `${LABEL_SEMESTER[semester.jenis]} ${namaTahunAkademik(semester.tahunMulai)}` : "-",
    tahun_akademik: semester ? namaTahunAkademik(semester.tahunMulai) : "-",
    ...kaprodi && { kaprodi: lengkap4(kaprodi), nidn_kaprodi: kaprodi.dosen?.nidn ?? "-", nip_kaprodi: kaprodi.dosen?.nip ?? "-" }
  });
  return {
    nilai,
    cetak,
    isi,
    untuk: [...untuk],
    sidik: createHash2("sha256").update(JSON.stringify([template.id, cetak])).digest("hex")
  };
}
var catatSurat = (tx, p, aksi, s, nama2) => catat(tx, { pelakuId: p.id, aksi, objek: "surat", objekId: s.id, rincian: { nama: nama2 } });
var namaSurat = (s) => s.nomor ? `${s.jenis.nama} ${s.nomor.nomor}` : s.jenis.nama;
var suratUntuk = (untuk, pemohonId) => untuk.filter((u) => u !== pemohonId).map((userId) => ({ userId }));
async function ajukanSurat(p, { jenisId, isian: isian3 }) {
  const id5 = await db.$transaction(async (tx) => {
    const jenis = await tx.jenisSurat.findFirst({ where: { AND: [{ id: jenisId }, jenisSuratDitawarkan(p)] }, include: denganTemplate });
    if (!jenis) throw tidakDitemukan("Jenis surat");
    const { nilai, untuk } = await susunIsi(tx, jenis.template[0], isian3, p.id, null);
    const s = await tx.surat.create({ data: { jenisId, pemohonId: p.id, isian: nilai, untuk: { create: suratUntuk(untuk, p.id) } } });
    await catatSurat(tx, p, "surat.diajukan", s, jenis.nama);
    return s.id;
  });
  return rinciSurat(p, id5);
}
async function kunci4(tx, p, id5, boleh2, saring = {}) {
  await tx.$queryRaw`SELECT id FROM Surat WHERE id = ${id5} FOR UPDATE`;
  const s = await tx.surat.findFirst({ where: { AND: [{ id: id5 }, suratTerlihat(p), saring] }, include: relasi7 });
  if (!s) throw tidakDitemukan("Surat");
  if (!boleh2.includes(s.status)) throw new GalatAplikasi(409, "STATUS_BERUBAH", "Status surat ini sudah berubah. Muat ulang halaman ini.");
  return s;
}
var ubahStatus = (tx, id5, status2, data = {}) => tx.surat.update({ where: { id: id5 }, data: { status: status2, berubahPada: /* @__PURE__ */ new Date(), ...data } });
async function perbaikiSurat(p, id5, isian3) {
  await db.$transaction(async (tx) => {
    const s = await kunci4(tx, p, id5, ["DIKEMBALIKAN"], { pemohonId: p.id });
    const { nilai, untuk } = await susunIsi(tx, s.jenis.template[0], isian3, p.id, null);
    await tx.suratUntuk.deleteMany({ where: { suratId: id5 } });
    await ubahStatus(tx, id5, "DIAJUKAN", { isian: nilai, catatan: null, diajukanPada: /* @__PURE__ */ new Date(), untuk: { create: suratUntuk(untuk, p.id) } });
    await catatSurat(tx, p, "surat.diajukan_lagi", s, s.jenis.nama);
  });
  return rinciSurat(p, id5);
}
async function tarikSurat(p, id5) {
  await db.$transaction(async (tx) => {
    const s = await kunci4(tx, p, id5, ["DIAJUKAN", "DIKEMBALIKAN"], { pemohonId: p.id });
    await ubahStatus(tx, id5, "DITARIK");
    await catatSurat(tx, p, "surat.ditarik", s, s.jenis.nama);
  });
  return rinciSurat(p, id5);
}
async function rinciSurat(p, id5) {
  const s = await db.surat.findFirst({ where: { AND: [{ id: id5 }, suratTerlihat(p)] }, include: relasi7 });
  if (!s) throw tidakDitemukan("Surat");
  const admin = p.peran.includes("ADMIN");
  const milikSaya = s.pemohonId === p.id;
  let isi, sidik = null, masalah = null;
  if (s.cetakan) isi = s.cetakan.isi;
  else
    try {
      const hasil2 = await susunIsi(db, s.jenis.template[0], s.isian, s.pemohonId, admin ? p.id : null);
      isi = hasil2.isi;
      if (admin && s.status === "DIAJUKAN") sidik = hasil2.sidik;
    } catch (e) {
      if (!(e instanceof GalatAplikasi)) throw e;
      isi = definisi(s.jenis.template[0]).flatMap((d) => {
        const v = s.isian[d.kode];
        return typeof v === "string" && v && d.tipe !== "KEGIATAN" ? [{ label: d.label, teks: v }] : [];
      });
      masalah = "Isian surat ini tidak lagi cocok dengan template. Kembalikan ke pemohon supaya dilengkapi.";
    }
  const bertanda = s.file.filter((f) => f.sumber === "BERTANDA_TANGAN");
  return {
    ...ringkas6(p, s),
    jenisId: s.jenisId,
    isi,
    // Alasan pengembalian hanya untuk pemohon dan admin
    catatan: admin || milikSaya ? s.catatan : null,
    tanggalSurat: s.disetujuiPada && tanggalWib(s.disetujuiPada).iso,
    diajukanPada: s.diajukanPada.toISOString(),
    penyetuju: s.penyetuju && lengkap4(s.penyetuju),
    isian: milikSaya ? s.isian : null,
    file: admin ? bertanda.map(fileRingkas) : s.status === "TERBIT" ? bertanda.slice(0, 1).map(fileRingkas) : [],
    fileSistem: admin ? s.file.filter((f) => f.sumber === "SISTEM").map(fileRingkas)[0] ?? null : null,
    sidik: masalah ? null : sidik,
    masalah: admin ? masalah : null,
    bisaPratinjau: admin && bisaKePdf(),
    tautanCek: admin && s.kodeCek ? tautanCek(s.kodeCek) : null,
    arsip: admin ? await keteranganArsip(s, s.template ?? s.jenis.template[0]) : null
  };
}
var tautanCek = (kode) => `${konfigurasi.APP_URL}/cek/${kode}`;
var HURUF_KODE = "abcdefghjkmnpqrstuvwxyz23456789";
var kodeAcak = () => Array.from({ length: 20 }, () => HURUF_KODE[randomInt(HURUF_KODE.length)]).join("");
var pratinjauTerakhir = /* @__PURE__ */ new Map();
async function pratinjau2(p, id5) {
  if (!bisaKePdf()) throw new GalatAplikasi(409, "TANPA_LIBREOFFICE", "Pratinjau tidak tersedia karena LibreOffice belum dipasang di server.");
  const s = await db.surat.findFirst({ where: { AND: [{ id: id5, status: "DIAJUKAN" }, suratTerlihat(p)] }, include: relasi7 });
  if (!s) throw tidakDitemukan("Surat");
  const template = s.jenis.template[0];
  const { cetak, sidik } = await susunIsi(db, template, s.isian, s.pemohonId, p.id);
  const kunciPratinjau = `${sidik}:${tanggalWib().iso}`;
  let pdf = pratinjauTerakhir.get(kunciPratinjau);
  if (!pdf) {
    const nomor = s.jenis.jalur === "PRODI" ? "(terbit setelah disetujui)" : TITIK;
    pdf = await kePdf(await isiTemplate(await bacaTetap(template.lokasi), { ...cetak, nomor, tanggal: tulisTanggal(tanggalWib().iso) }, "PRATINJAU, BELUM DISETUJUI"));
    pratinjauTerakhir.set(kunciPratinjau, pdf);
    if (pratinjauTerakhir.size > 5) pratinjauTerakhir.delete(pratinjauTerakhir.keys().next().value);
  }
  return pdf;
}
var tujuanSurat = (cetak) => typeof cetak[KODE_TUJUAN] === "string" ? cetak[KODE_TUJUAN].replaceAll("\n", " ") : null;
async function setujuiSurat(p, id5, sidik) {
  await db.$transaction(async (tx) => {
    const s = await kunci4(tx, p, id5, ["DIAJUKAN"]);
    const template = s.jenis.template[0];
    const hasil2 = await susunIsi(tx, template, s.isian, s.pemohonId, p.id);
    if (hasil2.sidik !== sidik)
      throw new GalatAplikasi(409, "ISI_BERUBAH", "Isi surat berubah sejak Anda membukanya. Periksa lagi sebelum menyetujui.");
    const waktu2 = /* @__PURE__ */ new Date();
    const nomor = s.jenis.jalur === "PRODI" ? (await ambilNomor(tx, { suratId: id5, kodeJenis: s.jenis.kode, perihal: `${s.jenis.nama}, ${lengkap4(s.pemohon)}`, tujuan: tujuanSurat(hasil2.cetak) }, waktu2)).nomor : null;
    const cetakan = { cetak: { ...hasil2.cetak, nomor: nomor ?? TITIK, tanggal: tulisTanggal(tanggalWib(waktu2).iso) }, isi: hasil2.isi };
    await ubahStatus(tx, id5, "DISETUJUI", {
      templateId: template.id,
      cetakan,
      kodeCek: kodeAcak(),
      penyetujuId: p.id,
      disetujuiPada: waktu2,
      catatan: null
    });
    await catatSurat(tx, p, "surat.disetujui", s, namaSurat({ jenis: s.jenis, nomor: nomor ? { nomor } : null }));
  }, { maxWait: 15e3, timeout: 15e3 });
  await buatFile(id5).catch((e) => console.error(`File surat ${id5} gagal dibuat:`, e));
  return rinciSurat(p, id5);
}
async function buatFile(id5) {
  const s = await db.surat.findUniqueOrThrow({ where: { id: id5 }, include: { template: true, jenis: true, nomor: true } });
  const { cetak } = s.cetakan;
  const docx = await isiTemplate(await bacaTetap(s.template.lokasi), cetak, tautanCek(s.kodeCek));
  const isi = bisaKePdf() ? await kePdf(docx) : docx;
  const nama2 = `${namaSurat(s).replaceAll("/", "-")}.${bisaKePdf() ? "pdf" : "docx"}`;
  await simpanFile(id5, "SISTEM", await dariBuffer(isi, nama2), null);
}
async function simpanFile(suratId, sumber, file, penguploadId, lanjut) {
  try {
    await simpanDenganFile(file, async (tx, lokasi) => {
      await tx.$queryRaw`SELECT id FROM Surat WHERE id = ${suratId} FOR UPDATE`;
      await lanjut?.(tx, lokasi);
      const { _max } = await tx.fileSurat.aggregate({ where: { suratId, sumber }, _max: { versi: true } });
      const { namaAsli, mime, ukuran, sha256 } = file;
      await tx.fileSurat.create({ data: { suratId, sumber, versi: (_max.versi ?? 0) + 1, namaAsli, lokasi, mime, ukuran, sha256, penguploadId } });
    }, "surat");
  } finally {
    await buangSementara(file);
  }
}
async function buatUlangFile(p, id5) {
  const s = await db.surat.findUnique({ where: { id: id5 }, include: { jenis: true, nomor: true } });
  if (s?.status !== "DISETUJUI") throw new GalatAplikasi(409, "STATUS_BERUBAH", "File hanya bisa dibuat untuk surat yang menunggu tanda tangan.");
  await buatFile(id5);
  await catatSurat(db, p, "surat.file_dibuat_ulang", s, namaSurat(s));
  return rinciSurat(p, id5);
}
async function kembalikanSurat(p, id5, catatan) {
  await db.$transaction(async (tx) => {
    const s = await kunci4(tx, p, id5, ["DIAJUKAN"]);
    await ubahStatus(tx, id5, "DIKEMBALIKAN", { catatan });
    await catatSurat(tx, p, "surat.dikembalikan", s, s.jenis.nama);
  });
  return rinciSurat(p, id5);
}
var TIPE_BERTANDA_TANGAN = /* @__PURE__ */ new Set(["application/pdf", "image/jpeg", "image/png"]);
async function terbitkanSurat(p, id5, { nomorFakultas }, file) {
  const salah = (pesan, isian3 = "file") => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { [isian3]: pesan });
  if (!TIPE_BERTANDA_TANGAN.has(file.mime)) throw salah("Surat bertanda tangan harus berupa PDF, JPG, atau PNG");
  let salinan;
  await simpanFile(id5, "BERTANDA_TANGAN", file, p.id, async (tx, lokasi) => {
    const s = await kunci4(tx, p, id5, ["DISETUJUI", "TERBIT"]);
    if (s.file.some((f) => f.sumber === "SISTEM" && f.sha256 === file.sha256)) throw salah("File ini belum ditandatangani, sama persis dengan yang dibuat sistem");
    const nomor = s.jenis.jalur === "FAKULTAS" ? nomorFakultas ?? s.nomorFakultas : null;
    if (s.jenis.jalur === "FAKULTAS" && !nomor) throw salah("Tulis nomor surat dari fakultas", "nomorFakultas");
    await ubahStatus(tx, id5, "TERBIT", { terbitPada: s.terbitPada ?? /* @__PURE__ */ new Date(), nomorFakultas: nomor });
    await catatSurat(tx, p, s.status === "TERBIT" ? "surat.file_diganti" : "surat.terbit", s, namaSurat(s));
    const salin = async () => salinan = await salinTetap(lokasi);
    if (s.status === "TERBIT") await gantiFileArsip(tx, p, id5, file, salin);
    else await masukkanArsip(tx, p, { ...s, judul: nomor ? `${s.jenis.nama} ${nomor}` : namaSurat(s) }, s.template, file, salin);
  }).catch(async (e) => {
    if (salinan) await hapusTetap(salinan);
    throw e;
  });
  return rinciSurat(p, id5);
}
async function batalkanSurat(p, id5, alasan) {
  await db.$transaction(async (tx) => {
    const s = await kunci4(tx, p, id5, ["DISETUJUI", "TERBIT"]);
    await ubahStatus(tx, id5, "BATAL", { catatan: alasan });
    if (s.nomor) await tx.nomorSurat.update({ where: { id: s.nomor.id }, data: { batalPada: /* @__PURE__ */ new Date(), alasanBatal: alasan } });
    await buangArsip(tx, p, id5);
    await catatSurat(tx, p, "surat.dibatalkan", s, namaSurat(s));
  });
  return rinciSurat(p, id5);
}
async function bukaFileSurat(p, fileId) {
  const f = await db.fileSurat.findFirst({
    where: { AND: [{ id: fileId }, fileSuratTerlihat(p)] },
    include: { surat: { include: { jenis: true, nomor: true } } }
  });
  if (!f) throw tidakDitemukan("File");
  await catatSurat(db, p, "surat.dibuka", f.surat, namaSurat(f.surat));
  return { lokasi: f.lokasi, namaAsli: f.namaAsli, mime: f.mime };
}
async function cekSurat(kode) {
  const s = await db.surat.findUnique({
    where: { kodeCek: kode },
    include: { jenis: true, nomor: true, pemohon: orang2, untuk: { include: { user: { select: { name: true } } } } }
  });
  if (!s) throw tidakDitemukan("Surat dengan kode ini");
  return {
    status: s.status === "TERBIT" ? "BERLAKU" : s.status === "BATAL" ? "BATAL" : "MENUNGGU",
    nomor: s.nomor?.nomor ?? s.nomorFakultas,
    tanggal: s.disetujuiPada && tanggalWib(s.disetujuiPada).iso,
    jenis: s.jenis.nama,
    inisial: [s.pemohon.name, ...s.untuk.map((u) => u.user.name)].map(inisial)
  };
}

// src/layanan/surat-masuk.ts
var PER_HALAMAN5 = 30;
var tanggal4 = (d) => d.toISOString().slice(0, 10);
var ringkas7 = (s) => ({
  id: s.id,
  tanggalTerima: tanggal4(s.tanggalTerima),
  asal: s.asal,
  nomor: s.nomor,
  tanggalSurat: s.tanggalSurat && tanggal4(s.tanggalSurat),
  perihal: s.perihal,
  status: s.dihapusPada ? "SAMPAH" : s.selesaiPada ? "SELESAI" : "BELUM"
});
var SARING = {
  BELUM: { dihapusPada: null, selesaiPada: null },
  SELESAI: { dihapusPada: null, selesaiPada: { not: null } },
  SAMPAH: { dihapusPada: { not: null } }
};
var catatMasuk = (tx, pelakuId, aksi, s, kolom) => catat(tx, { pelakuId, aksi: `surat_masuk.${aksi}`, objek: "surat_masuk", objekId: s.id, rincian: { nama: s.asal, ...kolom && { kolom } } });
async function daftarSuratMasuk(s) {
  const where = {
    ...s.status ? SARING[s.status] : { dihapusPada: null },
    AND: kataCari(s.cari).map((k) => ({ OR: [{ asal: { contains: k } }, { nomor: { contains: k } }, { perihal: { contains: k } }] }))
  };
  const [jumlah, surat, belum] = await Promise.all([
    db.suratMasuk.count({ where }),
    db.suratMasuk.findMany({
      where,
      orderBy: [{ tanggalTerima: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      take: PER_HALAMAN5,
      skip: (s.halaman - 1) * PER_HALAMAN5
    }),
    db.suratMasuk.count({ where: SARING.BELUM })
  ]);
  return { surat: surat.map(ringkas7), jumlah, halaman: s.halaman, perHalaman: PER_HALAMAN5, belum };
}
async function bacaSuratMasuk(id5) {
  const s = await db.suratMasuk.findUnique({ where: { id: id5 }, include: { file: { orderBy: { versi: "desc" } }, pencatat: { include: { dosen: true } } } });
  if (!s) throw tidakDitemukan("Surat masuk");
  return {
    ...ringkas7(s),
    tindakLanjut: s.tindakLanjut,
    selesaiPada: s.selesaiPada?.toISOString() ?? null,
    pencatat: namaLengkap(s.pencatat.name, s.pencatat.dosen),
    dicatatPada: s.createdAt.toISOString(),
    file: s.file.map((f) => ({ id: f.id, versi: f.versi, namaAsli: f.namaAsli, mime: f.mime, ukuran: f.ukuran, waktu: f.createdAt.toISOString() }))
  };
}
var salahFile = (pesan) => new GalatAplikasi(422, "ISIAN_BELUM_BENAR", `${pesan}.`, { file: pesan });
var TIPE_SCAN = /* @__PURE__ */ new Set(["application/pdf", "image/jpeg", "image/png"]);
async function periksaFile(file) {
  if (!TIPE_SCAN.has(file.mime)) throw salahFile("Surat masuk harus berupa PDF, JPG, atau PNG");
  const sama = await db.suratMasuk.findFirst({ where: { file: { some: { sha256: file.sha256 } } } });
  if (sama) throw salahFile(`File ini sudah tercatat sebagai surat dari ${sama.asal}${sama.dihapusPada ? ", ada di tempat sampah" : ""}`);
}
var dataFile = (pelakuId, { namaAsli, mime, ukuran, sha256 }, lokasi) => ({ namaAsli, mime, ukuran, sha256, lokasi, penguploadId: pelakuId });
var kolomSurat = (d) => ({
  asal: d.asal,
  nomor: d.nomor,
  perihal: d.perihal,
  tanggalTerima: new Date(d.tanggalTerima),
  tanggalSurat: d.tanggalSurat ? new Date(d.tanggalSurat) : null
});
async function catatSuratMasuk(pelakuId, data, file) {
  await periksaFile(file);
  const id5 = await simpanDenganFile(file, async (tx, lokasi) => {
    const s = await tx.suratMasuk.create({ data: { ...kolomSurat(data), pencatatId: pelakuId, file: { create: { versi: 1, ...dataFile(pelakuId, file, lokasi) } } } });
    await catatMasuk(tx, pelakuId, "dicatat", s);
    return s.id;
  }, "surat-masuk");
  return bacaSuratMasuk(id5);
}
async function kunci5(tx, id5, diSampah = false) {
  await tx.$queryRaw`SELECT id FROM SuratMasuk WHERE id = ${id5} FOR UPDATE`;
  const s = await tx.suratMasuk.findUnique({ where: { id: id5 } });
  if (!s || s.dihapusPada !== null !== diSampah) throw tidakDitemukan("Surat masuk");
  return s;
}
async function ubahSuratMasuk(pelakuId, id5, data) {
  await db.$transaction(async (tx) => {
    const lama = await kunci5(tx, id5);
    const baru = kolomSurat(data);
    const kolom = Object.keys(baru).filter((k) => lama[k]?.valueOf() !== baru[k]?.valueOf());
    if (!kolom.length) return;
    await tx.suratMasuk.update({ where: { id: id5 }, data: baru });
    await catatMasuk(tx, pelakuId, "diubah", { id: id5, asal: data.asal }, kolom);
  });
  return bacaSuratMasuk(id5);
}
async function gantiFileMasuk(pelakuId, id5, file) {
  await periksaFile(file);
  await simpanDenganFile(file, async (tx, lokasi) => {
    const s = await kunci5(tx, id5);
    const { _max } = await tx.fileSuratMasuk.aggregate({ where: { suratMasukId: id5 }, _max: { versi: true } });
    await tx.fileSuratMasuk.create({ data: { suratMasukId: id5, versi: (_max.versi ?? 0) + 1, ...dataFile(pelakuId, file, lokasi) } });
    await catatMasuk(tx, pelakuId, "file_diganti", s);
  }, "surat-masuk");
  return bacaSuratMasuk(id5);
}
async function tindakLanjuti(pelakuId, id5, { tindakLanjut, selesai }) {
  await db.$transaction(async (tx) => {
    const s = await kunci5(tx, id5);
    const berubah = selesai !== (s.selesaiPada !== null);
    if (!berubah && tindakLanjut === s.tindakLanjut) return;
    await tx.suratMasuk.update({ where: { id: id5 }, data: { tindakLanjut, ...berubah && { selesaiPada: selesai ? /* @__PURE__ */ new Date() : null } } });
    await catatMasuk(tx, pelakuId, !berubah ? "ditindaklanjuti" : selesai ? "diselesaikan" : "dibuka_lagi", s);
  });
  return bacaSuratMasuk(id5);
}
async function pindahSampah(pelakuId, id5, buang) {
  await db.$transaction(async (tx) => {
    const s = await kunci5(tx, id5, !buang);
    await tx.suratMasuk.update({ where: { id: id5 }, data: buang ? { dihapusPada: /* @__PURE__ */ new Date(), dihapusOlehId: pelakuId } : { dihapusPada: null, dihapusOlehId: null } });
    await catatMasuk(tx, pelakuId, buang ? "dibuang" : "dipulihkan", s);
  });
}
async function bukaFileMasuk(pelakuId, fileId) {
  const f = await db.fileSuratMasuk.findUnique({ where: { id: fileId }, include: { suratMasuk: true } });
  if (!f) throw tidakDitemukan("File");
  await catatMasuk(db, pelakuId, "dibuka", f.suratMasuk);
  return { lokasi: f.lokasi, namaAsli: f.namaAsli, mime: f.mime };
}

// src/layanan/cadangan.ts
import { readFile as readFile5 } from "node:fs/promises";
import { z as z9 } from "zod";
var BATAS = 26 * 60 * 6e4;
var waktu = z9.iso.datetime().nullable();
var skema = z9.object({ terakhir: waktu, luar: waktu });
async function keadaanCadangan() {
  if (!konfigurasi.CADANGAN_STATUS) return null;
  const isi = await readFile5(konfigurasi.CADANGAN_STATUS, "utf8").then((t) => skema.parse(JSON.parse(t))).catch(() => ({ terakhir: null, luar: null }));
  const lewat = (w) => !w || Date.now() - Date.parse(w) > BATAS;
  return { ...isi, terlambat: lewat(isi.terakhir), luarTerlambat: lewat(isi.luar) };
}

// src/middleware/kirim-file.ts
function kirimFile(req, res, next, f) {
  const tampil = req.query.tampil === "1" && BISA_DITAMPILKAN.has(f.mime);
  const ascii = f.namaAsli.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "'");
  const utf8 = encodeURIComponent(f.namaAsli).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  res.sendFile(
    f.lokasi,
    {
      root: konfigurasi.STORAGE_DIR,
      cacheControl: false,
      acceptRanges: false,
      // satu kali buka, satu catatan riwayat
      headers: {
        "Content-Type": f.mime,
        "Content-Disposition": `${tampil ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${utf8}`
      }
    },
    (galat) => galat && !res.headersSent && next(galat)
  );
}
function kirimGambar(res, next, { lokasi, mime }, simpan = false) {
  if (simpan) res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(lokasi, { root: konfigurasi.STORAGE_DIR, cacheControl: false, headers: { "Content-Type": mime } }, (galat) => galat && !res.headersSent && next(galat));
}

// src/middleware/upload.ts
import busboy from "busboy";
var tanpaFile = () => new GalatAplikasi(422, "TANPA_FILE", "Pilih file yang akan di-upload.", { file: "Pilih file yang akan di-upload" });
async function denganUpload(req, pakai) {
  if (!/^multipart\/form-data;.*boundary=/i.test(req.headers["content-type"] ?? "")) throw tanpaFile();
  if (Number(req.headers["content-length"] ?? 0) > UKURAN_FILE_MAKS + 1e5) throw fileTerlaluBesar();
  const bb = busboy({
    headers: req.headers,
    defParamCharset: "utf8",
    limits: { files: 1, fields: 10, fieldSize: 2e3, fieldNameSize: 50 }
  });
  const isian3 = {};
  let penerimaan;
  let file;
  try {
    file = await new Promise((ok, gagal) => {
      bb.on("field", (nama2, nilai) => {
        isian3[nama2] = nilai;
      });
      bb.on("file", (_nama, aliran, info) => {
        penerimaan = terimaFile(aliran, info.filename ?? "");
        penerimaan.catch((e) => {
          aliran.resume();
          gagal(e);
        });
      });
      bb.on("error", () => gagal(new GalatAplikasi(400, "UPLOAD_TERPUTUS", "Upload terputus. Coba lagi.")));
      bb.on("close", () => penerimaan ? penerimaan.then(ok, gagal) : gagal(tanpaFile()));
      req.on("close", () => {
        if (!req.complete) bb.destroy(new Error("terputus"));
      });
      req.pipe(bb);
    });
  } catch (e) {
    req.unpipe(bb);
    req.resume();
    void penerimaan?.then(buangSementara, () => {
    });
    throw e;
  }
  try {
    return await pakai(isian3, file);
  } finally {
    await buangSementara(file);
  }
}

// src/rute/v1/admin.ts
var ruteAdmin = Router2();
ruteAdmin.get("/pengguna", async (_req, res) => {
  res.json(await daftarPengguna());
});
ruteAdmin.post("/pengguna", async (req, res) => {
  res.status(201).json(await buatPengguna(res.locals.pengguna.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.get("/pengguna/:id", async (req, res) => {
  res.json(await ambilPengguna(req.params.id));
});
ruteAdmin.put("/pengguna/:id", async (req, res) => {
  res.json(await ubahPengguna(res.locals.pengguna.id, req.params.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.put("/pengguna/:id/status", async (req, res) => {
  const { aktif } = skemaStatusAkun.parse(req.body);
  res.json(await aturStatusAkun(res.locals.pengguna.id, req.params.id, aktif));
});
ruteAdmin.post("/pengguna/:id/tautan-sandi", async (req, res) => {
  res.status(201).json(await tautanSandiBaru(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.get("/tahun-akademik", async (_req, res) => {
  res.json(await daftarTahunAkademik());
});
ruteAdmin.post("/tahun-akademik", async (req, res) => {
  await buatTahunAkademik(res.locals.pengguna.id, skemaTahunAkademik.parse(req.body));
  res.status(201).json(await daftarTahunAkademik());
});
ruteAdmin.put("/semester/:id", async (req, res) => {
  await ubahSemester(res.locals.pengguna.id, req.params.id, skemaRentang.parse(req.body));
  res.json(await daftarTahunAkademik());
});
ruteAdmin.post("/semester/:id/aktifkan", async (req, res) => {
  await aktifkanSemester(res.locals.pengguna.id, req.params.id);
  res.json(await daftarTahunAkademik());
});
ruteAdmin.get("/dosen", async (_req, res) => {
  res.json(await daftarDosenAktif());
});
ruteAdmin.get("/mata-kuliah", async (_req, res) => {
  res.json(await daftarMataKuliah());
});
ruteAdmin.post("/mata-kuliah", async (req, res) => {
  await simpanMataKuliah(res.locals.pengguna.id, null, skemaMataKuliah.parse(req.body));
  res.status(201).json(await daftarMataKuliah());
});
ruteAdmin.put("/mata-kuliah/:id", async (req, res) => {
  await simpanMataKuliah(res.locals.pengguna.id, req.params.id, skemaMataKuliah.parse(req.body));
  res.json(await daftarMataKuliah());
});
ruteAdmin.delete("/mata-kuliah/:id", async (req, res) => {
  await hapusMataKuliah(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});
ruteAdmin.post("/kelas", async (req, res) => {
  res.status(201).json(await buatKelas(res.locals.pengguna.id, skemaKelas.parse(req.body)));
});
ruteAdmin.put("/kelas/:id", async (req, res) => {
  await ubahKelas(res.locals.pengguna.id, req.params.id, skemaUbahKelas.parse(req.body));
  res.status(204).end();
});
ruteAdmin.delete("/kelas/:id", async (req, res) => {
  await hapusKelas(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});
ruteAdmin.get("/kelas/:id/peserta", async (req, res) => {
  res.json(await pesertaKelas(req.params.id));
});
ruteAdmin.put("/kelas/:id/peserta", async (req, res) => {
  res.json(await aturPeserta(res.locals.pengguna.id, req.params.id, skemaPesertaKelas.parse(req.body).mahasiswaId));
});
ruteAdmin.put("/kelas/:id/nilai-diumumkan", async (req, res) => {
  await tandaiNilai(res.locals.pengguna.id, req.params.id, skemaNilaiDiumumkan.parse(req.body).diumumkan);
  res.status(204).end();
});
ruteAdmin.get("/pertanyaan-kuesioner", async (_req, res) => {
  res.json(await daftarPertanyaan());
});
ruteAdmin.put("/pertanyaan-kuesioner", async (req, res) => {
  res.json(await simpanPertanyaan(res.locals.pengguna.id, skemaPertanyaan.parse(req.body).pertanyaan));
});
ruteAdmin.get("/kuesioner", async (_req, res) => {
  res.json(await daftarKuesioner());
});
ruteAdmin.post("/kuesioner", async (req, res) => {
  res.status(201).json(await bukaKuesioner(res.locals.pengguna.id, skemaBukaKuesioner.parse(req.body)));
});
ruteAdmin.get("/kuesioner/:id", async (req, res) => {
  res.json(await rinciPeriode(req.params.id));
});
ruteAdmin.put("/kuesioner/:id", async (req, res) => {
  res.json(await ubahTutup(res.locals.pengguna.id, req.params.id, skemaTutupKuesioner.parse(req.body).tutup));
});
ruteAdmin.delete("/kuesioner/:id", async (req, res) => {
  await batalkanKuesioner(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});
ruteAdmin.post("/kuesioner/:id/tutup", async (req, res) => {
  res.json(await tutupSekarang(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.post("/kuesioner/:id/terbitkan", async (req, res) => {
  res.json(await terbitkanHasil(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.put("/kuesioner/:id/tindak-lanjut/:aspek", async (req, res) => {
  const aspek = z10.enum(DAFTAR_ASPEK).parse(req.params.aspek);
  res.json(await simpanRencana(res.locals.pengguna.id, req.params.id, aspek, skemaRencanaKepuasan.parse(req.body)));
});
ruteAdmin.get("/bukti", async (_req, res) => {
  res.json(await petaBukti(res.locals.pengguna));
});
ruteAdmin.put("/bukti/pengaturan", async (req, res) => {
  res.json(await aturAkreditasi(res.locals.pengguna.id, skemaPengaturanAkreditasi.parse(req.body)));
});
ruteAdmin.get("/bukti/:nomor", async (req, res) => {
  res.json(await rinciElemen(res.locals.pengguna, nomorElemen.parse(req.params.nomor)));
});
ruteAdmin.put("/bukti/:nomor", async (req, res) => {
  res.json(await nilaiElemen(res.locals.pengguna, nomorElemen.parse(req.params.nomor), skemaNilaiElemen.parse(req.body)));
});
ruteAdmin.post("/bukti/:nomor/dokumen", async (req, res) => {
  res.status(201).json(await tambahBukti(res.locals.pengguna, nomorElemen.parse(req.params.nomor), skemaBuktiTambahan.parse(req.body).dokumenId));
});
ruteAdmin.delete("/bukti/:nomor/dokumen/:id", async (req, res) => {
  res.json(await lepasBukti(res.locals.pengguna, nomorElemen.parse(req.params.nomor), req.params.id));
});
ruteAdmin.get("/ekspor", async (req, res) => {
  res.json(await isiEkspor(res.locals.pengguna, skemaEksporDkps.parse(req.query).ts));
});
ruteAdmin.get("/ekspor/dkps", async (req, res) => {
  const { isi, nama: nama2 } = await eksporDkps(res.locals.pengguna, skemaEksporDkps.parse(req.query).ts);
  res.attachment(nama2).type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(isi);
});
ruteAdmin.get("/ekspor/bukti", async (req, res) => {
  await alirkanBukti(res.locals.pengguna, skemaEksporZip.parse(req.query), res);
});
ruteAdmin.get("/kriteria", async (_req, res) => {
  res.json(await daftarKriteria());
});
ruteAdmin.get("/jenis-dokumen", async (_req, res) => {
  res.json(await daftarJenis());
});
ruteAdmin.post("/jenis-dokumen", async (req, res) => {
  await simpanJenis(res.locals.pengguna.id, null, skemaJenisDokumen.parse(req.body));
  res.status(201).json(await daftarJenis());
});
ruteAdmin.put("/jenis-dokumen/:id", async (req, res) => {
  await simpanJenis(res.locals.pengguna.id, req.params.id, skemaJenisDokumen.parse(req.body));
  res.json(await daftarJenis());
});
ruteAdmin.get("/dokumen-prodi", async (_req, res) => {
  res.json(await dokumenProdi(res.locals.pengguna));
});
ruteAdmin.post("/dokumen-prodi", async (req, res) => {
  const p = res.locals.pengguna;
  const hasil2 = await denganUpload(req, (isian3, file) => buatDokumen(p, { modul: "PRODI" }, skemaUploadBaru.parse(isian3), file));
  res.status(201).json(hasil2);
});
ruteAdmin.get("/perlu-diperiksa", async (_req, res) => {
  res.json(await antreanPeriksa(res.locals.pengguna));
});
ruteAdmin.post("/versi/:id/putusan", async (req, res) => {
  res.json(await putuskan(res.locals.pengguna, req.params.id, skemaPutusan.parse(req.body)));
});
ruteAdmin.get("/sampah", async (_req, res) => {
  res.json(await daftarSampah());
});
ruteAdmin.post("/sampah/:id/pulihkan", async (req, res) => {
  await pulihkanDokumen(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.delete("/sampah/:id", async (req, res) => {
  await hapusPermanen(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.get("/surat", async (req, res) => {
  const { status: status2 } = z10.object({ status: z10.enum(DAFTAR_STATUS_SURAT).optional() }).parse(req.query);
  res.json(await daftarSurat(res.locals.pengguna, { semua: true, ...status2 && { status: [status2] } }));
});
ruteAdmin.get("/surat/:id/pratinjau", async (req, res) => {
  const pdf = await pratinjau2(res.locals.pengguna, req.params.id);
  res.type("application/pdf").setHeader("Content-Disposition", 'inline; filename="pratinjau.pdf"').send(pdf);
});
ruteAdmin.post("/surat/:id/setujui", async (req, res) => {
  res.json(await setujuiSurat(res.locals.pengguna, req.params.id, skemaSetujuiSurat.parse(req.body).sidik));
});
ruteAdmin.post("/surat/:id/kembalikan", async (req, res) => {
  res.json(await kembalikanSurat(res.locals.pengguna, req.params.id, skemaKembalikanSurat.parse(req.body).catatan));
});
ruteAdmin.post("/surat/:id/buat-file", async (req, res) => {
  res.json(await buatUlangFile(res.locals.pengguna, req.params.id));
});
ruteAdmin.post("/surat/:id/terbitkan", async (req, res) => {
  const p = res.locals.pengguna;
  res.json(await denganUpload(req, (isian3, file) => terbitkanSurat(p, req.params.id, skemaTerbitkanSurat.parse(isian3), file)));
});
ruteAdmin.post("/surat/:id/batalkan", async (req, res) => {
  res.json(await batalkanSurat(res.locals.pengguna, req.params.id, skemaBatalkanSurat.parse(req.body).alasan));
});
ruteAdmin.get("/jenis-surat", async (_req, res) => {
  res.json(await daftarJenisSurat());
});
ruteAdmin.post("/jenis-surat", async (req, res) => {
  res.status(201).json(await simpanJenisSurat(res.locals.pengguna.id, null, skemaJenisSurat.parse(req.body)));
});
ruteAdmin.get("/jenis-surat/:id", async (req, res) => {
  res.json(await bacaJenisSurat(req.params.id));
});
ruteAdmin.put("/jenis-surat/:id", async (req, res) => {
  res.json(await simpanJenisSurat(res.locals.pengguna.id, req.params.id, skemaJenisSurat.parse(req.body)));
});
ruteAdmin.get("/jenis-surat/:id/template", async (req, res, next) => {
  kirimFile(req, res, next, await fileTemplate(req.params.id));
});
ruteAdmin.post("/jenis-surat/:id/template", async (req, res) => {
  const { id: id5 } = res.locals.pengguna;
  res.json(await denganUpload(req, (_isian, file) => gantiTemplate(id5, req.params.id, file)));
});
ruteAdmin.put("/jenis-surat/:id/isian", async (req, res) => {
  res.json(await aturIsian(res.locals.pengguna.id, req.params.id, skemaDefinisiIsian.parse(req.body)));
});
ruteAdmin.put("/jenis-surat/:id/arsip", async (req, res) => {
  res.json(await aturArsip(res.locals.pengguna.id, req.params.id, skemaArsipSurat.parse(req.body)));
});
ruteAdmin.get("/buku-nomor", async (req, res) => {
  res.json(await bukuNomor(skemaCariNomor.parse(req.query)));
});
ruteAdmin.get("/buku-nomor/ekspor", async (req, res) => {
  const { isi, nama: nama2 } = await eksporBuku(res.locals.pengguna.id, skemaCariNomor.parse(req.query));
  res.attachment(nama2).type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(isi);
});
ruteAdmin.post("/buku-nomor", async (req, res) => {
  res.status(201).json(await catatNomor(res.locals.pengguna.id, skemaCatatNomor.parse(req.body)));
});
ruteAdmin.put("/buku-nomor/:id", async (req, res) => {
  res.json(await ubahNomor(res.locals.pengguna.id, req.params.id, skemaUbahNomor.parse(req.body)));
});
ruteAdmin.post("/buku-nomor/:id/batalkan", async (req, res) => {
  res.json(await batalkanNomor(res.locals.pengguna.id, req.params.id, skemaBatalkanSurat.parse(req.body).alasan));
});
ruteAdmin.get("/surat-masuk", async (req, res) => {
  res.json(await daftarSuratMasuk(skemaCariMasuk.parse(req.query)));
});
ruteAdmin.post("/surat-masuk", async (req, res) => {
  const { id: id5 } = res.locals.pengguna;
  res.status(201).json(await denganUpload(req, (isian3, file) => catatSuratMasuk(id5, skemaSuratMasuk.parse(isian3), file)));
});
ruteAdmin.get("/surat-masuk/file/:id", async (req, res, next) => {
  kirimFile(req, res, next, await bukaFileMasuk(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.get("/surat-masuk/:id", async (req, res) => {
  res.json(await bacaSuratMasuk(req.params.id));
});
ruteAdmin.put("/surat-masuk/:id", async (req, res) => {
  res.json(await ubahSuratMasuk(res.locals.pengguna.id, req.params.id, skemaSuratMasuk.parse(req.body)));
});
ruteAdmin.post("/surat-masuk/:id/file", async (req, res) => {
  const { id: id5 } = res.locals.pengguna;
  res.json(await denganUpload(req, (_isian, file) => gantiFileMasuk(id5, req.params.id, file)));
});
ruteAdmin.put("/surat-masuk/:id/tindak-lanjut", async (req, res) => {
  res.json(await tindakLanjuti(res.locals.pengguna.id, req.params.id, skemaTindakLanjut.parse(req.body)));
});
ruteAdmin.delete("/surat-masuk/:id", async (req, res) => {
  await pindahSampah(res.locals.pengguna.id, req.params.id, true);
  res.status(204).end();
});
ruteAdmin.post("/surat-masuk/:id/pulihkan", async (req, res) => {
  await pindahSampah(res.locals.pengguna.id, req.params.id, false);
  res.status(204).end();
});
ruteAdmin.get("/nomor-surat", async (_req, res) => {
  res.json(await bacaPengaturanNomor());
});
ruteAdmin.put("/nomor-surat", async (req, res) => {
  res.json(await aturFormatNomor(res.locals.pengguna.id, skemaPengaturanNomor.parse(req.body)));
});
ruteAdmin.put("/nomor-surat/terakhir", async (req, res) => {
  res.json(await aturNomorTerakhir(res.locals.pengguna.id, skemaNomorTerakhir.parse(req.body)));
});
ruteAdmin.post("/berita/:id/putusan", async (req, res) => {
  res.json(await putuskanBerita(res.locals.pengguna, req.params.id, skemaPutusanBerita.parse(req.body)));
});
ruteAdmin.get("/sampah-berita", async (_req, res) => {
  res.json(await sampahBerita());
});
ruteAdmin.post("/sampah-berita/:id/pulihkan", async (req, res) => {
  await pulihkanBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.delete("/sampah-berita/:id", async (req, res) => {
  await hapusBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.get("/agenda", async (_req, res) => {
  const [akanDatang, lewat] = await Promise.all([agendaAkanDatang(), agendaLewat()]);
  res.json({ akanDatang, lewat });
});
ruteAdmin.post("/agenda", async (req, res) => {
  await simpanAgenda(res.locals.pengguna.id, null, skemaAgenda.parse(req.body));
  res.status(204).end();
});
ruteAdmin.put("/agenda/:id", async (req, res) => {
  await simpanAgenda(res.locals.pengguna.id, req.params.id, skemaAgenda.parse(req.body));
  res.status(204).end();
});
ruteAdmin.delete("/agenda/:id", async (req, res) => {
  await hapusAgenda(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});
ruteAdmin.get("/website", async (_req, res) => {
  res.json(await bacaWebsite());
});
ruteAdmin.put("/website/pengaturan", async (req, res) => {
  res.json(await aturWebsite(res.locals.pengguna.id, skemaPengaturanWebsite.parse(req.body)));
});
ruteAdmin.put("/website/kurikulum", async (req, res) => {
  res.json(await aturKurikulum(res.locals.pengguna.id, skemaKurikulumWebsite.parse(req.body)));
});
ruteAdmin.put("/website/dokumen", async (req, res) => {
  res.json(await aturDokumenWebsite(res.locals.pengguna.id, skemaTampil.parse(req.body).tampil));
});
ruteAdmin.put("/website/kepuasan", async (req, res) => {
  res.json(await aturKepuasanWebsite(res.locals.pengguna.id, skemaTampil.parse(req.body).tampil));
});
ruteAdmin.put("/website/urutan-dosen", async (req, res) => {
  res.json(await urutkanDosen(res.locals.pengguna.id, skemaUrutanDosen.parse(req.body).dosenId));
});
ruteAdmin.put("/website/dosen/:id", async (req, res) => {
  res.json(await aturDosen(res.locals.pengguna.id, req.params.id, skemaDosenWebsite.parse(req.body)));
});
ruteAdmin.get("/website/halaman/:alamat", async (req, res) => {
  res.json(await bacaHalaman(req.params.alamat));
});
ruteAdmin.put("/website/halaman/:alamat", async (req, res) => {
  res.json(await simpanHalaman(res.locals.pengguna, req.params.alamat, skemaHalamanWebsite.parse(req.body)));
});
ruteAdmin.post("/website/halaman/:alamat/tarik", async (req, res) => {
  res.json(await tarikHalaman(res.locals.pengguna, req.params.alamat));
});
ruteAdmin.delete("/website/halaman/:alamat/draf", async (req, res) => {
  res.json(await buangDraf(res.locals.pengguna, req.params.alamat));
});
ruteAdmin.get("/cadangan", async (_req, res) => {
  res.json(await keadaanCadangan());
});
ruteAdmin.get("/riwayat", async (req, res) => {
  const { sebelum } = z10.object({ sebelum: z10.string().regex(/^\d{1,18}$/).transform(BigInt).optional() }).parse(req.query);
  res.json(await daftarRiwayat(sebelum));
});

// src/rute/v1/arsip.ts
import { Router as Router3 } from "express";
import { z as z11 } from "zod";
var ruteArsip = Router3();
var pengisi2 = wajibPeran("DOSEN", "ADMIN");
ruteArsip.get("/dokumen", async (req, res) => {
  res.json(await cariDokumen(res.locals.pengguna, skemaCariDokumen.parse(req.query)));
});
ruteArsip.get("/dokumen/pilihan", async (_req, res) => {
  res.json(await pilihanSaringan(res.locals.pengguna));
});
ruteArsip.get("/dokumen/:id", async (req, res) => {
  res.json(await rinciDokumen(res.locals.pengguna, req.params.id));
});
ruteArsip.patch("/dokumen/:id", pengisi2, async (req, res) => {
  res.json(await ubahDokumen(res.locals.pengguna, req.params.id, skemaUbahDokumen.parse(req.body)));
});
ruteArsip.delete("/dokumen/:id", pengisi2, async (req, res) => {
  await buangDokumen(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/ajukan", pengisi2, async (req, res) => {
  res.json(await ajukan(res.locals.pengguna, req.params.id));
});
ruteArsip.post("/dokumen/:id/kelas", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await tujuanKelas(p, skemaKaitkanKelas.parse(req.body).kelasId);
  res.json(await kaitkan(p, req.params.id, tujuan));
});
ruteArsip.delete("/dokumen/:id/kelas/:kelasId", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  await lepas(p, req.params.id, await tujuanKelas(p, req.params.kelasId));
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/kegiatan", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await tujuanKegiatan(p, skemaKaitkanKegiatan.parse(req.body).kegiatanId);
  res.json(await kaitkan(p, req.params.id, tujuan));
});
ruteArsip.delete("/dokumen/:id/kegiatan/:kegiatanId", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  await lepas(p, req.params.id, await tujuanKegiatan(p, req.params.kegiatanId));
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/versi", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  const id5 = req.params.id;
  await pastikanKelolaDokumen(p, id5);
  const hasil2 = await denganUpload(req, (isian3, file) => tambahVersi(p, id5, skemaUploadVersi.parse(isian3), file));
  res.status(201).json(hasil2);
});
ruteArsip.get("/versi/:id/file", async (req, res, next) => {
  kirimFile(req, res, next, await bukaFile(res.locals.pengguna, req.params.id));
});
ruteArsip.get("/kelas", pengisi2, async (req, res) => {
  const { semesterId: semesterId2, milikSaya } = z11.object({ semesterId: z11.string().max(64).optional(), milikSaya: z11.enum(["ya"]).optional() }).parse(req.query);
  const p = res.locals.pengguna;
  const milik = milikSaya ? { pengampu: { some: { dosen: { userId: p.id } } } } : {};
  res.json(await daftarKelas({ AND: [kelasKelolaan(p), milik, semesterId2 ? { semesterId: semesterId2 } : {}] }));
});
ruteArsip.get("/kelas/:id", pengisi2, async (req, res) => {
  res.json(await rinciKelas(res.locals.pengguna, req.params.id));
});
ruteArsip.post("/kelas/:id/dokumen", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await tujuanKelas(p, req.params.id);
  const hasil2 = await denganUpload(req, (isian3, file) => buatDokumen(p, tujuan, skemaUploadBaru.parse(isian3), file));
  res.status(201).json(hasil2);
});
ruteArsip.get("/kegiatan", pengisi2, async (req, res) => {
  const { jenis, milikSaya } = z11.object({ jenis: z11.enum(DAFTAR_JENIS_KEGIATAN), milikSaya: z11.enum(["ya"]).optional() }).parse(req.query);
  res.json(await daftarKegiatan(res.locals.pengguna, jenis, !!milikSaya));
});
ruteArsip.get("/kegiatan/pilihan-anggota", pengisi2, async (_req, res) => {
  res.json(await pilihanAnggota(res.locals.pengguna));
});
ruteArsip.post("/kegiatan", pengisi2, async (req, res) => {
  res.status(201).json(await buatKegiatan(res.locals.pengguna, skemaKegiatan.parse(req.body)));
});
ruteArsip.get("/kegiatan/:id", pengisi2, async (req, res) => {
  res.json(await rinciKegiatan(res.locals.pengguna, req.params.id));
});
ruteArsip.put("/kegiatan/:id", pengisi2, async (req, res) => {
  await ubahKegiatan(res.locals.pengguna, req.params.id, skemaKegiatan.parse(req.body));
  res.status(204).end();
});
ruteArsip.delete("/kegiatan/:id", pengisi2, async (req, res) => {
  await hapusKegiatan(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteArsip.post("/kegiatan/:id/dokumen", pengisi2, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await tujuanKegiatan(p, req.params.id);
  const hasil2 = await denganUpload(req, (isian3, file) => buatDokumen(p, tujuan, skemaUploadBaru.parse(isian3), file));
  res.status(201).json(hasil2);
});
var khususDosen = wajibPeran("DOSEN");
ruteArsip.get("/dokumen-saya", khususDosen, async (_req, res) => {
  res.json(await dokumenSaya(res.locals.pengguna));
});
ruteArsip.post("/dokumen-saya", khususDosen, async (req, res) => {
  const p = res.locals.pengguna;
  const hasil2 = await denganUpload(req, (isian3, file) => buatDokumen(p, { modul: "DOSEN" }, skemaUploadBaru.parse(isian3), file));
  res.status(201).json(hasil2);
});
ruteArsip.get("/semester", pengisi2, async (_req, res) => {
  res.json(await daftarSemester());
});

// src/rute/v1/evaluasi.ts
import { Router as Router4 } from "express";
var ruteEvaluasi = Router4();
ruteEvaluasi.get("/kuesioner", wajibPeran("MAHASISWA"), async (_req, res) => {
  res.json(await kuesionerSaya(res.locals.pengguna));
});
ruteEvaluasi.post("/kuesioner/:id/jawaban", wajibPeran("MAHASISWA"), async (req, res) => {
  await kirimJawaban(res.locals.pengguna, req.params.id, skemaJawaban.parse(req.body));
  res.status(204).end();
});
ruteEvaluasi.get("/evaluasi", async (_req, res) => {
  res.json(await hasilUmum());
});
ruteEvaluasi.get("/evaluasi/saya", wajibPeran("DOSEN"), async (_req, res) => {
  res.json(await evaluasiSaya(res.locals.pengguna));
});

// src/rute/v1/berita.ts
import { Router as Router5 } from "express";
var ruteBerita = Router5();
ruteBerita.use(wajibPeran("ADMIN", "DOSEN"));
ruteBerita.get("/", async (req, res) => {
  res.json(await daftarBerita(res.locals.pengguna, req.query.milikSaya === "ya"));
});
ruteBerita.post("/", async (req, res) => {
  res.status(201).json(await simpanBerita(res.locals.pengguna, null, skemaBerita.parse(req.body)));
});
ruteBerita.get("/:id", async (req, res) => {
  res.json(await rinciBerita(res.locals.pengguna, req.params.id));
});
ruteBerita.put("/:id", async (req, res) => {
  res.json(await simpanBerita(res.locals.pengguna, req.params.id, skemaBerita.parse(req.body)));
});
ruteBerita.post("/:id/tarik", async (req, res) => {
  res.json(await tarikBerita(res.locals.pengguna, req.params.id));
});
ruteBerita.delete("/:id", async (req, res) => {
  await buangBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});

// src/rute/v1/gambar.ts
import { Router as Router6 } from "express";
var ruteGambar = Router6();
ruteGambar.post("/", wajibPeran("ADMIN", "DOSEN"), async (req, res) => {
  const p = res.locals.pengguna;
  res.status(201).json(await denganUpload(req, (_isian, file) => simpanGambar(p, file)));
});
ruteGambar.get("/:id", async (req, res, next) => {
  kirimGambar(res, next, await bukaGambar(gambarTerlihat(res.locals.pengguna), req.params.id, req.query.ukuran === "kecil" ? "kecil" : "besar"));
});

// src/rute/v1/publik.ts
import { Router as Router7 } from "express";
import { z as z12 } from "zod";
var rutePublik = Router7();
function batasiLaju(perMenit, pesan) {
  const hitungan = /* @__PURE__ */ new Map();
  setInterval(() => hitungan.clear(), 6e4).unref();
  return (req, _res, next) => {
    const n = (hitungan.get(req.ip ?? "") ?? 0) + 1;
    hitungan.set(req.ip ?? "", n);
    if (n > perMenit) throw new GalatAplikasi(429, "TERLALU_SERING", pesan);
    next();
  };
}
rutePublik.get("/surat/:kode", batasiLaju(30, "Terlalu banyak pengecekan. Coba lagi satu menit lagi."), async (req, res) => {
  const kode = String(req.params.kode).toLowerCase();
  if (!/^[a-z0-9]{20}$/.test(kode)) throw tidakDitemukan("Surat dengan kode ini");
  res.json(await cekSurat(kode));
});
var boleh = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-cache");
  next();
};
rutePublik.get("/website", boleh, async (_req, res) => {
  res.json(await kerangkaWebsite());
});
rutePublik.get("/halaman/:alamat", boleh, async (req, res) => {
  res.json(await halamanPublik(String(req.params.alamat)));
});
rutePublik.get("/dosen", boleh, async (_req, res) => {
  res.json(await daftarDosenPublik());
});
rutePublik.get("/dosen/:alamat", boleh, async (req, res) => {
  res.json(await dosenPublik(String(req.params.alamat)));
});
rutePublik.get("/kurikulum", boleh, async (_req, res) => {
  res.json(await kurikulumPublik());
});
rutePublik.get("/berita", boleh, async (req, res) => {
  res.json(await daftarBeritaPublik(z12.coerce.number().int().min(1).max(1e3).catch(1).parse(req.query.halaman)));
});
rutePublik.get("/berita/:alamat", boleh, async (req, res) => {
  res.json(await beritaPublik(String(req.params.alamat)));
});
rutePublik.get("/kepuasan", boleh, async (_req, res) => {
  res.json(await kepuasanPublik());
});
rutePublik.get("/agenda", boleh, async (_req, res) => {
  res.json(await agendaPublik());
});
rutePublik.get("/dokumen", boleh, async (_req, res) => {
  res.json(await dokumenWebsite());
});
rutePublik.get("/dokumen/:id/file", batasiLaju(60, "Terlalu banyak download. Coba lagi satu menit lagi."), async (req, res, next) => {
  kirimFile(req, res, next, await bukaDokumenPublik(String(req.params.id)));
});
rutePublik.get("/gambar/:id", async (req, res, next) => {
  const { ukuran } = z12.object({ ukuran: z12.enum(["besar", "kecil", "pratinjau"]).catch("besar") }).parse(req.query);
  kirimGambar(res, next, await bukaGambar(gambarPublik, String(req.params.id), ukuran), true);
});

// src/rute/v1/saya.ts
import { APIError as APIError2 } from "better-auth/api";
import { fromNodeHeaders as fromNodeHeaders2 } from "better-auth/node";
import { Router as Router8 } from "express";
var ruteSaya = Router8();
ruteSaya.get("/", async (_req, res) => {
  res.json(await saya(res.locals.pengguna.id));
});
ruteSaya.patch("/profil", async (req, res) => {
  res.json(await ubahProfilSendiri(res.locals.pengguna.id, skemaProfilSendiri.parse(req.body)));
});
ruteSaya.get("/profil-publik", async (_req, res) => {
  res.json(await profilPublikSaya(res.locals.pengguna));
});
ruteSaya.put("/profil-publik", async (req, res) => {
  res.json(await simpanProfilPublik(res.locals.pengguna, skemaProfilPublik.parse(req.body)));
});
ruteSaya.post("/sandi", async (req, res) => {
  const { sandiLama, sandiBaru } = skemaGantiSandi.parse(req.body);
  const { id: id5 } = res.locals.pengguna;
  try {
    const { headers } = await auth.api.changePassword({
      headers: fromNodeHeaders2(req.headers),
      body: { currentPassword: sandiLama, newPassword: sandiBaru, revokeOtherSessions: true },
      returnHeaders: true
    });
    res.setHeader("Set-Cookie", headers.getSetCookie());
  } catch (e) {
    if (e instanceof APIError2 && e.body?.code === "INVALID_PASSWORD")
      throw new GalatAplikasi(422, "SANDI_SALAH", "Password yang sekarang tidak cocok.", {
        sandiLama: "Password yang sekarang tidak cocok"
      });
    throw e;
  }
  await catat(db, { pelakuId: id5, aksi: "pengguna.sandi_diganti", objek: "pengguna", objekId: id5 });
  res.status(204).end();
});

// src/rute/v1/surat.ts
import { Router as Router9 } from "express";
var ruteSurat = Router9();
ruteSurat.get("/", async (_req, res) => {
  res.json(await daftarSurat(res.locals.pengguna, { semua: false }));
});
ruteSurat.post("/", async (req, res) => {
  res.status(201).json(await ajukanSurat(res.locals.pengguna, skemaAjukanSurat.parse(req.body)));
});
ruteSurat.get("/jenis", async (_req, res) => {
  res.json(await pilihanJenis(res.locals.pengguna));
});
ruteSurat.get("/jenis/:id", async (req, res) => {
  res.json(await formulir(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/file/:id", async (req, res, next) => {
  kirimFile(req, res, next, await bukaFileSurat(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/:id", async (req, res) => {
  res.json(await rinciSurat(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/:id/perbaikan", async (req, res) => {
  res.json(await formulirPerbaikan(res.locals.pengguna, req.params.id));
});
ruteSurat.put("/:id", async (req, res) => {
  res.json(await perbaikiSurat(res.locals.pengguna, req.params.id, skemaPerbaikiSurat.parse(req.body).isian));
});
ruteSurat.post("/:id/tarik", async (req, res) => {
  res.json(await tarikSurat(res.locals.pengguna, req.params.id));
});

// src/app.ts
var AUTH_DIBUKA = /* @__PURE__ */ new Set(["/sign-in/email", "/sign-out", "/reset-password"]);
var tolakAsalLain = (req, _res, next) => {
  const asal = req.headers.origin;
  if (!["GET", "HEAD"].includes(req.method) && asal && asal !== konfigurasi.APP_URL)
    throw new GalatAplikasi(403, "ASAL_DITOLAK", "Permintaan ini tidak berasal dari website prodi.");
  next();
};
function buatApp() {
  const app = express2();
  app.set("trust proxy", "loopback");
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: konfigurasi.APP_URL.startsWith("https:") ? [] : null } },
    // Subdomain lain di domain yang sama bukan milik website ini
    strictTransportSecurity: { maxAge: 31536e3, includeSubDomains: false }
  }));
  if (konfigurasi.TAMPIL_DI_GOOGLE === "tidak")
    app.use((_req, res, next) => {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      next();
    });
  app.use((req, res, next) => {
    req.headers["x-real-ip"] = req.ip;
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.get("/api/v1/kesehatan", async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "baik" });
  });
  const authHandler = toNodeHandler(auth);
  app.post("/api/v1/auth/*jalur", tolakAsalLain, (req, res, next) => {
    if (!AUTH_DIBUKA.has(req.path.slice("/api/v1/auth".length))) return next();
    return authHandler(req, res);
  });
  app.use("/api/v1/publik", rutePublik);
  const v1 = express2.Router();
  v1.use(tolakAsalLain, wajibMasuk, express2.json({ limit: "400kb" }));
  v1.use("/saya", ruteSaya);
  v1.use("/admin", wajibPeran("ADMIN"), ruteAdmin);
  v1.use("/gambar", ruteGambar);
  v1.use("/berita", ruteBerita);
  v1.use("/surat", ruteSurat);
  v1.use(ruteEvaluasi);
  v1.use(ruteArsip);
  app.use("/api/v1", v1);
  app.use("/api", () => {
    throw tidakDitemukan("Alamat ini");
  });
  app.use(konfigurasi.WEB_DIST ? buatRuteHalaman(konfigurasi.WEB_DIST) : () => {
    throw tidakDitemukan("Alamat ini");
  });
  app.use(tanganiGalat);
  return app;
}

// src/server.ts
await siapkanPenyimpanan();
var server = buatApp().listen(konfigurasi.API_PORT, "127.0.0.1", (galat) => {
  if (galat) throw galat;
  console.log(`API berjalan di http://127.0.0.1:${konfigurasi.API_PORT}`);
});
server.requestTimeout = 15 * 6e4;
for (const sinyal of ["SIGINT", "SIGTERM"])
  process.once(sinyal, () => {
    server.close(() => void db.$disconnect().then(() => process.exit(0)));
    server.closeIdleConnections();
  });
