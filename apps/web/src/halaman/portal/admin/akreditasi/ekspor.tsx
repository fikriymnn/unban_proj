import { type IsiEkspor, type JumlahFile, namaTahunAkademik, ukuranFile } from "@pkim/shared";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Centang, Dialog, Formulir, GagalMemuat, Memuat, Pemberitahuan } from "../../../../komponen/dasar.tsx";
import { api, GalatPermintaan } from "../../../../lib/api.ts";
import { opsiBukti, opsiEkspor } from "../../../../lib/bukti.ts";
import { KerangkaAkreditasi } from "./kerangka.tsx";

export function Ekspor() {
  const [s, setS] = useSearchParams();
  const q = useQuery({ ...opsiEkspor(s.get("ts")), placeholderData: keepPreviousData });
  const dasar = useQuery(opsiBukti).data?.pengaturan.ts;
  return (
    <KerangkaAkreditasi ket="Bukti dan data untuk pengajuan">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <div className="space-y-14">
          <BuktiZip zip={q.data.zip} />
          <Dkps d={q.data} dasar={dasar ?? q.data.ts} pilih={(ts) => setS(ts ? { ts } : {}, { replace: true })} />
        </div>
      )}
    </KerangkaAkreditasi>
  );
}

const total = (j: JumlahFile, rahasia: boolean) => ({ jumlah: j.jumlah + (rahasia ? j.rahasia : 0), ukuran: j.ukuran + (rahasia ? j.ukuranRahasia : 0) });
const isiFile = ({ jumlah, ukuran }: { jumlah: number; ukuran: number }) => (jumlah ? `${jumlah} file, ${ukuranFile(ukuran)}` : "Belum ada");

function BuktiZip({ zip }: { zip: IsiEkspor["zip"] }) {
  const data = useQueryClient();
  const [rahasia, setRahasia] = useState(false);
  const [yakinkan, setYakinkan] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const semua = total(zip.semua, rahasia);
  const download = async (kriteria?: number) => {
    setPesan(null);
    try {
      // Diperiksa dulu, karena jawaban galat dari link download akan tampil sebagai halaman kosong
      const kini = await api<IsiEkspor>("/admin/ekspor");
      data.setQueryData(opsiEkspor(null).queryKey, kini);
      if (kini.zip.sedangDibuat) return setPesan("ZIP lain masih di-download. Tunggu sampai selesai, lalu coba lagi.");
      const isi = new URLSearchParams({ ...(rahasia && { rahasia: "ya" }), ...(kriteria && { kriteria: String(kriteria) }) });
      window.location.assign(`/api/v1/admin/ekspor/bukti?${isi}`);
    } catch (e) {
      setPesan((e as Error).message);
    }
  };
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <h2>Bukti dalam ZIP</h2>
          <p className="mt-1">Satu folder per kriteria, berisi versi terverifikasi terakhir. Di dalamnya ada <strong>Daftar bukti.xlsx</strong> yang mencantumkan elemen, pemilik, dan link setiap dokumen.</p>
        </div>
        <button className="tombol tombol-utama" disabled={!semua.jumlah} onClick={() => void download()}>Download semua</button>
      </div>
      {zip.semua.rahasia > 0 && (
        <div className="mt-3">
          <Centang label={`Sertakan ${zip.semua.rahasia} dokumen rahasia`} checked={rahasia} onChange={(e) => (e.target.checked ? setYakinkan(true) : setRahasia(false))}
            ket="Tanpa ini, dokumen rahasia hanya tercantum di daftar" />
        </div>
      )}
      {pesan && <div className="mt-3"><Pemberitahuan>{pesan}</Pemberitahuan></div>}
      <ul className="mt-4 border-t border-garis">
        {zip.kriteria.map((k) => {
          const t = total(k, rahasia);
          return (
            <li key={k.nomor} className="grid min-h-15 grid-cols-[1fr_auto] items-center gap-x-6 border-b border-garis py-2 sm:grid-cols-[1fr_16rem_7rem]">
              <span className="font-semibold">{k.nomor}. {k.nama}</span>
              <span className="text-redup max-sm:col-start-1 max-sm:row-start-2">{isiFile(t)}{!rahasia && k.rahasia > 0 && ` (${k.rahasia} rahasia)`}</span>
              <span className="max-sm:row-span-2 sm:text-right">
                {t.jumlah > 0 && <button className="tautan min-h-11" aria-label={`Download kriteria ${k.nomor}`} onClick={() => void download(k.nomor)}>Download</button>}
              </span>
            </li>
          );
        })}
        <li className="py-3 text-redup">{semua.jumlah ? `Jumlah semuanya ${isiFile(semua)}` : "Belum ada dokumen terverifikasi"}. Dokumen yang dipakai di beberapa kriteria disimpan sekali.</li>
      </ul>
      {yakinkan && (
        <Dialog judul="Sertakan dokumen rahasia?" tutup={() => setYakinkan(false)}>
          <Formulir tombol="Sertakan" batal={<button type="button" className="tombol tombol-biasa" onClick={() => setYakinkan(false)}>Batal</button>} kirim={async (f) => {
            if (!f.has("yakin")) throw new GalatPermintaan(422, "BELUM_YAKIN", "Centang dulu pernyataannya.");
            setRahasia(true);
            setYakinkan(false);
          }}>
            <p>Isinya bisa berupa nilai, ijazah, atau identitas mahasiswa dan dosen. Setelah di-download, file itu tidak lagi dijaga portal.</p>
            <Centang name="yakin" label="ZIP ini hanya saya berikan kepada yang berhak" ket="Download-nya dicatat di riwayat" />
          </Formulir>
        </Dialog>
      )}
    </section>
  );
}

function Dkps({ d, dasar, pilih }: { d: IsiEkspor; dasar: number; pilih: (ts: string) => void }) {
  const tahun = [...new Set([dasar + 1, dasar, dasar - 1, d.ts])].sort((a, b) => b - a);
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <h2>Rekap DKPS dalam Excel</h2>
          <p className="mt-1">Satu lembar untuk setiap tabel, untuk disalin ke template LAMDIK. Kolom yang harus dilengkapi sendiri berwarna kuning. File ini memuat nama dan NIM mahasiswa.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block"><span className="mb-1 block font-semibold">Tahun penilaian (TS)</span>
            <select className="isian" value={d.ts} onChange={(e) => pilih(Number(e.target.value) === dasar ? "" : e.target.value)}>
              {tahun.map((t) => <option key={t} value={t}>{namaTahunAkademik(t)}</option>)}
            </select>
          </label>
          <a href={`/api/v1/admin/ekspor/dkps?ts=${d.ts}`} className="tombol tombol-utama">Download Excel</a>
        </div>
      </div>
      {d.publikasiTanpaMedia.length > 0 && (
        <div className="mt-5 bg-kabut p-5">
          <p><strong>{d.publikasiTanpaMedia.length} publikasi belum masuk Tabel 29</strong> karena jenis medianya belum diisi. Buka dokumennya, lalu pilih Ubah info. Buku dan karya lain di luar daftar media boleh dibiarkan.</p>
          <ul className="mt-2 space-y-1">
            {d.publikasiTanpaMedia.map((x) => <li key={x.id}><Link to={`/portal/admin/arsip/${x.id}`} state={{ asal: { ke: "/portal/admin/akreditasi/ekspor", label: "Ekspor" } }} className="tautan">{x.judul}</Link></li>)}
          </ul>
        </div>
      )}
      <ul className="mt-5 border-t border-garis">
        {d.tabel.map((t) => (
          <li key={t.nomor} className="grid gap-x-6 border-b border-garis py-3 sm:grid-cols-[6rem_1fr_1.3fr]">
            <span className="text-redup">Tabel {t.nomor}</span>
            <span className="font-semibold">{t.nama} <span className="font-normal text-redup">({t.jumlah || "belum ada"}{t.jumlah > 0 && " data"})</span></span>
            <span className={t.lengkapi ? "" : "text-redup"}>{t.lengkapi ? `Lengkapi ${t.lengkapi}` : "Terisi penuh dari portal"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-redup">Tabel 4, 10 sampai 15, 17 sampai 26, 30, dan 31 tidak dibuat, karena datanya belum dicatat di portal.</p>
    </section>
  );
}
