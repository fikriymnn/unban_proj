import { type JenisDokumenRinci, namaLengkap } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { BarisJenis } from "../../../komponen/dokumen.tsx";
import { DialogUpload } from "../../../komponen/upload.tsx";
import { opsiDokumenSaya } from "../../../lib/arsip.ts";
import { useAkun } from "../../../lib/data.ts";

export function DokumenSaya() {
  const saya = useAkun();
  const q = useQuery(opsiDokumenSaya);
  const [upload, setUpload] = useState<JenisDokumenRinci | null>(null);
  return (
    <Halaman judul="Dokumen saya" ket="Ijazah, sertifikat, BKD, dan bukti kegiatan penunjang">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <ul className="border-t border-garis">
          {q.data.map((x) => (
            <BarisJenis key={x.jenis.id} {...x} asal={{ ke: "/portal/dosen/dokumen", label: "Dokumen saya" }} tambah={() => setUpload(x.jenis)} />
          ))}
        </ul>
      )}
      {upload && (
        <DialogUpload tujuan={{ jalur: "/dokumen-saya", jenis: [upload], konteks: namaLengkap(saya.nama, saya.dosen) }} tutup={() => setUpload(null)} />
      )}
    </Halaman>
  );
}
