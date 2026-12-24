import { z } from "zod";
import type { ModulDokumen } from "./arsip.ts";

/*
 * Tulisan (isi berita dan halaman) disimpan sebagai struktur, bukan HTML. Bentuknya mengikuti
 * dokumen Tiptap di web, tetapi hanya bagian yang tercantum di sini yang diterima.
 */

const teks = z.string().max(20_000);
/** Link keluar, email, telepon, atau halaman di website ini. Selain itu ditolak, termasuk `javascript:`. */
export const LINK_AMAN = /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+\d][\d\s-]*|\/(?![/\\])[^\s]*)$/i;
const tanda = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bold") }),
  z.object({ type: z.literal("italic") }),
  z.object({ type: z.literal("link"), attrs: z.object({ href: z.string().max(1000).regex(LINK_AMAN, "Ada link yang tidak bisa dipakai") }) }),
]);
const sebaris = z.array(z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: teks.min(1), marks: z.array(tanda).max(3).optional() }),
  z.object({ type: z.literal("hardBreak") }),
])).max(2000).optional();

const paragraf = z.object({ type: z.literal("paragraph"), content: sebaris });
const subjudul = z.object({ type: z.literal("heading"), attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }), content: sebaris });
const kutipan = z.object({ type: z.literal("blockquote"), content: z.array(paragraf).min(1).max(50) });
const gambar = z.object({
  type: z.literal("gambar"),
  attrs: z.object({
    id: z.string().min(1).max(40),
    alt: z.string().trim().min(3, "Setiap foto perlu keterangan singkat untuk pembaca layar").max(250),
    keterangan: z.string().trim().max(250).nullish().transform((v) => v || null),
    // Diisi server menurut file aslinya
    lebar: z.number().int().positive().default(1),
    tinggi: z.number().int().positive().default(1),
  }),
});
type Butir = { type: "listItem"; content: (z.infer<typeof paragraf> | Daftar)[] };
type Daftar = { type: "bulletList" | "orderedList"; content: Butir[] };
const daftar: z.ZodType<Daftar> = z.object({
  type: z.enum(["bulletList", "orderedList"]),
  content: z.array(z.object({ type: z.literal("listItem"), content: z.array(z.union([paragraf, z.lazy(() => daftar)])).min(1).max(100) })).min(1).max(300),
});
const blok = z.union([paragraf, subjudul, kutipan, gambar, daftar]);
export type SimpulTeks = NonNullable<z.infer<typeof sebaris>>[number];
export type Blok = z.infer<typeof blok>;
export interface Tulisan { type: "doc"; content: Blok[] }

const KEDALAMAN_MAKS = 14;
const terlaluDalam = (v: unknown, n = 0): boolean =>
  n > KEDALAMAN_MAKS * 2 || (typeof v === "object" && v !== null && Object.values(v).some((x) => terlaluDalam(x, n + 1)));

/** Pesan pertama ditampilkan apa adanya, karena letak kesalahannya di dalam struktur tidak berarti bagi penulis. */
export const skemaTulisan = z.unknown().transform((v, ctx): Tulisan => {
  const tolak = (message: string) => { ctx.addIssue({ code: "custom", message }); return z.NEVER; };
  if (terlaluDalam(v)) return tolak("Daftar di dalam tulisan ini terlalu bertingkat");
  const h = z.object({ type: z.literal("doc"), content: z.array(blok).max(500, "Tulisan ini terlalu panjang") }).safeParse(v);
  if (h.success) return h.data as Tulisan;
  const pesan = (i: readonly z.core.$ZodIssue[]): string | undefined =>
    i.map((x) => (x.code === "invalid_union" ? x.errors.map(pesan).find(Boolean) : /^(Ada|Setiap|Tulisan) /.test(x.message) ? x.message : undefined)).find(Boolean);
  return tolak(pesan(h.error.issues) ?? "Tulisan ini memuat bagian yang tidak bisa disimpan. Hapus bagian yang ditempel dari tempat lain, lalu tulis ulang");
});

export const gambarDi = (t: Tulisan | null) => (t?.content ?? []).flatMap((b) => (b.type === "gambar" ? [b.attrs.id] : []));
/** Editor yang dikosongkan masih menyisakan satu paragraf tanpa isi. */
export const tulisanKosong = (t: Tulisan | null) => !JSON.stringify(t?.content ?? []).match(/"type":"(text|gambar)"/);

/** Seluruh teksnya dalam satu baris, untuk ringkasan. */
export const teksTulisan = (t: Tulisan) => {
  const ambil = (v: unknown): string => {
    if (Array.isArray(v)) return v.map(ambil).join("");
    const s = v as { type: string; text?: string; content?: unknown[] };
    if (s.type === "text") return s.text!;
    return s.content ? `${ambil(s.content)}${["paragraph", "heading"].includes(s.type) ? " " : ""}` : " ";
  };
  return ambil(t.content).replace(/\s+/g, " ").trim();
};

// Isian kaprodi dan dosen

const opsional = (maks: number, pesan = "Terlalu panjang") => z.string().trim().max(maks, pesan).nullish().transform((v) => v || null);
const link = (cocok: (u: URL) => boolean, pesan: string) =>
  z.string().trim().max(500, "Link terlalu panjang").nullish().transform((v) => v || null)
    .refine((v) => {
      if (!v) return true;
      try {
        const u = new URL(v);
        return /^https?:$/.test(u.protocol) && cocok(u);
      } catch {
        return false;
      }
    }, pesan);

export const skemaHalamanWebsite = z.object({ isi: skemaTulisan, terbitkan: z.boolean() });

export const skemaPengaturanWebsite = z.object({
  pengantar: opsional(250, "Paling panjang 250 karakter"),
  alamat: opsional(300),
  email: opsional(190).pipe(z.email("Tulis alamat email yang lengkap").nullable()),
  telepon: opsional(20).refine((v) => !v || /^[+\d][\d\s-]{7,19}$/.test(v), "Nomor telepon berisi 8–20 angka"),
  jamLayanan: opsional(150),
  peta: link((u) => u.protocol === "https:", "Tempel link lengkap dari Google Maps, diawali https://"),
  instagram: link((u) => /(^|\.)instagram\.com$/.test(u.hostname), "Tempel link Instagram lengkap, diawali https://"),
  youtube: link((u) => /(^|\.)youtube\.com$/.test(u.hostname), "Tempel link YouTube lengkap, diawali https://"),
});
export type PengaturanWebsite = z.infer<typeof skemaPengaturanWebsite>;

export const skemaKurikulumWebsite = z.object({
  tampil: z.boolean(),
  pengantar: opsional(500, "Paling panjang 500 karakter"),
  disembunyikan: z.array(z.string().min(1).max(40)).max(300),
});
export const skemaTampil = z.object({ tampil: z.boolean() });
export const skemaDosenWebsite = z.object({ disembunyikan: z.boolean() });
/** Semua dosen, dari yang tampil paling atas. */
export const skemaUrutanDosen = z.object({ dosenId: z.array(z.string().min(1).max(40)).min(1).max(200) });

const ORCID = /^(?:https?:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\/?$/i;
export const skemaProfilPublik = z.object({
  tampil: z.boolean(),
  emailTampil: z.boolean(),
  fotoId: z.string().min(1).max(40).nullable(),
  bidang: opsional(200),
  riwayat: opsional(1500, "Paling panjang 1.500 karakter"),
  sinta: link((u) => u.hostname.startsWith("sinta."), "Tempel link profil SINTA lengkap, diawali https://"),
  scholar: link((u) => u.hostname.startsWith("scholar.google."), "Tempel link profil Google Scholar lengkap, diawali https://"),
  orcid: z.string().trim().nullish().transform((v) => v || null)
    .refine((v) => !v || ORCID.test(v), "ORCID terdiri dari 16 angka, misalnya 0000-0002-1825-0097")
    .transform((v) => (v ? `https://orcid.org/${ORCID.exec(v)![1]!.toUpperCase()}` : null)),
});
export type DataProfilPublik = z.infer<typeof skemaProfilPublik>;

// Berita dan agenda

export const DAFTAR_STATUS_BERITA = ["DRAF", "DIAJUKAN", "DIKEMBALIKAN", "TERBIT"] as const;
export type StatusBerita = (typeof DAFTAR_STATUS_BERITA)[number];
export const LABEL_STATUS_BERITA: Record<StatusBerita, string> = { DRAF: "Draf", DIAJUKAN: "Menunggu diperiksa", DIKEMBALIKAN: "Perlu diperbaiki", TERBIT: "Terbit" };

/** Penanda perubahan. Dikirim balik supaya tidak ada yang menimpa atau menerbitkan isi yang belum dilihatnya. */
const revisi = z.number().int().min(0);
export const skemaBerita = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 huruf").max(160, "Judul paling panjang 160 karakter"),
  ringkasan: opsional(300, "Paling panjang 300 karakter"),
  isi: skemaTulisan,
  sampulId: z.string().min(1).max(40).nullable(),
  sampulAlt: opsional(250),
  atasNamaProdi: z.boolean(),
  /** SIMPAN tidak mengubah status. */
  lalu: z.enum(["SIMPAN", "AJUKAN", "TERBITKAN"]),
  revisi: revisi.default(0),
}).superRefine((b, ctx) => {
  const salah = (kolom: string, message: string) => ctx.addIssue({ code: "custom", path: [kolom], message });
  if (b.sampulId && (b.sampulAlt?.length ?? 0) < 3) salah("sampulAlt", "Tulis apa yang terlihat di foto");
  if (b.lalu !== "SIMPAN") for (const [k, p] of Object.entries(kekuranganBerita(b))) salah(k, p);
});
export type DataBerita = z.output<typeof skemaBerita>;
/** Yang masih harus dilengkapi sebelum berita boleh dilihat orang lain. */
export function kekuranganBerita(b: { ringkasan: string | null; isi: Tulisan | null }): Record<string, string> {
  return {
    ...((b.ringkasan?.length ?? 0) < 20 && { ringkasan: "Tulis ringkasan satu atau dua kalimat, minimal 20 karakter" }),
    ...(tulisanKosong(b.isi) && { isi: "Isi beritanya masih kosong" }),
  };
}

export const skemaPutusanBerita = z.discriminatedUnion("putusan", [
  z.object({ putusan: z.literal("TERBITKAN"), revisi }),
  z.object({ putusan: z.literal("KEMBALIKAN"), revisi, catatan: z.string("Tulis apa yang perlu diperbaiki").trim().min(5, "Tulis apa yang perlu diperbaiki").max(1000, "Catatan terlalu panjang") }),
]);

const tanggalAgenda = z.string("Pilih tanggal").regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal").refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "Pilih tanggal");
const jam = z.string().nullish().transform((v) => v || null).refine((v) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Tulis jam seperti 09:00");
export const skemaAgenda = z.object({
  judul: z.string().trim().min(5, "Nama kegiatan minimal 5 huruf").max(160, "Paling panjang 160 karakter"),
  tanggal: tanggalAgenda,
  sampai: z.preprocess((v) => v || null, tanggalAgenda.nullable()),
  jamMulai: jam,
  jamSelesai: jam,
  tempat: opsional(160),
  keterangan: opsional(1000, "Paling panjang 1.000 karakter"),
  tautan: link(() => true, "Tulis link lengkap, diawali https://"),
}).superRefine((a, ctx) => {
  if (a.sampai && a.sampai < a.tanggal) ctx.addIssue({ code: "custom", path: ["sampai"], message: "Tidak bisa sebelum tanggal mulai" });
  if (a.jamSelesai && !a.jamMulai) ctx.addIssue({ code: "custom", path: ["jamMulai"], message: "Isi jam mulainya dulu" });
  if (a.jamMulai && a.jamSelesai && (!a.sampai || a.sampai === a.tanggal) && a.jamSelesai <= a.jamMulai) ctx.addIssue({ code: "custom", path: ["jamSelesai"], message: "Harus setelah jam mulai" });
}).transform((a) => ({ ...a, sampai: a.sampai === a.tanggal ? null : a.sampai }));

// Bentuk jawaban API

export interface GambarRinci { id: string; lebar: number; tinggi: number }

export interface HalamanWebsiteRingkas { alamat: string; judul: string; petunjuk: string; terbitPada: string | null; adaDraf: boolean; diubahPada: string | null }
/** `isi` adalah yang disunting: draf bila ada, selain itu yang sedang terbit. */
export interface HalamanWebsiteRinci extends HalamanWebsiteRingkas { isi: Tulisan | null }
export interface DosenWebsite { dosenId: string; nama: string; alamat: string | null; bidang: string | null; tampil: boolean; disembunyikan: boolean }
export interface DokumenPublik { id: string; judul: string; jenis: string; modul: ModulDokumen; mime: string; ukuran: number; tautan: string | null }
/** Data yang disisipkan server ke halaman supaya langsung tampil. `kunci` sama dengan kunci di `lib/website.ts`. */
export type DataAwal = { kunci: string[]; isi: unknown }[];
/** Semua yang diatur kaprodi, dalam satu jawaban. */
export interface WebsiteAdmin {
  pengaturan: PengaturanWebsite;
  halaman: HalamanWebsiteRingkas[];
  dosen: DosenWebsite[];
  kurikulum: { tampil: boolean; pengantar: string | null; mataKuliah: { id: string; kode: string; nama: string; sks: number; semesterKe: number; disembunyikan: boolean }[] };
  dokumen: { tampil: boolean; daftar: DokumenPublik[] };
  kepuasan: { tampil: boolean };
}
export interface ProfilPublikSaya extends DataProfilPublik { alamat: string | null; disembunyikan: boolean }

export interface BeritaRingkas {
  id: string; judul: string; ringkasan: string | null; status: StatusBerita; penulis: string; milikSaya: boolean; catatan: string | null;
  /** Alamat tetap sejak pertama terbit. */
  alamat: string | null; terbitPada: string | null; diubahPada: string; diajukanPada: string | null;
}
export interface BeritaRinci extends BeritaRingkas {
  isi: Tulisan; sampul: (GambarRinci & { alt: string }) | null; atasNamaProdi: boolean; revisi: number;
  bolehUbah: boolean; bolehPutuskan: boolean; bolehBuang: boolean; bolehTarik: boolean;
  /** Nama yang akan dilihat pengunjung. */
  tertulis: string;
}
export interface BeritaSampah { id: string; judul: string; penulis: string; dihapusOleh: string | null; dihapusPada: string }
export type Agenda = z.output<typeof skemaAgenda> & { id: string };

export interface BeritaPublikRingkas { alamat: string; judul: string; ringkasan: string; terbitPada: string; sampul: (GambarRinci & { alt: string }) | null }
export interface BeritaPublik extends BeritaPublikRingkas { isi: Tulisan; penulis: { nama: string; alamat: string } | null; lain: BeritaPublikRingkas[] }
export interface HalamanBerita { berita: BeritaPublikRingkas[]; halaman: number; adaLagi: boolean }
export interface AgendaPublik { akanDatang: Agenda[]; lewat: Agenda[] }

/** Kerangka website: menu yang ada isinya, dan kontak. */
export interface WebsitePublik {
  pengantar: string | null;
  kontak: Omit<PengaturanWebsite, "pengantar"> | null;
  profil: { alamat: string; judul: string }[];
  menu: { dosen: boolean; kurikulum: boolean; dokumen: boolean; berita: boolean; agenda: boolean; kepuasan: boolean };
  agendaTerdekat: Agenda | null;
}
export interface HalamanPublik { alamat: string; judul: string; isi: Tulisan }
export interface DosenPublikRingkas { alamat: string; nama: string; bidang: string | null; foto: GambarRinci | null }
export interface DosenPublik extends DosenPublikRingkas { riwayat: string | null; sinta: string | null; scholar: string | null; orcid: string | null; email: string | null }
export interface MataKuliahPublik { kode: string; nama: string; sks: number; semesterKe: number; /** Dokumen RPS yang boleh dibuka siapa saja. */ rpsId: string | null }
export interface KurikulumPublik { pengantar: string | null; mataKuliah: MataKuliahPublik[] }
