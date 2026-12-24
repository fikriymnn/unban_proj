import type {
  DokumenPerJenis, DokumenRingkas, DokumenRinci, HalamanDokumen, JenisDokumenRinci, JenisKegiatan, KegiatanRingkas, KegiatanRinci,
  KelasRingkas, KelasRinci, Kriteria, MataKuliahRinci, PilihanAnggota, PilihanSaringan, SemesterRingkas, TahunAkademikRinci,
} from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { useLocation } from "react-router";
import { api } from "./api.ts";
import { klienData } from "./data.ts";

/** Semua data arsip memakai awalan kunci yang sama, jadi satu perubahan menyegarkan semua daftar. */
const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["arsip", ...kunci], queryFn: () => api<T>(jalur) });
export const segarkanArsip = () => klienData.invalidateQueries({ queryKey: ["arsip"] });

export const opsiAntrean = {
  ...opsi<DokumenRingkas[]>(["antrean"], "/admin/perlu-diperiksa"),
  refetchInterval: 60_000,
  halaman: "/portal/admin/periksa",
};
export const opsiDokumen = (id: string) => opsi<DokumenRinci>(["dokumen", id], `/dokumen/${id}`);
export const opsiCari = (saringan: URLSearchParams) => opsi<HalamanDokumen>(["cari", saringan.toString()], `/dokumen?${saringan}`);
export const opsiPilihan = opsi<PilihanSaringan>(["pilihan"], "/dokumen/pilihan");
export const opsiKelas = (id: string) => opsi<KelasRinci>(["kelas", id], `/kelas/${id}`);
export const opsiDaftarKelas = (saringan: { milikSaya?: "ya"; semesterId?: string }) => {
  const q = new URLSearchParams(saringan).toString();
  return opsi<KelasRingkas[]>(["daftar-kelas", q], `/kelas?${q}`);
};
export const opsiDaftarKegiatan = (jenis: JenisKegiatan, milikSaya: boolean) =>
  opsi<KegiatanRingkas[]>(["daftar-kegiatan", jenis, String(milikSaya)], `/kegiatan?jenis=${jenis}${milikSaya ? "&milikSaya=ya" : ""}`);
export const opsiKegiatan = (id: string) => opsi<KegiatanRinci>(["kegiatan", id], `/kegiatan/${id}`);
export const opsiAnggota = queryOptions({ queryKey: ["pengguna", "anggota"], queryFn: () => api<PilihanAnggota>("/kegiatan/pilihan-anggota") });
export const opsiDokumenSaya = opsi<DokumenPerJenis[]>(["dokumen-saya"], "/dokumen-saya");
export const opsiDokumenProdi = opsi<DokumenPerJenis[]>(["dokumen-prodi"], "/admin/dokumen-prodi");
export const opsiSemester = opsi<SemesterRingkas[]>(["semester"], "/semester");
export const opsiKriteria = queryOptions({ queryKey: ["kriteria"], queryFn: () => api<Kriteria[]>("/admin/kriteria"), staleTime: Infinity });
export const opsiMataKuliah = opsi<MataKuliahRinci[]>(["mata-kuliah"], "/admin/mata-kuliah");
export const opsiJenis = opsi<JenisDokumenRinci[]>(["jenis"], "/admin/jenis-dokumen");
export const opsiTahun = queryOptions({ queryKey: ["tahun-akademik"], queryFn: () => api<TahunAkademikRinci[]>("/admin/tahun-akademik") });

/** "/portal/admin", "/portal/dosen", atau "/portal/mahasiswa", menurut halaman yang sedang dibuka. */
export const useRuang = () => useLocation().pathname.split("/").slice(0, 3).join("/");
/** Halaman daftar penelitian atau PkM di ruang yang sedang dibuka. */
export const jalurKegiatan = (ruang: string, jenis: JenisKegiatan) =>
  `${ruang}${ruang === "/portal/admin" ? "/kegiatan" : ""}/${jenis.toLowerCase()}`;
