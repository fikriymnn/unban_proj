/**
 * Memulihkan cadangan ke database dan folder yang masih KOSONG, supaya data berjalan tidak tertimpa.
 * Pemakaian: npm run pulihkan -- --database <nama_kosong> --folder <folder_kosong> [--dari luar] [--cadangan <id>]
 * Daftar cadangan: npm run pulihkan -- --daftar [--dari luar]
 */
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, readdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";
import { gudang, HOST, jalankan, koneksi, mariadb, restic, utama } from "./bersama.mjs";

const waktu = (s) => new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });

utama(async () => {
  const { values } = parseArgs({
    options: { database: { type: "string" }, folder: { type: "string" }, dari: { type: "string", default: "lokal" }, cadangan: { type: "string", default: "latest" }, daftar: { type: "boolean", default: false } },
  });
  if (!["lokal", "luar"].includes(values.dari)) throw new Error("--dari hanya boleh lokal atau luar");
  const { env: envRestic } = gudang(values.dari);
  if (values.daftar) {
    const semua = JSON.parse((await restic(envRestic, ["snapshots", "--json", "--host", HOST])).isi);
    for (const s of semua) console.log(`${s.short_id}  ${waktu(s.time)} WIB`);
    return console.log(`${semua.length} cadangan`);
  }
  if (!values.database || !values.folder) throw new Error("Tulis --database <nama_kosong> dan --folder <folder_kosong>");
  if (!/^\w+$/.test(values.database)) throw new Error("Nama database hanya boleh huruf, angka, dan garis bawah");
  if (!/^(latest|[0-9a-f]{8,64})$/.test(values.cadangan)) throw new Error("Id cadangan tidak dikenal, lihat --daftar");
  const folder = resolve(values.folder);
  const { argumen, env } = koneksi();

  if ((await readdir(folder).catch((e) => (e.code === "ENOENT" ? [] : Promise.reject(e)))).length)
    throw new Error(`Folder ${folder} tidak kosong`);
  const cek = jalankan(mariadb("mariadb"), [...argumen, "-N", "-e", "SHOW TABLES", values.database], { env });
  const tabel = (await cek.proses.stdout.toArray()).join("").trim();
  await cek.selesai;
  if (tabel) throw new Error(`Database ${values.database} tidak kosong`);

  const [asal] = JSON.parse((await restic(envRestic, ["snapshots", "--json", "--host", HOST, values.cadangan])).isi);
  if (!asal) throw new Error("Cadangan tidak ditemukan");
  const sql = asal.paths.find((p) => p.endsWith("/kerja/database.sql"));
  const berkas = asal.paths.find((p) => p !== sql);
  if (!sql || !berkas) throw new Error("Isi cadangan ini tidak lengkap");

  await mkdir(dirname(folder), { recursive: true });
  // Di samping folder tujuan, supaya hasilnya bisa dipindah tanpa menyalin ulang
  const kerja = await mkdtemp(join(dirname(folder), ".pulih-"));
  try {
    // Semuanya diambil dan diperiksa dulu, baru database tujuan disentuh
    await restic(envRestic, ["restore", `${asal.id}:${berkas}`, "--target", join(kerja, "file"), "--verify", "--quiet"]);
    await restic(envRestic, ["restore", `${asal.id}:${dirname(sql)}`, "--target", join(kerja, "sql"), "--verify", "--quiet"]);

    const masuk = jalankan(mariadb("mariadb"), [...argumen, values.database], { env, stdio: ["pipe", "inherit", "inherit"] });
    await pipeline(createReadStream(join(kerja, "sql", "database.sql")), masuk.proses.stdin);
    await masuk.selesai;

    await rm(folder, { recursive: true, force: true }); // sudah dipastikan kosong di atas
    await rename(join(kerja, "file"), folder);
    console.log(`Pulih: database ${values.database}, file di ${folder}. Cadangan ${asal.short_id}, ${waktu(asal.time)} WIB`);
  } finally {
    await rm(kerja, { recursive: true, force: true });
  }
});
