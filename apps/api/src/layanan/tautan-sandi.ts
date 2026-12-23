import { randomBytes } from "node:crypto";
import type { TautanSandi } from "@pkim/shared";
import { auth } from "../auth.ts";
import { db, type Transaksi } from "../db.ts";
import { konfigurasi } from "../konfigurasi.ts";

const MASA_BERLAKU_MS = 24 * 60 * 60 * 1000;

/** Tautan sandi menyimpan id pengguna sebagai nilainya, jadi semua tautan lama bisa dibatalkan sekaligus. */
export const batalkanTautanSandi = (tx: Transaksi, userId: string) =>
  tx.verification.deleteMany({ where: { value: userId } });

/**
 * Membuat tautan sekali pakai untuk aktivasi maupun lupa sandi. Formatnya mengikuti
 * alur reset-password Better Auth, sehingga penukarannya memakai endpoint bawaan.
 */
export async function buatTautanSandi(userId: string): Promise<TautanSandi> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MASA_BERLAKU_MS);
  await batalkanTautanSandi(db, userId);
  const { internalAdapter } = await auth.$context;
  await internalAdapter.createVerificationValue({ identifier: `reset-password:${token}`, value: userId, expiresAt });
  // Token di bagian hash (#) tidak ikut terkirim ke server, jadi tidak tercatat di log Nginx
  return { tautan: `${konfigurasi.APP_URL}/atur-password#${token}`, berlakuSampai: expiresAt.toISOString() };
}
