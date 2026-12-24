import { type JenisDokumenRinci, type KelasRinci, labelKelas } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Dialog, Formulir, GagalMemuat, Halaman, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { BarisDokumen, BarisJenis } from "../../../komponen/dokumen.tsx";
import { DialogUpload } from "../../../komponen/upload.tsx";
import { api } from "../../../lib/api.ts";
import { opsiKelas, segarkanArsip, useRuang } from "../../../lib/arsip.ts";
import { segarkanEvaluasi } from "../../../lib/evaluasi.ts";
import { namaSemester } from "../../../lib/semester.ts";
import { PesertaKelas } from "../admin/peserta-kelas.tsx";
import { DialogKelas } from "../admin/dialog-kelas.tsx";

export function HalamanKelas() {
  const { id = "" } = useParams();
  const ruang = useRuang();
  const q = useQuery(opsiKelas(id));
  const kembali = ruang === "/portal/admin" ? { ke: "/portal/admin/perkuliahan", label: "Perkuliahan" } : { ke: "/portal/dosen/pengajaran", label: "Pengajaran" };
  if (q.isPending) return <Halaman judul="Kelas" kembali={kembali}><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Kelas tidak bisa dibuka" kembali={kembali}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi data={q.data} kembali={kembali} admin={ruang === "/portal/admin"} />;
}

function Isi({ data: { kelas: k, daftar }, kembali, admin }: { data: KelasRinci; kembali: { ke: string; label: string }; admin: boolean }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const [upload, setUpload] = useState<JenisDokumenRinci[] | null>(null);
  const [dialog, setDialog] = useState<"ubah" | "hapus" | null>(null);
  const nama = labelKelas(k);
  const asal = { ke: `${kembali.ke}/${k.id}`, label: nama };
  const wajib = daftar.filter((x) => x.jenis.daftarPeriksa && x.jenis.aktif);
  const lain = daftar.filter((x) => !wajib.includes(x));
  const jenisLain = lain.filter((x) => x.jenis.aktif).map((x) => x.jenis);
  const kosong = daftar.every((x) => x.dokumen.length === 0);
  return (
    <Halaman
      judul={nama}
      kembali={kembali}
      ket={<>{k.mataKuliah.kode}, {k.mataKuliah.sks} SKS, {namaSemester(k.semester)}<br />{k.pengampu.map((p) => p.nama).join("; ")}</>}
      aksi={admin && <button className="tombol tombol-terang" onClick={() => setDialog("ubah")}>Ubah kelas</button>}
    >
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
          <h2>Daftar periksa</h2>
          <p className="text-redup">{k.masuk} dari {k.wajib} dokumen sudah masuk</p>
        </div>
        <ul className="border-t border-garis">
          {wajib.map((x) => (
            <BarisJenis key={x.jenis.id} {...x} asal={asal} tambah={() => setUpload([x.jenis])} />
          ))}
        </ul>
      </section>
      <section className="mt-12">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2>Dokumen lain</h2>
          {jenisLain.length > 0 && <button className="tombol tombol-biasa" onClick={() => setUpload(jenisLain)}>Upload dokumen lain</button>}
        </div>
        <ul className="border-t border-garis">
          {lain.flatMap((x) => x.dokumen).map((d) => <BarisDokumen key={d.id} d={d} asal={asal} ket={d.jenis.nama} />)}
          {lain.every((x) => x.dokumen.length === 0) && (
            <li className="py-4 text-redup">Belum ada. {jenisLain.length > 0 && `Bagian ini untuk ${jenisLain.map((j) => j.nama.toLowerCase()).join(", ")}.`}</li>
          )}
        </ul>
      </section>
      {admin && <PesertaKelas id={k.id} nama={nama} />}
      {admin && kosong && <button className="tombol tombol-bahaya mt-12" onClick={() => setDialog("hapus")}>Hapus kelas</button>}

      {upload && <DialogUpload tujuan={{ jalur: `/kelas/${k.id}/dokumen`, jenis: upload, konteks: nama, pakai: { jalur: "kelas", isi: { kelasId: k.id }, tempat: "kelas ini" } }} tutup={() => setUpload(null)} />}
      {dialog === "ubah" && <DialogKelas kelas={k} tutup={() => setDialog(null)} />}
      {dialog === "hapus" && (
        <Dialog judul={`Hapus kelas ${nama}?`} tutup={() => setDialog(null)}>
          <Formulir tombol="Hapus kelas" batal={<button type="button" className="tombol tombol-biasa" onClick={() => setDialog(null)}>Batal</button>}
            kirim={async () => {
              await api(`/admin/kelas/${k.id}`, "DELETE");
              void pergi(kembali.ke, { replace: true });
              kabar("Kelas dihapus");
              await Promise.all([segarkanArsip(), segarkanEvaluasi()]);
            }}>
            <p>Kelas ini belum punya dokumen, jadi aman dihapus.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}
