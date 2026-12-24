import { skemaAjukanSurat, skemaPerbaikiSurat } from "@pkim/shared";
import { Router } from "express";
import * as surat from "../../layanan/surat.ts";
import { kirimFile } from "../../middleware/kirim-file.ts";

/** Untuk semua peran. Yang terlihat dan yang ditawarkan ditentukan di layanan/akses-surat.ts. */
export const ruteSurat = Router();

ruteSurat.get("/", async (_req, res) => {
  res.json(await surat.daftarSurat(res.locals.pengguna, { semua: false }));
});
ruteSurat.post("/", async (req, res) => {
  res.status(201).json(await surat.ajukanSurat(res.locals.pengguna, skemaAjukanSurat.parse(req.body)));
});
ruteSurat.get("/jenis", async (_req, res) => {
  res.json(await surat.pilihanJenis(res.locals.pengguna));
});
ruteSurat.get("/jenis/:id", async (req, res) => {
  res.json(await surat.formulir(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/file/:id", async (req, res, next) => {
  kirimFile(req, res, next, await surat.bukaFileSurat(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/:id", async (req, res) => {
  res.json(await surat.rinciSurat(res.locals.pengguna, req.params.id));
});
ruteSurat.get("/:id/perbaikan", async (req, res) => {
  res.json(await surat.formulirPerbaikan(res.locals.pengguna, req.params.id));
});
ruteSurat.put("/:id", async (req, res) => {
  res.json(await surat.perbaikiSurat(res.locals.pengguna, req.params.id, skemaPerbaikiSurat.parse(req.body).isian));
});
ruteSurat.post("/:id/tarik", async (req, res) => {
  res.json(await surat.tarikSurat(res.locals.pengguna, req.params.id));
});
