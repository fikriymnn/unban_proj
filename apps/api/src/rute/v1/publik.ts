import { type RequestHandler, Router } from "express";
import { z } from "zod";
import { GalatAplikasi, tidakDitemukan } from "../../galat.ts";
import { gambarPublik } from "../../layanan/akses-website.ts";
import { bukaGambar } from "../../layanan/gambar.ts";
import { cekSurat } from "../../layanan/surat.ts";
import * as website from "../../layanan/website-publik.ts";
import { kirimFile, kirimGambar } from "../../middleware/kirim-file.ts";

/**
 * Satu-satunya rute tanpa login selain autentikasi. Data pribadi yang boleh keluar hanya profil dosen
 * yang dinyalakan pemiliknya. Cek keaslian surat tidak memuat nama lengkap, NIM, atau perihal.
 */
export const rutePublik = Router();

/** Menahan permintaan beruntun dari satu alamat. */
function batasiLaju(perMenit: number, pesan: string): RequestHandler {
  const hitungan = new Map<string, number>();
  setInterval(() => hitungan.clear(), 60_000).unref();
  return (req, _res, next) => {
    const n = (hitungan.get(req.ip ?? "") ?? 0) + 1;
    hitungan.set(req.ip ?? "", n);
    if (n > perMenit) throw new GalatAplikasi(429, "TERLALU_SERING", pesan);
    next();
  };
}

rutePublik.get("/surat/:kode", batasiLaju(30, "Terlalu banyak pengecekan. Coba lagi satu menit lagi."), async (req, res) => {
  const kode = String(req.params.kode).toLowerCase();
  if (!/^[a-z0-9]{20}$/.test(kode)) throw tidakDitemukan("Surat dengan kode ini");
  res.json(await cekSurat(kode));
});

// Isi website boleh disimpan browser, asalkan ditanyakan lagi ke server sebelum dipakai
const boleh: RequestHandler = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-cache");
  next();
};
rutePublik.get("/website", boleh, async (_req, res) => {
  res.json(await website.kerangkaWebsite());
});
rutePublik.get("/halaman/:alamat", boleh, async (req, res) => {
  res.json(await website.halamanPublik(String(req.params.alamat)));
});
rutePublik.get("/dosen", boleh, async (_req, res) => {
  res.json(await website.daftarDosenPublik());
});
rutePublik.get("/dosen/:alamat", boleh, async (req, res) => {
  res.json(await website.dosenPublik(String(req.params.alamat)));
});
rutePublik.get("/kurikulum", boleh, async (_req, res) => {
  res.json(await website.kurikulumPublik());
});
rutePublik.get("/berita", boleh, async (req, res) => {
  res.json(await website.daftarBeritaPublik(z.coerce.number().int().min(1).max(1000).catch(1).parse(req.query.halaman)));
});
rutePublik.get("/berita/:alamat", boleh, async (req, res) => {
  res.json(await website.beritaPublik(String(req.params.alamat)));
});
rutePublik.get("/kepuasan", boleh, async (_req, res) => {
  res.json(await website.kepuasanPublik());
});
rutePublik.get("/agenda", boleh, async (_req, res) => {
  res.json(await website.agendaPublik());
});
rutePublik.get("/dokumen", boleh, async (_req, res) => {
  res.json(await website.dokumenWebsite());
});
rutePublik.get("/dokumen/:id/file", batasiLaju(60, "Terlalu banyak download. Coba lagi satu menit lagi."), async (req, res, next) => {
  kirimFile(req, res, next, await website.bukaDokumenPublik(String(req.params.id)));
});
rutePublik.get("/gambar/:id", async (req, res, next) => {
  const { ukuran } = z.object({ ukuran: z.enum(["besar", "kecil", "pratinjau"]).catch("besar") }).parse(req.query);
  kirimGambar(res, next, await bukaGambar(gambarPublik, String(req.params.id), ukuran), true);
});
