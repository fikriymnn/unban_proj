import type { ElemenRinci, IsiEkspor, PetaBukti } from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api.ts";
import { AKREDITASI } from "./evaluasi.ts";

/** Kuncinya di bawah "arsip", jadi peta ikut segar setiap kali dokumen berubah. */
const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["arsip", "bukti", ...kunci], queryFn: () => api<T>(jalur) });

export const BUKTI = `${AKREDITASI}/bukti`;
export const opsiBukti = opsi<PetaBukti>(["peta"], "/admin/bukti");
export const opsiElemen = (nomor: string) => opsi<ElemenRinci>(["elemen", nomor], `/admin/bukti/${encodeURIComponent(nomor)}`);
export const opsiEkspor = (ts: string | null) => opsi<IsiEkspor>(["ekspor", ts ?? ""], `/admin/ekspor${ts ? `?ts=${encodeURIComponent(ts)}` : ""}`);
export const BUKU_3 = "https://lamdik.or.id/wp-content/uploads/2026/02/Buku-3-PT-S1-3.0.pdf";
