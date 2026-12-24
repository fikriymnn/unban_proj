import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat, Tab } from "../../../komponen/dasar.tsx";
import { BarisSurat } from "../../../komponen/surat.tsx";
import { opsiSuratProdi, TAB_SURAT } from "../../../lib/surat.ts";

const ASAL = { ke: "/portal/admin/surat", label: "Persuratan" };
export function Persuratan() {
  const q = useQuery(opsiSuratProdi);
  const [cari, setCari] = useState("");
  const kata = cari.trim().toLowerCase();
  const cocok = q.data?.filter((s) => `${s.jenis} ${s.nomor ?? ""} ${s.pemohon}`.toLowerCase().includes(kata)) ?? [];
  const kelompok = [
    { judul: "Menunggu diperiksa", isi: cocok.filter((s) => s.status === "DIAJUKAN") },
    { judul: "Menunggu tanda tangan", isi: cocok.filter((s) => s.status === "DISETUJUI") },
    { judul: "Lainnya", isi: cocok.filter((s) => s.status !== "DIAJUKAN" && s.status !== "DISETUJUI") },
  ].filter((k) => k.isi.length > 0);
  return (
    <Halaman judul="Persuratan" ket="Semua surat yang diajukan lewat portal" aksi={<Link to="baru" className="tombol tombol-terang">Buat surat</Link>}>
      <Tab label="Bagian persuratan" isi={TAB_SURAT} />
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada surat. Surat yang diajukan dosen dan mahasiswa akan muncul di sini.</p>
      ) : (
        <>
          <input type="search" aria-label="Cari surat" placeholder="Cari jenis, nomor, atau nama pemohon" className="isian mb-8 max-w-xl" value={cari} onChange={(e) => setCari(e.target.value)} />
          <div className="space-y-10">
            {kelompok.map((k) => (
              <section key={k.judul}>
                {(kelompok.length > 1 || k.judul !== "Lainnya") && <h2 className="mb-3">{k.judul}</h2>}
                <ul className="border-t border-garis">{k.isi.map((s) => <BarisSurat key={s.id} s={s} asal={ASAL} />)}</ul>
              </section>
            ))}
            {kelompok.length === 0 && <p className="text-redup">Tidak ada surat yang cocok dengan “{cari.trim()}”.</p>}
          </div>
        </>
      )}
    </Halaman>
  );
}
