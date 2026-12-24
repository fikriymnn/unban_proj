import type { GalatApi } from "@pkim/shared";
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { GalatAplikasi } from "../galat.ts";
import { Prisma } from "../generated/prisma/client.ts";

const KOLOM_UNIK: [pola: string, isian: string, pesan: string][] = [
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
  ["JenisSurat_kode_key", "kode", "Kode ini sudah dipakai jenis surat lain"],
];

function keGalatAplikasi(err: unknown): GalatAplikasi | null {
  if (err instanceof GalatAplikasi) return err;
  if (err instanceof ZodError) {
    const isian: Record<string, string> = {};
    for (const i of err.issues) isian[i.path.join(".")] ??= i.message;
    return new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", isian);
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    const rincian = JSON.stringify(err.meta) + err.message;
    const cocok = KOLOM_UNIK.find(([pola]) => rincian.includes(pola));
    return cocok
      ? new GalatAplikasi(409, "SUDAH_ADA", `${cocok[2]}.`, { [cocok[1]]: cocok[2] })
      : new GalatAplikasi(409, "SUDAH_ADA", "Data ini bentrok dengan data yang sudah ada. Muat ulang lalu coba lagi.");
  }
  const status = (err as { status?: unknown } | null)?.status;
  if (typeof status === "number" && status >= 400 && status < 500)
    return new GalatAplikasi(status, "PERMINTAAN_DITOLAK", "Permintaan tidak bisa diproses.");
  return null;
}

export const tanganiGalat: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const galat = keGalatAplikasi(err);
  if (!galat) console.error(`${req.method} ${req.path}`, err);
  const isi: GalatApi = galat
    ? { kode: galat.kode, pesan: galat.message, ...(galat.isian && { isian: galat.isian }), ...galat.tambahan }
    : { kode: "GALAT_SERVER", pesan: "Terjadi gangguan di server. Coba lagi beberapa saat." };
  res.status(galat?.status ?? 500).json(isi);
};
