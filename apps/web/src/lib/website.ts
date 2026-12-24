import type {
  AgendaPublik, BeritaPublik, DokumenPublik, DosenPublik, DosenPublikRingkas, HalamanBerita, HalamanPublik, HalamanWebsiteRinci, KepuasanPublik, KurikulumPublik, ProfilPublikSaya, WebsiteAdmin, WebsitePublik,
} from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api.ts";
import { klienData } from "./data.ts";

// Halaman publik memakai file ini juga, jadi dari @pkim/shared hanya boleh mengambil tipe
const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["website", ...kunci], queryFn: () => api<T>(jalur) });

export const opsiWebsite = opsi<WebsitePublik>(["kerangka"], "/publik/website");
export const opsiHalaman = (alamat: string) => opsi<HalamanPublik>(["halaman", alamat], `/publik/halaman/${encodeURIComponent(alamat)}`);
export const opsiDaftarDosen = opsi<DosenPublikRingkas[]>(["dosen"], "/publik/dosen");
export const opsiDosen = (alamat: string) => opsi<DosenPublik>(["dosen", alamat], `/publik/dosen/${encodeURIComponent(alamat)}`);
export const opsiKurikulum = opsi<KurikulumPublik>(["kurikulum"], "/publik/kurikulum");
export const opsiDokumenPublik = opsi<DokumenPublik[]>(["dokumen"], "/publik/dokumen");
export const opsiDaftarBerita = (halaman = 1) => opsi<HalamanBerita>(["berita", String(halaman)], `/publik/berita?halaman=${halaman}`);
export const opsiBeritaPublik = (alamat: string) => opsi<BeritaPublik>(["berita", "rinci", alamat], `/publik/berita/${encodeURIComponent(alamat)}`);
export const opsiAgenda = opsi<AgendaPublik>(["agenda"], "/publik/agenda");
export const opsiKepuasan = opsi<KepuasanPublik[]>(["kepuasan"], "/publik/kepuasan");
export const fileDokumen = (id: string) => `/api/v1/publik/dokumen/${id}/file`;

export type AlamatGambar = (id: string, kecil?: boolean) => string;
export const gambarPublik: AlamatGambar = (id, kecil) => `/api/v1/publik/gambar/${id}${kecil ? "?ukuran=kecil" : ""}`;
export const gambarPortal: AlamatGambar = (id, kecil) => `/api/v1/gambar/${id}${kecil ? "?ukuran=kecil" : ""}`;

export const WEBSITE = "/portal/admin/website";
export const opsiWebsiteAdmin = opsi<WebsiteAdmin>(["admin"], "/admin/website");
export const opsiSuntingHalaman = (alamat: string) => opsi<HalamanWebsiteRinci>(["sunting", alamat], `/admin/website/halaman/${encodeURIComponent(alamat)}`);
export const opsiProfilPublik = opsi<ProfilPublikSaya>(["profil-saya"], "/saya/profil-publik");
/** Yang diatur di portal langsung terlihat di halaman publik, jadi semuanya dimuat ulang. */
export const segarkanWebsite = () => klienData.invalidateQueries({ queryKey: ["website"] });
