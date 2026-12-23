/**
 * Mencadangkan database dan folder unggahan menjadi satu berkas terenkripsi (AES-256-GCM).
 * Pemakaian: npm run cadangkan
 */
import { createCipheriv, randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, open, readdir, rename, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { jalankan, koneksi, kunci, mariadb, PANJANG_IV, TANDA, utama, wajib } from "./bersama.mjs";

utama(async () => {
  const k = kunci();
  const { database, argumen, env } = koneksi();
  const berkas = resolve(wajib("STORAGE_DIR"));
  const tujuan = resolve(wajib("CADANGAN_DIR"));
  const simpanHari = Number(process.env.CADANGAN_SIMPAN_HARI || 14);
  if (!Number.isFinite(simpanHari) || simpanHari < 1) throw new Error("CADANGAN_SIMPAN_HARI harus angka minimal 1");
  await stat(berkas); // gagal bila folder unggahan tidak ada, daripada diam-diam tidak ikut dicadangkan
  await mkdir(tujuan, { recursive: true });

  const kerja = await mkdtemp(join(tmpdir(), "pkim-"));
  const cap = new Date().toISOString().replace(/\.\d+Z$/, "").replaceAll(":", "");
  const akhir = join(tujuan, `${database}-${cap}.pkimbak`);
  const sementara = `${akhir}.sebagian`;
  try {
    const dump = jalankan(
      mariadb("mariadb-dump"),
      [...argumen, "--single-transaction", "--routines", "--hex-blob", `--result-file=${join(kerja, "database.sql")}`, database],
      { env },
    );
    await dump.selesai;

    const iv = randomBytes(PANJANG_IV);
    const sandi = createCipheriv("aes-256-gcm", k, iv);
    const tar = jalankan("tar", ["-czf", "-", "-C", kerja, "database.sql", "-C", dirname(berkas), basename(berkas)], {
      env: { ...process.env, COPYFILE_DISABLE: "1" },
    });
    const keluaran = createWriteStream(sementara, { mode: 0o600 });
    keluaran.write(Buffer.concat([TANDA, iv]));
    await pipeline(tar.proses.stdout, sandi, keluaran);
    await tar.selesai;
    const f = await open(sementara, "a");
    await f.appendFile(sandi.getAuthTag());
    await f.sync();
    await f.close();
    await rename(sementara, akhir);
  } finally {
    await rm(kerja, { recursive: true, force: true });
    await rm(sementara, { force: true });
  }

  // Cadangan lama dihapus hanya setelah yang baru berhasil dibuat
  const batas = Date.now() - simpanHari * 86_400_000;
  for (const nama of await readdir(tujuan)) {
    if (!nama.startsWith(`${database}-`) || !nama.endsWith(".pkimbak")) continue;
    if ((await stat(join(tujuan, nama))).mtimeMs < batas) await rm(join(tujuan, nama));
  }
  console.log(`Cadangan tersimpan: ${akhir} (${Math.ceil((await stat(akhir)).size / 1024)} KB)`);
});
