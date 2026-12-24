import type { KeadaanCadangan } from "@pkim/shared";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { konfigurasi } from "../konfigurasi.ts";

/** Cadangan malam berjarak 24 jam. Dua jam sisanya untuk cadangan yang berjalan lama. */
const BATAS = 26 * 60 * 60_000;
const waktu = z.iso.datetime().nullable();
const skema = z.object({ terakhir: waktu, luar: waktu });

/** Membaca file yang ditulis scripts/cadangkan.mjs. File yang hilang atau rusak dianggap belum pernah berhasil. */
export async function keadaanCadangan(): Promise<KeadaanCadangan | null> {
  if (!konfigurasi.CADANGAN_STATUS) return null;
  const isi = await readFile(konfigurasi.CADANGAN_STATUS, "utf8").then((t) => skema.parse(JSON.parse(t))).catch(() => ({ terakhir: null, luar: null }));
  const lewat = (w: string | null) => !w || Date.now() - Date.parse(w) > BATAS;
  return { ...isi, terlambat: lewat(isi.terakhir), luarTerlambat: lewat(isi.luar) };
}
