import type { DataDosen } from "@pkim/shared";
import { Isian } from "./dasar.tsx";

export function IsianDosen({ data }: { data: DataDosen | null }) {
  const isi = (k: keyof DataDosen) => ({ name: `dosen.${k}`, defaultValue: data?.[k] ?? "" });
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Isian label="Gelar depan" {...isi("gelarDepan")} petunjuk="Contoh: Dr." />
      <Isian label="Gelar belakang" {...isi("gelarBelakang")} petunjuk="Contoh: M.Pd." />
      <Isian label="NIP" {...isi("nip")} inputMode="numeric" petunjuk="18 angka, kosongkan bila belum ada" />
      <Isian label="NIDN" {...isi("nidn")} inputMode="numeric" petunjuk="10 angka, kosongkan bila belum ada" />
      <Isian label="NUPTK" {...isi("nuptk")} inputMode="numeric" petunjuk="16 angka, kosongkan bila belum ada" />
      <Isian label="Telepon" {...isi("telepon")} type="tel" autoComplete="tel" />
    </div>
  );
}

/** Mengambil semua isian berawalan "dosen." atau "mahasiswa." menjadi satu objek. */
export const ambilBagian = (f: FormData, bagian: string) =>
  Object.fromEntries([...f].filter(([k]) => k.startsWith(`${bagian}.`)).map(([k, v]) => [k.slice(bagian.length + 1), v]));
