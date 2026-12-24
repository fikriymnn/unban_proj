import { type SuratRinci, ukuranFile } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import {
  type Asal, Bungkus, Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Pemberitahuan, useKabar,
} from "../../../komponen/dasar.tsx";
import { Perjalanan } from "../../../komponen/surat.tsx";
import { DialogKirimFile } from "../../../komponen/upload.tsx";
import { api, GalatPermintaan } from "../../../lib/api.ts";
import { useRuang } from "../../../lib/arsip.ts";
import { tanggal, waktu } from "../../../lib/format.ts";
import { opsiSurat, PENGATURAN_NOMOR, segarkanSurat } from "../../../lib/surat.ts";

export function RinciSurat() {
  const { id = "" } = useParams();
  const q = useQuery(opsiSurat(id));
  const ruang = useRuang();
  const asal = (useLocation().state as { asal?: Asal } | null)?.asal ?? { ke: `${ruang}/surat`, label: ruang === "/portal/admin" ? "Persuratan" : "Surat" };
  if (q.isPending) return <Halaman judul="Surat" kembali={asal}><Memuat /></Halaman>;
  if (q.isError)
    return <Halaman judul="Surat tidak bisa dibuka" kembali={asal}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi s={q.data} asal={asal} admin={ruang === "/portal/admin"} />;
}

const alamatFile = (f: { id: string }) => `/api/v1/surat/file/${f.id}`;
type JenisDialog = "kembalikan" | "terbitkan" | "batalkan" | "tarik";

function Isi({ s, asal, admin }: { s: SuratRinci; asal: Asal; admin: boolean }) {
  const kabar = useKabar();
  const [dialog, setDialog] = useState<JenisDialog | null>(null);
  const [galat, setGalat] = useState<GalatPermintaan | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const tutup = () => setDialog(null);
  const fakultas = s.jalur === "FAKULTAS";
  const [file] = s.file;

  const kirim = async (jalur: string, isi: unknown, pesan: string) => {
    await api(jalur, "POST", isi);
    await segarkanSurat();
    tutup();
    kabar(pesan);
  };
  const jalankan = async (jalur: string, isi: unknown, pesan: string) => {
    setSibuk(true);
    setGalat(null);
    try {
      await kirim(jalur, isi, pesan);
    } catch (e) {
      setGalat(e as GalatPermintaan);
      void segarkanSurat();
    } finally {
      setSibuk(false);
    }
  };

  const tombol = (label: string, d: JenisDialog, gaya = "tombol-biasa") => <button className={`tombol ${gaya}`} onClick={() => setDialog(d)}>{label}</button>;
  const tarik = s.milikSaya && tombol("Tarik pengajuan", "tarik");
  const keadaanAdmin: Record<SuratRinci["status"], { teks: ReactNode; aksi?: ReactNode }> = {
    DIAJUKAN: {
      teks: s.masalah ?? (fakultas ? "Periksa isinya. Setelah disetujui, surat dibawa ke fakultas untuk diberi nomor." : "Periksa isinya. Begitu disetujui, surat langsung mendapat nomor."),
      aksi: (
        <>
          {s.sidik && (
            <button className="tombol tombol-utama" disabled={sibuk} onClick={() => void jalankan(`/admin/surat/${s.id}/setujui`, { sidik: s.sidik }, "Surat disetujui")}>
              {sibuk ? "Menyiapkan surat…" : "Setujui"}
            </button>
          )}
          {tombol("Kembalikan", "kembalikan")}
          {tarik}
        </>
      ),
    },
    DIKEMBALIKAN: { teks: <>Menunggu diperbaiki pemohon. Catatan: <span className="whitespace-pre-line">{s.catatan}</span></>, aksi: tarik },
    DISETUJUI: {
      teks: !s.fileSistem ? "Nomornya sudah tersimpan, tetapi file suratnya belum jadi. Coba buat lagi."
        : fakultas ? "Print surat ini dan ajukan ke fakultas. Setelah bernomor dan ditandatangani, upload hasil scan-nya."
        : "Print, tanda tangani, lalu upload hasil scan-nya. Pemohon baru bisa membuka surat setelah itu.",
      aksi: (
        <>
          {s.fileSistem ? (
            <>
              <a href={alamatFile(s.fileSistem)} className="tombol tombol-utama">Download untuk di-print</a>
              {tombol("Upload yang bertanda tangan", "terbitkan")}
            </>
          ) : (
            <button className="tombol tombol-utama" disabled={sibuk} onClick={() => void jalankan(`/admin/surat/${s.id}/buat-file`, {}, "File surat sudah jadi")}>Buat file surat</button>
          )}
          {tombol("Batalkan surat", "batalkan", "tombol-bahaya")}
        </>
      ),
    },
    TERBIT: {
      teks: "Pemohon dan semua yang namanya tercantum sudah bisa membuka surat ini.",
      aksi: <>{file && <TombolFile f={file} />}{tombol("Ganti file", "terbitkan")}{tombol("Batalkan surat", "batalkan", "tombol-bahaya")}</>,
    },
    BATAL: { teks: <>{s.nomor && !fakultas && "Nomornya tetap tercatat dan tidak dipakai lagi. "}Alasan: <span className="whitespace-pre-line">{s.catatan}</span></> },
    DITARIK: { teks: "Pemohon menarik surat ini sebelum disetujui." },
  };
  const keadaanPemohon: typeof keadaanAdmin = {
    DIAJUKAN: { teks: "Kaprodi akan memeriksa surat ini. Bila ada yang keliru, tarik dulu lalu ajukan yang baru.", aksi: tarik },
    DIKEMBALIKAN: {
      teks: <><strong>Catatan kaprodi:</strong> <span className="whitespace-pre-line">{s.catatan}</span></>,
      aksi: <><Link to="perbaiki" className="tombol tombol-utama">Perbaiki surat</Link>{tarik}</>,
    },
    DISETUJUI: { teks: `Surat sudah disetujui dan sedang ${fakultas ? "diproses di fakultas" : "ditandatangani"}. File-nya muncul di sini setelah selesai.` },
    TERBIT: { teks: "Surat sudah bisa dipakai. Kode QR di surat menunjukkan bahwa surat ini tercatat di prodi.", aksi: file && <TombolFile f={file} /> },
    BATAL: { teks: <>Surat ini tidak berlaku lagi.{s.catatan && <> Alasan: <span className="whitespace-pre-line">{s.catatan}</span></>}</> },
    DITARIK: { teks: "Surat ini sudah ditarik dan tidak diproses." },
  };
  const { teks, aksi } = (admin ? keadaanAdmin : keadaanPemohon)[s.status];

  return (
    <Halaman judul={s.jenis} kembali={asal} ket={s.nomor ? `Nomor ${s.nomor}` : admin ? s.pemohon : undefined}>
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section aria-label="Status" className="space-y-5">
            <Perjalanan s={s} />
            <p className="max-w-2xl break-words">{teks}</p>
            {galat && (
              <Pemberitahuan>
                {galat.message} {galat.kode === "NOMOR_BELUM_DIATUR" && <Link to={PENGATURAN_NOMOR} className="tautan">Atur nomor surat</Link>}
              </Pemberitahuan>
            )}
            {aksi && <div className="flex flex-wrap gap-3">{aksi}</div>}
          </section>
          {admin && s.sidik && s.bisaPratinjau && <Pratinjau id={s.id} sidik={s.sidik} />}
          {admin && s.file.length > 1 && (
            <section>
              <h2 className="mb-3">File bertanda tangan</h2>
              <ul className="border-t border-garis">
                {s.file.map((f) => (
                  <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-3">
                    <span className="min-w-0"><span className="font-semibold">Versi {f.versi}</span>, <span className="break-words">{f.namaAsli}</span>
                      <span className="block text-redup">{ukuranFile(f.ukuran)}, {waktu(f.waktu)}</span></span>
                    <a href={alamatFile(f)} className="tautan" aria-label={`Download versi ${f.versi}`}>Download</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="space-y-5 self-start bg-kabut p-6">
          <h2>Isi surat</h2>
          <dl className="space-y-4">
            <Info label="Pemohon">{s.pemohon}</Info>
            {s.tanggalSurat && <Info label="Tanggal surat">{tanggal(s.tanggalSurat)}</Info>}
            {s.isi.map((i) => <Info key={i.label} label={i.label}>{i.teks}</Info>)}
            {s.penyetuju && <Info label="Disetujui oleh">{s.penyetuju}</Info>}
          </dl>
          {s.tautanCek && <a href={s.tautanCek} target="_blank" rel="noreferrer" className="tautan inline-block">Halaman cek keaslian</a>}
          {s.arsip && (
            <div className="border-t border-garis pt-5">
              <h2 className="mb-1">Arsip</h2>
              {s.arsip.dokumenId ? <p>Tersimpan di <Link to={`/portal/admin/arsip/${s.arsip.dokumenId}`} className="tautan">{s.arsip.tujuan}</Link></p>
                : <p>{s.arsip.masalah ?? `Setelah terbit, masuk ke ${s.arsip.tujuan}.`}</p>}
            </div>
          )}
        </aside>
      </div>

      {dialog === "terbitkan" && (
        <DialogKirimFile judul="Upload surat bertanda tangan" jalur={`/admin/surat/${s.id}/terbitkan`} tipe={["pdf", "jpg", "jpeg", "png"]}
          petunjuk="PDF hasil scan, atau foto JPG dan PNG yang jelas terbaca" tombol={s.status === "TERBIT" ? "Ganti file" : "Terbitkan surat"} tutup={tutup}
          selesai={async () => { await segarkanSurat(); kabar(s.status === "TERBIT" ? "File surat diganti" : "Surat terbit"); }}>
          {fakultas && <Isian label="Nomor surat dari fakultas" name="nomorFakultas" defaultValue={s.nomor ?? ""} maxLength={100} />}
        </DialogKirimFile>
      )}
      {dialog === "kembalikan" && (
        <DialogAlasan judul="Kembalikan surat" label="Apa yang perlu diperbaiki?" name="catatan" tombol="Kembalikan ke pemohon" tutup={tutup}
          kirim={(catatan) => kirim(`/admin/surat/${s.id}/kembalikan`, { catatan }, "Surat dikembalikan ke pemohon")} />
      )}
      {dialog === "batalkan" && (
        <DialogAlasan judul="Batalkan surat ini?" label="Alasan pembatalan" name="alasan" tombol="Batalkan surat" tutup={tutup}
          ket={`Pembatalan tidak bisa diurungkan. ${s.nomor && !fakultas ? `Nomor ${s.nomor} tetap tercatat dan tidak dipakai lagi. ` : ""}Bila QR di surat dipindai, hasilnya "Dibatalkan".`}
          kirim={(alasan) => kirim(`/admin/surat/${s.id}/batalkan`, { alasan }, "Surat dibatalkan")} />
      )}
      {dialog === "tarik" && (
        <Dialog judul="Tarik pengajuan ini?" tutup={tutup}>
          <Formulir tombol="Tarik pengajuan" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
            kirim={() => kirim(`/surat/${s.id}/tarik`, {}, "Pengajuan ditarik")}>
            <p>Surat tidak akan diproses. Bila masih diperlukan, ajukan surat baru.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}

const TombolFile = ({ f }: { f: SuratRinci["file"][number] }) => (
  <>
    <a href={`${alamatFile(f)}?tampil=1`} target="_blank" rel="noreferrer" className="tombol tombol-utama">Buka surat</a>
    <a href={alamatFile(f)} className="tombol tombol-biasa">Download</a>
  </>
);

const Info = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><dt className="text-redup">{label}</dt><dd className="break-words whitespace-pre-line">{children}</dd></div>
);

function DialogAlasan({ judul, label, name, tombol, ket, tutup, kirim }: {
  judul: string; label: string; name: string; tombol: string; ket?: string; tutup: () => void; kirim: (teks: string) => Promise<unknown>;
}) {
  return (
    <Dialog judul={judul} tutup={tutup}>
      <Formulir tombol={tombol} batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={(f) => kirim(String(f.get(name)))}>
        {ket && <p>{ket}</p>}
        <Bungkus label={label} name={name} petunjuk="Bisa dibaca pemohon">
          {(p) => <textarea {...p} name={name} rows={3} maxLength={500} className="isian" />}
        </Bungkus>
      </Formulir>
    </Dialog>
  );
}

/** Surat seperti yang akan tercetak. Dibuat LibreOffice di server, jadi perlu beberapa detik. */
function Pratinjau({ id, sidik }: { id: string; sidik: string }) {
  const alamat = `/api/v1/admin/surat/${id}/pratinjau`;
  const [pdf, setPdf] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ["pratinjau", id, sidik],
    queryFn: async () => {
      const res = await fetch(alamat);
      if (!res.ok) throw new GalatPermintaan(res.status, "", ((await res.json().catch(() => null)) as { pesan?: string } | null)?.pesan ?? "Pratinjau gagal dibuat.");
      return res.blob();
    },
    staleTime: Infinity, gcTime: 0, retry: false,
  });
  useEffect(() => {
    if (!q.data) return;
    const url = URL.createObjectURL(q.data);
    setPdf(url);
    return () => URL.revokeObjectURL(url);
  }, [q.data]);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2>Pratinjau</h2>
        {q.data && <a href={alamat} target="_blank" rel="noreferrer" className="tautan">Buka di tab baru</a>}
      </div>
      {q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} />
        : !pdf ? <p role="status" className="grid h-40 place-items-center bg-kabut text-redup">Menyusun pratinjau surat…</p>
        // Browser ponsel tidak menampilkan PDF di dalam halaman, jadi di sana hanya ada tautannya
        : <iframe title="Pratinjau surat" src={`${pdf}#toolbar=0&navpanes=0&view=FitH`} className="hidden h-[52rem] w-full border border-garis md:block" />}
    </section>
  );
}
