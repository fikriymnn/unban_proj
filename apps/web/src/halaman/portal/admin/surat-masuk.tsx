import {
  BISA_DITAMPILKAN, DAFTAR_STATUS_MASUK, hariIni, LABEL_STATUS_MASUK, type StatusMasuk, type SuratMasukRinci, type SuratMasukRingkas, ukuranFile,
} from "@pkim/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, Clock, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { type Asal, Bungkus, Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Tab, useKabar } from "../../../komponen/dasar.tsx";
import { KotakCari, PilihSaringan, PindahHalaman, useSaringan } from "../../../komponen/saringan.tsx";
import { DialogKirimFile } from "../../../komponen/upload.tsx";
import { api } from "../../../lib/api.ts";
import { tanggal, waktu } from "../../../lib/format.ts";
import { opsiMasuk, opsiSuratMasuk, segarkanSurat, SURAT_MASUK, TAB_SURAT } from "../../../lib/surat.ts";

const RUPA = { BELUM: [Clock, "text-biru"], SELESAI: [Check, "text-sukses"], SAMPAH: [Trash2, "text-redup"] } as const;
function LabelMasuk({ status }: { status: StatusMasuk }) {
  const [Ikon, warna] = RUPA[status];
  return <span className={`inline-flex items-center gap-1.5 font-semibold ${warna}`}><Ikon aria-hidden className="size-4.5 shrink-0" />{LABEL_STATUS_MASUK[status]}</span>;
}
const TIPE = ["pdf", "jpg", "jpeg", "png"];
const PETUNJUK = "PDF hasil scan, atau foto JPG dan PNG yang jelas terbaca";

function IsianSurat({ s }: { s?: SuratMasukRingkas }) {
  return (
    <>
      <Isian label="Asal surat" name="asal" defaultValue={s?.asal} maxLength={200} petunjuk="Lembaga atau orang yang mengirim" />
      <Isian label="Perihal" name="perihal" defaultValue={s?.perihal} maxLength={300} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Isian label="Tanggal diterima" name="tanggalTerima" type="date" max={hariIni()} defaultValue={s?.tanggalTerima ?? hariIni()} />
        <Isian label="Tanggal surat (opsional)" name="tanggalSurat" type="date" max={hariIni()} defaultValue={s?.tanggalSurat ?? ""} />
      </div>
      <Isian label="Nomor surat (opsional)" name="nomor" defaultValue={s?.nomor ?? ""} maxLength={120} petunjuk="Nomor dari pengirim" />
    </>
  );
}

export function DaftarSuratMasuk() {
  const saringan = useSaringan();
  const { pathname, search } = useLocation();
  const pergi = useNavigate();
  const kabar = useKabar();
  const q = useQuery({ ...opsiSuratMasuk(saringan.s), placeholderData: keepPreviousData });
  const [catat, setCatat] = useState(false);
  return (
    <Halaman judul="Persuratan" ket="Surat yang diterima prodi, beserta tindak lanjutnya"
      aksi={<button className="tombol tombol-terang" onClick={() => setCatat(true)}>Catat surat masuk</button>}>
      <Tab label="Bagian persuratan" isi={TAB_SURAT} />
      <div className="mb-5 grid gap-3 sm:flex sm:flex-wrap">
        <KotakCari label="Cari asal, nomor, atau perihal" saringan={saringan} />
        <PilihSaringan nama="status" label="Semua surat masuk" isi={DAFTAR_STATUS_MASUK.map((x) => [x, LABEL_STATUS_MASUK[x]])} saringan={saringan} />
      </div>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.jumlah === 0 ? (
        <div className="space-y-4 border-t border-garis py-6 text-redup">
          <p>{saringan.disaring ? "Tidak ada surat yang cocok." : "Belum ada surat masuk. Scan suratnya, lalu catat di sini supaya tindak lanjutnya tidak terlewat."}</p>
          {saringan.disaring && <button className="tombol tombol-biasa" onClick={saringan.hapus}>Hapus semua saringan</button>}
        </div>
      ) : (
        <div className={q.isPlaceholderData ? "opacity-60" : ""}>
          <p role="status" className="mb-2 text-redup">{q.data.jumlah} surat</p>
          <ul className="border-t border-garis">
            {q.data.surat.map((x) => (
              <li key={x.id} className="border-b border-garis">
                <Link to={`${SURAT_MASUK}/${x.id}`} state={{ asal: { ke: pathname + search, label: "Surat masuk" } }}
                  className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-3.5 hover:bg-kabut sm:grid-cols-[1fr_14rem] sm:items-center">
                  <span className="min-w-0 break-words"><span className="block font-semibold">{x.perihal}</span><span className="block text-redup">{x.asal}</span></span>
                  <span><LabelMasuk status={x.status} /><span className="block text-base text-redup">Diterima {tanggal(x.tanggalTerima)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <PindahHalaman d={q.data} saringan={saringan} />
        </div>
      )}
      {catat && (
        <DialogKirimFile<SuratMasukRinci> judul="Catat surat masuk" jalur="/admin/surat-masuk" tipe={TIPE} petunjuk={PETUNJUK} tombol="Catat surat" tutup={() => setCatat(false)}
          selesai={async (s) => { await segarkanSurat(); kabar("Surat masuk tercatat"); void pergi(`${SURAT_MASUK}/${s.id}`); }}>
          <IsianSurat />
        </DialogKirimFile>
      )}
    </Halaman>
  );
}

export function RinciSuratMasuk() {
  const { id = "" } = useParams();
  const q = useQuery(opsiMasuk(id));
  const asal = (useLocation().state as { asal?: Asal } | null)?.asal ?? { ke: SURAT_MASUK, label: "Surat masuk" };
  if (q.isPending) return <Halaman judul="Surat masuk" kembali={asal}><Memuat /></Halaman>;
  if (q.isError)
    return <Halaman judul="Surat tidak bisa dibuka" kembali={asal}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi s={q.data} asal={asal} />;
}

const alamatFile = (f: { id: string }) => `/api/v1/admin/surat-masuk/file/${f.id}`;

function Isi({ s, asal }: { s: SuratMasukRinci; asal: Asal }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const [dialog, setDialog] = useState<"ubah" | "file" | "hapus" | null>(null);
  const tutup = () => setDialog(null);
  const batal = <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>;
  const dibuang = s.status === "SAMPAH";
  const beres = async (pesan: string) => {
    await segarkanSurat();
    tutup();
    kabar(pesan);
  };
  return (
    <Halaman judul={s.perihal} kembali={asal} ket={s.asal} aksi={!dibuang && <button className="tombol tombol-terang" onClick={() => setDialog("ubah")}>Ubah info</button>}>
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section className="max-w-2xl">
            <h2 className="mb-1">{dibuang ? "Di tempat sampah" : "Tindak lanjut"}</h2>
            {dibuang ? (
              <>
                <p className="mb-4">Surat ini tidak tampil di daftar surat masuk. Pulihkan bila masih diperlukan.</p>
                <button className="tombol tombol-utama" onClick={() => void api(`/admin/surat-masuk/${s.id}/pulihkan`, "POST").then(() => beres("Surat dipulihkan")).catch((e: Error) => kabar(e.message))}>Pulihkan surat</button>
              </>
            ) : (
              <>
                <p className="mb-4 flex flex-wrap items-center gap-x-3"><LabelMasuk status={s.status} />{s.selesaiPada && <span className="text-redup">{waktu(s.selesaiPada)}</span>}</p>
                <Formulir
                  key={`${s.status}-${s.tindakLanjut}`}
                  tombol={s.status === "BELUM" ? "Tandai selesai" : "Simpan catatan"}
                  batal={<button className="tombol tombol-biasa" name="belum" value="ya">{s.status === "BELUM" ? "Simpan catatan saja" : "Buka lagi"}</button>}
                  kirim={async (f) => {
                    const selesai = !f.has("belum");
                    await api(`/admin/surat-masuk/${s.id}/tindak-lanjut`, "PUT", { tindakLanjut: f.get("tindakLanjut"), selesai });
                    await beres(selesai === (s.status === "SELESAI") ? "Catatan tersimpan" : selesai ? "Surat ditandai selesai" : "Surat dibuka lagi");
                  }}
                >
                  <Bungkus label="Catatan" name="tindakLanjut" petunjuk="Misalnya siapa yang ditugaskan, atau kapan dibalas">
                    {(p) => <textarea {...p} name="tindakLanjut" rows={4} maxLength={1000} defaultValue={s.tindakLanjut ?? ""} className="isian" />}
                  </Bungkus>
                </Formulir>
              </>
            )}
          </section>
          <section>
            <h2 className="mb-3">File</h2>
            <ul className="border-t border-garis">
              {s.file.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-garis py-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-semibold break-words">{f.namaAsli}</p>
                    <p className="text-redup">{s.file.length > 1 && `Versi ${f.versi}, `}{ukuranFile(f.ukuran)}, {waktu(f.waktu)}</p>
                  </div>
                  <div className="flex gap-2">
                    {BISA_DITAMPILKAN.has(f.mime) && (
                      <a href={`${alamatFile(f)}?tampil=1`} target="_blank" rel="noreferrer" className="tombol tombol-biasa" aria-label={`Buka file versi ${f.versi}`}>Buka file</a>
                    )}
                    <a href={alamatFile(f)} className="tombol tombol-biasa" aria-label={`Download versi ${f.versi}`}>Download</a>
                  </div>
                </li>
              ))}
            </ul>
            {!dibuang && <button className="tautan mt-3 min-h-11" onClick={() => setDialog("file")}>Ganti file</button>}
          </section>
        </div>
        <aside className="space-y-5 self-start bg-kabut p-6">
          <h2>Info surat</h2>
          <dl className="space-y-4">
            <Info label="Asal">{s.asal}</Info>
            <Info label="Diterima">{tanggal(s.tanggalTerima)}</Info>
            {s.nomor && <Info label="Nomor surat">{s.nomor}</Info>}
            {s.tanggalSurat && <Info label="Tanggal surat">{tanggal(s.tanggalSurat)}</Info>}
            <Info label="Dicatat oleh">{s.pencatat}, {waktu(s.dicatatPada)}</Info>
          </dl>
          {!dibuang && <button className="tombol tombol-bahaya" onClick={() => setDialog("hapus")}>Hapus surat</button>}
        </aside>
      </div>
      {dialog === "ubah" && (
        <Dialog judul="Ubah info surat" tutup={tutup}>
          <Formulir tombol="Simpan perubahan" batal={batal} kirim={async (f) => { await api(`/admin/surat-masuk/${s.id}`, "PUT", Object.fromEntries(f)); await beres("Perubahan tersimpan"); }}>
            <IsianSurat s={s} />
          </Formulir>
        </Dialog>
      )}
      {dialog === "file" && (
        <DialogKirimFile judul="Ganti file" jalur={`/admin/surat-masuk/${s.id}/file`} tipe={TIPE} petunjuk={PETUNJUK} tombol="Ganti file" tutup={tutup} selesai={() => beres("File diganti")}>
          <p>File sebelumnya tetap tersimpan sebagai versi lama.</p>
        </DialogKirimFile>
      )}
      {dialog === "hapus" && (
        <Dialog judul="Hapus surat ini?" tutup={tutup}>
          <Formulir tombol="Hapus surat" batal={batal} kirim={async () => {
            await api(`/admin/surat-masuk/${s.id}`, "DELETE");
            void pergi(asal.ke, { replace: true });
            await beres("Surat dipindahkan ke tempat sampah");
          }}>
            <p>Surat pindah ke tempat sampah dan masih bisa dipulihkan. Bukanya lewat saringan “Tempat sampah” di daftar surat masuk.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}

const Info = ({ label, children }: { label: string; children: ReactNode }) => <div><dt className="text-redup">{label}</dt><dd className="break-words">{children}</dd></div>;
