import type { AgendaPublik, BeritaRinci, BeritaRingkas, BeritaSampah } from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api.ts";
import { WEBSITE } from "./website.ts";

// Kunci diawali "website", supaya segarkanWebsite() ikut memuat ulang yang dilihat pengunjung
const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["website", "tulis", ...kunci], queryFn: () => api<T>(jalur) });

export const opsiBeritaSaya = opsi<BeritaRingkas[]>(["saya"], "/berita?milikSaya=ya");
export const opsiSemuaBerita = { ...opsi<BeritaRingkas[]>(["semua"], "/berita"), refetchInterval: 60_000 };
export const opsiBerita = (id: string) => opsi<BeritaRinci>(["rinci", id], `/berita/${encodeURIComponent(id)}`);
export const opsiSampahBerita = opsi<BeritaSampah[]>(["sampah"], "/admin/sampah-berita");
export const opsiAgendaAdmin = opsi<AgendaPublik>(["agenda"], "/admin/agenda");
/** Yang diajukan dosen dan belum diputuskan, dari yang paling lama menunggu. */
export const menungguDiperiksa = (daftar: BeritaRingkas[]) =>
  daftar.filter((b) => b.status === "DIAJUKAN").sort((a, b) => (a.diajukanPada ?? "").localeCompare(b.diajukanPada ?? ""));

/** Letak daftar berita di ruang yang sedang dibuka. */
export const jalurBerita = (ruang: string) => (ruang === "/portal/admin" ? `${WEBSITE}/berita` : `${ruang}/berita`);
