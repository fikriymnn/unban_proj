import type { DokumenSampah } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, Formulir, GagalMemuat, Halaman, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { segarkanArsip } from "../../../lib/arsip.ts";
import { opsiSampahBerita } from "../../../lib/berita.ts";
import { waktu } from "../../../lib/format.ts";
import { PENGATURAN } from "../../../lib/menu.ts";
import { segarkanWebsite } from "../../../lib/website.ts";

interface Barang { jalur: string; nama: "Dokumen" | "Berita"; judul: string; ket: string; dihapusOleh: string | null; dihapusPada: string; akibat: string }

export function TempatSampah() {
  const kabar = useKabar();
  const dokumen = useQuery({ queryKey: ["arsip", "sampah"], queryFn: () => api<DokumenSampah[]>("/admin/sampah") });
  const berita = useQuery(opsiSampahBerita);
  const [hapus, setHapus] = useState<Barang | null>(null);
  const kerjakan = async (jalur: string, metode: string, pesan: string) => {
    await api(jalur, metode);
    await Promise.all([segarkanArsip(), segarkanWebsite()]);
    setHapus(null);
    kabar(pesan);
  };
  const galat = dokumen.error ?? berita.error;
  const isi: Barang[] | undefined = dokumen.data && berita.data && [
    ...dokumen.data.map((d) => ({ ...d, jalur: `/admin/sampah/${d.id}`, nama: "Dokumen" as const, ket: `${d.jenis}, milik ${d.pemilik}, ${d.jumlahVersi} versi`, akibat: `dan ${d.jumlahVersi} versinya dihapus dari server` })),
    ...berita.data.map((b) => ({ ...b, jalur: `/admin/sampah-berita/${b.id}`, nama: "Berita" as const, ket: `Berita, ditulis ${b.penulis}`, akibat: "dan foto yang hanya dipakai di sana dihapus dari server" })),
  ].sort((a, b) => b.dihapusPada.localeCompare(a.dihapusPada));
  return (
    <Halaman judul="Tempat sampah" kembali={PENGATURAN} ket="Dokumen dan berita tetap di sini sampai dipulihkan atau dihapus permanen">
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void dokumen.refetch(); void berita.refetch(); }} /> : !isi ? <Memuat /> : isi.length === 0 ? (
        <p className="text-redup">Tempat sampah kosong.</p>
      ) : (
        <ul className="border-t border-garis">
          {isi.map((d) => (
            <li key={d.jalur} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-garis py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="font-semibold break-words">{d.judul}</p>
                <p className="text-redup">{d.ket}</p>
                <p className="text-redup">Dihapus {d.dihapusOleh}, {waktu(d.dihapusPada)}</p>
              </div>
              <div className="flex gap-2">
                <button className="tombol tombol-biasa" aria-label={`Pulihkan ${d.judul}`}
                  onClick={() => void kerjakan(`${d.jalur}/pulihkan`, "POST", d.nama === "Berita" ? "Berita dipulihkan sebagai draf" : "Dokumen dipulihkan").catch((e: Error) => kabar(e.message))}>Pulihkan</button>
                <button className="tombol tombol-bahaya" aria-label={`Hapus permanen ${d.judul}`} onClick={() => setHapus(d)}>Hapus permanen</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {hapus && (
        <Dialog judul="Hapus permanen?" tutup={() => setHapus(null)}>
          <Formulir tombol="Hapus permanen" batal={<button type="button" className="tombol tombol-biasa" onClick={() => setHapus(null)}>Batal</button>}
            kirim={() => kerjakan(hapus.jalur, "DELETE", `${hapus.nama} dihapus permanen`)}>
            <p>“{hapus.judul}” {hapus.akibat}. Tindakan ini tidak bisa dibatalkan.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}
