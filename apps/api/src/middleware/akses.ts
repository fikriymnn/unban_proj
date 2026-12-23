import type { Peran } from "@pkim/shared";
import { fromNodeHeaders } from "better-auth/node";
import type { RequestHandler } from "express";
import { auth } from "../auth.ts";
import { db } from "../db.ts";
import { GalatAplikasi } from "../galat.ts";

declare global {
  namespace Express {
    interface Locals {
      pengguna: { id: string; peran: Peran[] };
    }
  }
}

/** Sesi, status aktif, dan peran selalu dibaca ulang dari database pada setiap permintaan. */
export const wajibMasuk: RequestHandler = async (req, res, next) => {
  const sesi = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  const pengguna =
    sesi &&
    (await db.user.findUnique({
      where: { id: sesi.user.id, aktif: true },
      select: { id: true, peran: { select: { peran: true } } },
    }));
  if (!pengguna) throw new GalatAplikasi(401, "BELUM_MASUK", "Sesi Anda sudah berakhir. Silakan login lagi.");
  res.locals.pengguna = { id: pengguna.id, peran: pengguna.peran.map((p) => p.peran) };
  next();
};

export const wajibPeran =
  (...boleh: Peran[]): RequestHandler =>
  (_req, res, next) => {
    if (!res.locals.pengguna.peran.some((p) => boleh.includes(p)))
      throw new GalatAplikasi(403, "TIDAK_BERHAK", "Akun Anda tidak punya akses ke bagian ini.");
    next();
  };
