import { hariIni } from "@pkim/shared";
import type { Prisma } from "../generated/prisma/client.ts";

/*
 * Satu-satunya tempat aturan kapan hasil kuesioner boleh dibuka. Sebelum terbit, hasilnya tertutup bagi
 * semua orang, termasuk kaprodi. Setiap query jawaban wajib melewati salah satu saringan di sini.
 */

/** Periode yang hasilnya sudah boleh dibaca. */
export const hasilTerbit = { hasilPada: { not: null } } satisfies Prisma.PeriodeKuesionerWhereInput;

/** Yang bisa diisi mahasiswa sampai akhir hari tutupnya. */
export const masihTerbuka = (p: { tutup: Date; ditutupPada: Date | null; hasilPada: Date | null }) =>
  !p.ditutupPada && !p.hasilPada && hariIni() <= p.tutup.toISOString().slice(0, 10);

/** Nilai sebuah kelas dianggap keluar bila dokumen Nilainya terverifikasi atau kaprodi menandainya. */
export const dokumenNilai = {
  dokumen: { jenisId: "jenis-nilai", dihapusPada: null, versi: { some: { status: "TERVERIFIKASI" } } },
} satisfies Prisma.DokumenKelasWhereInput;
