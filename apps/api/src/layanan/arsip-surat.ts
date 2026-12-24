import type { KeteranganArsip, ModulArsipSurat, NilaiIsian } from "@pkim/shared";
import { LABEL_MODUL } from "@pkim/shared";
import { db, type Transaksi } from "../db.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Pelaku } from "./akses-dokumen.ts";
import type { FileSementara } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { semesterAktif } from "./semester.ts";
import { definisi } from "./template-surat.ts";

/*
 * Surat yang terbit masuk ke arsip sebagai satu dokumen terverifikasi. Dokumen itu mengikuti suratnya:
 * filenya hanya berubah bila file suratnya diganti, dan masuk tempat sampah bila suratnya dibatalkan.
 */

interface SuratDiarsipkan { id: string; jenisId: string; pemohonId: string; isian: Prisma.JsonValue; disetujuiPada: Date | null }
type Jenis = Prisma.JenisDokumenGetPayload<{ include: { kriteria: true } }>;
type Tujuan = { jenis: Jenis; pemilikId: string | null; kegiatanId: string[]; dosenId: string[] } | { masalah: string };

/** PkM atau penelitian yang disebut di surat didahulukan; sisanya masuk ke dokumen dosen yang tercantum. */
async function cariTujuan(tx: Transaksi, s: SuratDiarsipkan, template: { isian: Prisma.JsonValue }): Promise<Tujuan | null> {
  const pilihan = await tx.arsipSurat.findMany({ where: { jenisSuratId: s.jenisId, jenisDokumen: { aktif: true } }, include: { jenisDokumen: { include: { kriteria: true } } } });
  if (!pilihan.length) return null;
  const menurut = (modul: ModulArsipSurat) => pilihan.find((a) => a.jenisDokumen.modul === modul)?.jenisDokumen;
  const nilai = s.isian as Record<string, NilaiIsian>;
  const idDari = (tipe: string) => definisi(template).filter((d) => d.tipe === tipe).flatMap((d) => nilai[d.kode] ?? []).filter(Boolean);
  const pemohon = await tx.user.findUniqueOrThrow({ where: { id: s.pemohonId }, include: { dosen: true } });

  const kegiatan = await tx.kegiatan.findMany({ where: { id: { in: idDari("KEGIATAN") } }, select: { id: true, jenis: true } });
  for (const modul of ["PKM", "PENELITIAN"] as const) {
    const jenis = menurut(modul);
    const cocok = kegiatan.filter((k) => k.jenis === modul);
    if (jenis && cocok.length) return { jenis, pemilikId: pemohon.dosen && pemohon.id, kegiatanId: cocok.map((k) => k.id), dosenId: [] };
  }
  const jenis = menurut("DOSEN");
  if (!jenis) return { masalah: `Tidak masuk arsip, karena surat ini tidak menyebut ${pilihan.map((a) => LABEL_MODUL[a.jenisDokumen.modul]).join(" atau ")}.` };

  const urutan = idDari("DOSEN");
  const tercantum = (await tx.dosen.findMany({ where: { id: { in: urutan } } })).sort((a, b) => urutan.indexOf(a.id) - urutan.indexOf(b.id));
  // Tanpa daftar dosen, suratnya dianggap untuk pemohon sendiri
  const dosen = tercantum.length ? tercantum : pemohon.dosen ? [pemohon.dosen] : [];
  const pemilik = dosen.find((d) => d.userId === s.pemohonId) ?? dosen[0];
  if (!pemilik) return { masalah: "Tidak masuk arsip, karena tidak ada dosen yang tercantum." };
  return { jenis, pemilikId: pemilik.userId, kegiatanId: [], dosenId: dosen.filter((d) => d !== pemilik).map((d) => d.id) };
}

const namaTujuan = (j: { nama: string; modul: Jenis["modul"] }) => `${LABEL_MODUL[j.modul]}, bagian ${j.nama}`;

/** Keterangan untuk kaprodi: sudah masuk ke mana, atau akan masuk ke mana. */
export async function keteranganArsip(s: SuratDiarsipkan & { status: string }, template: { isian: Prisma.JsonValue }): Promise<KeteranganArsip | null> {
  const d = await db.dokumen.findUnique({ where: { suratId: s.id }, include: { jenis: true } });
  if (d) return d.dihapusPada ? { dokumenId: null, tujuan: null, masalah: "Salinannya di arsip ada di tempat sampah." } : { dokumenId: d.id, tujuan: namaTujuan(d.jenis), masalah: null };
  if (s.status !== "DIAJUKAN" && s.status !== "DISETUJUI") return null;
  const t = await cariTujuan(db, s, template);
  return t && ("masalah" in t ? { dokumenId: null, tujuan: null, masalah: t.masalah } : { dokumenId: null, tujuan: namaTujuan(t.jenis), masalah: null });
}

const versiSurat = (p: Pelaku, { namaAsli, mime, ukuran, sha256 }: FileSementara, lokasi: string) => {
  const kini = new Date();
  return {
    penandaTerbaru: true, namaAsli, mime, ukuran, sha256, lokasi, penguploadId: p.id,
    status: "TERVERIFIKASI" as const, diajukanPada: kini, pemeriksaId: p.id, diperiksaPada: kini, // kaprodi sendiri yang menerbitkannya
  };
};
const catatArsip = (tx: Transaksi, p: Pelaku, aksi: string, d: { id: string; judul: string }) =>
  catat(tx, { pelakuId: p.id, aksi: `dokumen.${aksi}`, objek: "dokumen", objekId: d.id, rincian: { nama: d.judul } });

/** `salin` hanya dipanggil bila memang ada tempatnya, dan mengembalikan lokasi salinan filenya. */
export async function masukkanArsip(
  tx: Transaksi, p: Pelaku, s: SuratDiarsipkan & { judul: string }, template: { isian: Prisma.JsonValue }, file: FileSementara, salin: () => Promise<string>,
) {
  const t = await cariTujuan(tx, s, template);
  if (!t || "masalah" in t) return;
  const semester = t.jenis.perSemester ? await semesterSurat(tx, s.disetujuiPada ?? new Date()) : null;
  const d = await tx.dokumen.create({
    data: {
      suratId: s.id, judul: s.judul.slice(0, 180), jenisId: t.jenis.id, pemilikId: t.pemilikId ?? p.id, semesterId: semester,
      akses: "RAHASIA", // sama tertutupnya dengan suratnya; kaprodi bisa membukanya dari halaman dokumen
      kegiatan: { create: t.kegiatanId.map((kegiatanId) => ({ kegiatanId })) },
      dosen: { create: t.dosenId.map((dosenId) => ({ dosenId })) },
      kriteria: { create: t.jenis.kriteria.map(({ kriteriaNomor }) => ({ kriteriaNomor })) },
      versi: { create: { nomor: 1, ...versiSurat(p, file, await salin()) } },
    },
  });
  await catatArsip(tx, p, "dari_surat", d);
}

async function semesterSurat(tx: Transaksi, waktu: Date) {
  const s = await tx.semester.findFirst({ where: { tanggalMulai: { lte: waktu }, tanggalSelesai: { gte: waktu } }, orderBy: { tanggalMulai: "desc" } });
  return s?.id ?? (await semesterAktif(tx))?.id ?? null;
}

const kunciArsip = async (tx: Transaksi, suratId: string) => {
  await tx.$queryRaw`SELECT id FROM Dokumen WHERE suratId = ${suratId} FOR UPDATE`;
  return tx.dokumen.findUnique({ where: { suratId }, include: { versi: { where: { penandaTerbaru: true } } } });
};

export async function gantiFileArsip(tx: Transaksi, p: Pelaku, suratId: string, file: FileSementara, salin: () => Promise<string>) {
  const d = await kunciArsip(tx, suratId);
  if (!d) return;
  await tx.versiDokumen.updateMany({ where: { dokumenId: d.id, penandaTerbaru: true }, data: { penandaTerbaru: null } });
  await tx.versiDokumen.create({ data: { dokumenId: d.id, nomor: d.versi[0]!.nomor + 1, ...versiSurat(p, file, await salin()) } });
  await tx.dokumen.update({ where: { id: d.id }, data: { updatedAt: new Date() } });
  await catatArsip(tx, p, "versi_baru", d);
}

export async function buangArsip(tx: Transaksi, p: Pelaku, suratId: string) {
  const d = await kunciArsip(tx, suratId);
  if (!d || d.dihapusPada) return;
  await tx.dokumen.update({ where: { id: d.id }, data: { dihapusPada: new Date(), dihapusOlehId: p.id } });
  await catatArsip(tx, p, "dibuang", d);
}
