import { DAFTAR_ULANG_NOMOR, type DataPengaturanNomor, KODE_NOMOR, LABEL_ULANG_NOMOR, type PengaturanNomor, susunNomor, type UlangNomor } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Centang, Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Pemberitahuan, Pilihan, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { klienData } from "../../../lib/data.ts";
import { PENGATURAN } from "../../../lib/menu.ts";
import { opsiNomorSurat } from "../../../lib/surat.ts";

export function NomorSurat() {
  const q = useQuery(opsiNomorSurat);
  return (
    <Halaman judul="Nomor surat" ket="Berlaku untuk surat yang dinomori prodi" kembali={PENGATURAN}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Isi a={q.data} />}
    </Halaman>
  );
}

const simpan = (a: PengaturanNomor) => klienData.setQueryData(opsiNomorSurat.queryKey, a);

function Isi({ a }: { a: PengaturanNomor }) {
  const kabar = useKabar();
  const [isi, setIsi] = useState<DataPengaturanNomor>({ format: a.format, kodeProdi: a.kodeProdi, ulang: a.ulang, perJenis: a.perJenis, digit: a.digit });
  const [dialog, setDialog] = useState<PengaturanNomor["urutan"][number] | null>(null);
  const ubah = (b: Partial<DataPengaturanNomor>) => setIsi({ ...isi, ...b });
  const kini = new Date();
  return (
    <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
      <div className="min-w-0 space-y-10">
        <section>
          {!a.sudahDiatur && <div className="mb-6 max-w-2xl"><Pemberitahuan>Ini masih format contoh. Sesuaikan dengan aturan kampus lalu simpan, supaya surat bisa disetujui.</Pemberitahuan></div>}
          <div className="mb-6 bg-biru-tua p-6 text-white">
            <p className="text-biru-langit">Contoh hasilnya</p>
            <p className="text-2xl font-semibold break-all sm:text-3xl">{susunNomor(isi, { urut: 7, jenis: "ST", tahun: kini.getFullYear(), bulan: kini.getMonth() + 1 }) || "…"}</p>
          </div>
          <Formulir className="max-w-2xl" tombol="Simpan format" kirim={async () => { simpan(await api("/admin/nomor-surat", "PUT", isi)); kabar("Format nomor tersimpan"); }}>
            <Isian label="Format" name="format" value={isi.format} onChange={(e) => ubah({ format: e.target.value })} maxLength={80} spellCheck={false} />
            <div className="grid gap-5 sm:grid-cols-3">
              <Isian label="Kode prodi" name="kodeProdi" value={isi.kodeProdi} onChange={(e) => ubah({ kodeProdi: e.target.value })} maxLength={20} />
              <Pilihan label="Jumlah digit" name="digit" value={isi.digit} onChange={(e) => ubah({ digit: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ({"7".padStart(n, "0")})</option>)}
              </Pilihan>
              <Pilihan label="Kembali ke 1" name="ulang" value={isi.ulang} onChange={(e) => ubah({ ulang: e.target.value as UlangNomor })}>
                {DAFTAR_ULANG_NOMOR.map((u) => <option key={u} value={u}>{LABEL_ULANG_NOMOR[u]}</option>)}
              </Pilihan>
            </div>
            <Centang label="Setiap jenis surat punya urutan sendiri" checked={isi.perJenis} onChange={(e) => ubah({ perJenis: e.target.checked })}
              ket="Bila tidak dicentang, semua surat memakai satu urutan bersama" />
          </Formulir>
        </section>
        <section>
          <h2 className="mb-1">Nomor terakhir yang sudah dipakai</h2>
          <p className="mb-3 max-w-2xl text-redup">Isi sekali saat mulai memakai portal, supaya nomornya menyambung dari buku surat yang lama.</p>
          <ul className="border-t border-garis">
            {a.urutan.map((u) => (
              <li key={u.jenisId ?? "semua"} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-3">
                <div className="min-w-0"><p className="font-semibold">{u.nama}</p><p className="break-words text-redup">Terakhir {u.terakhir}, berikutnya {u.berikutnya}</p></div>
                <button className="tombol tombol-biasa" aria-label={`Ubah nomor terakhir ${u.nama}`} onClick={() => setDialog(u)}>Ubah</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <aside className="self-start bg-kabut p-6">
        <h2 className="mb-2">Kode untuk format</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {Object.entries(KODE_NOMOR).map(([k, ket]) => <div key={k} className="contents"><dt className="font-semibold">{`{${k}}`}</dt><dd className="text-redup">{ket}</dd></div>)}
        </dl>
        <p className="mt-4">Surat yang sudah bernomor tidak ikut berubah.</p>
      </aside>
      {dialog && (
        <Dialog judul="Ubah nomor terakhir" tutup={() => setDialog(null)}>
          <Formulir tombol="Simpan" batal={<button type="button" className="tombol tombol-biasa" onClick={() => setDialog(null)}>Batal</button>}
            kirim={async (f) => {
              simpan(await api("/admin/nomor-surat/terakhir", "PUT", { jenisId: dialog.jenisId, terakhir: f.get("terakhir") }));
              kabar("Nomor terakhir tersimpan");
              setDialog(null);
            }}>
            <Isian label={`Nomor terakhir untuk ${dialog.nama.toLowerCase()}`} name="terakhir" inputMode="numeric" defaultValue={dialog.terakhir}
              petunjuk="Surat berikutnya memakai angka setelah ini. Angka ini tidak bisa diturunkan melewati nomor yang sudah tercatat di portal" />
          </Formulir>
        </Dialog>
      )}
    </div>
  );
}
