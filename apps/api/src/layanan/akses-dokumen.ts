import type { Peran } from "@pkim/shared";
import type { Prisma } from "../generated/prisma/client.ts";

export interface Pelaku {
  id: string;
  peran: Peran[];
}

/*
 * Satu-satunya tempat aturan akses dokumen. Daftar, pencarian, halaman dokumen, dan download
 * semuanya memakai saringan ini, jadi dokumen yang tidak boleh dibuka juga tidak terlihat judulnya.
 */

/** Kelas yang boleh diisi: semua untuk admin, yang diampu untuk dosen. */
export function kelasKelolaan(p: Pelaku): Prisma.KelasWhereInput {
  if (p.peran.includes("ADMIN")) return {};
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return { pengampu: { some: { dosen: { userId: p.id } } } };
}

/** Kegiatan yang boleh dibuka dan diisi. Memuat nama dan NIM mahasiswa, jadi tertutup bagi dosen di luar timnya. */
export function kegiatanKelolaan(p: Pelaku): Prisma.KegiatanWhereInput {
  if (p.peran.includes("ADMIN")) return {};
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return { dosen: { some: { dosen: { userId: p.id } } } };
}

/** Dokumen yang boleh diubah: semua untuk admin; milik sendiri, kelas yang diampu, dan kegiatan timnya untuk dosen. */
export function dokumenKelolaan(p: Pelaku): Prisma.DokumenWhereInput {
  if (p.peran.includes("ADMIN")) return { dihapusPada: null };
  if (!p.peran.includes("DOSEN")) return { id: { in: [] } };
  return {
    dihapusPada: null,
    suratId: null, // salinan surat mengikuti suratnya, jadi hanya kaprodi yang bisa mengubahnya
    OR: [
      // Dokumen prodi melekat pada jabatan: kaprodi yang sudah diganti tidak lagi mengelolanya
      { pemilikId: p.id, jenis: { modul: { not: "PRODI" } } },
      { kelas: { some: { kelas: kelasKelolaan(p) } } },
      { kegiatan: { some: { kegiatan: kegiatanKelolaan(p) } } },
    ],
  };
}

/** Dokumen yang boleh dibuka tanpa login. Versi yang dikirim hanya yang terverifikasi. */
export const dokumenPublik = {
  dihapusPada: null, akses: "PUBLIK", suratId: null, jenis: { selaluRahasia: false }, versi: { some: { status: "TERVERIFIKASI" } },
} satisfies Prisma.DokumenWhereInput;

/** Dokumen yang tampil sebagai milik sendiri, termasuk yang hanya mencantumkan namanya. */
export const dokumenMilik = (p: Pelaku): Prisma.DokumenWhereInput => ({ OR: [{ pemilikId: p.id }, { dosen: { some: { dosen: { userId: p.id } } } }] });

/** Di luar pengelolanya, yang terlihat hanya versi terverifikasi dari dokumen yang tidak rahasia. */
export function versiTerlihat(p: Pelaku): Prisma.VersiDokumenWhereInput {
  const tidakRahasia = { dihapusPada: null, akses: { not: "RAHASIA" } } satisfies Prisma.DokumenWhereInput;
  const boleh: Prisma.VersiDokumenWhereInput[] = [{ dokumen: dokumenKelolaan(p) }];
  if (p.peran.includes("DOSEN"))
    boleh.push(
      { status: "TERVERIFIKASI", dokumen: { ...tidakRahasia, jenis: { selaluRahasia: false } } },
      // Salinan surat terbuka bagi yang tercantum dan tim kegiatannya, walaupun rahasia
      { status: "TERVERIFIKASI", dokumen: { dihapusPada: null, suratId: { not: null }, OR: [dokumenMilik(p), { kegiatan: { some: { kegiatan: kegiatanKelolaan(p) } } }] } },
    );
  if (p.peran.includes("MAHASISWA"))
    boleh.push({
      status: "TERVERIFIKASI",
      dokumen: {
        ...tidakRahasia,
        jenis: { selaluRahasia: false },
        OR: [{ akses: "PUBLIK" }, { jenis: { terlihatMahasiswa: true } }],
      },
    });
  return { OR: boleh };
}

export const dokumenTerlihat = (p: Pelaku): Prisma.DokumenWhereInput => ({
  dihapusPada: null,
  versi: { some: versiTerlihat(p) },
});
