import type { DataPertanyaan } from "@pkim/shared";
import { DAFTAR_ASPEK, DAFTAR_BAGIAN, LABEL_ASPEK, LABEL_BAGIAN } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Bungkus, Formulir, GagalMemuat, Memuat, Pilihan, useKabar } from "../../../../komponen/dasar.tsx";
import { api } from "../../../../lib/api.ts";
import { klienData } from "../../../../lib/data.ts";
import { opsiPertanyaan } from "../../../../lib/evaluasi.ts";
import { KerangkaAkreditasi } from "./kerangka.tsx";

export function PertanyaanKuesioner() {
  const q = useQuery({ ...opsiPertanyaan, staleTime: Infinity }); // isian yang sedang diketik tidak boleh tertimpa
  return (
    <KerangkaAkreditasi ket="Pertanyaan kuesioner kepuasan mahasiswa">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Isi awal={q.data} />}
    </KerangkaAkreditasi>
  );
}

function Isi({ awal }: { awal: DataPertanyaan[] }) {
  const kabar = useKabar();
  const nomor = useRef(awal.length);
  const [daftar, setDaftar] = useState(() => awal.map((p, i) => ({ ...p, id: i })));
  const urut = DAFTAR_BAGIAN.flatMap((b) => daftar.filter((p) => p.bagian === b)); // sama dengan urutan yang dikirim, supaya galatnya jatuh di isian yang tepat
  const ubah = (id: number, isi: Partial<DataPertanyaan>) => setDaftar((d) => d.map((p) => (p.id === id ? { ...p, ...isi } : p)));
  return (
    <Formulir tombol="Simpan pertanyaan" className="max-w-4xl" kirim={async () => {
      const pertanyaan = urut.map(({ id: _, ...p }) => p);
      klienData.setQueryData(opsiPertanyaan.queryKey, await api<DataPertanyaan[]>("/admin/pertanyaan-kuesioner", "PUT", { pertanyaan }));
      kabar("Pertanyaan tersimpan");
    }}>
      <p className="text-redup">
        Dipakai untuk kuesioner yang dibuka setelah ini. Kuesioner yang sudah dibuka tetap memakai pertanyaan lamanya.
        Pertanyaan bawaan masih rancangan, jadi minta orang yang ahli memeriksanya sebelum dipakai. Aspeknya menentukan baris Tabel 5 DKPS yang terisi.
      </p>
      {DAFTAR_BAGIAN.map((b) => (
        <section key={b} className="pt-4">
          <h2 className="mb-3">{LABEL_BAGIAN[b]}</h2>
          <ol className="border-t border-garis">
            {urut.map((p, i) => p.bagian === b && (
              <li key={p.id} className="grid gap-x-5 gap-y-3 border-b border-garis py-4 sm:grid-cols-[1fr_13rem_auto] sm:items-start">
                <Bungkus label="Pertanyaan" name={`pertanyaan.${i}.teks`}>
                  {(x) => <textarea {...x} rows={2} maxLength={250} className="isian" value={p.teks} onChange={(e) => ubah(p.id, { teks: e.target.value })} />}
                </Bungkus>
                <Pilihan label="Aspek" name={`pertanyaan.${i}.aspek`} value={p.aspek} onChange={(e) => ubah(p.id, { aspek: e.target.value as DataPertanyaan["aspek"] })}>
                  {DAFTAR_ASPEK.map((a) => <option key={a} value={a}>{LABEL_ASPEK[a]}</option>)}
                </Pilihan>
                <button type="button" className="tombol tombol-biasa justify-self-start sm:mt-8" aria-label={`Hapus pertanyaan ${p.teks || "kosong"}`} onClick={() => setDaftar((d) => d.filter((x) => x.id !== p.id))}>Hapus</button>
              </li>
            ))}
          </ol>
          <button type="button" className="tombol tombol-biasa mt-4" aria-label={`Tambah pertanyaan ${LABEL_BAGIAN[b]}`}
            onClick={() => setDaftar((d) => [...d, { id: nomor.current++, bagian: b, aspek: b === "FASILITAS" ? "SARANA" : "KEANDALAN", teks: "" }])}>Tambah pertanyaan</button>
        </section>
      ))}
      <Kekurangan daftar={urut} />
    </Formulir>
  );
}
const Kekurangan = ({ daftar }: { daftar: DataPertanyaan[] }) => {
  const kosong = DAFTAR_BAGIAN.filter((b) => !daftar.some((p) => p.bagian === b));
  return kosong.length > 0 && <p className="text-bahaya">Setiap bagian perlu minimal satu pertanyaan. Yang masih kosong: {kosong.map((b) => LABEL_BAGIAN[b]).join(", ")}.</p>;
};
