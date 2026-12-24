import type { MataKuliahRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import { Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Tab, useKabar } from "../../../komponen/dasar.tsx";
import { BarisKelas } from "../../../komponen/dokumen.tsx";
import { api } from "../../../lib/api.ts";
import { opsiDaftarKelas, opsiMataKuliah, opsiTahun, segarkanArsip } from "../../../lib/arsip.ts";
import { namaSemester } from "../../../lib/semester.ts";
import { DialogKelas } from "./dialog-kelas.tsx";

function Kerangka({ aksi, children }: { aksi: ReactNode; children: ReactNode }) {
  return (
    <Halaman judul="Perkuliahan" aksi={aksi}>
      <Tab label="Bagian perkuliahan" isi={[["/portal/admin/perkuliahan", "Kelas"], ["/portal/admin/perkuliahan/mata-kuliah", "Mata kuliah"]]} />
      {children}
    </Halaman>
  );
}

export function DaftarKelas() {
  const [s, setS] = useSearchParams();
  const [tambah, setTambah] = useState(false);
  const tahun = useQuery(opsiTahun);
  const semester = tahun.data?.flatMap((t) => t.semester) ?? [];
  const terpilih = semester.find((x) => x.id === s.get("semester")) ?? semester.find((x) => x.aktif) ?? semester[0];
  const q = useQuery({ ...opsiDaftarKelas({ semesterId: terpilih?.id }), enabled: !!terpilih });
  const mk = useQuery(opsiMataKuliah);
  return (
    <Kerangka aksi={terpilih && !!mk.data?.length && <button className="tombol tombol-terang" onClick={() => setTambah(true)}>Tambah kelas</button>}>
      {tahun.isError ? <GagalMemuat galat={tahun.error} ulangi={() => void tahun.refetch()} />
        : tahun.isPending || mk.isPending ? <Memuat />
        : !terpilih ? <p className="text-redup">Belum ada semester. Tambahkan tahun akademik di Pengaturan lebih dulu.</p>
        : (
          <>
            <select aria-label="Semester" className="isian mb-5 sm:w-auto" value={terpilih.id} onChange={(e) => setS({ semester: e.target.value }, { replace: true })}>
              {semester.map((x) => <option key={x.id} value={x.id}>{namaSemester(x)}{x.aktif ? " (sedang aktif)" : ""}</option>)}
            </select>
            {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
              <ul className="border-t border-garis">
                {q.data.map((k) => <BarisKelas key={k.id} k={k} ke={k.id} />)}
                {q.data.length === 0 && (
                  <li className="py-6 text-redup">
                    {mk.data?.length ? "Belum ada kelas di semester ini." : "Tambahkan mata kuliah lebih dulu, baru kelasnya bisa dibuat."}
                  </li>
                )}
              </ul>
            )}
            {tambah && <DialogKelas semesterId={terpilih.id} tutup={() => setTambah(false)} />}
          </>
        )}
    </Kerangka>
  );
}

export function DaftarMataKuliah() {
  const kabar = useKabar();
  const q = useQuery(opsiMataKuliah);
  const [dialog, setDialog] = useState<{ m?: MataKuliahRinci; hapus?: true } | null>(null);
  const tutup = () => setDialog(null);
  const m = dialog?.m;
  const batal = <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>;
  const simpan = async (jalur: string, metode: string, isi: unknown, pesan: string) => {
    await api(jalur, metode, isi);
    await segarkanArsip();
    tutup();
    kabar(pesan);
  };
  return (
    <Kerangka aksi={<button className="tombol tombol-terang" onClick={() => setDialog({})}>Tambah mata kuliah</button>}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada mata kuliah. Mulai dari yang diajarkan semester ini.</p>
      ) : [...new Set(q.data.map((x) => x.semesterKe))].map((ke) => (
        <section key={ke} className="mb-9">
          <h2 className="mb-2">Semester {ke}</h2>
          <ul className="border-t border-garis">
            {q.data.filter((x) => x.semesterKe === ke).map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{x.nama}</p>
                  <p className="text-redup">{x.kode}, {x.sks} SKS</p>
                </div>
                <div className="flex gap-2">
                  <button className="tombol tombol-biasa" aria-label={`Ubah ${x.nama}`} onClick={() => setDialog({ m: x })}>Ubah</button>
                  {x.jumlahKelas === 0 && <button className="tombol tombol-bahaya" aria-label={`Hapus ${x.nama}`} onClick={() => setDialog({ m: x, hapus: true })}>Hapus</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {dialog && !dialog.hapus && (
        <Dialog judul={m ? "Ubah mata kuliah" : "Tambah mata kuliah"} tutup={tutup}>
          <Formulir tombol={m ? "Simpan perubahan" : "Tambah mata kuliah"} batal={batal} kirim={(f) =>
            simpan(`/admin/mata-kuliah${m ? `/${m.id}` : ""}`, m ? "PUT" : "POST", Object.fromEntries(f), m ? "Perubahan tersimpan" : "Mata kuliah ditambahkan")}>
            <Isian label="Nama" name="nama" defaultValue={m?.nama} maxLength={150} />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Isian label="Kode" name="kode" defaultValue={m?.kode} maxLength={20} />
              <Isian label="SKS" name="sks" inputMode="numeric" defaultValue={m?.sks} />
              <Isian label="Semester ke" name="semesterKe" inputMode="numeric" defaultValue={m?.semesterKe} />
            </div>
          </Formulir>
        </Dialog>
      )}
      {m && dialog.hapus && (
        <Dialog judul={`Hapus ${m.nama}?`} tutup={tutup}>
          <Formulir tombol="Hapus mata kuliah" batal={batal} kirim={() => simpan(`/admin/mata-kuliah/${m.id}`, "DELETE", undefined, "Mata kuliah dihapus")}>
            <p>Mata kuliah ini belum pernah punya kelas, jadi aman dihapus.</p>
          </Formulir>
        </Dialog>
      )}
    </Kerangka>
  );
}
