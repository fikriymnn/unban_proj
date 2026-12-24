import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { BarisBerita } from "../../../komponen/berita.tsx";
import { type Asal, GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { opsiBeritaSaya, opsiSemuaBerita } from "../../../lib/berita.ts";
import { WEBSITE } from "../../../lib/website.ts";
import { KerangkaWebsite } from "../admin/website/kerangka.tsx";

function Daftar({ opsi, asal, kosong }: { opsi: typeof opsiBeritaSaya | typeof opsiSemuaBerita; asal: Asal; kosong: string }) {
  const q = useQuery(opsi as typeof opsiBeritaSaya);
  if (q.isPending) return <Memuat />;
  if (q.isError) return <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} />;
  if (!q.data.length) return <p className="text-redup">{kosong}</p>;
  return <ul className="border-t border-garis">{q.data.map((b) => <BarisBerita key={b.id} b={b} asal={asal} />)}</ul>;
}

export const BeritaSaya = () => (
  <Halaman judul="Berita" ket="Tulisan Anda untuk website prodi" aksi={<Link to="baru" className="tombol tombol-terang">Tulis berita</Link>}>
    <Daftar opsi={opsiBeritaSaya} asal={{ ke: "/portal/dosen/berita", label: "Berita" }}
      kosong="Belum ada. Tulis kabar tentang kegiatan Anda, lalu ajukan. Berita tampil di website setelah diperiksa kaprodi." />
  </Halaman>
);

export const BeritaDiWebsite = () => (
  <KerangkaWebsite>
    {() => (
      <>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p className="max-w-xl text-redup">Hanya yang berstatus Terbit yang dilihat pengunjung. Draf dosen terlihat di sini, tetapi baru bisa diubah setelah diajukan.</p>
          <Link to="baru" className="tombol tombol-utama">Tulis berita</Link>
        </div>
        <Daftar opsi={opsiSemuaBerita} asal={{ ke: `${WEBSITE}/berita`, label: "Berita" }} kosong="Belum ada berita. Menu Berita muncul di website setelah berita pertama terbit." />
      </>
    )}
  </KerangkaWebsite>
);
