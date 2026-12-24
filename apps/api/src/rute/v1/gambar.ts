import { Router } from "express";
import { gambarTerlihat } from "../../layanan/akses-website.ts";
import { bukaGambar, simpanGambar } from "../../layanan/gambar.ts";
import { wajibPeran } from "../../middleware/akses.ts";
import { kirimGambar } from "../../middleware/kirim-file.ts";
import { denganUpload } from "../../middleware/upload.ts";

/** Foto untuk website, dilihat dari portal. Pengunjung memakai /publik/gambar. */
export const ruteGambar = Router();

ruteGambar.post("/", wajibPeran("ADMIN", "DOSEN"), async (req, res) => {
  const p = res.locals.pengguna;
  res.status(201).json(await denganUpload(req, (_isian, file) => simpanGambar(p, file)));
});
ruteGambar.get("/:id", async (req, res, next) => {
  kirimGambar(res, next, await bukaGambar(gambarTerlihat(res.locals.pengguna), req.params.id, req.query.ukuran === "kecil" ? "kecil" : "besar"));
});
