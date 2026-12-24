import {
  DAFTAR_JENIS_KEGIATAN, skemaCariDokumen, skemaKaitkanKegiatan, skemaKaitkanKelas, skemaKegiatan, skemaUbahDokumen,
  skemaUploadBaru, skemaUploadVersi,
} from "@pkim/shared";
import { Router } from "express";
import { z } from "zod";
import { kelasKelolaan } from "../../layanan/akses-dokumen.ts";
import * as dokumen from "../../layanan/dokumen.ts";
import * as kegiatan from "../../layanan/kegiatan.ts";
import { daftarKelas } from "../../layanan/perkuliahan.ts";
import { daftarSemester } from "../../layanan/semester.ts";
import { wajibPeran } from "../../middleware/akses.ts";
import { kirimFile } from "../../middleware/kirim-file.ts";
import { denganUpload } from "../../middleware/upload.ts";

/** Terbuka untuk semua peran. Yang terlihat dan yang bisa diubah ditentukan di layanan/akses-dokumen.ts. */
export const ruteArsip = Router();
const pengisi = wajibPeran("DOSEN", "ADMIN");

ruteArsip.get("/dokumen", async (req, res) => {
  res.json(await dokumen.cariDokumen(res.locals.pengguna, skemaCariDokumen.parse(req.query)));
});
ruteArsip.get("/dokumen/pilihan", async (_req, res) => {
  res.json(await dokumen.pilihanSaringan(res.locals.pengguna));
});
ruteArsip.get("/dokumen/:id", async (req, res) => {
  res.json(await dokumen.rinciDokumen(res.locals.pengguna, req.params.id));
});
ruteArsip.patch("/dokumen/:id", pengisi, async (req, res) => {
  res.json(await dokumen.ubahDokumen(res.locals.pengguna, req.params.id as string, skemaUbahDokumen.parse(req.body)));
});
ruteArsip.delete("/dokumen/:id", pengisi, async (req, res) => {
  await dokumen.buangDokumen(res.locals.pengguna, req.params.id as string);
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/ajukan", pengisi, async (req, res) => {
  res.json(await dokumen.ajukan(res.locals.pengguna, req.params.id as string));
});
ruteArsip.post("/dokumen/:id/kelas", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await dokumen.tujuanKelas(p, skemaKaitkanKelas.parse(req.body).kelasId);
  res.json(await dokumen.kaitkan(p, req.params.id as string, tujuan));
});
ruteArsip.delete("/dokumen/:id/kelas/:kelasId", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  await dokumen.lepas(p, req.params.id as string, await dokumen.tujuanKelas(p, req.params.kelasId as string));
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/kegiatan", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await dokumen.tujuanKegiatan(p, skemaKaitkanKegiatan.parse(req.body).kegiatanId);
  res.json(await dokumen.kaitkan(p, req.params.id as string, tujuan));
});
ruteArsip.delete("/dokumen/:id/kegiatan/:kegiatanId", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  await dokumen.lepas(p, req.params.id as string, await dokumen.tujuanKegiatan(p, req.params.kegiatanId as string));
  res.status(204).end();
});
ruteArsip.post("/dokumen/:id/versi", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  const id = req.params.id as string;
  await dokumen.pastikanKelolaDokumen(p, id);
  const hasil = await denganUpload(req, (isian, file) => dokumen.tambahVersi(p, id, skemaUploadVersi.parse(isian), file));
  res.status(201).json(hasil);
});

ruteArsip.get("/versi/:id/file", async (req, res, next) => {
  kirimFile(req, res, next, await dokumen.bukaFile(res.locals.pengguna, req.params.id));
});

ruteArsip.get("/kelas", pengisi, async (req, res) => {
  const { semesterId, milikSaya } = z
    .object({ semesterId: z.string().max(64).optional(), milikSaya: z.enum(["ya"]).optional() })
    .parse(req.query);
  const p = res.locals.pengguna;
  // Di ruang dosen, kaprodi hanya melihat kelas yang diampunya sendiri
  const milik = milikSaya ? { pengampu: { some: { dosen: { userId: p.id } } } } : {};
  res.json(await daftarKelas({ AND: [kelasKelolaan(p), milik, semesterId ? { semesterId } : {}] }));
});
ruteArsip.get("/kelas/:id", pengisi, async (req, res) => {
  res.json(await dokumen.rinciKelas(res.locals.pengguna, req.params.id as string));
});
ruteArsip.post("/kelas/:id/dokumen", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await dokumen.tujuanKelas(p, req.params.id as string);
  const hasil = await denganUpload(req, (isian, file) => dokumen.buatDokumen(p, tujuan, skemaUploadBaru.parse(isian), file));
  res.status(201).json(hasil);
});

ruteArsip.get("/kegiatan", pengisi, async (req, res) => {
  const { jenis, milikSaya } = z.object({ jenis: z.enum(DAFTAR_JENIS_KEGIATAN), milikSaya: z.enum(["ya"]).optional() }).parse(req.query);
  res.json(await kegiatan.daftarKegiatan(res.locals.pengguna, jenis, !!milikSaya));
});
ruteArsip.get("/kegiatan/pilihan-anggota", pengisi, async (_req, res) => {
  res.json(await kegiatan.pilihanAnggota(res.locals.pengguna));
});
ruteArsip.post("/kegiatan", pengisi, async (req, res) => {
  res.status(201).json(await kegiatan.buatKegiatan(res.locals.pengguna, skemaKegiatan.parse(req.body)));
});
ruteArsip.get("/kegiatan/:id", pengisi, async (req, res) => {
  res.json(await dokumen.rinciKegiatan(res.locals.pengguna, req.params.id as string));
});
ruteArsip.put("/kegiatan/:id", pengisi, async (req, res) => {
  await kegiatan.ubahKegiatan(res.locals.pengguna, req.params.id as string, skemaKegiatan.parse(req.body));
  res.status(204).end();
});
ruteArsip.delete("/kegiatan/:id", pengisi, async (req, res) => {
  await kegiatan.hapusKegiatan(res.locals.pengguna, req.params.id as string);
  res.status(204).end();
});
ruteArsip.post("/kegiatan/:id/dokumen", pengisi, async (req, res) => {
  const p = res.locals.pengguna;
  const tujuan = await dokumen.tujuanKegiatan(p, req.params.id as string);
  const hasil = await denganUpload(req, (isian, file) => dokumen.buatDokumen(p, tujuan, skemaUploadBaru.parse(isian), file));
  res.status(201).json(hasil);
});

/** Ijazah, sertifikat, BKD, dan dokumen lain milik dosen sendiri. */
const khususDosen = wajibPeran("DOSEN");
ruteArsip.get("/dokumen-saya", khususDosen, async (_req, res) => {
  res.json(await dokumen.dokumenSaya(res.locals.pengguna));
});
ruteArsip.post("/dokumen-saya", khususDosen, async (req, res) => {
  const p = res.locals.pengguna;
  const hasil = await denganUpload(req, (isian, file) => dokumen.buatDokumen(p, { modul: "DOSEN" }, skemaUploadBaru.parse(isian), file));
  res.status(201).json(hasil);
});
ruteArsip.get("/semester", pengisi, async (_req, res) => {
  res.json(await daftarSemester());
});
