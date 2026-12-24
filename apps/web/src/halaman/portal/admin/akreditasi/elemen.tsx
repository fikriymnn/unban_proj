import { type ElemenRinci, LABEL_STATUS_ELEMEN, type StatusElemen } from "@pkim/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, CircleDashed, CircleSlash, FileCheck, type LucideIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { type Asal, Bungkus, Dialog, Formulir, GagalMemuat, Halaman, Memuat, Pemberitahuan, useKabar } from "../../../../komponen/dasar.tsx";
import { BarisDokumen, konteksDokumen } from "../../../../komponen/dokumen.tsx";
import { DialogUpload } from "../../../../komponen/upload.tsx";
import { api, GalatPermintaan } from "../../../../lib/api.ts";
import { opsiCari, opsiJenis, segarkanArsip } from "../../../../lib/arsip.ts";
import { BUKTI, BUKU_3, opsiElemen } from "../../../../lib/bukti.ts";
import { AKREDITASI } from "../../../../lib/evaluasi.ts";
import { namaSemester } from "../../../../lib/semester.ts";
import { RUPA_ELEMEN } from "./bukti.tsx";

export function HalamanElemen() {
  const { nomor = "" } = useParams();
  const q = useQuery(opsiElemen(nomor));
  const asal = (useLocation().state as { asal?: Asal } | null)?.asal ?? { ke: BUKTI, label: "Peta bukti" };
  if (q.isPending) return <Halaman judul="Elemen akreditasi" kembali={asal}><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Elemen tidak bisa dibuka" kembali={asal}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi key={nomor} e={q.data} asal={asal} />;
}

const IKON: Record<StatusElemen, LucideIcon> = { KOSONG: CircleDashed, ADA_BUKTI: FileCheck, CUKUP: Check, BELUM_BERLAKU: CircleSlash };
type JenisDialog = "cukup" | "belum" | "upload" | "arsip";

function Isi({ e, asal }: { e: ElemenRinci; asal: Asal }) {
  const kabar = useKabar();
  const [dialog, setDialog] = useState<JenisDialog | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const jenis = useQuery(opsiJenis).data?.filter((j) => j.modul === "PRODI" && j.aktif) ?? [];
  const tutup = () => setDialog(null);
  const alamat = `/admin/bukti/${e.nomor}`;
  const kirim = async (jalur: string, metode: string, isi: unknown, pesan: string) => {
    await api(jalur, metode, isi);
    await segarkanArsip();
    tutup();
    kabar(pesan);
  };
  const jalankan = async (kerja: () => Promise<unknown>) => {
    setSibuk(true);
    setGalat(null);
    try {
      await kerja();
    } catch (x) {
      setGalat((x as Error).message);
    } finally {
      setSibuk(false);
    }
  };
  const batalkan = (label: string) => (
    <button className="tombol tombol-biasa" disabled={sibuk}
      onClick={() => void jalankan(() => kirim(alamat, "PUT", { penilaian: null, catatan: "" }, "Status dihitung lagi dari dokumennya"))}>{label}</button>
  );
  const belumBerlaku = <button className="tombol tombol-biasa" onClick={() => setDialog("belum")}>Belum berlaku</button>;
  const cukup = <button className="tombol tombol-utama" onClick={() => setDialog("cukup")}>Tandai cukup</button>;
  const KEADAAN: Record<StatusElemen, { teks: ReactNode; aksi: ReactNode }> = {
    KOSONG: { teks: e.belum ? `Ada ${e.belum} dokumen, tetapi belum ada yang terverifikasi.` : "Belum ada dokumen untuk elemen ini.", aksi: belumBerlaku },
    ADA_BUKTI: { teks: "Bandingkan dokumennya dengan bukti yang diminta, lalu tandai cukup bila sudah lengkap.", aksi: <>{cukup}{belumBerlaku}</> },
    CUKUP: { teks: "Bila semua dokumen yang dinilai dihapus, tanda ini gugur sendiri.", aksi: <><button className="tombol tombol-biasa" onClick={() => setDialog("cukup")}>Ubah catatan</button>{batalkan("Batalkan tanda cukup")}</> },
    BELUM_BERLAKU: { teks: "Tidak dihitung sebagai elemen kosong.", aksi: <><button className="tombol tombol-biasa" onClick={() => setDialog("belum")}>Ubah alasan</button>{batalkan("Berlakukan lagi")}</> },
  };
  const Ikon = IKON[e.status];
  // Elemen evaluasi tidak punya jenis bawaan, jadi jenis evaluasi diri ditawarkan lebih dulu
  const pilihanJenis = e.jenisProdi.length ? jenis.filter((j) => e.jenisProdi.includes(j.id))
    : [...jenis].sort((a, b) => Number(b.id === "jenis-prodi-evaluasi") - Number(a.id === "jenis-prodi-evaluasi"));
  const jumlah = e.dokumen.length + e.kuesioner.length;

  return (
    <Halaman judul={`${e.nomor}. ${e.nama}`} kembali={asal} ket={`Kriteria ${e.kriteria.nomor}, ${e.kriteria.nama}`}>
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section aria-label="Status" className="flex gap-4">
            <span aria-hidden className={`grid size-11 shrink-0 place-items-center border-2 ${RUPA_ELEMEN[e.status]}`}><Ikon className="size-5" /></span>
            <div className="min-w-0 space-y-4">
              <div>
                <h2>{LABEL_STATUS_ELEMEN[e.status]}</h2>
                <p>{KEADAAN[e.status].teks}</p>
                {e.perluDinilaiUlang && <p className="mt-1">Elemen ini pernah ditandai cukup, tetapi dokumen yang dinilai waktu itu sudah tidak berlaku. Periksa lagi.</p>}
                {e.catatan && <p className="mt-2 whitespace-pre-line"><strong>{e.status === "BELUM_BERLAKU" ? "Alasan" : "Catatan"}:</strong> {e.catatan}</p>}
              </div>
              {galat && <Pemberitahuan>{galat}</Pemberitahuan>}
              <div className="flex flex-wrap gap-3">{KEADAAN[e.status].aksi}</div>
            </div>
          </section>
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <h2>Dokumen bukti</h2>
              <div className="flex flex-wrap gap-3">
                <button className="tombol tombol-biasa" onClick={() => setDialog("arsip")}>Ambil dari arsip</button>
                {pilihanJenis.length > 0 && <button className="tombol tombol-biasa" onClick={() => setDialog("upload")}>Upload dokumen</button>}
              </div>
            </div>
            <ul className="border-t border-garis">
              {e.kuesioner.map((k) => (
                <li key={k.id} className="border-b border-garis py-3.5">
                  <Link to={`${AKREDITASI}/kuesioner/${k.id}`} className="tautan">Hasil kuesioner {namaSemester(k.semester)}</Link>
                  <span className="block text-redup">Sudah terbit, dihitung sebagai bukti</span>
                </li>
              ))}
              {e.dokumen.map(({ dokumen: d, tambahan }) => (
                <BarisDokumen key={d.id} d={d} asal={{ ke: `${BUKTI}/${e.nomor}`, label: `Elemen ${e.nomor}` }}
                  ket={`${konteksDokumen(d)}. ${d.pemilik}${d.versiSah && d.versi.status !== "TERVERIFIKASI" ? `. Versi ${d.versiSah} tetap dihitung` : ""}`}
                  aksi={tambahan && (
                    <button className="tautan min-h-8" disabled={sibuk} aria-label={`Lepas ${d.judul} dari elemen ini`}
                      onClick={() => void jalankan(() => kirim(`${alamat}/dokumen/${d.id}`, "DELETE", undefined, "Dokumen dilepas dari elemen ini"))}>Lepas dari elemen ini</button>
                  )} />
              ))}
              {!jumlah && <li className="py-4 text-redup">Belum ada. Dokumen yang jenisnya cocok akan muncul di sini dengan sendirinya.</li>}
            </ul>
          </section>
        </div>
        <aside className="space-y-6 self-start bg-kabut p-6">
          <section>
            <h2 className="mb-2">Bukti yang diminta</h2>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-biru">
              {e.bukti.replace(/\.$/, "").split("; ").map((b) => <li key={b}>{b[0]!.toUpperCase() + b.slice(1)}</li>)}
            </ul>
            <p className="mt-4 text-redup">Ringkasan. Lengkapnya di <a href={BUKU_3} target="_blank" rel="noreferrer" className="tautan">Buku 3 LAMDIK</a> halaman {e.halaman}.</p>
          </section>
          <nav aria-label="Elemen lain" className="flex justify-between gap-4 border-t border-garis pt-4">
            {e.nomor > 1 ? <Link to={`${BUKTI}/${e.nomor - 1}`} state={{ asal }} className="tautan">Elemen {e.nomor - 1}</Link> : <span />}
            {e.nomor < 65 && <Link to={`${BUKTI}/${e.nomor + 1}`} state={{ asal }} className="tautan">Elemen {e.nomor + 1}</Link>}
          </nav>
        </aside>
      </div>
      {(dialog === "cukup" || dialog === "belum") && (
        <Dialog judul={dialog === "cukup" ? "Tandai bukti sudah cukup" : "Tandai belum berlaku"} tutup={tutup}>
          <Formulir tombol={dialog === "cukup" ? "Tandai cukup" : "Tandai belum berlaku"} batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
            kirim={(f) => kirim(alamat, "PUT", { penilaian: dialog === "cukup" ? "CUKUP" : "BELUM_BERLAKU", catatan: f.get("catatan") }, "Status elemen tersimpan")}>
            <Bungkus label={dialog === "cukup" ? "Catatan (opsional)" : "Alasan"} name="catatan" petunjuk={dialog === "belum" ? "Misalnya: belum ada lulusan" : undefined}>
              {(p) => <textarea {...p} name="catatan" rows={3} maxLength={1000} defaultValue={e.catatan ?? ""} className="isian" />}
            </Bungkus>
          </Formulir>
        </Dialog>
      )}
      {dialog === "upload" && (
        <DialogUpload tutup={tutup} tujuan={{ jalur: "/admin/dokumen-prodi", jenis: pilihanJenis, denganTautan: true, tambahan: { elemen: String(e.nomor) } }} />
      )}
      {dialog === "arsip" && <DialogArsip e={e} tutup={tutup} pilih={(dokumenId) => kirim(`${alamat}/dokumen`, "POST", { dokumenId }, "Dokumen ditambahkan sebagai bukti")} />}
    </Halaman>
  );
}

function DialogArsip({ e, tutup, pilih }: { e: ElemenRinci; tutup: () => void; pilih: (id: string) => Promise<void> }) {
  const [kata, setKata] = useState("");
  const [cari, setCari] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCari(kata.trim()), 300);
    return () => clearTimeout(t);
  }, [kata]);
  const q = useQuery({ ...opsiCari(new URLSearchParams(cari ? { cari } : {})), placeholderData: keepPreviousData });
  const sudah = new Set(e.dokumen.map((d) => d.dokumen.id));
  const pilihan = q.data?.dokumen.filter((d) => !sudah.has(d.id)) ?? [];
  return (
    <Dialog judul="Ambil dari arsip" tutup={tutup}>
      <Formulir tombol="Jadikan bukti" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={async (f) => {
        const id = f.get("dokumenId");
        if (typeof id !== "string") throw new GalatPermintaan(422, "BELUM_DIPILIH", "Pilih dulu dokumennya.");
        await pilih(id);
      }}>
        <p>Satu dokumen bisa menjadi bukti beberapa elemen, tanpa di-upload ulang.</p>
        <input type="search" aria-label="Cari dokumen" placeholder="Cari judul, jenis, atau pemilik" className="isian" value={kata} maxLength={100}
          onChange={(x) => setKata(x.target.value)} onKeyDown={(x) => x.key === "Enter" && x.preventDefault()} />
        {q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : !q.data ? <Memuat /> : (
          <fieldset className="max-h-72 overflow-y-auto border-y border-garis">
            <legend className="sr-only">Dokumen</legend>
            {pilihan.map((d) => (
              <label key={d.id} className="flex items-start gap-3 border-b border-garis px-1 py-2.5 last:border-b-0 hover:bg-kabut">
                <input type="radio" name="dokumenId" value={d.id} className="mt-1 size-5 shrink-0 accent-biru" />
                <span className="min-w-0"><span className="block font-semibold break-words">{d.judul}</span><span className="block text-base text-redup">{konteksDokumen(d)}. {d.pemilik}</span></span>
              </label>
            ))}
            {!pilihan.length && <p className="py-4 text-redup">Tidak ada dokumen lain yang cocok.</p>}
          </fieldset>
        )}
        {q.data && q.data.jumlah > q.data.dokumen.length && <p className="text-redup">Menampilkan {q.data.dokumen.length} dari {q.data.jumlah}. Tulis kata kunci untuk mempersempit.</p>}
      </Formulir>
    </Dialog>
  );
}
