import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { BarisSurat } from "../../../komponen/surat.tsx";
import { useRuang } from "../../../lib/arsip.ts";
import { opsiSuratSaya } from "../../../lib/surat.ts";

export function DaftarSurat() {
  const q = useQuery(opsiSuratSaya);
  const ke = `${useRuang()}/surat`;
  return (
    <Halaman judul="Surat" ket="Surat yang Anda ajukan dan surat yang mencantumkan nama Anda" aksi={<Link to="baru" className="tombol tombol-terang">Ajukan surat</Link>}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada surat. Setelah diajukan, perkembangannya bisa dilihat di sini.</p>
      ) : (
        <ul className="border-t border-garis">{q.data.map((s) => <BarisSurat key={s.id} s={s} asal={{ ke, label: "Surat" }} />)}</ul>
      )}
    </Halaman>
  );
}
