import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";

/*
 * Satu-satunya tempat aturan siapa boleh melihat isi website dan fotonya. Dokumen publik diatur
 * di akses-dokumen.ts.
 */

/** Tampil hanya bila dosennya menyalakan, kaprodi tidak menyembunyikan, dan akunnya masih aktif sebagai dosen. */
export const profilTerlihat = {
  tampil: true, disembunyikan: false, dosen: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } },
} satisfies Prisma.ProfilPublikWhereInput;

/** Berita yang ditarik atau dibuang langsung tertutup, termasuk lewat link lama. */
export const beritaTerbit = { status: "TERBIT", dihapusPada: null } satisfies Prisma.BeritaWhereInput;

/** Dosen melihat beritanya sendiri dan yang sudah terbit. Tempat sampah punya jalur sendiri. */
export function beritaTerlihat(p: Pelaku): Prisma.BeritaWhereInput {
  return p.peran.includes("ADMIN") ? { dihapusPada: null } : { dihapusPada: null, OR: [{ penulisId: p.id }, beritaTerbit] };
}

/** Foto ikut terbuka hanya selama dipakai di tempat yang sedang tampil. */
export const gambarPublik = {
  OR: [{ halaman: { some: { terbit: true } } }, { profil: { some: profilTerlihat } }, { berita: { some: { berita: beritaTerbit } } }],
} satisfies Prisma.GambarWhereInput;

export function gambarTerlihat(p: Pelaku): Prisma.GambarWhereInput {
  if (p.peran.includes("ADMIN")) return {};
  // Foto yang ditambahkan kaprodi ke berita dosen juga perlu terlihat dosennya
  return { OR: [{ penguploadId: p.id }, gambarPublik, { berita: { some: { berita: { penulisId: p.id, dihapusPada: null } } } }] };
}
