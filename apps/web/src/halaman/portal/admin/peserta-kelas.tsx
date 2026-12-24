import type { PesertaRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Centang, Dialog, Formulir, GagalMemuat, Kelompok, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { opsiPeserta, segarkanEvaluasi } from "../../../lib/evaluasi.ts";

/** Menentukan siapa yang menilai dosen kelas ini di kuesioner. */
export function PesertaKelas({ id, nama }: { id: string; nama: string }) {
  const q = useQuery(opsiPeserta(id));
  const [buka, setBuka] = useState(false);
  const ikut = q.data?.filter((m) => m.ikut) ?? [];
  return (
    <section className="mt-12">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2>Peserta</h2>
        {q.data && <button className="tombol tombol-biasa" onClick={() => setBuka(true)}>Atur peserta</button>}
      </div>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <ul className="border-t border-garis">
          {ikut.map((m) => <li key={m.mahasiswaId} className="border-b border-garis py-3">{m.nama} <span className="text-redup">{m.nim}</span></li>)}
          {!ikut.length && <li className="border-b border-garis py-4 text-redup">Belum diisi. Hanya peserta yang bisa menilai dosen kelas ini di kuesioner.</li>}
        </ul>
      )}
      {buka && q.data && <DialogPeserta id={id} nama={nama} daftar={q.data} tutup={() => setBuka(false)} />}
    </section>
  );
}

function DialogPeserta({ id, nama, daftar, tutup }: { id: string; nama: string; daftar: PesertaRinci[]; tutup: () => void }) {
  const kabar = useKabar();
  const [pilih, setPilih] = useState(() => new Set(daftar.filter((m) => m.ikut).map((m) => m.mahasiswaId)));
  const semua = daftar.length > 0 && daftar.every((m) => pilih.has(m.mahasiswaId));
  const angkatan = [...new Set(daftar.map((m) => m.angkatan))];
  return (
    <Dialog judul={`Peserta ${nama}`} tutup={tutup}>
      <Formulir tombol="Simpan peserta" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={async () => {
        await api(`/admin/kelas/${id}/peserta`, "PUT", { mahasiswaId: [...pilih] });
        await segarkanEvaluasi();
        kabar("Peserta tersimpan");
        tutup();
      }}>
        {daftar.length === 0 && <p>Belum ada akun mahasiswa yang aktif.</p>}
        {daftar.length > 1 && <Centang label={<strong>Pilih semua</strong>} checked={semua} onChange={() => setPilih(new Set(semua ? [] : daftar.map((m) => m.mahasiswaId)))} />}
        {angkatan.map((a) => (
          <Kelompok key={a} label={`Angkatan ${a}`} name="mahasiswaId">
            {daftar.filter((m) => m.angkatan === a).map((m) => (
              <Centang key={m.mahasiswaId} label={m.nama} ket={m.nim} checked={pilih.has(m.mahasiswaId)} onChange={(e) => {
                const baru = new Set(pilih);
                if (e.target.checked) baru.add(m.mahasiswaId); else baru.delete(m.mahasiswaId);
                setPilih(baru);
              }} />
            ))}
          </Kelompok>
        ))}
      </Formulir>
    </Dialog>
  );
}
