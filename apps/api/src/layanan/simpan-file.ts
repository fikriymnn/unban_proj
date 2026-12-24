import { db, type Transaksi } from "../db.ts";
import { type FileSementara, hapusTetap, simpanTetap } from "./penyimpanan.ts";

/** File dipindah ke tempat tetap dulu. Bila databasenya gagal, file itu dibuang lagi. */
export async function simpanDenganFile<T>(
  file: FileSementara, kerja: (tx: Transaksi, lokasi: string) => Promise<T>, folder?: Parameters<typeof simpanTetap>[1],
) {
  const lokasi = await simpanTetap(file, folder);
  try {
    return await db.$transaction((tx) => kerja(tx, lokasi));
  } catch (e) {
    await hapusTetap(lokasi);
    throw e;
  }
}
