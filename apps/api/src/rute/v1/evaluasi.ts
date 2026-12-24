import { skemaJawaban } from "@pkim/shared";
import { Router } from "express";
import { evaluasiSaya, hasilUmum } from "../../layanan/hasil-kuesioner.ts";
import { kirimJawaban, kuesionerSaya } from "../../layanan/kuesioner.ts";
import { wajibPeran } from "../../middleware/akses.ts";

/** Kuesioner bagi mahasiswa dan hasilnya. Pengelolaannya ada di rute admin. */
export const ruteEvaluasi = Router();

ruteEvaluasi.get("/kuesioner", wajibPeran("MAHASISWA"), async (_req, res) => {
  res.json(await kuesionerSaya(res.locals.pengguna));
});
ruteEvaluasi.post("/kuesioner/:id/jawaban", wajibPeran("MAHASISWA"), async (req, res) => {
  await kirimJawaban(res.locals.pengguna, req.params.id as string, skemaJawaban.parse(req.body));
  res.status(204).end();
});
ruteEvaluasi.get("/evaluasi", async (_req, res) => {
  res.json(await hasilUmum());
});
ruteEvaluasi.get("/evaluasi/saya", wajibPeran("DOSEN"), async (_req, res) => {
  res.json(await evaluasiSaya(res.locals.pengguna));
});
