import { BISA_DITAMPILKAN } from "@pkim/shared";
import type { NextFunction, Request, Response } from "express";
import { konfigurasi } from "../konfigurasi.ts";

/** Mengirim file dari STORAGE_DIR. Aksesnya sudah harus diperiksa oleh pemanggil. */
export function kirimFile(req: Request, res: Response, next: NextFunction, f: { lokasi: string; namaAsli: string; mime: string }) {
  const tampil = req.query.tampil === "1" && BISA_DITAMPILKAN.has(f.mime);
  // Nama ASCII untuk browser lama, nama lengkap untuk yang lain
  const ascii = f.namaAsli.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "'");
  const utf8 = encodeURIComponent(f.namaAsli).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  res.sendFile(
    f.lokasi,
    {
      root: konfigurasi.STORAGE_DIR,
      cacheControl: false,
      acceptRanges: false, // satu kali buka, satu catatan riwayat
      headers: {
        "Content-Type": f.mime,
        "Content-Disposition": `${tampil ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${utf8}`,
      },
    },
    (galat) => galat && !res.headersSent && next(galat),
  );
}

/** Foto yang sudah diolah. `simpan` hanya untuk yang boleh dilihat siapa saja. */
export function kirimGambar(res: Response, next: NextFunction, { lokasi, mime }: { lokasi: string; mime: string }, simpan = false) {
  if (simpan) res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(lokasi, { root: konfigurasi.STORAGE_DIR, cacheControl: false, headers: { "Content-Type": mime } }, (galat) => galat && !res.headersSent && next(galat));
}
