import { PANJANG_SANDI_MAKS, PANJANG_SANDI_MIN } from "@pkim/shared";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { db } from "./db.ts";
import { konfigurasi } from "./konfigurasi.ts";
import { catat } from "./layanan/riwayat.ts";

const HARI = 60 * 60 * 24;

export const auth = betterAuth({
  baseURL: konfigurasi.APP_URL,
  basePath: "/api/v1/auth",
  secret: konfigurasi.BETTER_AUTH_SECRET,
  trustedOrigins: [konfigurasi.APP_URL],
  database: prismaAdapter(db, { provider: "mysql", transaction: true }),
  telemetry: { enabled: false },
  user: { additionalFields: { aktif: { type: "boolean", input: false, defaultValue: true } } },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: PANJANG_SANDI_MIN,
    maxPasswordLength: PANJANG_SANDI_MAKS,
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: async ({ user }) => {
      await catat(db, { pelakuId: user.id, aksi: "pengguna.sandi_dibuat", objek: "pengguna", objekId: user.id });
    },
  },
  // Token tautan sandi disimpan dalam bentuk hash, jadi isi database tidak bisa dipakai untuk masuk
  verification: { storeIdentifier: "hashed" },
  // cookieCache sengaja tidak dipakai: sesi yang dicabut harus langsung tidak berlaku
  session: { expiresIn: 7 * HARI, updateAge: HARI },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: { "/sign-in/email": { window: 60, max: 8 }, "/reset-password": { window: 60, max: 8 } },
  },
  advanced: {
    cookiePrefix: "pkim",
    useSecureCookies: konfigurasi.APP_URL.startsWith("https://"),
    ipAddress: { ipAddressHeaders: ["x-real-ip"] }, // selalu ditimpa di app.ts
  },
  databaseHooks: {
    session: {
      create: {
        before: async (sesi) => {
          const pengguna = await db.user.findUnique({ where: { id: sesi.userId }, select: { aktif: true } });
          if (!pengguna?.aktif) throw new APIError("UNAUTHORIZED", { code: "INVALID_EMAIL_OR_PASSWORD" });
        },
      },
    },
  },
});
