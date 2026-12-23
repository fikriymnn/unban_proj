import { skemaPengguna, skemaRentang, skemaStatusAkun, skemaTahunAkademik } from "@pkim/shared";
import { Router } from "express";
import { z } from "zod";
import * as pengguna from "../../layanan/pengguna.ts";
import { daftarRiwayat } from "../../layanan/riwayat.ts";
import * as semester from "../../layanan/semester.ts";

/** Dipasang di app.ts di balik wajibPeran("ADMIN"), jadi rute baru di sini otomatis khusus admin. */
export const ruteAdmin = Router();

ruteAdmin.get("/pengguna", async (_req, res) => {
  res.json(await pengguna.daftarPengguna());
});
ruteAdmin.post("/pengguna", async (req, res) => {
  res.status(201).json(await pengguna.buatPengguna(res.locals.pengguna.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.get("/pengguna/:id", async (req, res) => {
  res.json(await pengguna.ambilPengguna(req.params.id));
});
ruteAdmin.put("/pengguna/:id", async (req, res) => {
  res.json(await pengguna.ubahPengguna(res.locals.pengguna.id, req.params.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.put("/pengguna/:id/status", async (req, res) => {
  const { aktif } = skemaStatusAkun.parse(req.body);
  res.json(await pengguna.aturStatusAkun(res.locals.pengguna.id, req.params.id, aktif));
});
ruteAdmin.post("/pengguna/:id/tautan-sandi", async (req, res) => {
  res.status(201).json(await pengguna.tautanSandiBaru(res.locals.pengguna.id, req.params.id));
});

ruteAdmin.get("/tahun-akademik", async (_req, res) => {
  res.json(await semester.daftarTahunAkademik());
});
ruteAdmin.post("/tahun-akademik", async (req, res) => {
  await semester.buatTahunAkademik(res.locals.pengguna.id, skemaTahunAkademik.parse(req.body));
  res.status(201).json(await semester.daftarTahunAkademik());
});
ruteAdmin.put("/semester/:id", async (req, res) => {
  await semester.ubahSemester(res.locals.pengguna.id, req.params.id, skemaRentang.parse(req.body));
  res.json(await semester.daftarTahunAkademik());
});
ruteAdmin.post("/semester/:id/aktifkan", async (req, res) => {
  await semester.aktifkanSemester(res.locals.pengguna.id, req.params.id);
  res.json(await semester.daftarTahunAkademik());
});

ruteAdmin.get("/riwayat", async (req, res) => {
  const { sebelum } = z.object({ sebelum: z.string().regex(/^\d{1,18}$/).transform(BigInt).optional() }).parse(req.query);
  res.json(await daftarRiwayat(sebelum));
});
