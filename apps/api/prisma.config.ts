import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Nilai pengganti supaya `prisma generate` bisa jalan sebelum .env dibuat
    url: process.env.DATABASE_URL ?? "mysql://localhost:3306/pkim_dev",
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
