import type { JenisDokumenRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { GagalMemuat, Halaman, Memuat, Tab } from "../../../komponen/dasar.tsx";
import { BarisJenis } from "../../../komponen/dokumen.tsx";
import { DialogUpload } from "../../../komponen/upload.tsx";
import { opsiDokumenProdi, opsiKriteria } from "../../../lib/arsip.ts";
import { TAB_ARSIP } from "../arsip/daftar.tsx";

/** Disusun menurut kriteria akreditasi, jadi bukti yang masih kosong langsung terlihat. */
export function DokumenProdi() {
  const q = useQuery(opsiDokumenProdi);
  const kriteria = useQuery(opsiKriteria);
  const [upload, setUpload] = useState<JenisDokumenRinci | null>(null);
  const galat = q.error ?? kriteria.error;
  const bagian = q.data && kriteria.data && [
    ...kriteria.data.map((k) => ({ judul: `${k.nomor}. ${k.nama}`, isi: q.data.filter((x) => x.jenis.kriteria[0] === k.nomor) })),
    { judul: "Tanpa kriteria", isi: q.data.filter((x) => x.jenis.kriteria.length === 0) },
  ].filter((b) => b.isi.length > 0);
  return (
    <Halaman judul="Arsip prodi" ket="Dokumen prodi menurut kriteria akreditasi">
      <Tab label="Bagian arsip" isi={TAB_ARSIP} />
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void q.refetch(); void kriteria.refetch(); }} /> : !bagian ? <Memuat /> : bagian.map((b) => (
        <section key={b.judul} className="mb-10">
          <h2 className="mb-3">{b.judul}</h2>
          <ul className="border-t border-garis">
            {b.isi.map((x) => <BarisJenis key={x.jenis.id} {...x} asal={{ ke: TAB_ARSIP[1]![0], label: "Dokumen prodi" }} tambah={() => setUpload(x.jenis)} />)}
          </ul>
        </section>
      ))}
      {upload && <DialogUpload tujuan={{ jalur: "/admin/dokumen-prodi", jenis: [upload], denganTautan: true }} tutup={() => setUpload(null)} />}
    </Halaman>
  );
}
