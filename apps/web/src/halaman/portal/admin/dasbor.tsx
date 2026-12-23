import type { CatatanRiwayat, PenggunaRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { SemesterBerjalan } from "../../../komponen/semester-berjalan.tsx";
import { api } from "../../../lib/api.ts";
import { useAkun } from "../../../lib/data.ts";
import { BarisRiwayat } from "./riwayat.tsx";

export function Dasbor() {
  return <Halaman judul="Dashboard"><IsiDasbor /></Halaman>;
}

function IsiDasbor() {
  const { semesterAktif } = useAkun();
  const q = useQuery({ queryKey: ["pengguna"], queryFn: () => api<PenggunaRinci[]>("/admin/pengguna") });
  const r = useQuery({
    queryKey: ["riwayat-terbaru"],
    queryFn: () => api<{ catatan: CatatanRiwayat[] }>("/admin/riwayat"),
    staleTime: 0,
  });
  if (q.isPending) return <Memuat />;
  if (q.isError) return <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} />;

  const aktif = q.data.filter((p) => p.aktif);
  const hitung = (peran: "DOSEN" | "MAHASISWA") => aktif.filter((p) => p.peran.includes(peran)).length;
  const tugas = [
    ...(!semesterAktif ? [{ teks: "Belum ada semester aktif", ke: "/portal/admin/tahun-akademik", aksi: "Atur semester" }] : []),
    ...aktif.filter((p) => !p.sudahAktivasi)
      .map((p) => ({ teks: `${p.nama} belum membuat password`, ke: `/portal/admin/pengguna/${p.id}`, aksi: "Kirim link" })),
  ];
  return (
    <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
      <div className="min-w-0 space-y-10">
        <section>
          <h2 className="mb-3">Perlu ditindaklanjuti</h2>
          {tugas.length === 0 ? (
            <p className="text-redup">Tidak ada. Semua akun sudah aktif dan semester sudah diatur.</p>
          ) : (
            <ul className="border-t border-garis">
              {tugas.map((t) => (
                <li key={t.teks + t.ke} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-garis py-3">
                  <span>{t.teks}</span>
                  <Link to={t.ke} className="tautan">{t.aksi}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {r.data && r.data.catatan.length > 0 && (
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2>Aktivitas terbaru</h2>
              <Link to="/portal/admin/riwayat" className="tautan">Lihat semua</Link>
            </div>
            <ul className="border-t border-garis">{r.data.catatan.slice(0, 5).map((c) => <BarisRiwayat key={c.id} c={c} />)}</ul>
          </section>
        )}
      </div>
      <aside className="space-y-8 self-start bg-kabut p-6">
        <section aria-label="Semester berjalan"><SemesterBerjalan s={semesterAktif} /></section>
        <section className="border-t border-garis pt-6">
          <h2 className="mb-2">Anggota prodi</h2>
          <p className="mb-3">{hitung("DOSEN")} dosen dan {hitung("MAHASISWA")} mahasiswa punya akun aktif.</p>
          <Link to="/portal/admin/pengguna" className="tautan">Kelola akun</Link>
        </section>
      </aside>
    </div>
  );
}
