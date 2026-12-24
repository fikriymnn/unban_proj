/**
 * Mencadangkan database dan folder upload dengan restic (terenkripsi, hanya menyimpan bagian yang berubah),
 * lalu menyalinnya ke luar server bila CADANGAN_LUAR diisi.
 * Pemakaian: npm run cadangkan [-- --rapikan]
 * Tanpa --rapikan, cadangan lama hanya dirapikan pada jalan dini hari (sebelum pukul 06.00 WIB).
 */
import { chmod, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { gudang, HOST, jalankan, koneksi, mariadb, restic, utama, wajib } from "./bersama.mjs";

const SIMPAN = ["--keep-last", "24", "--keep-daily", "14", "--keep-weekly", "8", "--keep-monthly", "12"];

/** Dibaca API untuk dashboard kaprodi. Isinya hanya waktu dan tahap yang gagal, tanpa alamat atau kunci. */
async function perbaruiStatus(ubahan) {
  const file = process.env.CADANGAN_STATUS;
  if (!file) return;
  const lama = await readFile(file, "utf8").then(JSON.parse).catch(() => ({}));
  await writeFile(`${file}.baru`, JSON.stringify({ terakhir: null, luar: null, gagal: null, ...lama, ...ubahan }));
  await chmod(`${file}.baru`, 0o644);
  await rename(`${file}.baru`, file);
}
const kini = () => new Date().toISOString();

utama(async () => {
  let tahap = "persiapan";
  try {
    const berkas = resolve(wajib("STORAGE_DIR"));
    await stat(berkas); // gagal bila folder upload tidak ada, daripada diam-diam tidak ikut dicadangkan
    const dasar = resolve(wajib("CADANGAN_DIR"));
    const { database, argumen, env } = koneksi();
    const lokal = gudang("lokal");
    const rapikan = process.argv.includes("--rapikan") || (new Date().getUTCHours() + 7) % 24 < 6;
    const siap = async (g, tambahan = []) => {
      // Kode 10: tempatnya belum pernah dipakai. Galat lain tidak boleh dianggap kosong
      if ((await restic(g.env, ["cat", "config"], { boleh: [10] })).kode === 10) await restic(g.env, ["init", ...tambahan]);
      // Hanya membuang kunci basi dari proses yang terputus. Kunci yang masih dipakai tidak disentuh
      else await restic(g.env, ["unlock"]);
    };
    const bersihkan = async (g) => {
      await restic(g.env, ["forget", "--host", HOST, "--group-by", "host", ...SIMPAN, "--prune", "--quiet"]);
      await restic(g.env, ["check", "--quiet"]);
    };

    tahap = "database";
    await mkdir(dasar, { recursive: true });
    // Jalurnya tetap, supaya restic bisa membandingkannya dengan cadangan sebelumnya
    const kerja = join(dasar, "kerja");
    await rm(kerja, { recursive: true, force: true });
    await mkdir(kerja);
    try {
      // Database lebih dulu: file upload tidak pernah ditimpa, jadi semua yang disebut database pasti ada di foldernya
      await jalankan(mariadb("mariadb-dump"), [...argumen, "--single-transaction", "--routines", "--hex-blob", "--skip-dump-date", `--result-file=${join(kerja, "database.sql")}`, database], { env }).selesai;
      tahap = "file";
      await siap(lokal);
      // Upload yang sedang berjalan tidak ikut; filenya bisa berubah selagi dibaca
      await restic(lokal.env, ["backup", "--host", HOST, "--quiet", "--exclude", join(berkas, ".sementara"), join(kerja, "database.sql"), berkas]);
    } finally {
      await rm(kerja, { recursive: true, force: true });
    }
    await perbaruiStatus({ terakhir: kini() });
    console.log(`Cadangan ${database} dan ${basename(berkas)} tersimpan di ${lokal.repo}`);

    if (process.env.CADANGAN_LUAR) {
      tahap = "salinan luar";
      const luar = gudang("luar");
      await siap(luar, ["--from-repo", lokal.repo, "--copy-chunker-params"]);
      await restic(luar.env, ["copy", "--from-repo", lokal.repo, "--host", HOST, "--quiet"]);
      await perbaruiStatus({ luar: kini() });
      console.log("Tersalin ke luar server");
      if (rapikan) {
        tahap = "pemeriksaan salinan luar";
        await bersihkan(luar);
      }
    }
    if (rapikan) {
      tahap = "pemeriksaan";
      await bersihkan(lokal);
      console.log("Cadangan lama dirapikan, isinya diperiksa");
    }
    await perbaruiStatus({ gagal: null });
  } catch (e) {
    await perbaruiStatus({ gagal: { waktu: kini(), tahap } });
    throw e;
  }
});
