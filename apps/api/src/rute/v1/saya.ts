import { skemaGantiSandi, skemaProfilPublik, skemaProfilSendiri } from "@pkim/shared";
import { APIError } from "better-auth/api";
import { fromNodeHeaders } from "better-auth/node";
import { Router } from "express";
import { auth } from "../../auth.ts";
import { db } from "../../db.ts";
import { GalatAplikasi } from "../../galat.ts";
import { saya, ubahProfilSendiri } from "../../layanan/pengguna.ts";
import { catat } from "../../layanan/riwayat.ts";
import { profilPublikSaya, simpanProfilPublik } from "../../layanan/website.ts";

export const ruteSaya = Router();

ruteSaya.get("/", async (_req, res) => {
  res.json(await saya(res.locals.pengguna.id));
});

ruteSaya.patch("/profil", async (req, res) => {
  res.json(await ubahProfilSendiri(res.locals.pengguna.id, skemaProfilSendiri.parse(req.body)));
});

ruteSaya.get("/profil-publik", async (_req, res) => {
  res.json(await profilPublikSaya(res.locals.pengguna));
});
ruteSaya.put("/profil-publik", async (req, res) => {
  res.json(await simpanProfilPublik(res.locals.pengguna, skemaProfilPublik.parse(req.body)));
});

ruteSaya.post("/sandi", async (req, res) => {
  const { sandiLama, sandiBaru } = skemaGantiSandi.parse(req.body);
  const { id } = res.locals.pengguna;
  try {
    // Sesi di perangkat lain ikut dicabut; perangkat ini mendapat cookie sesi baru
    const { headers } = await auth.api.changePassword({
      headers: fromNodeHeaders(req.headers),
      body: { currentPassword: sandiLama, newPassword: sandiBaru, revokeOtherSessions: true },
      returnHeaders: true,
    });
    res.setHeader("Set-Cookie", headers.getSetCookie());
  } catch (e) {
    if (e instanceof APIError && e.body?.code === "INVALID_PASSWORD")
      throw new GalatAplikasi(422, "SANDI_SALAH", "Password yang sekarang tidak cocok.", {
        sandiLama: "Password yang sekarang tidak cocok",
      });
    throw e;
  }
  await catat(db, { pelakuId: id, aksi: "pengguna.sandi_diganti", objek: "pengguna", objekId: id });
  res.status(204).end();
});
