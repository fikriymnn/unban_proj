import type { SemesterRingkas, TahunAkademikRinci, skemaRentang, skemaTahunAkademik } from "@pkim/shared";
import type { z } from "zod";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Semester } from "../generated/prisma/client.ts";
import { catat } from "./riwayat.ts";

const tanggal = (d: Date) => d.toISOString().slice(0, 10);
const keTanggal = (s: string) => new Date(`${s}T00:00:00.000Z`);

export const semesterRingkas = (s: Semester, tahunMulai: number): SemesterRingkas => ({
  id: s.id,
  jenis: s.jenis,
  tahunMulai,
  tanggalMulai: tanggal(s.tanggalMulai),
  tanggalSelesai: tanggal(s.tanggalSelesai),
  aktif: s.penandaAktif === true,
});

/** Di dalam transaksi, kirim `tx`. Koneksi kedua bisa membuat persetujuan yang bersamaan saling menunggu. */
export async function semesterAktif(tx: Transaksi = db): Promise<SemesterRingkas | null> {
  const s = await tx.semester.findUnique({ where: { penandaAktif: true }, include: { tahunAkademik: true } });
  return s && semesterRingkas(s, s.tahunAkademik.tahunMulai);
}

export async function daftarSemester(): Promise<SemesterRingkas[]> {
  const daftar = await db.semester.findMany({ include: { tahunAkademik: true }, orderBy: { tanggalMulai: "desc" } });
  return daftar.map((s) => semesterRingkas(s, s.tahunAkademik.tahunMulai));
}

export async function daftarTahunAkademik(): Promise<TahunAkademikRinci[]> {
  const daftar = await db.tahunAkademik.findMany({
    orderBy: { tahunMulai: "desc" },
    include: { semester: { orderBy: { tanggalMulai: "asc" } } },
  });
  return daftar.map((t) => ({
    id: t.id,
    tahunMulai: t.tahunMulai,
    semester: t.semester.map((s) => semesterRingkas(s, t.tahunMulai)),
  }));
}

export async function buatTahunAkademik(pelakuId: string, data: z.infer<typeof skemaTahunAkademik>) {
  await db.$transaction(async (tx) => {
    const tahun = await tx.tahunAkademik.create({
      data: {
        tahunMulai: data.tahunMulai,
        semester: {
          create: (["GANJIL", "GENAP"] as const).map((jenis) => {
            const r = jenis === "GANJIL" ? data.ganjil : data.genap;
            return { jenis, tanggalMulai: keTanggal(r.tanggalMulai), tanggalSelesai: keTanggal(r.tanggalSelesai) };
          }),
        },
      },
    });
    await catat(tx, {
      pelakuId,
      aksi: "tahun_akademik.dibuat",
      objek: "tahun_akademik",
      objekId: tahun.id,
      rincian: { nama: `${data.tahunMulai}/${data.tahunMulai + 1}` },
    });
  });
}

export const namaSemester = (s: Semester & { tahunAkademik: { tahunMulai: number } }) =>
  `${s.jenis === "GANJIL" ? "Ganjil" : "Genap"} ${s.tahunAkademik.tahunMulai}/${s.tahunAkademik.tahunMulai + 1}`;

export async function ubahSemester(pelakuId: string, id: string, data: z.infer<typeof skemaRentang>) {
  await db.$transaction(async (tx) => {
    const lama = await tx.semester.findUnique({
      where: { id },
      include: { tahunAkademik: { include: { semester: true } } },
    });
    if (!lama) throw tidakDitemukan("Semester");
    const mulai = keTanggal(data.tanggalMulai);
    const selesai = keTanggal(data.tanggalSelesai);
    const lain = lama.tahunAkademik.semester.find((s) => s.id !== id);
    if (lain && (lama.jenis === "GANJIL" ? selesai >= lain.tanggalMulai : mulai <= lain.tanggalSelesai))
      throw new GalatAplikasi(409, "TANGGAL_BENTROK", "Tanggal ini bertumpuk dengan semester lain di tahun yang sama.");
    await tx.semester.update({ where: { id }, data: { tanggalMulai: mulai, tanggalSelesai: selesai } });
    await catat(tx, {
      pelakuId, aksi: "semester.diubah", objek: "semester", objekId: id, rincian: { nama: namaSemester(lama) },
    });
  });
}

export async function aktifkanSemester(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const target = await tx.semester.findUnique({ where: { id }, include: { tahunAkademik: true } });
    if (!target) throw tidakDitemukan("Semester");
    if (target.penandaAktif) return;
    await tx.semester.updateMany({ where: { penandaAktif: true }, data: { penandaAktif: null } });
    await tx.semester.update({ where: { id }, data: { penandaAktif: true } });
    await catat(tx, {
      pelakuId, aksi: "semester.diaktifkan", objek: "semester", objekId: id, rincian: { nama: namaSemester(target) },
    });
  });
}
