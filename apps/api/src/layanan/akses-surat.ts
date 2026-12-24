import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";

/*
 * Satu-satunya tempat aturan akses surat. Isinya memuat identitas mahasiswa, jadi surat tertutup
 * bagi siapa pun selain pemohon, admin, dan orang yang namanya tercantum setelah surat terbit.
 */

const sudahTerbit = (p: Pelaku): Prisma.SuratWhereInput => ({ terbitPada: { not: null }, untuk: { some: { userId: p.id } } });

export function suratTerlihat(p: Pelaku): Prisma.SuratWhereInput {
  if (p.peran.includes("ADMIN")) return {};
  return { OR: [{ pemohonId: p.id }, sudahTerbit(p)] };
}

/** Di luar admin, yang bisa dibuka hanya file bertanda tangan dari surat yang masih berlaku. */
export function fileSuratTerlihat(p: Pelaku): Prisma.FileSuratWhereInput {
  if (p.peran.includes("ADMIN")) return {};
  return { sumber: "BERTANDA_TANGAN", surat: { AND: [{ status: "TERBIT" }, suratTerlihat(p)] } };
}

/** Jenis surat yang ditawarkan. Admin bisa membuat semuanya, termasuk yang tidak dibuka untuk pemohon. */
export function jenisSuratDitawarkan(p: Pelaku): Prisma.JenisSuratWhereInput {
  const untuk: Prisma.JenisSuratWhereInput[] = [];
  if (p.peran.includes("ADMIN")) untuk.push({});
  if (p.peran.includes("DOSEN")) untuk.push({ untukDosen: true });
  if (p.peran.includes("MAHASISWA")) untuk.push({ untukMahasiswa: true });
  return { aktif: true, template: { some: {} }, OR: untuk };
}
