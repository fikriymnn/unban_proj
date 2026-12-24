import type { BukuNomor, FormulirSurat, HalamanSuratMasuk, JenisSuratRinci, PengaturanNomor, PerbaikanSurat, PilihanJenisSurat, SuratMasukRinci, SuratRinci, SuratRingkas } from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api.ts";
import { segarkanArsip } from "./arsip.ts";
import { klienData } from "./data.ts";

const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["surat", ...kunci], queryFn: () => api<T>(jalur) });
/** Arsip ikut disegarkan, karena surat yang terbit atau batal mengubah salinannya di sana. */
export const segarkanSurat = () => Promise.all([klienData.invalidateQueries({ queryKey: ["surat"] }), segarkanArsip()]);

export const opsiSuratSaya = opsi<SuratRingkas[]>(["saya"], "/surat");
export const opsiPilihanSurat = opsi<PilihanJenisSurat[]>(["pilihan"], "/surat/jenis");
export const opsiFormulirSurat = (jenisId: string) => opsi<FormulirSurat>(["formulir", jenisId], `/surat/jenis/${jenisId}`);
export const opsiPerbaikan = (id: string) => opsi<PerbaikanSurat>(["perbaikan", id], `/surat/${id}/perbaikan`);
export const opsiSurat = (id: string) => opsi<SuratRinci>(["rinci", id], `/surat/${id}`);

export const opsiSuratProdi = opsi<SuratRingkas[]>(["prodi"], "/admin/surat");
export const opsiSuratMenunggu = { ...opsi<SuratRingkas[]>(["menunggu"], "/admin/surat?status=DIAJUKAN"), refetchInterval: 60_000 };
export const opsiJenisSurat = opsi<JenisSuratRinci[]>(["jenis"], "/admin/jenis-surat");
export const opsiSatuJenisSurat = (id: string) => opsi<JenisSuratRinci>(["jenis", id], `/admin/jenis-surat/${id}`);
export const opsiNomorSurat = opsi<PengaturanNomor>(["nomor"], "/admin/nomor-surat");
export const PENGATURAN_NOMOR = "/portal/admin/pengaturan/nomor-surat";

export const opsiBukuNomor = (saringan: URLSearchParams) => opsi<BukuNomor>(["buku", saringan.toString()], `/admin/buku-nomor?${saringan}`);
export const opsiSuratMasuk = (saringan: URLSearchParams) => opsi<HalamanSuratMasuk>(["masuk", saringan.toString()], `/admin/surat-masuk?${saringan}`);
export const opsiMasuk = (id: string) => opsi<SuratMasukRinci>(["masuk-rinci", id], `/admin/surat-masuk/${id}`);
export const SURAT_MASUK = "/portal/admin/surat/masuk";
export const TAB_SURAT: [string, string][] = [["/portal/admin/surat", "Semua surat"], ["/portal/admin/surat/buku-nomor", "Buku nomor"], [SURAT_MASUK, "Surat masuk"]];
