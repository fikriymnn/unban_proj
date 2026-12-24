import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";

/** Saringan disimpan di alamat halaman, jadi tetap ada setelah membuka satu baris lalu kembali. */
export function useSaringan() {
  const [s, setS] = useSearchParams();
  const ubahSekaligus = (isi: Record<string, string>) =>
    setS((lama) => {
      const baru = new URLSearchParams(lama);
      if (!("halaman" in isi)) baru.delete("halaman");
      for (const [nama, nilai] of Object.entries(isi)) {
        if (nilai) baru.set(nama, nilai);
        else baru.delete(nama);
      }
      return baru;
    }, { replace: !("halaman" in isi) });
  return {
    s, ubahSekaligus,
    ubah: (nama: string, nilai: string) => ubahSekaligus({ [nama]: nilai }),
    hapus: () => setS({}, { replace: true }),
    disaring: [...s.keys()].some((k) => k !== "halaman"),
  };
}
type Saringan = ReturnType<typeof useSaringan>;

export function KotakCari({ label, saringan: { s, ubah } }: { label: string; saringan: Saringan }) {
  const dariAlamat = s.get("cari") ?? "";
  const [kata, setKata] = useState(dariAlamat);
  const terkirim = useRef(dariAlamat);
  useEffect(() => {
    // Alamat berubah bukan karena ketikan, misalnya menu diklik lagi: kotak pencarian mengikuti
    if (dariAlamat === terkirim.current) return;
    terkirim.current = dariAlamat;
    setKata(dariAlamat);
  }, [dariAlamat]);
  useEffect(() => {
    if (kata.trim() === dariAlamat) return;
    const t = setTimeout(() => {
      terkirim.current = kata.trim();
      ubah("cari", terkirim.current);
    }, 300);
    return () => clearTimeout(t);
  }, [kata]);
  return <input type="search" aria-label={label} placeholder={label} className="isian sm:w-80" value={kata} maxLength={100} onChange={(e) => setKata(e.target.value)} />;
}

export function PilihSaringan({ nama, label, isi, saringan: { s, ubah } }: { nama: string; label: string; isi: [nilai: string, teks: string][]; saringan: Saringan }) {
  return (
    <select aria-label={label} className="isian sm:w-auto sm:max-w-60" value={s.get(nama) ?? ""} onChange={(e) => ubah(nama, e.target.value)}>
      <option value="">{label}</option>
      {isi.map(([nilai, teks]) => <option key={nilai} value={nilai}>{teks}</option>)}
    </select>
  );
}

export function PindahHalaman({ d, saringan: { ubah } }: { d: { jumlah: number; halaman: number; perHalaman: number }; saringan: Saringan }) {
  const akhir = Math.ceil(d.jumlah / d.perHalaman);
  if (akhir <= 1) return null;
  return (
    <nav aria-label="Halaman" className="mt-5 flex items-center gap-4">
      <button className="tombol tombol-biasa disabled:cursor-default" disabled={d.halaman <= 1} onClick={() => ubah("halaman", String(d.halaman - 1))}>Sebelumnya</button>
      <span>{d.halaman} dari {akhir}</span>
      <button className="tombol tombol-biasa disabled:cursor-default" disabled={d.halaman >= akhir} onClick={() => ubah("halaman", String(d.halaman + 1))}>Berikutnya</button>
    </nav>
  );
}
