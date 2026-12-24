import { LABEL_STATUS_MAHASISWA, namaLengkap, type Saya } from "@pkim/shared";
import type { ReactNode } from "react";
import { Formulir, Halaman, Isian, useKabar } from "../../komponen/dasar.tsx";
import { ambilBagian, IsianDosen } from "../../komponen/isian-dosen.tsx";
import { ProfilPublik } from "../../komponen/profil-publik.tsx";
import { api } from "../../lib/api.ts";
import { klienData, useAkun } from "../../lib/data.ts";

function Data({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 border-b border-garis py-2.5 sm:grid-cols-[10rem_1fr]">
      <dt className="text-redup">{label}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}

export function Profil({ bagian }: { bagian: "dosen" | "mahasiswa" }) {
  const saya = useAkun();
  const kabar = useKabar();
  const m = bagian === "mahasiswa" ? saya.mahasiswa : null;
  return (
    <Halaman judul="Profil saya">
      <div className="max-w-2xl">
        <dl className="border-t border-garis">
          <Data label="Nama">{bagian === "dosen" ? namaLengkap(saya.nama, saya.dosen) : saya.nama}</Data>
          <Data label="Email">{saya.email}</Data>
          {m && <Data label="NIM">{m.nim}</Data>}
          {m && <Data label="Angkatan">{m.angkatan}</Data>}
          {m && <Data label="Status">{LABEL_STATUS_MAHASISWA[m.status]}</Data>}
        </dl>
        <p className="mt-3 mb-8 text-redup">Ada yang keliru di atas? Minta admin prodi memperbaikinya, karena data ini dipakai di surat.</p>
        <Formulir
          tombol="Simpan perubahan"
          kirim={async (f) => {
            klienData.setQueryData(["saya"], await api<Saya>("/saya/profil", "PATCH", { [bagian]: ambilBagian(f, bagian) }));
            kabar("Perubahan tersimpan");
          }}
        >
          {bagian === "dosen"
            ? <IsianDosen data={saya.dosen} />
            : <Isian label="Telepon" name="mahasiswa.telepon" type="tel" autoComplete="tel" defaultValue={m?.telepon ?? ""} />}
        </Formulir>
        {bagian === "dosen" && <ProfilPublik />}
      </div>
    </Halaman>
  );
}
