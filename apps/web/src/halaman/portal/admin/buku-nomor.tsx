import { hariIni, type NomorRingkas } from "@pkim/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { Dialog, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pilihan, Tab, useKabar } from "../../../komponen/dasar.tsx";
import { KotakCari, PilihSaringan, PindahHalaman, useSaringan } from "../../../komponen/saringan.tsx";
import { api, GalatPermintaan } from "../../../lib/api.ts";
import { tanggal } from "../../../lib/format.ts";
import { opsiBukuNomor, opsiJenisSurat, segarkanSurat, TAB_SURAT } from "../../../lib/surat.ts";

type Terbuka = { apa: "catat" } | { apa: "ubah" | "batalkan"; n: NomorRingkas };

export function BukuNomor() {
  const saringan = useSaringan();
  const { s, disaring } = saringan;
  const { pathname, search } = useLocation();
  const q = useQuery({ ...opsiBukuNomor(s), placeholderData: keepPreviousData });
  const [dialog, setDialog] = useState<Terbuka | null>(null);
  const tutup = () => setDialog(null);
  const untukEkspor = new URLSearchParams(s);
  untukEkspor.delete("halaman");
  return (
    <Halaman judul="Persuratan" ket="Semua nomor surat keluar, termasuk surat yang dibuat di luar portal"
      aksi={<button className="tombol tombol-terang" onClick={() => setDialog({ apa: "catat" })}>Catat surat</button>}>
      <Tab label="Bagian persuratan" isi={TAB_SURAT} />
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.jumlah === 0 && !disaring ? (
        <p className="max-w-2xl text-redup">Buku masih kosong. Surat yang disetujui di portal tercatat sendiri. Surat yang dibuat di luar portal bisa ditambahkan lewat “Catat surat”.</p>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:flex sm:flex-wrap">
            <KotakCari label="Cari nomor, perihal, atau tujuan" saringan={saringan} />
            {q.data.tahun.length > 1 && <PilihSaringan nama="tahun" label="Semua tahun" isi={q.data.tahun.map((t) => [String(t), String(t)])} saringan={saringan} />}
            {q.data.kode.length > 1 && <PilihSaringan nama="kode" label="Semua kode" isi={q.data.kode.map((k) => [k, k])} saringan={saringan} />}
            <PilihSaringan nama="status" label="Berlaku dan batal" isi={[["BERLAKU", "Hanya yang berlaku"], ["BATAL", "Hanya yang batal"]]} saringan={saringan} />
          </div>
          {q.data.jumlah === 0 ? (
            <div className="space-y-4 border-t border-garis py-6 text-redup">
              <p>Tidak ada nomor yang cocok.</p>
              <button className="tombol tombol-biasa" onClick={saringan.hapus}>Hapus semua saringan</button>
            </div>
          ) : (
            <div className={q.isPlaceholderData ? "opacity-60" : ""}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-6">
                <p role="status" className="text-redup">{q.data.jumlah} nomor</p>
                <a href={`/api/v1/admin/buku-nomor/ekspor?${untukEkspor}`} className="tautan inline-flex min-h-11 items-center">Download Excel</a>
              </div>
              <ul className="border-t border-garis">
                {q.data.baris.map((n) => <Baris key={n.id} n={n} asal={pathname + search} buka={setDialog} />)}
              </ul>
              <PindahHalaman d={q.data} saringan={saringan} />
            </div>
          )}
        </>
      )}
      {dialog?.apa === "catat" && <DialogCatat tutup={tutup} />}
      {dialog?.apa === "ubah" && <DialogUbah n={dialog.n} tutup={tutup} />}
      {dialog?.apa === "batalkan" && <DialogBatal n={dialog.n} tutup={tutup} />}
    </Halaman>
  );
}

function Baris({ n, asal, buka }: { n: NomorRingkas; asal: string; buka: (d: Terbuka) => void }) {
  return (
    <li className="grid gap-x-8 gap-y-1 border-b border-garis py-3.5 md:grid-cols-[15rem_1fr_9rem]">
      <div className="min-w-0">
        <p className={`font-semibold break-words ${n.batal ? "text-redup line-through" : ""}`}>{n.nomor}</p>
        <p className="text-base text-redup">{tanggal(n.tanggal)}</p>
      </div>
      <div className="min-w-0 break-words">
        <p>{n.perihal}</p>
        {n.tujuan && <p className="text-redup">Kepada {n.tujuan}</p>}
        {n.batal && <p className="text-bahaya">Batal{n.batal.alasan && `: ${n.batal.alasan}`}</p>}
      </div>
      <div className="flex items-start gap-4 md:justify-end">
        {n.suratId ? (
          <Link to={`/portal/admin/surat/${n.suratId}`} state={{ asal: { ke: asal, label: "Buku nomor" } }} className="tautan" aria-label={`Buka surat ${n.nomor}`}>Buka surat</Link>
        ) : !n.batal ? (
          <>
            <button className="tautan" aria-label={`Ubah ${n.nomor}`} onClick={() => buka({ apa: "ubah", n })}>Ubah</button>
            <button className="tautan" aria-label={`Batalkan ${n.nomor}`} onClick={() => buka({ apa: "batalkan", n })}>Batalkan</button>
          </>
        ) : null}
      </div>
    </li>
  );
}

const Batal = ({ tutup, label = "Batal" }: { tutup: () => void; label?: string }) => <button type="button" className="tombol tombol-biasa" onClick={tutup}>{label}</button>;
const Perihal = ({ n }: { n?: NomorRingkas }) => (
  <>
    <Isian label="Perihal" name="perihal" defaultValue={n?.perihal} maxLength={300} />
    <Isian label="Tujuan (opsional)" name="tujuan" defaultValue={n?.tujuan ?? ""} maxLength={250} petunjuk="Orang atau lembaga yang menerima surat" />
  </>
);

const KODE_LAIN = "lain";
function DialogCatat({ tutup }: { tutup: () => void }) {
  const jenis = useQuery(opsiJenisSurat);
  const [cara, setCara] = useState<"BERIKUTNYA" | "SUDAH_ADA">("BERIKUTNYA");
  const [kode, setKode] = useState("");
  const [urut, setUrut] = useState("");
  const [urutDiubah, setUrutDiubah] = useState(false);
  const [hasil, setHasil] = useState<NomorRingkas | null>(null);
  const kabar = useKabar();
  const pilihan = jenis.data?.filter((j) => j.aktif && j.jalur === "PRODI") ?? [];
  const lain = kode === KODE_LAIN;
  if (hasil)
    return (
      <Dialog judul="Nomor untuk surat ini" tutup={tutup}>
        <p className="mb-2 bg-biru-tua p-5 text-2xl font-semibold break-all text-white select-all">{hasil.nomor}</p>
        <p className="mb-5 text-redup">Tulis nomor ini di surat Anda, dengan tanggal {tanggal(hasil.tanggal)}.</p>
        <div className="flex flex-wrap gap-3">
          <button className="tombol tombol-utama" onClick={() => void navigator.clipboard.writeText(hasil.nomor).then(() => kabar("Nomor disalin"), () => kabar("Tidak bisa menyalin. Blok nomornya, lalu salin sendiri."))}>Salin nomor</button>
          <Batal tutup={tutup} label="Selesai" />
        </div>
      </Dialog>
    );
  return (
    <Dialog judul="Catat surat di luar portal" tutup={tutup}>
      {jenis.isPending ? <Memuat /> : (
        <Formulir tombol={cara === "BERIKUTNYA" ? "Ambil nomor" : "Catat nomor"} batal={<Batal tutup={tutup} />} kirim={async (f) => {
          if (!kode) throw new GalatPermintaan(422, "ISIAN", "Pilih jenis suratnya dulu.", { kode: "Kodenya masuk ke nomor surat" });
          const n = await api<NomorRingkas>("/admin/buku-nomor", "POST", { ...Object.fromEntries(f), cara });
          await segarkanSurat();
          if (cara === "BERIKUTNYA") return setHasil(n);
          kabar("Nomor tercatat di buku");
          tutup();
        }}>
          <Kelompok label="Nomor surat" name="cara">
            {([["BERIKUTNYA", "Ambil nomor berikutnya", "Untuk surat yang baru akan dibuat hari ini"], ["SUDAH_ADA", "Sudah punya nomor", "Untuk menyalin surat lama ke buku ini"]] as const).map(([nilai, nama, ket]) => (
              <label key={nilai} className="flex items-start gap-2.5 py-1.5">
                <input type="radio" name="cara" value={nilai} checked={cara === nilai} onChange={() => setCara(nilai)} className="mt-1 size-5 shrink-0 accent-biru" />
                <span>{nama}<span className="block text-[0.9375rem] text-redup">{ket}</span></span>
              </label>
            ))}
          </Kelompok>
          {cara === "SUDAH_ADA" && (
            <>
              <Isian label="Nomor lengkap" name="nomor" maxLength={120} petunjuk="Persis seperti yang tertulis di surat"
                onChange={(e) => !urutDiubah && setUrut(/\d+/.exec(e.target.value)?.[0].replace(/^0+(?=\d)/, "") ?? "")} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Isian label="Nomor urut" name="urut" inputMode="numeric" value={urut} onChange={(e) => { setUrut(e.target.value); setUrutDiubah(true); }} />
                <Isian label="Tanggal surat" name="tanggal" type="date" max={hariIni()} />
              </div>
            </>
          )}
          <div className={`grid gap-5 ${lain ? "sm:grid-cols-2" : ""}`}>
            <Pilihan label="Jenis surat" name={lain ? "jenis" : "kode"} value={kode} onChange={(e) => setKode(e.target.value)}>
              <option value="" disabled>Pilih jenis surat</option>
              {pilihan.map((j) => <option key={j.id} value={j.kode}>{j.nama} ({j.kode})</option>)}
              <option value={KODE_LAIN}>Jenis lain</option>
            </Pilihan>
            {lain && <Isian label="Kode surat" name="kode" maxLength={15} petunjuk="Misalnya UND" />}
          </div>
          <Perihal />
        </Formulir>
      )}
    </Dialog>
  );
}

function DialogUbah({ n, tutup }: { n: NomorRingkas; tutup: () => void }) {
  const kabar = useKabar();
  return (
    <Dialog judul={`Ubah ${n.nomor}`} tutup={tutup}>
      <Formulir tombol="Simpan perubahan" batal={<Batal tutup={tutup} />} kirim={async (f) => {
        await api(`/admin/buku-nomor/${n.id}`, "PUT", Object.fromEntries(f));
        await segarkanSurat();
        kabar("Perubahan tersimpan");
        tutup();
      }}>
        <Perihal n={n} />
      </Formulir>
    </Dialog>
  );
}

function DialogBatal({ n, tutup }: { n: NomorRingkas; tutup: () => void }) {
  const kabar = useKabar();
  return (
    <Dialog judul="Batalkan nomor ini?" tutup={tutup}>
      <Formulir tombol="Batalkan nomor" batal={<Batal tutup={tutup} label="Tidak jadi" />} kirim={async (f) => {
        await api(`/admin/buku-nomor/${n.id}/batalkan`, "POST", { alasan: f.get("alasan") });
        await segarkanSurat();
        kabar("Nomor dibatalkan");
        tutup();
      }}>
        <p className="break-words">Nomor {n.nomor} tetap tercatat dan tidak dipakai lagi. Pembatalan tidak bisa diurungkan.</p>
        <Isian label="Alasan pembatalan" name="alasan" maxLength={300} />
      </Formulir>
    </Dialog>
  );
}
