import { type JenisKegiatan, type KegiatanRingkas, LABEL_KEGIATAN, LABEL_STATUS_KEGIATAN, LABEL_SUMBER_DANA, namaTahunAkademik } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { GagalMemuat, Halaman, Memuat, Tab } from "../../../komponen/dasar.tsx";
import { jalurKegiatan, opsiDaftarKegiatan, useRuang } from "../../../lib/arsip.ts";
import { rupiah } from "../../../lib/format.ts";

export function DaftarKegiatan({ jenis }: { jenis: JenisKegiatan }) {
  const ruang = useRuang();
  const admin = ruang === "/portal/admin";
  const q = useQuery(opsiDaftarKegiatan(jenis, !admin));
  const sebutan = jenis === "PKM" ? "PkM" : "penelitian";
  const perTahun = new Map<number, KegiatanRingkas[]>();
  for (const k of q.data ?? []) perTahun.set(k.tahunMulai, [...(perTahun.get(k.tahunMulai) ?? []), k]);
  return (
    <Halaman
      judul={admin ? "Penelitian dan PkM" : LABEL_KEGIATAN[jenis]}
      ket={admin ? undefined : `${jenis === "PKM" ? "Pengabdian kepada masyarakat" : "Penelitian"} yang Anda pimpin atau ikuti`}
      aksi={<Link to={`${jalurKegiatan(ruang, jenis)}/baru`} className="tombol tombol-terang">Tambah {sebutan}</Link>}
    >
      {admin && <Tab label="Jenis kegiatan" isi={[[jalurKegiatan(ruang, "PENELITIAN"), "Penelitian"], [jalurKegiatan(ruang, "PKM"), "PkM"]]} />}
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="max-w-2xl text-redup">
          Belum ada {sebutan} yang dicatat{admin ? "" : " atas nama Anda"}. Catat sejak masih berupa proposal, supaya dana, tim, dan mahasiswa yang terlibat sudah lengkap saat akreditasi.
        </p>
      ) : [...perTahun].map(([tahun, isi]) => (
        <section key={tahun} className="mb-10">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
            <h2>{namaTahunAkademik(tahun)}</h2>
            <p className="text-redup">{isi.length} judul, {rupiah(isi.reduce((n, k) => n + k.dana, 0))}</p>
          </div>
          <ul className="border-t border-garis">
            {isi.map((k) => (
              <li key={k.id} className="border-b border-garis">
                <Link to={`${jalurKegiatan(ruang, jenis)}/${k.id}`} className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-4 hover:bg-kabut sm:grid-cols-[1fr_15rem]">
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{k.judul}</span>
                    <span className="block text-redup">
                      {k.dosen.map((d) => d.nama).join("; ")}{k.mahasiswa.length > 0 && `; ${k.mahasiswa.length} mahasiswa`}
                    </span>
                  </span>
                  <span className="text-redup">
                    <span className="block"><span className="font-semibold text-tinta">{LABEL_STATUS_KEGIATAN[k.status]}</span>, {k.jumlahDokumen ? `${k.jumlahDokumen} dokumen` : "belum ada dokumen"}</span>
                    <span className="block">{k.namaPendana ?? LABEL_SUMBER_DANA[k.sumberDana]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Halaman>
  );
}
