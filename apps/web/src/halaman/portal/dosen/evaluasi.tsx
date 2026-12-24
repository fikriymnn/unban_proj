import { useQuery } from "@tanstack/react-query";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { jumlahPengisi, RekapAspekProdi, RekapKelas, RekapPertanyaanProdi } from "../../../komponen/evaluasi.tsx";
import { opsiEvaluasiSaya, opsiHasilProdi } from "../../../lib/evaluasi.ts";
import { namaSemester } from "../../../lib/semester.ts";

export function HasilEvaluasi() {
  const saya = useQuery(opsiEvaluasiSaya);
  const prodi = useQuery(opsiHasilProdi);
  const galat = saya.error ?? prodi.error;
  return (
    <Halaman judul="Hasil evaluasi" ket="Penilaian mahasiswa untuk kelas Anda, dan rekap tingkat prodi">
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void saya.refetch(); void prodi.refetch(); }} /> : !saya.data || !prodi.data ? <Memuat /> : (
        <>
          {!saya.data.length && !prodi.data.length && (
            <p className="max-w-2xl text-redup">Belum ada hasil. Rekap kuesioner terbuka setelah semester berakhir dan nilai semua kelas keluar. Hasil kelas Anda hanya terlihat oleh Anda dan kaprodi.</p>
          )}
          {saya.data.map((e) => (
            <section key={e.semester.id} className="mb-14">
              <h2 className="mb-5">Kelas Anda, {namaSemester(e.semester)}</h2>
              <div className="space-y-10">{e.kelas.map((k) => <RekapKelas key={k.kelasId} k={k} judul={k.kelas} ket={jumlahPengisi(k)} />)}</div>
            </section>
          ))}
          {prodi.data.map((h) => (
            <section key={h.periodeId} className="mb-14">
              <h2>Tingkat prodi, {namaSemester(h.semester)}</h2>
              <p className="mb-4 text-redup">{jumlahPengisi(h)}. Gabungan semua dosen, layanan, dan fasilitas.</p>
              <RekapAspekProdi h={h} />
              <RekapPertanyaanProdi h={h} />
            </section>
          ))}
        </>
      )}
    </Halaman>
  );
}
