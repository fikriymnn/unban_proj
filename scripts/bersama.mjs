import { spawn } from "node:child_process";
import { join, resolve } from "node:path";

/** Semua cadangan memakai nama ini, supaya masa simpannya dihitung bersama walaupun nama servernya berubah. */
export const HOST = "pkim";

export function wajib(nama) {
  const nilai = process.env[nama];
  if (!nilai || nilai === "GANTI") throw new Error(`${nama} belum diisi`);
  return nilai;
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

/** Tempat cadangan: "lokal" di server ini, atau "luar" (penyimpanan S3, atau folder lain untuk uji). */
export function gudang(tempat) {
  const kunci = wajib("CADANGAN_KUNCI");
  if (kunci.length < 32) throw new Error("CADANGAN_KUNCI minimal 32 karakter (openssl rand -hex 32)");
  if (tempat === "luar" && !process.env.CADANGAN_LUAR) throw new Error("CADANGAN_LUAR belum diisi");
  const repo = tempat === "luar" ? process.env.CADANGAN_LUAR : join(resolve(wajib("CADANGAN_DIR")), "restic");
  const env = {
    ...process.env,
    RESTIC_REPOSITORY: repo,
    RESTIC_PASSWORD: kunci,
    RESTIC_FROM_PASSWORD: kunci,
    ...(process.env.CADANGAN_LUAR_ID && { AWS_ACCESS_KEY_ID: process.env.CADANGAN_LUAR_ID, AWS_SECRET_ACCESS_KEY: wajib("CADANGAN_LUAR_RAHASIA") }),
  };
  return { repo, env };
}

/** Menjalankan restic dan mengembalikan keluarannya. Pesan gagalnya memakai kalimat terakhir restic. */
export async function restic(env, argumen, { boleh = [] } = {}) {
  // Cadangan dikunci sebentar selama dirapikan atau disalin. Ditunggu, bukan langsung gagal
  const proses = spawn(process.env.RESTIC_BIN || "restic", ["--retry-lock", process.env.RESTIC_TUNGGU || "5m", ...argumen], { env, stdio: ["ignore", "pipe", "pipe"] });
  let galat = "";
  proses.stderr.setEncoding("utf8").on("data", (t) => (galat = (galat + t).slice(-4000)));
  const keluar = new Promise((ok, gagal) => {
    proses.once("error", (e) => gagal(e.code === "ENOENT" ? new Error("restic belum terpasang, atau RESTIC_BIN salah") : e));
    proses.once("close", ok);
  });
  const [kode, isi] = await Promise.all([keluar, proses.stdout.setEncoding("utf8").toArray()]);
  if (kode === 11 && !boleh.includes(11)) throw new Error("Cadangan masih dipakai proses lain setelah ditunggu 5 menit. Coba lagi setengah jam lagi");
  if (kode !== 0 && !boleh.includes(kode)) throw new Error(`restic ${argumen[0]} gagal (kode ${kode}): ${galat.trim().split("\n").at(-1) || "tanpa keterangan"}`);
  return { kode, isi: isi.join("") };
}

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
