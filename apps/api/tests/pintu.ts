import type { DokumenRinci } from "@pkim/shared";
import { expect } from "vitest";
import { contohPdf } from "../prisma/contoh-pdf.ts";
import type { akun } from "./bantuan.ts";

export type Orang = Awaited<ReturnType<typeof akun>>;
let hitung = 0;
/** Tiap panggilan menghasilkan isi berbeda, supaya tidak dianggap file yang sama. */
export const pdf = (teks = `Isi ${++hitung}`) => contohPdf(teks);

/** Status membuka dokumen lewat semua pintu: halaman, file, dan pencarian. Database hanya boleh berisi dokumen itu. */
export async function pintu(o: Orang, d: DokumenRinci) {
  const [rinci, file, cari, pilihan] = [
    await o.k.get(`/api/v1/dokumen/${d.id}`),
    await o.k.get(`/api/v1/versi/${d.versi.id}/file`),
    await o.k.get("/api/v1/dokumen").query({ cari: d.judul }),
    await o.k.get("/api/v1/dokumen/pilihan"),
  ];
  const terlihat = [rinci.status === 200, file.status === 200, cari.body.jumlah > 0, pilihan.body.jenis.length > 0];
  expect(new Set(terlihat).size, `pintu tidak seragam: ${terlihat}`).toBe(1);
  if (!terlihat[0]) expect([rinci.status, file.status]).toEqual([404, 404]);
  return terlihat[0];
}
