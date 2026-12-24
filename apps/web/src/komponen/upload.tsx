import {
  akhiranFile, DAFTAR_MEDIA, type DokumenRinci, type DokumenSama, LABEL_MEDIA, LABEL_TIPE_FILE, type MediaPublikasi, namaTahunAkademik, TIPE_FILE, UKURAN_FILE_MAKS, UKURAN_FILE_MAKS_MB, ukuranFile,
} from "@pkim/shared";
import { FileText, FileUp } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, GalatPermintaan, upload } from "../lib/api.ts";
import { opsiSemester, segarkanArsip, useRuang } from "../lib/arsip.ts";
import { useAkun } from "../lib/data.ts";
import { namaSemester } from "../lib/semester.ts";
import { Bungkus, Dialog, Formulir, Isian, Pilihan, useKabar } from "./dasar.tsx";

const SEMUA_TIPE = Object.keys(TIPE_FILE);
function PilihFile({ mati, tipe = SEMUA_TIPE, petunjuk = `${LABEL_TIPE_FILE}, paling besar ${UKURAN_FILE_MAKS_MB} MB` }: { mati: boolean; tipe?: string[]; petunjuk?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [diAtas, setDiAtas] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <Bungkus label="File" name="file" petunjuk={petunjuk}>
      {(p) => (
        <div
          className={`relative flex min-h-28 items-center gap-4 rounded-kotak border-2 border-dashed px-5 py-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-biru ${
            diAtas ? "border-biru bg-kabut" : p["aria-invalid"] ? "border-bahaya" : "border-[#7f8ca3] hover:border-biru"}`}
          onDragOver={(e) => { e.preventDefault(); setDiAtas(true); }}
          onDragLeave={() => setDiAtas(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDiAtas(false);
            if (mati || !e.dataTransfer.files.length || !ref.current) return;
            ref.current.files = e.dataTransfer.files;
            setFile(ref.current.files[0] ?? null);
          }}
        >
          {file ? <FileText aria-hidden className="size-8 shrink-0 text-biru" /> : <FileUp aria-hidden className="size-8 shrink-0 text-biru" />}
          <span className="min-w-0">
            <span className="block font-semibold break-words">{file ? file.name : "Pilih file"}</span>
            {file ? <span className="block text-redup">{ukuranFile(file.size)}, bisa diganti</span>
              : <span className="block text-redup pointer-coarse:hidden">atau tarik file ke kotak ini</span>}
          </span>
          {/* Input asli menutupi seluruh kotak, jadi klik, keyboard, dan pembaca layar tetap bekerja */}
          <input {...p} ref={ref} type="file" name="file" disabled={mati} className="absolute inset-0 cursor-pointer opacity-0"
            accept={tipe.map((a) => `.${a}`).join()} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
      )}
    </Bungkus>
  );
}

function periksa(file: FormDataEntryValue | null) {
  const tolak = (pesan: string) => new GalatPermintaan(422, "FILE", `${pesan}.`, { file: pesan });
  if (!(file instanceof File) || !file.name) throw tolak("Pilih file yang akan di-upload");
  if (!TIPE_FILE[akhiranFile(file.name)]) throw tolak(`File harus berupa ${LABEL_TIPE_FILE}`);
  if (file.size > UKURAN_FILE_MAKS) throw tolak(`Ukuran file paling besar ${UKURAN_FILE_MAKS_MB} MB, file ini ${ukuranFile(file.size)}`);
}

function Kemajuan({ persen }: { persen: number | null }) {
  if (persen === null) return null;
  return (
    <div role="status">
      <div aria-hidden className="h-2 bg-biru-langit/60"><div className="h-full bg-biru transition-[width]" style={{ width: `${persen}%` }} /></div>
      <p className="mt-1.5 text-redup">{persen < 100 ? `Meng-upload, ${persen}%` : "Memeriksa file…"}</p>
    </div>
  );
}

/** Upload satu file ke satu alamat, untuk template dan surat bertanda tangan. */
export function DialogKirimFile<T>({ judul, jalur, tipe, petunjuk, tombol = "Upload", tutup, sebelum, selesai, children }: {
  judul: string; jalur: string; tipe: string[]; petunjuk: string; tombol?: string; tutup: () => void;
  /** Memeriksa isian lain sebelum file dikirim. Lempar GalatPermintaan bila ada yang salah. */
  sebelum?: (isi: FormData) => unknown;
  selesai: (hasil: T, isi: FormData) => Promise<unknown>; children?: ReactNode;
}) {
  const [persen, setPersen] = useState<number | null>(null);
  const pembatal = useRef<AbortController>(null);
  useEffect(() => () => pembatal.current?.abort(), []);
  return (
    <Dialog judul={judul} tutup={tutup}>
      <Formulir
        tombol={tombol}
        batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
        kirim={async (isi) => {
          periksa(isi.get("file"));
          sebelum?.(isi);
          pembatal.current = new AbortController();
          setPersen(0);
          try {
            await selesai(await upload<T>(jalur, isi, setPersen, pembatal.current.signal), isi);
            tutup();
          } finally {
            setPersen(null);
          }
        }}
      >
        {children}
        <PilihFile mati={persen !== null} tipe={tipe} petunjuk={petunjuk} />
        <Kemajuan persen={persen} />
      </Formulir>
    </Dialog>
  );
}

interface DokumenBaru {
  jalur: string;
  jenis: { id: string; nama: string; perSemester: boolean; publikasi: boolean }[];
  /** Isian tersembunyi yang ikut dikirim. */
  tambahan?: Record<string, string>;
  /** Ditambahkan di belakang nama jenis sebagai usulan judul. */
  konteks?: string;
  /** Cara memakai dokumen yang sudah ada di tempat ini, bila filenya ternyata sama. */
  pakai?: { jalur: "kelas" | "kegiatan"; isi: object; tempat: string };
  denganTautan?: boolean;
}
export type TujuanUpload = DokumenBaru | { dokumenId: string; nomorBerikut: number };

/** Untuk Tabel 29 DKPS. */
export function IsianPublikasi({ mati, awal }: { mati?: boolean; awal?: { media: MediaPublikasi | null; tahunTerbit: number | null } }) {
  const tahunIni = useAkun().semesterAktif?.tahunMulai ?? new Date().getFullYear();
  const tahun = [...new Set([...Array.from({ length: 7 }, (_, i) => tahunIni + 1 - i), awal?.tahunTerbit ?? tahunIni])].sort((a, b) => b - a);
  return (
    <>
      <Pilihan label="Jenis media (opsional)" name="mediaPublikasi" defaultValue={awal?.media ?? ""} disabled={mati} petunjuk="Dipakai untuk rekap akreditasi. Kosongkan untuk buku dan karya lain">
        <option value="">Belum dipilih</option>
        {DAFTAR_MEDIA.map((m) => <option key={m} value={m}>{LABEL_MEDIA[m]}</option>)}
      </Pilihan>
      <Pilihan label="Terbit di tahun akademik" name="tahunTerbit" defaultValue={awal ? awal.tahunTerbit ?? "" : tahunIni} disabled={mati}>
        <option value="">Belum dipilih</option>
        {tahun.map((t) => <option key={t} value={t}>{namaTahunAkademik(t)}</option>)}
      </Pilihan>
    </>
  );
}

function PilihSemester({ mati }: { mati: boolean }) {
  const semester = useQuery(opsiSemester).data;
  if (!semester) return <p role="status" className="text-redup">Memuat semester…</p>;
  return (
    <Pilihan label="Semester" name="semesterId" defaultValue={semester.find((s) => s.aktif)?.id ?? ""} disabled={mati}>
      <option value="" disabled>Pilih semester</option>
      {semester.map((s) => <option key={s.id} value={s.id}>{namaSemester(s)}</option>)}
    </Pilihan>
  );
}

export function DialogUpload({ tujuan, tutup, selesai }: { tujuan: TujuanUpload; tutup: () => void; selesai?: (d: DokumenRinci) => void }) {
  const kabar = useKabar();
  const ruang = useRuang();
  const [persen, setPersen] = useState<number | null>(null);
  const [sama, setSama] = useState<{ d: DokumenSama; isi: FormData } | null>(null);
  const pembatal = useRef<AbortController>(null);
  const baru = "jalur" in tujuan ? tujuan : null;
  const [jenisId, setJenisId] = useState(baru?.jenis[0]?.id);
  useEffect(() => () => pembatal.current?.abort(), []);

  const beres = async (d: DokumenRinci, pesan: string) => {
    await segarkanArsip();
    kabar(pesan);
    tutup();
    selesai?.(d);
  };
  async function kirim(isi: FormData) {
    periksa(isi.get("file"));
    if (!isi.has("ajukan")) isi.set("ajukan", "ya");
    pembatal.current = new AbortController();
    setPersen(0);
    try {
      const jalur = "jalur" in tujuan ? tujuan.jalur : `/dokumen/${tujuan.dokumenId}/versi`;
      const d = await upload<DokumenRinci>(jalur, isi, setPersen, pembatal.current.signal);
      await beres(d, isi.get("ajukan") === "ya" ? "Dokumen diajukan untuk diperiksa" : "Dokumen tersimpan sebagai draf");
    } catch (e) {
      if (!(e instanceof GalatPermintaan)) throw e;
      if (e.dokumenSama) return setSama({ d: e.dokumenSama, isi });
      if (e.kode !== "DIBATALKAN") throw e;
    } finally {
      setPersen(null);
    }
  }

  const jenis = baru?.jenis.find((j) => j.id === jenisId);
  const nama = jenis?.nama ?? "";
  const sibuk = persen !== null;
  const kemajuan = <Kemajuan persen={persen} />;
  return (
    <Dialog judul={baru ? (baru.jenis.length === 1 ? `Upload ${nama}` : "Upload dokumen lain") : `Upload versi ${(tujuan as { nomorBerikut: number }).nomorBerikut}`} tutup={tutup}>
      {sama ? (
        <Formulir
          key="sama"
          tombol={sama.d.bisaDipakai ? "Pakai dokumen itu" : "Tetap upload"}
          batal={<button type="button" className="tombol tombol-biasa" onClick={() => setSama(null)} disabled={sibuk}>Pilih file lain</button>}
          kirim={async () => {
            const pakai = baru?.pakai;
            if (pakai && sama.d.bisaDipakai)
              return beres(await api<DokumenRinci>(`/dokumen/${sama.d.id}/${pakai.jalur}`, "POST", pakai.isi), `Dokumen dipakai di ${pakai.tempat}`);
            sama.isi.set("tetapUpload", "ya");
            await kirim(sama.isi);
          }}
        >
          <p>
            File yang sama persis sudah ada di <Link to={`${ruang}/arsip/${sama.d.id}`} className="tautan">{sama.d.judul}</Link>.{" "}
            {sama.d.bisaDipakai
              ? "Satu dokumen bisa dipakai di beberapa tempat, jadi tidak perlu di-upload lagi."
              : "Tetap upload hanya bila memang diperlukan."}
          </p>
          {kemajuan}
        </Formulir>
      ) : (
        <Formulir
          key="file"
          tombol="Upload dan ajukan"
          batal={
            sibuk
              ? <button type="button" className="tombol tombol-biasa" onClick={() => pembatal.current?.abort()}>Batalkan upload</button>
              : <>
                  <button className="tombol tombol-biasa" name="ajukan" value="tidak">Simpan sebagai draf</button>
                  <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>
                </>
          }
          kirim={kirim}
        >
          {baru && baru.jenis.length > 1 && (
            <Pilihan label="Jenis dokumen" name="jenisId" value={jenisId} onChange={(e) => setJenisId(e.target.value)}>
              {baru.jenis.map((j) => <option key={j.id} value={j.id}>{j.nama}</option>)}
            </Pilihan>
          )}
          {baru?.jenis.length === 1 && <input type="hidden" name="jenisId" value={jenisId} />}
          <PilihFile mati={sibuk} />
          {baru && <Isian key={jenisId} label="Judul" name="judul" defaultValue={`${nama} ${baru.konteks ?? ""}`.trim().slice(0, 180)} maxLength={180} readOnly={sibuk} />}
          {Object.entries(baru?.tambahan ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          {jenis?.publikasi && <IsianPublikasi mati={sibuk} />}
          {jenis?.perSemester && <PilihSemester mati={sibuk} />}
          {baru?.denganTautan && (
            <Isian label="Link atau DOI (opsional)" name="tautan" inputMode="url" maxLength={480} readOnly={sibuk}
              petunjuk="Misalnya DOI artikel, atau link video di YouTube atau Google Drive" />
          )}
          {!baru && <p className="text-redup">Versi sebelumnya tetap tersimpan dan bisa dibuka.</p>}
          {kemajuan}
        </Formulir>
      )}
    </Dialog>
  );
}
