import { toNodeHandler } from "better-auth/node";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import { auth } from "./auth.ts";
import { db } from "./db.ts";
import { GalatAplikasi, tidakDitemukan } from "./galat.ts";
import { konfigurasi } from "./konfigurasi.ts";
import { wajibMasuk, wajibPeran } from "./middleware/akses.ts";
import { tanganiGalat } from "./middleware/galat.ts";
import { ruteAdmin } from "./rute/v1/admin.ts";
import { ruteSaya } from "./rute/v1/saya.ts";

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
  app.use(helmet());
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

  const v1 = express.Router();
  v1.use(tolakAsalLain, wajibMasuk, express.json({ limit: "100kb" }));
  v1.use("/saya", ruteSaya);
  v1.use("/admin", wajibPeran("ADMIN"), ruteAdmin);
  app.use("/api/v1", v1);

  app.use(() => {
    throw tidakDitemukan("Alamat ini");
  });
  app.use(tanganiGalat);
  return app;
}
