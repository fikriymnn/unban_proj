import { existsSync } from "node:fs";
import { z } from "zod";

if (existsSync(".env")) process.loadEnvFile(".env");

const hasil = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().default(4000),
    APP_URL: z.url().transform((u) => new URL(u).origin),
    DATABASE_URL: z.string().startsWith("mysql://"),
    BETTER_AUTH_SECRET: z.string().min(32, "minimal 32 karakter"),
  })
  .refine((v) => v.NODE_ENV !== "production" || v.APP_URL.startsWith("https://"), {
    path: ["APP_URL"],
    message: "wajib https di produksi",
  })
  .safeParse(process.env);

if (!hasil.success) {
  // Hanya nama variabel dan alasannya, bukan nilainya
  const daftar = hasil.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Konfigurasi belum benar, periksa apps/api/.env:\n${daftar}`);
}
export const konfigurasi = hasil.data;
