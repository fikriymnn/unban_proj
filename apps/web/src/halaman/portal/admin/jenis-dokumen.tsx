import { DAFTAR_AKSES, DAFTAR_MODUL, type JenisDokumenRinci, LABEL_AKSES, LABEL_MODUL, type ModulDokumen, SIFAT_MODUL } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";
import { Centang, Dialog, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pilihan, Tab, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { opsiJenis, opsiKriteria, segarkanArsip } from "../../../lib/arsip.ts";
import { PENGATURAN } from "../../../lib/menu.ts";

const sifat = (j: JenisDokumenRinci) =>
  [
    j.selaluRahasia ? "Selalu rahasia" : `Akses awal ${LABEL_AKSES[j.aksesBawaan].toLowerCase()}`,
    j.perSemester && "per semester",
    j.terlihatMahasiswa && "terlihat mahasiswa",
    j.kriteria.length > 0 && `kriteria ${j.kriteria.join(", ")}`,
  ].filter(Boolean).join(", ");

const ALAMAT = "/portal/admin/pengaturan/jenis-dokumen";
const TAB: [string, string][] = DAFTAR_MODUL.map((m) => [m === "KELAS" ? ALAMAT : `${ALAMAT}/${m.toLowerCase()}`, LABEL_MODUL[m]]);
const KRITERIA_AWAL: Partial<Record<ModulDokumen, number>> = { KELAS: 6, PENELITIAN: 7, PKM: 8, DOSEN: 4 };

export function JenisDokumen() {
  const alamat = useParams().modul;
  const modul = DAFTAR_MODUL.find((m) => m.toLowerCase() === alamat) ?? "KELAS";
  const q = useQuery({ ...opsiJenis, select: (semua) => semua.filter((j) => j.modul === modul) });
  const [dialog, setDialog] = useState<{ j?: JenisDokumenRinci } | null>(null);
  const kelompok = q.data && [
    { judul: "Wajib ada di setiap kelas", isi: q.data.filter((j) => j.aktif && j.daftarPeriksa) },
    { judul: modul === "KELAS" ? "Pelengkap" : "Sedang dipakai", isi: q.data.filter((j) => j.aktif && !j.daftarPeriksa) },
    { judul: "Tidak dipakai lagi", isi: q.data.filter((j) => !j.aktif) },
  ];
  return (
    <Halaman judul="Jenis dokumen" kembali={PENGATURAN} aksi={<button className="tombol tombol-terang" onClick={() => setDialog({})}>Tambah jenis</button>}>
      <Tab label="Bagian jenis dokumen" isi={TAB} />
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : kelompok!.map((k) => k.isi.length > 0 && (
        <section key={k.judul} className="mb-9">
          <h2 className="mb-2">{k.judul}</h2>
          <ul className="border-t border-garis">
            {k.isi.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-3">
                <div><p className="font-semibold">{j.nama}</p><p className="text-redup">{sifat(j)}</p></div>
                <button className="tombol tombol-biasa" aria-label={`Ubah ${j.nama}`} onClick={() => setDialog({ j })}>Ubah</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {dialog && <DialogJenis j={dialog.j} modul={modul} tutup={() => setDialog(null)} />}
    </Halaman>
  );
}

function DialogJenis({ j, modul, tutup }: { j?: JenisDokumenRinci; modul: ModulDokumen; tutup: () => void }) {
  const kabar = useKabar();
  const kriteria = useQuery(opsiKriteria);
  const [rahasia, setRahasia] = useState(j?.selaluRahasia ?? false);
  if (!kriteria.data) return <Dialog judul="Jenis dokumen" tutup={tutup}><Memuat /></Dialog>;
  return (
    <Dialog judul={j ? `Ubah ${j.nama}` : `Tambah jenis di ${LABEL_MODUL[modul]}`} tutup={tutup}>
      <Formulir
        tombol={j ? "Simpan perubahan" : "Tambah jenis"}
        batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
        kirim={async (f) => {
          await api(`/admin/jenis-dokumen${j ? `/${j.id}` : ""}`, j ? "PUT" : "POST", {
            modul,
            nama: f.get("nama"),
            daftarPeriksa: f.has("daftarPeriksa"),
            perSemester: f.has("perSemester"),
            selaluRahasia: rahasia,
            aksesBawaan: rahasia ? "RAHASIA" : f.get("aksesBawaan"),
            terlihatMahasiswa: f.has("terlihatMahasiswa"),
            aktif: j ? f.has("aktif") : true,
            kriteria: f.getAll("kriteria"),
          });
          await segarkanArsip();
          kabar(j ? "Perubahan tersimpan" : "Jenis dokumen ditambahkan");
          tutup();
        }}
      >
        <Isian label="Nama" name="nama" defaultValue={j?.nama} maxLength={60} />
        <div>
          {SIFAT_MODUL.daftarPeriksa(modul) && <Centang name="daftarPeriksa" label="Wajib ada di setiap kelas" defaultChecked={j?.daftarPeriksa} />}
          {SIFAT_MODUL.perSemester(modul) && (
            <Centang name="perSemester" label="Dibuat per semester" ket="Semesternya wajib dipilih saat upload" defaultChecked={j?.perSemester} />
          )}
          <Centang label="Selalu rahasia" checked={rahasia} disabled={j?.selaluRahasia} onChange={(e) => setRahasia(e.target.checked)}
            ket={j?.selaluRahasia ? "Sudah dikunci dan tidak bisa dibuka lagi" : "Untuk dokumen yang memuat nilai atau identitas mahasiswa. Setelah disimpan tidak bisa dibatalkan"} />
          {!rahasia && SIFAT_MODUL.terlihatMahasiswa(modul) && <Centang name="terlihatMahasiswa" label="Bisa dibuka mahasiswa setelah diverifikasi" defaultChecked={j?.terlihatMahasiswa} />}
          {j && <Centang name="aktif" label="Masih dipakai" ket="Bila dimatikan, dokumen lama tetap ada tetapi jenis ini tidak bisa dipilih lagi" defaultChecked={j.aktif} />}
        </div>
        {!rahasia && (
          <Pilihan label="Tingkat akses awal" name="aksesBawaan" defaultValue={j?.aksesBawaan ?? "INTERNAL"} petunjuk="Masih bisa diubah pada tiap dokumen">
            {DAFTAR_AKSES.map((a) => <option key={a} value={a}>{LABEL_AKSES[a]}</option>)}
          </Pilihan>
        )}
        <Kelompok label="Kriteria akreditasi" name="kriteria" petunjuk="Dipasang otomatis pada dokumen baru" className="grid gap-x-4 sm:grid-cols-2">
          {kriteria.data.map((k) => (
            <Centang key={k.nomor} name="kriteria" value={k.nomor} label={`${k.nomor}. ${k.nama}`} defaultChecked={j ? j.kriteria.includes(k.nomor) : k.nomor === KRITERIA_AWAL[modul]} />
          ))}
        </Kelompok>
      </Formulir>
    </Dialog>
  );
}
