import busboy from "busboy";
import type { Request } from "express";
import { UKURAN_FILE_MAKS } from "@pkim/shared";
import { GalatAplikasi } from "../galat.ts";
import { type FileSementara, buangSementara, fileTerlaluBesar, terimaFile } from "../layanan/penyimpanan.ts";

const tanpaFile = () => new GalatAplikasi(422, "TANPA_FILE", "Pilih file yang akan di-upload.", { file: "Pilih file yang akan di-upload" });

/**
 * Membaca satu file beserta isiannya dari permintaan multipart, lalu menjalankan `pakai`.
 * File sementara selalu dibersihkan, berhasil atau tidak.
 */
export async function denganUpload<T>(
  req: Request,
  pakai: (isian: Record<string, string>, file: FileSementara) => Promise<T>,
): Promise<T> {
  if (!/^multipart\/form-data;.*boundary=/i.test(req.headers["content-type"] ?? "")) throw tanpaFile();
  if (Number(req.headers["content-length"] ?? 0) > UKURAN_FILE_MAKS + 100_000) throw fileTerlaluBesar();

  const bb = busboy({
    headers: req.headers,
    defParamCharset: "utf8",
    limits: { files: 1, fields: 10, fieldSize: 2_000, fieldNameSize: 50 },
  });
  const isian: Record<string, string> = {};
  let penerimaan: Promise<FileSementara> | undefined;
  let file: FileSementara;
  try {
    file = await new Promise<FileSementara>((ok, gagal) => {
      bb.on("field", (nama, nilai) => {
        isian[nama] = nilai;
      });
      bb.on("file", (_nama, aliran, info) => {
        penerimaan = terimaFile(aliran, info.filename ?? "");
        penerimaan.catch((e: unknown) => {
          aliran.resume();
          gagal(e);
        });
      });
      bb.on("error", () => gagal(new GalatAplikasi(400, "UPLOAD_TERPUTUS", "Upload terputus. Coba lagi.")));
      bb.on("close", () => (penerimaan ? penerimaan.then(ok, gagal) : gagal(tanpaFile())));
      req.on("close", () => {
        if (!req.complete) bb.destroy(new Error("terputus"));
      });
      req.pipe(bb);
    });
  } catch (e) {
    req.unpipe(bb);
    req.resume(); // sisa kiriman dibuang, supaya browser sempat membaca jawaban galat
    // Bila file selesai diterima tetapi permintaannya gagal, file sementaranya ikut dibuang
    void penerimaan?.then(buangSementara, () => {});
    throw e;
  }
  try {
    return await pakai(isian, file);
  } finally {
    await buangSementara(file);
  }
}
