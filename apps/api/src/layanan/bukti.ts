import type {
  ElemenRinci, ElemenRingkas, PengaturanAkreditasi, PetaBukti, skemaNilaiElemen, skemaPengaturanAkreditasi, StatusElemen,
} from "@pkim/shared";
import { hariIni, usulanTs } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { ElemenAkreditasi, Prisma } from "../generated/prisma/client.ts";
import { dokumenTerlihat, type Pelaku } from "./akses-dokumen.ts";
import { hasilTerbit } from "./akses-evaluasi.ts";
import { relasi, ringkas } from "./dokumen.ts";
import { catat } from "./riwayat.ts";
import { semesterRingkas } from "./semester.ts";

/*
 * Peta bukti 65 elemen akreditasi. Kosong dan "ada bukti" selalu dihitung dari dokumennya, tidak pernah disimpan.
 * Yang disimpan hanya penilaian kaprodi, dan "cukup" gugur sendiri bila semua bukti yang dinilainya hilang.
 */

const ELEMEN_KEPUASAN = 16;

/** Dokumen yang menjadi bukti: lewat jenisnya, atau ditambahkan kaprodi. */
export const buktiUntuk = (elemen: Prisma.ElemenAkreditasiWhereInput): Prisma.DokumenWhereInput => ({
  OR: [{ elemen: { some: { elemen } } }, { jenis: { elemen: { some: { elemen } } } }],
});

interface Bukti { terverifikasi: string[]; belum: number }

/** Bukti setiap elemen dalam sekali baca. Di dalam transaksi, kirim `tx`. */
async function bacaBukti(p: Pelaku, elemen: Prisma.ElemenAkreditasiWhereInput = {}, tx: Transaksi = db) {
  const dokumen = await tx.dokumen.findMany({
    where: { AND: [dokumenTerlihat(p), buktiUntuk(elemen)] },
    select: {
      id: true, elemen: { select: { elemenNomor: true } }, jenis: { select: { elemen: { select: { elemenNomor: true } } } },
      versi: { where: { status: "TERVERIFIKASI" }, select: { id: true }, take: 1 },
    },
  });
  const kuesioner = await tx.periodeKuesioner.findMany({ where: hasilTerbit, select: { id: true } });
  const peta = new Map<number, Bukti>();
  const ambil = (nomor: number) => {
    if (!peta.has(nomor)) peta.set(nomor, { terverifikasi: [], belum: 0 });
    return peta.get(nomor)!;
  };
  for (const d of dokumen)
    for (const nomor of new Set([...d.elemen, ...d.jenis.elemen].map((e) => e.elemenNomor))) {
      const b = ambil(nomor);
      if (d.versi.length) b.terverifikasi.push(d.id);
      else b.belum++;
    }
  ambil(ELEMEN_KEPUASAN).terverifikasi.push(...kuesioner.map((k) => k.id));
  return ambil;
}

function elemenRingkas(e: ElemenAkreditasi, b: Bukti): ElemenRingkas {
  const masihAda = e.penilaian === "CUKUP" && (e.dinilaiDari as string[]).some((id) => b.terverifikasi.includes(id));
  const status: StatusElemen =
    e.penilaian === "BELUM_BERLAKU" ? "BELUM_BERLAKU" : masihAda ? "CUKUP" : b.terverifikasi.length ? "ADA_BUKTI" : "KOSONG";
  return {
    nomor: e.nomor, nama: e.nama, bukti: e.bukti, halaman: e.halaman, status, catatan: e.catatan,
    perluDinilaiUlang: e.penilaian === "CUKUP" && !masihAda, terverifikasi: b.terverifikasi.length, belum: b.belum,
  };
}

const tanggal = (d: Date | null) => d && d.toISOString().slice(0, 10);
export async function bacaPengaturan(): Promise<PengaturanAkreditasi> {
  const a = await db.pengaturanAkreditasi.findUniqueOrThrow({ where: { id: 1 } });
  const tanggalPengajuan = tanggal(a.tanggalPengajuan);
  return { tanggalPengajuan, targetBukti: tanggal(a.targetBukti), tsMulai: a.tsMulai, ts: a.tsMulai ?? usulanTs(tanggalPengajuan ?? hariIni()) };
}

export async function aturAkreditasi(pelakuId: string, data: z.output<typeof skemaPengaturanAkreditasi>) {
  await db.$transaction(async (tx) => {
    const isi = {
      tanggalPengajuan: data.tanggalPengajuan ? new Date(data.tanggalPengajuan) : null,
      targetBukti: data.targetBukti ? new Date(data.targetBukti) : null,
      tsMulai: data.tsMulai,
    };
    await tx.pengaturanAkreditasi.update({ where: { id: 1 }, data: isi });
    await catat(tx, { pelakuId, aksi: "akreditasi.diatur", objek: "akreditasi", objekId: "1" });
  });
  return bacaPengaturan();
}

export async function petaBukti(p: Pelaku): Promise<PetaBukti> {
  const [pengaturan, bukti, kriteria] = await Promise.all([
    bacaPengaturan(),
    bacaBukti(p),
    db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" }, include: { elemen: { orderBy: { nomor: "asc" } } } }),
  ]);
  return { pengaturan, kriteria: kriteria.map(({ elemen, ...k }) => ({ ...k, elemen: elemen.map((e) => elemenRingkas(e, bukti(e.nomor))) })) };
}

export async function rinciElemen(p: Pelaku, nomor: number): Promise<ElemenRinci> {
  const [e, bukti, dokumen, kuesioner] = await Promise.all([
    db.elemenAkreditasi.findUnique({
      where: { nomor }, include: { kriteria: true, jenis: { where: { jenis: { modul: "PRODI", aktif: true } }, select: { jenisId: true } } },
    }),
    bacaBukti(p, { nomor }),
    db.dokumen.findMany({
      where: { AND: [dokumenTerlihat(p), buktiUntuk({ nomor })] },
      include: { ...relasi(p), elemen: { where: { elemenNomor: nomor } } },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    }),
    nomor === ELEMEN_KEPUASAN
      ? db.periodeKuesioner.findMany({ where: hasilTerbit, include: { semester: { include: { tahunAkademik: true } } }, orderBy: { semester: { tanggalMulai: "desc" } } })
      : [],
  ]);
  if (!e) throw tidakDitemukan("Elemen");
  return {
    ...elemenRingkas(e, bukti(nomor)),
    kriteria: e.kriteria,
    dokumen: dokumen.map((d) => ({ dokumen: ringkas(d), tambahan: d.elemen.length > 0 })),
    kuesioner: kuesioner.map((k) => ({ id: k.id, semester: semesterRingkas(k.semester, k.semester.tahunAkademik.tahunMulai) })),
    jenisProdi: e.jenis.map((j) => j.jenisId),
  };
}

/** Mengunci elemennya, supaya penilaian selalu berdasarkan bukti yang ada saat itu. */
async function kunciElemen(tx: Transaksi, nomor: number) {
  await tx.$queryRaw`SELECT nomor FROM ElemenAkreditasi WHERE nomor = ${nomor} FOR UPDATE`;
  const e = await tx.elemenAkreditasi.findUnique({ where: { nomor } });
  if (!e) throw tidakDitemukan("Elemen");
  return e;
}
const catatElemen = (tx: Transaksi, p: Pelaku, aksi: string, e: { nomor: number; nama: string }, dokumen?: string) =>
  catat(tx, { pelakuId: p.id, aksi, objek: "elemen", objekId: String(e.nomor), rincian: { nama: dokumen ? `${dokumen} (elemen ${e.nomor})` : `${e.nomor}. ${e.nama}` } });

export async function nilaiElemen(p: Pelaku, nomor: number, { penilaian, catatan }: z.output<typeof skemaNilaiElemen>) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    let dinilaiDari: string[] = [];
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

export async function tambahBukti(p: Pelaku, nomor: number, dokumenId: string) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    const d = await tx.dokumen.findFirst({
      where: { AND: [{ id: dokumenId }, dokumenTerlihat(p)] },
      select: { judul: true, elemen: { where: { elemenNomor: nomor } }, jenis: { select: { elemen: { where: { elemenNomor: nomor } } } } },
    });
    if (!d) throw tidakDitemukan("Dokumen");
    if (d.elemen.length || d.jenis.elemen.length) throw new GalatAplikasi(409, "SUDAH_BUKTI", "Dokumen ini sudah menjadi bukti elemen itu.");
    await tx.dokumenElemen.create({ data: { dokumenId, elemenNomor: nomor } });
    await catatElemen(tx, p, "elemen.bukti_ditambah", e, d.judul);
  });
  return rinciElemen(p, nomor);
}

/** Hanya kaitan yang ditambahkan kaprodi. Kaitan dari jenis dokumen selalu berlaku. */
export async function lepasBukti(p: Pelaku, nomor: number, dokumenId: string) {
  await db.$transaction(async (tx) => {
    const e = await kunciElemen(tx, nomor);
    const d = await tx.dokumen.findFirst({ where: { AND: [{ id: dokumenId, elemen: { some: { elemenNomor: nomor } } }, dokumenTerlihat(p)] }, select: { judul: true } });
    if (!d) throw tidakDitemukan("Bukti");
    await tx.dokumenElemen.delete({ where: { dokumenId_elemenNomor: { dokumenId, elemenNomor: nomor } } });
    await catatElemen(tx, p, "elemen.bukti_dilepas", e, d.judul);
  });
  return rinciElemen(p, nomor);
}
