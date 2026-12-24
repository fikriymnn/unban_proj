import type { HasilCekSurat } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Ban, CircleHelp, Clock, type LucideIcon, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { Lambang, Memuat, useJudul } from "../../komponen/dasar.tsx";
import { api, type GalatPermintaan } from "../../lib/api.ts";
import { tanggal } from "../../lib/format.ts";

const HASIL: Record<HasilCekSurat["status"], { judul: string; ket: string; ikon: LucideIcon; latar: string }> = {
  BERLAKU: { judul: "Surat ini asli dan berlaku", ket: "Cocokkan data di bawah dengan surat yang Anda pegang. Bila ada yang berbeda, isi surat itu mungkin sudah diubah.", ikon: ShieldCheck, latar: "bg-biru-tua" },
  MENUNGGU: { judul: "Surat tercatat, tetapi belum sah", ket: "Surat ini sudah disetujui tetapi belum selesai ditandatangani. Jangan dipakai sebelum statusnya berlaku.", ikon: Clock, latar: "bg-tinta" },
  BATAL: { judul: "Surat ini sudah dibatalkan", ket: "Nomor ini pernah dikeluarkan prodi, tetapi suratnya tidak berlaku lagi.", ikon: Ban, latar: "bg-bahaya" },
};

/** Dibuka dari QR di surat, tanpa login. Nama hanya ditampilkan sebagai inisial. */
export function CekSurat() {
  const { kode = "" } = useParams();
  useJudul("Cek keaslian surat");
  const q = useQuery({ queryKey: ["cek", kode], queryFn: () => api<HasilCekSurat>(`/publik/surat/${encodeURIComponent(kode)}`) });
  const galat = q.error as GalatPermintaan | null;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wadah py-4">
        <Link to="/"><img src="/logo-universitas-bandung.svg" alt="Universitas Bandung, ke beranda" className="h-20 w-auto sm:h-24" /></Link>
      </header>
      <main className="flex-1">
        {q.isPending ? <div className="wadah"><Memuat /></div> : q.data ? (
          <>
            <Pita {...HASIL[q.data.status]} />
            <dl className="wadah grid gap-x-12 gap-y-6 py-10 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-redup">Nomor surat</dt>
                {/* Bukan Marcellus: angka nolnya mirip huruf O */}
                <dd className="text-3xl font-semibold break-words sm:text-4xl">{q.data.nomor ?? "Belum ada"}</dd>
              </div>
              <Data label="Jenis surat">{q.data.jenis}</Data>
              <Data label="Tanggal surat">{q.data.tanggal ? tanggal(q.data.tanggal) : "Belum ada"}</Data>
              <Data label="Inisial nama yang tercantum">{q.data.inisial.join(", ")}</Data>
              <Data label="Dikeluarkan oleh">Program Studi Pendidikan Kimia, Universitas Bandung</Data>
            </dl>
          </>
        ) : galat?.status === 404 ? (
          <Pita judul="Surat tidak ditemukan" ket="Tidak ada surat prodi dengan kode ini. Pastikan QR terbaca utuh. Bila tetap tidak ditemukan, tanyakan langsung ke prodi sebelum memakai suratnya." ikon={CircleHelp} latar="bg-bahaya" />
        ) : (
          <div className="wadah py-8">
            <h1 className="mb-3">Belum bisa diperiksa</h1>
            <p className="mb-5">{galat?.message}</p>
            <button className="tombol tombol-utama" onClick={() => void q.refetch()}>Coba lagi</button>
          </div>
        )}
      </main>
    </div>
  );
}

function Pita({ judul, ket, ikon: Ikon, latar }: { judul: string; ket: string; ikon: LucideIcon; latar: string }) {
  return (
    <div className={`bidang-gelap relative overflow-hidden text-white ${latar}`}>
      <Lambang className="absolute -top-24 -right-40 w-[34rem] text-white/8 sm:right-0" />
      <div className="wadah relative py-10 sm:py-14">
        <Ikon aria-hidden strokeWidth={1.5} className="mb-4 size-14" />
        <h1 className="max-w-2xl">{judul}</h1>
        <p className="mt-3 max-w-xl text-white/90">{ket}</p>
      </div>
    </div>
  );
}
const Data = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><dt className="text-redup">{label}</dt><dd className="text-xl break-words">{children}</dd></div>
);
