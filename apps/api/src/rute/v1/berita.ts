import { skemaBerita } from "@pkim/shared";
import { Router } from "express";
import * as berita from "../../layanan/berita.ts";
import { wajibPeran } from "../../middleware/akses.ts";

/** Menulis berita. Pemeriksaan dan tempat sampah ada di rute admin, yang dibaca pengunjung ada di rute publik. */
export const ruteBerita = Router();
ruteBerita.use(wajibPeran("ADMIN", "DOSEN"));

ruteBerita.get("/", async (req, res) => {
  res.json(await berita.daftarBerita(res.locals.pengguna, req.query.milikSaya === "ya"));
});
ruteBerita.post("/", async (req, res) => {
  res.status(201).json(await berita.simpanBerita(res.locals.pengguna, null, skemaBerita.parse(req.body)));
});
ruteBerita.get("/:id", async (req, res) => {
  res.json(await berita.rinciBerita(res.locals.pengguna, req.params.id));
});
ruteBerita.put("/:id", async (req, res) => {
  res.json(await berita.simpanBerita(res.locals.pengguna, req.params.id, skemaBerita.parse(req.body)));
});
ruteBerita.post("/:id/tarik", async (req, res) => {
  res.json(await berita.tarikBerita(res.locals.pengguna, req.params.id));
});
ruteBerita.delete("/:id", async (req, res) => {
  await berita.buangBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
