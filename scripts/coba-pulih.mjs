/**
 * Latihan pemulihan di Mac: memulihkan cadangan terakhir dari luar VPS ke database dan folder sementara,
 * mencocokkan setiap file dengan checksum di database, lalu menghapus semuanya lagi.
 * Kunci B2 dan kunci cadangan dibaca dari ../unban_proj_data/cadangan-vps.env, di luar repo.
 * Pemakaian: npm run coba-pulih
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { koneksi, mariadb, utama } from "./bersama.mjs";

const DB = "pkim_coba_pulih";
utama(async () => {
  if (process.env.NODE_ENV === "production") throw new Error("Latihan ini dijalankan di Mac, bukan di VPS");
  const { argumen, env } = koneksi();
  const tanya = (sql, db) => {
    const r = spawnSync(mariadb("mariadb"), [...argumen, "-N", "-B", "-e", sql, ...(db ? [db] : [])], { env, encoding: "utf8", maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(r.stderr?.trim() || r.error?.message || "database tidak bisa dibuka");
    return r.stdout.trim() ? r.stdout.trim().split("\n").map((b) => b.split("\t")) : [];
  };
  if (tanya(`SHOW DATABASES LIKE '${DB}'`).length) throw new Error(`Database ${DB} sudah ada, mungkin sisa latihan yang terputus. Periksa lalu hapus dulu`);
  const kerja = await mkdtemp(join(tmpdir(), "pkim-coba-pulih-"));
  const folder = join(kerja, "file");
  tanya(`CREATE DATABASE ${DB}`);
  try {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "pulihkan.mjs"), "--dari", "luar", "--database", DB, "--folder", folder], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("Pemulihan tidak berhasil");

    const [[akun, dokumen, surat, nomor]] = tanya("SELECT (SELECT COUNT(*) FROM User), (SELECT COUNT(*) FROM Dokumen), (SELECT COUNT(*) FROM Surat), (SELECT COUNT(*) FROM NomorSurat)", DB);
    console.log(`Isi: ${akun} akun, ${dokumen} dokumen, ${surat} surat, ${nomor} baris buku nomor`);

    let cocok = 0;
    const salah = [];
    for (const tabel of ["VersiDokumen", "FileSurat", "FileSuratMasuk", "TemplateSurat"])
      for (const [lokasi, sha256] of tanya(`SELECT lokasi, sha256 FROM ${tabel}`, DB)) {
        const hash = createHash("sha256");
        const sama = await pipeline(createReadStream(join(folder, lokasi)), hash).then(() => hash.digest("hex") === sha256, () => false);
        if (sama) cocok++;
        else salah.push(`${tabel}: ${lokasi}`);
      }
    for (const baris of tanya("SELECT lokasi, lokasiKecil, lokasiPratinjau FROM Gambar", DB))
      for (const lokasi of baris.filter((l) => l !== "NULL")) await access(join(folder, lokasi)).then(() => cocok++, () => salah.push(`Gambar: ${lokasi}`));
    if (salah.length) throw new Error(`${salah.length} file hilang atau berbeda:\n${salah.slice(0, 10).join("\n")}`);
    console.log(`BERHASIL: ${cocok} file lengkap dan cocok. Database dan folder latihan dihapus lagi`);
  } finally {
    tanya(`DROP DATABASE ${DB}`);
    await rm(kerja, { recursive: true, force: true });
  }
});
