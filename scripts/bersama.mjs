import { spawn } from "node:child_process";
import { join } from "node:path";

export const TANDA = Buffer.from("PKIM1");
export const PANJANG_IV = 12;
export const PANJANG_TAG = 16;

export function wajib(nama) {
  const nilai = process.env[nama];
  if (!nilai || nilai === "GANTI") throw new Error(`${nama} belum diisi di .env`);
  return nilai;
}
export function kunci() {
  const k = wajib("CADANGAN_KUNCI");
  if (!/^[0-9a-f]{64}$/i.test(k)) throw new Error("CADANGAN_KUNCI harus 64 karakter hex (openssl rand -hex 32)");
  return Buffer.from(k, "hex");
}
export function koneksi() {
  const u = new URL(wajib("DATABASE_URL"));
  return {
    database: decodeURIComponent(u.pathname.slice(1)),
    argumen: ["--no-defaults", `--host=${u.hostname}`, `--port=${u.port || 3306}`, `--user=${decodeURIComponent(u.username)}`],
    // Lewat lingkungan proses, supaya sandi tidak terlihat di daftar proses
    env: { ...process.env, MYSQL_PWD: decodeURIComponent(u.password) },
  };
}
export const mariadb = (nama) => (process.env.MARIADB_BIN ? join(process.env.MARIADB_BIN, nama) : nama);

/** Menjalankan program dan gagal bila kode keluarnya bukan 0. */
export function jalankan(program, argumen, opsi = {}) {
  const proses = spawn(program, argumen, { stdio: ["ignore", "pipe", "inherit"], ...opsi });
  const selesai = new Promise((ok, gagal) => {
    proses.once("error", gagal);
    proses.once("close", (kode) => (kode === 0 ? ok() : gagal(new Error(`${program} berhenti dengan kode ${kode}`))));
  });
  selesai.catch(() => {}); // galatnya tetap muncul saat di-await
  return { proses, selesai };
}
export function utama(fungsi) {
  process.umask(0o077);
  fungsi().catch((e) => {
    console.error(`GAGAL: ${e.message}`);
    process.exitCode = 1;
  });
}
