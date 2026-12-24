import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { copyFile, mkdir, open, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { akhiranFile, LABEL_TIPE_FILE, TIPE_FILE, UKURAN_FILE_MAKS, UKURAN_FILE_MAKS_MB } from "@pkim/shared";
import { fromFd } from "yauzl";
import { GalatAplikasi } from "../galat.ts";
import { konfigurasi } from "../konfigurasi.ts";

const AKAR = konfigurasi.STORAGE_DIR;
const SEMENTARA = join(AKAR, ".sementara");

export interface FileSementara {
  jalur: string;
  namaAsli: string;
  mime: string;
  ukuran: number;
  sha256: string;
}

const galatFile = (status: number, kode: string, pesan: string) => new GalatAplikasi(status, kode, `${pesan}.`, { file: pesan });
export const fileTerlaluBesar = () => galatFile(413, "FILE_TERLALU_BESAR", `Ukuran file paling besar ${UKURAN_FILE_MAKS_MB} MB`);

export async function siapkanPenyimpanan() {
  await mkdir(SEMENTARA, { recursive: true, mode: 0o700 });
  // Sisa upload yang terputus karena server mati
  const batas = Date.now() - 24 * 60 * 60 * 1000;
  for (const nama of await readdir(SEMENTARA)) {
    const jalur = join(SEMENTARA, nama);
    if ((await stat(jalur)).mtimeMs < batas) await rm(jalur, { force: true });
  }
}

/** Nama dari pengguna hanya untuk ditampilkan. Karakter kontrol dan pembalik arah teks dibuang supaya tidak menipu. */
function rapikanNama(nama: string) {
  // Browser mengirim tanda kutip di nama file sebagai %22
  const bersih = basename(nama.replaceAll("%22", '"').replaceAll("\\", "/"))
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .trim();
  const akhiran = akhiranFile(bersih);
  const badan = akhiran ? bersih.slice(0, -akhiran.length - 1) : bersih;
  return `${badan.slice(0, 150) || "file"}${akhiran && `.${akhiran}`}`;
}

/** Nama entri di dalam file ZIP. Isinya tidak pernah diekstrak. */
function isiZip(fd: number) {
  return new Promise<string[]>((ok, gagal) => {
    fromFd(fd, { lazyEntries: true, autoClose: false }, (galat, zip) => {
      if (galat) return gagal(galat);
      const nama: string[] = [];
      zip.on("entry", (e: { fileName: string }) => {
        nama.push(e.fileName);
        if (nama.length > 20_000) return gagal(new Error("terlalu banyak entri"));
        zip.readEntry();
      });
      zip.on("error", gagal);
      zip.on("end", () => ok(nama));
      zip.readEntry();
    });
  });
}

const FOLDER_OFFICE: Record<string, string> = { docx: "word/", xlsx: "xl/", pptx: "ppt/" };

/** Memastikan isi file sesuai akhirannya, sehingga program yang diganti namanya tetap tertolak. */
async function periksaIsi(jalur: string, akhiran: string) {
  const f = await open(jalur);
  try {
    const awal = Buffer.alloc(8);
    await f.read(awal, 0, 8, 0);
    const diawali = (...byte: number[]) => awal.subarray(0, byte.length).equals(Buffer.from(byte));
    if (akhiran === "pdf") return awal.toString("latin1").startsWith("%PDF-");
    if (akhiran === "png") return diawali(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    if (akhiran === "jpg" || akhiran === "jpeg") return diawali(0xff, 0xd8, 0xff);
    if (!diawali(0x50, 0x4b, 0x03, 0x04)) return false;
    const isi = await isiZip(f.fd).catch(() => [] as string[]);
    return (
      isi.includes("[Content_Types].xml") &&
      isi.some((n) => n.startsWith(FOLDER_OFFICE[akhiran]!)) &&
      !isi.some((n) => /vbaProject\.bin$/i.test(n)) // makro
    );
  } finally {
    await f.close();
  }
}

/** Mengalirkan upload langsung ke disk, jadi pemakaian memori tidak bergantung pada ukuran file. */
export async function terimaFile(aliran: Readable, namaMentah: string): Promise<FileSementara> {
  const namaAsli = rapikanNama(namaMentah);
  const akhiran = akhiranFile(namaAsli);
  const mime = TIPE_FILE[akhiran];
  if (!mime) throw galatFile(415, "TIPE_DITOLAK", `File harus berupa ${LABEL_TIPE_FILE}`);

  const jalur = join(SEMENTARA, randomUUID());
  const hash = createHash("sha256");
  let ukuran = 0;
  try {
    await pipeline(
      aliran,
      async function* (sumber: AsyncIterable<Buffer>) {
        for await (const potongan of sumber) {
          ukuran += potongan.length;
          if (ukuran > UKURAN_FILE_MAKS) throw fileTerlaluBesar();
          hash.update(potongan);
          yield potongan;
        }
      },
      createWriteStream(jalur, { flags: "wx", mode: 0o600, flush: true }),
    );
    if (ukuran === 0) throw galatFile(422, "FILE_KOSONG", "File ini kosong");
    if (!(await periksaIsi(jalur, akhiran)))
      throw galatFile(415, "ISI_TIDAK_SESUAI", `Isi file tidak sesuai dengan akhiran .${akhiran}, rusak, atau memuat makro`);
  } catch (e) {
    await rm(jalur, { force: true });
    throw e;
  }
  return { jalur, namaAsli, mime, ukuran, sha256: hash.digest("hex") };
}

export const buangSementara = (f: FileSementara) => rm(f.jalur, { force: true });

/** File yang dibuat sistem, misalnya surat hasil template. Setelah ini diperlakukan sama seperti hasil upload. */
export async function dariBuffer(isi: Buffer, namaAsli: string): Promise<FileSementara> {
  const jalur = join(SEMENTARA, randomUUID());
  await writeFile(jalur, isi, { flag: "wx", mode: 0o600, flush: true });
  return { jalur, namaAsli: rapikanNama(namaAsli), mime: TIPE_FILE[akhiranFile(namaAsli)]!, ukuran: isi.length, sha256: createHash("sha256").update(isi).digest("hex") };
}

type Folder = "dokumen" | "surat" | "surat-masuk" | "template" | "gambar";
async function tempatBaru(folder: Folder = "dokumen") {
  const nama = randomUUID();
  const lokasi = join(folder, nama.slice(0, 2), nama);
  await mkdir(dirname(join(AKAR, lokasi)), { recursive: true, mode: 0o700 });
  return lokasi;
}
/** Memindahkan file ke tempat tetapnya dengan nama acak. Hasilnya relatif terhadap STORAGE_DIR. */
export async function simpanTetap(f: FileSementara, folder?: Folder) {
  const lokasi = await tempatBaru(folder);
  await rename(f.jalur, join(AKAR, lokasi));
  return lokasi;
}
export async function simpanBuffer(isi: Buffer, folder: Folder) {
  const lokasi = await tempatBaru(folder);
  await writeFile(join(AKAR, lokasi), isi, { flag: "wx", mode: 0o600, flush: true });
  return lokasi;
}
/** Salinan terpisah, jadi menghapus yang satu tidak merusak yang lain. */
export async function salinTetap(asal: string, folder?: Folder) {
  const lokasi = await tempatBaru(folder);
  await copyFile(join(AKAR, asal), join(AKAR, lokasi));
  return lokasi;
}

export const bacaTetap = (lokasi: string) => readFile(join(AKAR, lokasi));
export const hapusTetap = (lokasi: string) => rm(join(AKAR, lokasi), { force: true });
/** Untuk file yang dialirkan sendiri, misalnya ke dalam ZIP. Aksesnya sudah harus diperiksa pemanggil. */
export const jalurTetap = (lokasi: string) => join(AKAR, lokasi);
