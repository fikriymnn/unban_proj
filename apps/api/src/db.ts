import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "./generated/prisma/client.ts";
import { konfigurasi } from "./konfigurasi.ts";

const url = new URL(konfigurasi.DATABASE_URL);

export const db = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5, // cukup untuk belasan pengguna, hemat memori VPS
  }),
});
export type Transaksi = Parameters<Parameters<typeof db.$transaction>[0]>[0];
