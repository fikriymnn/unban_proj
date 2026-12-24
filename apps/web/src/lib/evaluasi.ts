import type { DataPertanyaan, EvaluasiSaya, HasilProdi, KuesionerAdmin, KuesionerSaya, PeriodeRinci, PesertaRinci } from "@pkim/shared";
import { queryOptions } from "@tanstack/react-query";
import { api } from "./api.ts";
import { klienData } from "./data.ts";

const opsi = <T>(kunci: string[], jalur: string) => queryOptions({ queryKey: ["evaluasi", ...kunci], queryFn: () => api<T>(jalur) });
/** Hasil yang terbit juga menjadi bukti akreditasi, jadi petanya ikut disegarkan. */
export const segarkanEvaluasi = () =>
  Promise.all([klienData.invalidateQueries({ queryKey: ["evaluasi"] }), klienData.invalidateQueries({ queryKey: ["arsip", "bukti"] })]);

export const opsiKuesionerSaya = opsi<KuesionerSaya[]>(["kuesioner-saya"], "/kuesioner");
export const opsiHasilProdi = opsi<HasilProdi[]>(["hasil-prodi"], "/evaluasi");
export const opsiEvaluasiSaya = opsi<EvaluasiSaya[]>(["evaluasi-saya"], "/evaluasi/saya");
export const opsiKuesioner = opsi<KuesionerAdmin>(["admin"], "/admin/kuesioner");
export const opsiPeriode = (id: string) => opsi<PeriodeRinci>(["periode", id], `/admin/kuesioner/${encodeURIComponent(id)}`);
export const opsiPertanyaan = opsi<DataPertanyaan[]>(["pertanyaan"], "/admin/pertanyaan-kuesioner");
export const opsiPeserta = (kelasId: string) => opsi<PesertaRinci[]>(["peserta", kelasId], `/admin/kelas/${kelasId}/peserta`);

export const AKREDITASI = "/portal/admin/akreditasi";
