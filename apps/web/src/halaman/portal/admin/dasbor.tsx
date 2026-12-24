import type { CatatanRiwayat, KeadaanCadangan, PenggunaRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat, Pemberitahuan } from "../../../komponen/dasar.tsx";
import { BarisKelas } from "../../../komponen/dokumen.tsx";
import { SemesterBerjalan } from "../../../komponen/semester-berjalan.tsx";
import { api } from "../../../lib/api.ts";
import { opsiAntrean, opsiDaftarKelas } from "../../../lib/arsip.ts";
import { menungguDiperiksa, opsiSemuaBerita } from "../../../lib/berita.ts";
import { BUKTI, opsiBukti } from "../../../lib/bukti.ts";
import { AKREDITASI, opsiKuesioner } from "../../../lib/evaluasi.ts";
import { namaSemester } from "../../../lib/semester.ts";
import { useAkun } from "../../../lib/data.ts";
import { waktu } from "../../../lib/format.ts";
import { opsiNomorSurat, opsiSuratMasuk, opsiSuratProdi, PENGATURAN_NOMOR, SURAT_MASUK } from "../../../lib/surat.ts";
import { ringkasKriteria, RUPA_ELEMEN } from "./akreditasi/bukti.tsx";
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
  const menunggu = useQuery(opsiAntrean).data?.length ?? 0;
  const berita = menungguDiperiksa(useQuery(opsiSemuaBerita).data ?? []).length;
  const surat = useQuery(opsiSuratProdi).data ?? [];
  const hitungSurat = (status: string) => surat.filter((s) => s.status === status).length;
  const masuk = useQuery(opsiSuratMasuk(new URLSearchParams())).data?.belum ?? 0;
  const nomor = useQuery(opsiNomorSurat).data;
  const kelas = useQuery({ ...opsiDaftarKelas({ semesterId: semesterAktif?.id ?? "" }), enabled: !!semesterAktif }).data ?? [];
  const kuesioner = useQuery(opsiKuesioner).data;
  const bukti = useQuery(opsiBukti).data;
  const cadangan = useQuery({ queryKey: ["cadangan"], queryFn: () => api<KeadaanCadangan | null>("/admin/cadangan"), staleTime: 0 }).data;
  // Sebulan sebelum semester berakhir, kuesionernya sudah harus terbuka
  const perluDibuka = semesterAktif && Date.parse(semesterAktif.tanggalSelesai) - Date.now() < 30 * 86_400_000 && kuesioner?.persiapan.some((s) => s.semester.id === semesterAktif.id);
  const belumLengkap = kelas.filter((k) => k.terverifikasi < k.wajib).sort((a, b) => a.masuk - b.masuk);
  if (q.isPending) return <Memuat />;
  if (q.isError) return <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} />;

  const aktif = q.data.filter((p) => p.aktif);
  const hitung = (peran: "DOSEN" | "MAHASISWA") => aktif.filter((p) => p.peran.includes(peran)).length;
  const tugas = [
    ...(!semesterAktif ? [{ teks: "Belum ada semester aktif", ke: "/portal/admin/pengaturan/tahun-akademik", aksi: "Atur semester" }] : []),
    ...(menunggu ? [{ teks: `${menunggu} dokumen menunggu diperiksa`, ke: opsiAntrean.halaman, aksi: "Periksa" }] : []),
    ...(hitungSurat("DIAJUKAN") ? [{ teks: `${hitungSurat("DIAJUKAN")} surat menunggu diperiksa`, ke: opsiAntrean.halaman, aksi: "Periksa" }] : []),
    ...(berita ? [{ teks: `${berita} berita menunggu diperiksa`, ke: opsiAntrean.halaman, aksi: "Periksa" }] : []),
    ...(hitungSurat("DISETUJUI") ? [{ teks: `${hitungSurat("DISETUJUI")} surat menunggu tanda tangan`, ke: "/portal/admin/surat", aksi: "Lihat surat" }] : []),
    ...(masuk ? [{ teks: `${masuk} surat masuk belum ditindaklanjuti`, ke: `${SURAT_MASUK}?status=BELUM`, aksi: "Tindak lanjuti" }] : []),
    ...(perluDibuka ? [{ teks: "Kuesioner semester ini belum dibuka", ke: `${AKREDITASI}/kuesioner`, aksi: "Siapkan" }] : []),
    ...(kuesioner?.periode ?? []).filter((p) => p.status === "DITUTUP").map((p) => ({ teks: `Kuesioner ${namaSemester(p.semester)} sudah ditutup, hasilnya belum terbit`, ke: `${AKREDITASI}/kuesioner/${p.id}`, aksi: "Lihat" })),
    ...(nomor && !nomor.sudahDiatur ? [{ teks: "Format nomor surat belum diatur, jadi surat belum bisa disetujui", ke: PENGATURAN_NOMOR, aksi: "Atur nomor" }] : []),
    ...aktif.filter((p) => !p.sudahAktivasi)
      .map((p) => ({ teks: `${p.nama} belum membuat password`, ke: `/portal/admin/pengguna/${p.id}`, aksi: "Kirim link" })),
  ];
  return (
    <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
      <div className="min-w-0 space-y-10">
        {cadangan && (cadangan.terlambat || cadangan.luarTerlambat) && (
          <Pemberitahuan>
            {cadangan.terlambat
              ? `${cadangan.terakhir ? `Cadangan data terakhir berhasil ${waktu(cadangan.terakhir)}.` : "Data portal belum pernah dicadangkan."} Hubungi pengelola server.`
              : `${cadangan.luar ? `Salinan cadangan di luar server terakhir berhasil ${waktu(cadangan.luar)}.` : "Cadangan belum disalin ke luar server."} Bila servernya rusak, data bisa hilang.`}
          </Pemberitahuan>
        )}
        <section>
          <h2 className="mb-3">Perlu ditindaklanjuti</h2>
          {tugas.length === 0 ? (
            <p className="text-redup">Tidak ada. Semua akun sudah aktif, dan tidak ada dokumen, surat, atau berita yang menunggu.</p>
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
        {semesterAktif && (
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2>Kelas yang dokumennya belum lengkap</h2>
              <Link to="/portal/admin/perkuliahan" className="tautan">Semua kelas</Link>
            </div>
            <ul className="border-t border-garis">
              {belumLengkap.slice(0, 5).map((k) => <BarisKelas key={k.id} k={k} ke={`/portal/admin/perkuliahan/${k.id}`} />)}
              {belumLengkap.length === 0 && (
                <li className="py-3 text-redup">{kelas.length ? "Tidak ada. Semua dokumen kelas sudah terverifikasi." : "Belum ada kelas di semester ini."}</li>
              )}
            </ul>
          </section>
        )}
        {bukti && (
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2>Bukti akreditasi yang masih kosong</h2>
              <Link to={`${BUKTI}?status=KOSONG`} className="tautan">Lihat yang kosong</Link>
            </div>
            <ul className="border-t border-garis">
              {bukti.kriteria.map((k) => (
                <li key={k.nomor} className="border-b border-garis">
                  <Link to={`${BUKTI}?kriteria=${k.nomor}`} className="-mx-2 grid gap-x-6 gap-y-1.5 px-2 py-3 hover:bg-kabut sm:grid-cols-[1fr_8.5rem_15rem] sm:items-center">
                    <span className="font-semibold">{k.nomor}. {k.nama}</span>
                    <span className="text-redup">{ringkasKriteria(k.elemen)}</span>
                    <span aria-hidden className="flex flex-wrap gap-1">{k.elemen.map((e) => <span key={e.nomor} className={`size-4 border-2 ${e.status === "KOSONG" ? "border-garis bg-white" : RUPA_ELEMEN[e.status]}`} />)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {r.data && r.data.catatan.length > 0 && (
          <section>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
              <h2>Aktivitas terbaru</h2>
              <Link to="/portal/admin/pengaturan/riwayat" className="tautan">Lihat semua</Link>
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
        {cadangan?.terakhir && (
          <section className="border-t border-garis pt-6">
            <h2 className="mb-2">Cadangan data</h2>
            <p>Terakhir {waktu(cadangan.terakhir)}.</p>
          </section>
        )}
      </aside>
    </div>
  );
}
