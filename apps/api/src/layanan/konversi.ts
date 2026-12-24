import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GalatAplikasi } from "../galat.ts";
import { konfigurasi } from "../konfigurasi.ts";

const BATAS_WAKTU = 60_000;
const ANTREAN_MAKS = 10;
export const bisaKePdf = () => !!konfigurasi.SOFFICE_BIN;

function jalankan(folder: string, profil: string) {
  return new Promise<void>((ok, gagal) => {
    const proses = spawn(
      konfigurasi.SOFFICE_BIN,
      [
        `-env:UserInstallation=${pathToFileURL(profil).href}`, "--headless", "--norestore", "--nolockcheck", "--nodefault", "--nofirststartwizard",
        "--convert-to", "pdf:writer_pdf_Export", "--outdir", folder, join(folder, "surat.docx"),
      ],
      // Kelompok proses sendiri, supaya anak prosesnya ikut berhenti. Rahasia server tidak diteruskan lewat env
      { cwd: folder, stdio: "ignore", detached: true, env: { PATH: "/usr/bin:/bin", HOME: profil, LANG: "C.UTF-8" } },
    );
    const waktu = setTimeout(() => {
      try {
        process.kill(-proses.pid!, "SIGKILL");
      } catch {} // sudah berhenti sendiri
      gagal(new Error("LibreOffice melewati batas waktu"));
    }, BATAS_WAKTU);
    proses.on("error", (e) => { clearTimeout(waktu); gagal(e); });
    proses.on("exit", (kode) => { clearTimeout(waktu); kode === 0 ? ok() : gagal(new Error(`LibreOffice berhenti dengan kode ${kode}`)); });
  });
}

let profil: Promise<string> | undefined;
async function ubah(docx: Buffer) {
  const folder = await mkdtemp(join(tmpdir(), "pkim-surat-"));
  try {
    await writeFile(join(folder, "surat.docx"), docx, { mode: 0o600 });
    // Profil dipakai ulang, karena membuat profil baru memakan waktu beberapa detik
    profil ??= mkdtemp(join(tmpdir(), "pkim-soffice-"));
    const p = await profil;
    await mkdir(p, { recursive: true, mode: 0o700 }); // bisa saja dibersihkan sistem
    try {
      await jalankan(folder, p);
      return await readFile(join(folder, "surat.pdf"));
    } catch (e) {
      // Profil yang rusak tidak boleh menggagalkan surat berikutnya
      profil = undefined;
      await rm(p, { recursive: true, force: true });
      throw e;
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

let antrean: Promise<unknown> = Promise.resolve();
let menunggu = 0;
/** Satu konversi dalam satu waktu, supaya RAM server tidak melonjak. */
export async function kePdf(docx: Buffer): Promise<Buffer> {
  if (menunggu >= ANTREAN_MAKS) throw new GalatAplikasi(503, "ANTREAN_PENUH", "Masih banyak surat yang sedang dibuat. Coba lagi sebentar.");
  menunggu++;
  const giliran = antrean.then(() => ubah(docx));
  antrean = giliran.catch(() => {});
  try {
    return await giliran;
  } finally {
    menunggu--;
  }
}
