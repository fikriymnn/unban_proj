/**
 * Memulihkan cadangan ke database dan folder yang masih KOSONG, supaya data berjalan tidak tertimpa.
 * Pemakaian: npm run pulihkan -- <berkas.pkimbak> --database <nama_kosong> --folder <folder_kosong>
 */
import { createDecipheriv } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, mkdtemp, open, readdir, rename, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";
import { jalankan, koneksi, kunci, mariadb, PANJANG_IV, PANJANG_TAG, TANDA, utama } from "./bersama.mjs";

utama(async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { database: { type: "string" }, folder: { type: "string" } },
  });
  const [asal] = positionals;
  if (!asal || !values.database || !values.folder)
    throw new Error("Tulis berkas cadangan, --database <nama_kosong>, dan --folder <folder_kosong>");
  if (!/^\w+$/.test(values.database)) throw new Error("Nama database hanya boleh huruf, angka, dan garis bawah");
  const folder = resolve(values.folder);
  const { argumen, env } = koneksi();

  if ((await readdir(folder).catch((e) => (e.code === "ENOENT" ? [] : Promise.reject(e)))).length)
    throw new Error(`Folder ${folder} tidak kosong`);
  const cek = jalankan(mariadb("mariadb"), [...argumen, "-N", "-e", "SHOW TABLES", values.database], { env });
  const tabel = (await cek.proses.stdout.toArray()).join("").trim();
  await cek.selesai;
  if (tabel) throw new Error(`Database ${values.database} tidak kosong`);

  await mkdir(dirname(folder), { recursive: true });
  // Di samping folder tujuan, supaya hasilnya bisa dipindah tanpa menyalin ulang
  const kerja = await mkdtemp(join(dirname(folder), ".pulih-"));
  try {
    const f = await open(asal);
    const { size } = await f.stat();
    const awal = Buffer.alloc(TANDA.length + PANJANG_IV);
    const tag = Buffer.alloc(PANJANG_TAG);
    if (size <= awal.length + tag.length) throw new Error("Berkas cadangan terpotong");
    await f.read(awal, 0, awal.length, 0);
    await f.read(tag, 0, tag.length, size - tag.length);
    await f.close();
    if (!awal.subarray(0, TANDA.length).equals(TANDA)) throw new Error("Ini bukan berkas cadangan prodi");

    const buka = createDecipheriv("aes-256-gcm", kunci(), awal.subarray(TANDA.length)).setAuthTag(tag);
    const arsip = join(kerja, "isi.tar.gz");
    // Keutuhan diperiksa sampai selesai sebelum isinya dipakai
    await pipeline(createReadStream(asal, { start: awal.length, end: size - tag.length - 1 }), buka, createWriteStream(arsip)).catch((e) => {
      throw /authenticate/i.test(e.message) ? new Error("Kunci salah atau berkas cadangan rusak") : e;
    });
    const isi = join(kerja, "isi");
    await mkdir(isi);
    await jalankan("tar", ["-xzf", arsip, "-C", isi]).selesai;

    const masuk = jalankan(mariadb("mariadb"), [...argumen, values.database], { env, stdio: ["pipe", "inherit", "inherit"] });
    await pipeline(createReadStream(join(isi, "database.sql")), masuk.proses.stdin);
    await masuk.selesai;

    const [berkas] = (await readdir(isi)).filter((n) => n !== "database.sql");
    await rm(folder, { recursive: true, force: true }); // sudah dipastikan kosong di atas
    await rename(join(isi, berkas), folder);
    console.log(`Pulih: database ${values.database}, berkas di ${folder}. Cadangan: ${basename(asal)}`);
  } finally {
    await rm(kerja, { recursive: true, force: true });
  }
});
