import type { KelasRingkas } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { BarisKelas } from "../../../komponen/dokumen.tsx";
import { opsiDaftarKelas } from "../../../lib/arsip.ts";
import { namaSemester } from "../../../lib/semester.ts";

export function Pengajaran() {
  const q = useQuery(opsiDaftarKelas({ milikSaya: "ya" }));
  const perSemester = new Map<string, KelasRingkas[]>();
  for (const k of [...(q.data ?? [])].sort((a, b) => b.semester.tanggalMulai.localeCompare(a.semester.tanggalMulai)))
    perSemester.set(k.semester.id, [...(perSemester.get(k.semester.id) ?? []), k]);
  return (
    <Halaman judul="Pengajaran" ket="Kelas yang Anda ampu dan kelengkapan dokumennya">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada kelas atas nama Anda. Admin prodi yang menambahkan kelas dan dosen pengampunya.</p>
      ) : [...perSemester.values()].map((kelas) => (
        <section key={kelas[0]!.semester.id} className="mb-10">
          <h2 className="mb-3">{namaSemester(kelas[0]!.semester)}{kelas[0]!.semester.aktif && <span className="font-sans text-lg text-biru"> (sedang aktif)</span>}</h2>
          <ul className="border-t border-garis">{kelas.map((k) => <BarisKelas key={k.id} k={k} ke={k.id} />)}</ul>
        </section>
      ))}
    </Halaman>
  );
}
