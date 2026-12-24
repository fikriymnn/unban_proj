import { LABEL_PERAN, namaLengkap, type PenggunaRinci, type Peran } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";

const SARING: [Peran | "SEMUA", string][] = [["SEMUA", "Semua"], ["DOSEN", "Dosen"], ["MAHASISWA", "Mahasiswa"], ["ADMIN", "Admin"]];

export function DaftarPengguna() {
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState<Peran | "SEMUA">("SEMUA");
  const q = useQuery({ queryKey: ["pengguna"], queryFn: () => api<PenggunaRinci[]>("/admin/pengguna") });
  const kata = cari.trim().toLowerCase();
  const hasil = q.data?.filter(
    (p) =>
      (saring === "SEMUA" || p.peran.includes(saring)) &&
      [p.nama, p.email, p.mahasiswa?.nim, p.dosen?.nidn].some((t) => t?.toLowerCase().includes(kata)),
  );
  return (
    <Halaman judul="Anggota" ket="Akun dosen, mahasiswa, dan admin" aksi={<Link to="baru" className="tombol tombol-terang">Tambah akun</Link>}>
      <div className="mb-5 flex flex-wrap gap-3">
        <input type="search" aria-label="Cari nama, email, NIM, atau NIDN" placeholder="Cari nama, email, NIM, atau NIDN"
          className="isian sm:w-80" value={cari} onChange={(e) => setCari(e.target.value)} />
        <div role="group" aria-label="Saring menurut peran" className="flex flex-wrap gap-1">
          {SARING.map(([nilai, label]) => (
            <button key={nilai} aria-pressed={saring === nilai} onClick={() => setSaring(nilai)}
              className="min-h-11 rounded-kotak px-3 hover:bg-kabut aria-pressed:bg-biru/10 aria-pressed:font-semibold aria-pressed:text-biru">
              {label}
            </button>
          ))}
        </div>
      </div>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <ul className="border-t border-garis">
          {hasil!.map((p) => (
            <li key={p.id} className="border-b border-garis">
              <Link to={p.id} className="-mx-2 grid gap-x-6 px-2 py-3 hover:bg-kabut sm:grid-cols-[1fr_12rem_9rem] sm:items-center">
                <span className="min-w-0">
                  <span className="block font-semibold">{namaLengkap(p.nama, p.dosen)}</span>
                  <span className="block break-words text-redup">{p.mahasiswa ? `NIM ${p.mahasiswa.nim}` : p.email}</span>
                </span>
                <span>{p.peran.map((r) => LABEL_PERAN[r]).join(", ")}</span>
                <StatusAkun akun={p} />
              </Link>
            </li>
          ))}
          {hasil!.length === 0 && <li className="py-6 text-redup">Tidak ada akun yang cocok. Ubah kata pencarian atau pilih “Semua”.</li>}
        </ul>
      )}
    </Halaman>
  );
}

export const labelStatus = (p: PenggunaRinci) => (!p.aktif ? "Nonaktif" : p.sudahAktivasi ? "Aktif" : "Belum aktivasi");

function StatusAkun({ akun }: { akun: PenggunaRinci }) {
  const warna = !akun.aktif ? "text-redup" : akun.sudahAktivasi ? "text-sukses" : "text-bahaya";
  return <span className={`font-semibold ${warna}`}>{labelStatus(akun)}</span>;
}
