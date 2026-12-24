import type { DataPertanyaan } from "@pkim/shared";
import { LABEL_BAGIAN, labelKelas, SKALA } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { GagalMemuat, Halaman, Memuat } from "../../../../komponen/dasar.tsx";
import { opsiDaftarKelas, opsiSemester } from "../../../../lib/arsip.ts";
import { AKREDITASI, opsiPertanyaan } from "../../../../lib/evaluasi.ts";
import { namaSemester } from "../../../../lib/semester.ts";

/** Dipakai bila mahasiswa belum bisa membuka portal. Satu lembar untuk setiap formulir. */
export function CetakKuesioner() {
  const { semesterId = "" } = useParams();
  const kelas = useQuery(opsiDaftarKelas({ semesterId }));
  const pertanyaan = useQuery(opsiPertanyaan);
  const semester = useQuery(opsiSemester);
  const s = semester.data?.find((x) => x.id === semesterId);
  const galat = kelas.error ?? pertanyaan.error ?? semester.error;
  const bagian = (b: DataPertanyaan["bagian"]) => pertanyaan.data?.filter((p) => p.bagian === b) ?? [];
  return (
    <Halaman judul="Kuesioner versi kertas" kembali={{ ke: `${AKREDITASI}/kuesioner`, label: "Kuesioner" }} aksi={<button className="tombol tombol-terang" onClick={() => print()}>Cetak</button>}>
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void kelas.refetch(); void pertanyaan.refetch(); void semester.refetch(); }} /> : !kelas.data || !pertanyaan.data || !semester.data ? <Memuat /> : !s ? <p>Semester ini tidak ditemukan.</p> : (
        <>
          <p className="mb-10 max-w-3xl text-redup print:hidden">
            Berikan satu set kepada setiap mahasiswa, tanpa nama, dan minta orang selain dosennya yang mengumpulkan. Setelah direkap, upload rekapnya sebagai dokumen. Jawaban kertas tidak dimasukkan ke portal.
          </p>
          <div className="space-y-14 print:space-y-0">
            {kelas.data.flatMap((k) => k.pengampu.map((d) => <Lembar key={k.id + d.dosenId} semester={namaSemester(s)} judul={d.nama} ket={labelKelas(k)} daftar={bagian("DOSEN")} />))}
            <Lembar semester={namaSemester(s)} judul={LABEL_BAGIAN.LAYANAN} daftar={bagian("LAYANAN")} saran />
            <Lembar semester={namaSemester(s)} judul={LABEL_BAGIAN.FASILITAS} daftar={bagian("FASILITAS")} saran />
          </div>
        </>
      )}
    </Halaman>
  );
}

const Lembar = ({ semester, judul, ket, daftar, saran }: { semester: string; judul: string; ket?: string; daftar: DataPertanyaan[]; saran?: boolean }) => (
  <section className="break-after-page last:break-after-auto">
    <p className="text-redup">Kuesioner Pendidikan Kimia, {semester}</p>
    <h2>{judul}</h2>
    {ket && <p>{ket}</p>}
    <p className="mt-2 mb-4">Beri tanda centang pada satu pilihan di setiap baris. Jangan menulis nama.</p>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse">
        <thead><tr><th className="border border-garis p-2 text-left">Pertanyaan</th>{SKALA.map((x) => <th key={x} className="w-20 border border-garis p-2 leading-tight">{x}</th>)}</tr></thead>
        <tbody>{daftar.map((p, i) => <tr key={i}><td className="border border-garis p-2">{i + 1}. {p.teks}</td>{SKALA.map((x) => <td key={x} className="border border-garis p-2" />)}</tr>)}</tbody>
      </table>
    </div>
    {saran && <div className="mt-4 h-40 border border-garis p-2 text-redup">Saran atau keluhan</div>}
  </section>
);
