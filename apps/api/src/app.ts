import { toNodeHandler } from "better-auth/node";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import { auth } from "./auth.ts";
import { db } from "./db.ts";
import { GalatAplikasi, tidakDitemukan } from "./galat.ts";
import { konfigurasi } from "./konfigurasi.ts";
import { wajibMasuk, wajibPeran } from "./middleware/akses.ts";
import { tanganiGalat } from "./middleware/galat.ts";
import { buatRuteHalaman } from "./rute/halaman.ts";
import { ruteAdmin } from "./rute/v1/admin.ts";
import { ruteArsip } from "./rute/v1/arsip.ts";
import { ruteEvaluasi } from "./rute/v1/evaluasi.ts";
import { ruteBerita } from "./rute/v1/berita.ts";
import { ruteGambar } from "./rute/v1/gambar.ts";
import { rutePublik } from "./rute/v1/publik.ts";
import { ruteSaya } from "./rute/v1/saya.ts";
import { ruteSurat } from "./rute/v1/surat.ts";

/** Endpoint bawaan Better Auth yang dibuka. Sisanya (daftar mandiri, ubah email, dll.) tertutup. */
const AUTH_DIBUKA = new Set(["/sign-in/email", "/sign-out", "/reset-password"]);

/** Browser selalu mengirim Origin pada permintaan yang mengubah data; aplikasi mobile tidak. */
const tolakAsalLain: RequestHandler = (req, _res, next) => {
  const asal = req.headers.origin;
  if (!["GET", "HEAD"].includes(req.method) && asal && asal !== konfigurasi.APP_URL)
    throw new GalatAplikasi(403, "ASAL_DITOLAK", "Permintaan ini tidak berasal dari website prodi.");
  next();
};

export function buatApp() {
  const app = express();
  app.set("trust proxy", "loopback"); // hanya percaya Nginx di server yang sama
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: konfigurasi.APP_URL.startsWith("https:") ? [] : null } },
    // Subdomain lain di domain yang sama bukan milik website ini
    strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: false },
  }));
  if (konfigurasi.TAMPIL_DI_GOOGLE === "tidak")
    app.use((_req, res, next) => {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      next();
    });
  app.use((req, res, next) => {
    req.headers["x-real-ip"] = req.ip; // dipakai pembatas percobaan masuk, tidak bisa dipalsukan klien
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.get("/api/v1/kesehatan", async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "baik" });
  });

  const authHandler = toNodeHandler(auth);
  app.post("/api/v1/auth/*jalur", tolakAsalLain, (req, res, next) => {
    if (!AUTH_DIBUKA.has(req.path.slice("/api/v1/auth".length))) return next();
    return authHandler(req, res);
  });

  app.use("/api/v1/publik", rutePublik);

  const v1 = express.Router();
  v1.use(tolakAsalLain, wajibMasuk, express.json({ limit: "400kb" }));
  v1.use("/saya", ruteSaya);
  v1.use("/admin", wajibPeran("ADMIN"), ruteAdmin);
  v1.use("/gambar", ruteGambar);
  v1.use("/berita", ruteBerita);
  v1.use("/surat", ruteSurat);
  v1.use(ruteEvaluasi);
  v1.use(ruteArsip);
  app.use("/api/v1", v1);

  app.use("/api", () => {
    throw tidakDitemukan("Alamat ini");
  });
  app.use(konfigurasi.WEB_DIST ? buatRuteHalaman(konfigurasi.WEB_DIST) : () => {
    throw tidakDitemukan("Alamat ini");
  });
  app.use(tanganiGalat);
  return app;
}
