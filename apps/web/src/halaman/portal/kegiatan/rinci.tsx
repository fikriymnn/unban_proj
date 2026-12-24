import {
  type JenisDokumenRinci, type JenisKegiatan, type KegiatanRinci, LABEL_KEGIATAN, LABEL_STATUS_KEGIATAN, LABEL_SUMBER_DANA, namaTahunAkademik,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Dialog, Formulir, GagalMemuat, Halaman, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { BarisJenis } from "../../../komponen/dokumen.tsx";
import { DialogUpload } from "../../../komponen/upload.tsx";
import { api } from "../../../lib/api.ts";
import { jalurKegiatan, opsiKegiatan, segarkanArsip, useRuang } from "../../../lib/arsip.ts";
import { rupiah } from "../../../lib/format.ts";

export function HalamanKegiatan({ jenis }: { jenis: JenisKegiatan }) {
  const { id = "" } = useParams();
  const q = useQuery(opsiKegiatan(id));
  const kembali = { ke: jalurKegiatan(useRuang(), jenis), label: LABEL_KEGIATAN[jenis] };
  if (q.isPending) return <Halaman judul={kembali.label} kembali={kembali}><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Tidak bisa dibuka" kembali={kembali}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi data={q.data} kembali={kembali} />;
}

function Isi({ data: { kegiatan: k, daftar, bolehHapus }, kembali }: { data: KegiatanRinci; kembali: { ke: string; label: string } }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const [upload, setUpload] = useState<JenisDokumenRinci | null>(null);
  const [hapus, setHapus] = useState(false);
  const alamat = `${kembali.ke}/${k.id}`;
  const sebutan = k.jenis === "PKM" ? "PkM" : "penelitian";
  return (
    <Halaman
      judul={k.judul}
      kembali={kembali}
      ket={`${LABEL_KEGIATAN[k.jenis]} ${namaTahunAkademik(k.tahunMulai)}, ${LABEL_STATUS_KEGIATAN[k.status].toLowerCase()}`}
      aksi={<Link to={`${alamat}/ubah`} className="tombol tombol-terang">Ubah info</Link>}
    >
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <section className="min-w-0">
          <h2 className="mb-3">Dokumen</h2>
          <ul className="border-t border-garis">
            {daftar.map((x) => <BarisJenis key={x.jenis.id} {...x} asal={{ ke: alamat, label: k.judul }} tambah={() => setUpload(x.jenis)} />)}
          </ul>
        </section>
        <aside className="space-y-6 self-start bg-kabut p-6">
          <section>
            <h2 className="mb-1">Tim dosen</h2>
            <ul>
              {k.dosen.map((d) => <li key={d.dosenId}>{d.nama}{d.ketua && <span className="text-redup">, ketua</span>}</li>)}
              {k.dosen.every((d) => !d.ketua) && <li className="text-redup">Ketuanya dari luar prodi</li>}
            </ul>
          </section>
          <section>
            <h2 className="mb-1">Mahasiswa</h2>
            {k.mahasiswa.length === 0 ? <p className="text-redup">Belum ada mahasiswa yang dicatat.</p> : (
              <ul className="space-y-2">
                {k.mahasiswa.map((m) => (
                  <li key={m.mahasiswaId}>
                    {m.nama} <span className="text-redup">({m.nim})</span>
                    {m.peran && <span className="block break-words text-redup">{m.peran}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-1">Dana</h2>
            <p className="font-semibold">{rupiah(k.dana)}</p>
            <p className="break-words text-redup">{LABEL_SUMBER_DANA[k.sumberDana]}{k.namaPendana && `, ${k.namaPendana}`}</p>
          </section>
          {bolehHapus && <button className="tombol tombol-bahaya" onClick={() => setHapus(true)}>Hapus {sebutan}</button>}
        </aside>
      </div>
      {upload && (
        <DialogUpload tutup={() => setUpload(null)} tujuan={{
          jalur: `/kegiatan/${k.id}/dokumen`, jenis: [upload], konteks: k.judul, denganTautan: true,
          pakai: { jalur: "kegiatan", isi: { kegiatanId: k.id }, tempat: `${sebutan} ini` },
        }} />
      )}
      {hapus && (
        <Dialog judul={`Hapus ${sebutan} ini?`} tutup={() => setHapus(false)}>
          <Formulir tombol={`Hapus ${sebutan}`} batal={<button type="button" className="tombol tombol-biasa" onClick={() => setHapus(false)}>Batal</button>}
            kirim={async () => {
              await api(`/kegiatan/${k.id}`, "DELETE");
              void pergi(kembali.ke, { replace: true });
              kabar(`${LABEL_KEGIATAN[k.jenis]} dihapus`);
              await segarkanArsip();
            }}>
            <p>Catatan tim dan dananya ikut terhapus dan tidak bisa dipulihkan. Belum ada dokumen di dalamnya.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}
