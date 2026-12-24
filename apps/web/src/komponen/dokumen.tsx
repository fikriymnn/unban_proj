import {
  type DokumenPerJenis, type DokumenRingkas, type KelasRingkas, LABEL_AKSES, LABEL_KEGIATAN, LABEL_STATUS_VERSI, type StatusVersi,
} from "@pkim/shared";
import { Check, Clock, LockKeyhole, type LucideIcon, PencilLine, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useRuang } from "../lib/arsip.ts";
import { waktu } from "../lib/format.ts";
import { namaSemester } from "../lib/semester.ts";
import type { Asal } from "./dasar.tsx";

const RUPA: Record<StatusVersi, { ikon: LucideIcon; teks: string; petak: string }> = {
  TERVERIFIKASI: { ikon: Check, teks: "text-sukses", petak: "border-biru bg-biru text-white" },
  DIAJUKAN: { ikon: Clock, teks: "text-biru", petak: "border-biru-langit bg-biru-langit text-biru-tua" },
  DIKEMBALIKAN: { ikon: Undo2, teks: "text-bahaya", petak: "border-bahaya bg-white text-bahaya" },
  DRAF: { ikon: PencilLine, teks: "text-redup", petak: "border-[#7f8ca3] bg-white text-redup" },
};

export function LabelStatus({ status }: { status: StatusVersi }) {
  const { ikon: Ikon, teks } = RUPA[status];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${teks}`}>
      <Ikon aria-hidden className="size-4.5 shrink-0" />{LABEL_STATUS_VERSI[status]}
    </span>
  );
}

/** Satu petak di daftar periksa. Tanpa status berarti dokumennya belum ada. */
export function Petak({ status }: { status: StatusVersi | null }) {
  const Ikon = status && RUPA[status].ikon;
  return (
    <span aria-hidden className={`grid size-11 shrink-0 place-items-center border-2 ${status ? RUPA[status].petak : "border-dashed border-garis"}`}>
      {Ikon && <Ikon className="size-5" />}
    </span>
  );
}

/** Deretan petak kecil: satu untuk tiap dokumen wajib, terisi sesuai kemajuannya. */
export function Kelengkapan({ k }: { k: KelasRingkas }) {
  const menunggu = k.masuk - k.terverifikasi;
  return (
    <div>
      <div aria-hidden className="mb-1 flex gap-1">
        {Array.from({ length: k.wajib }, (_, i) => (
          <span key={i} className={`h-4 max-w-9 flex-1 border-2 ${
            i < k.terverifikasi ? "border-biru bg-biru" : i < k.masuk ? "border-biru-langit bg-biru-langit" : "border-garis bg-white"}`} />
        ))}
      </div>
      <p className="text-base text-redup">
        {k.terverifikasi === k.wajib ? "Semua terverifikasi" : `${k.masuk} dari ${k.wajib} masuk${menunggu ? `, ${menunggu} menunggu` : ""}`}
      </p>
    </div>
  );
}

export function BarisKelas({ k, ke, asal }: { k: KelasRingkas; ke: string; asal?: Asal }) {
  return (
    <li className="border-b border-garis">
      <Link to={ke} state={asal && { asal }} className="-mx-2 grid gap-x-8 gap-y-2 px-2 py-4 hover:bg-kabut sm:grid-cols-[1fr_15rem] sm:items-center">
        <span className="min-w-0">
          <span className="block font-semibold">{k.mataKuliah.nama} ({k.nama})</span>
          <span className="block text-redup">{k.pengampu.map((p) => p.nama).join("; ")}</span>
        </span>
        <Kelengkapan k={k} />
      </Link>
    </li>
  );
}

/** "RPS, Ganjil 2026/2027" atau "Proposal (Penelitian)". */
export const jenisDokumen = (d: DokumenRingkas) => {
  const semester = d.semester ?? d.kelas[0]?.semester;
  return `${d.jenis.nama}${d.kegiatan[0] ? ` (${LABEL_KEGIATAN[d.kegiatan[0].jenis]})` : ""}${semester ? `, ${namaSemester(semester)}` : ""}`;
};
/** Ditambah tempat pemakaiannya, kecuali yang sudah tersebut di judul dokumen. */
export const konteksDokumen = (d: DokumenRingkas) =>
  [jenisDokumen(d), ...[...d.kelas.map((k) => k.label), ...d.kegiatan.map((k) => k.judul)].filter((tempat) => !d.judul.includes(tempat))].join(", ");

/** Keadaan terbaik di antara dokumen sejenis menentukan petaknya. */
const URUTAN: StatusVersi[] = ["TERVERIFIKASI", "DIAJUKAN", "DIKEMBALIKAN", "DRAF"];
const statusJenis = (dokumen: DokumenRingkas[]) =>
  URUTAN.find((s) => dokumen.some((d) => d.versi.status === s || (s === "TERVERIFIKASI" && d.versiSah))) ?? null;

/** Satu jenis dokumen beserta isinya, dengan tombol upload. */
export function BarisJenis({ jenis, dokumen, asal, tambah }: DokumenPerJenis & { asal: Asal; tambah: () => void }) {
  const ruang = useRuang();
  return (
    <li className="flex gap-4 border-b border-garis py-4">
      <Petak status={statusJenis(dokumen)} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="min-w-0 flex-1 basis-60">
          <h3 className="font-semibold">{jenis.nama}</h3>
          {dokumen.length === 0 && <p className="text-redup">Belum ada{jenis.selaluRahasia && ". Selalu rahasia"}</p>}
          {dokumen.map((d) => (
            <div key={d.id} className="mt-1">
              <Link to={`${ruang}/arsip/${d.id}`} state={{ asal }} className="tautan break-words">{d.judul}</Link>
              <p className="flex flex-wrap gap-x-3 text-redup">
                <LabelStatus status={d.versi.status} /> {d.semester && `${namaSemester(d.semester)}, versi`}{!d.semester && "Versi"} {d.versi.nomor}, {waktu(d.versi.waktu)}
              </p>
            </div>
          ))}
        </div>
        {jenis.aktif && <button className="tombol tombol-biasa" onClick={tambah} aria-label={`Upload ${jenis.nama}`}>{dokumen.length ? "Tambah" : "Upload"}</button>}
      </div>
    </li>
  );
}

/** `aksi` diletakkan di bawah barisnya, di luar link. */
export function BarisDokumen({ d, asal, ket, aksi }: { d: DokumenRingkas; asal: Asal; ket?: ReactNode; aksi?: ReactNode }) {
  const ruang = useRuang();
  return (
    <li className="border-b border-garis">
      <Link to={`${ruang}/arsip/${d.id}`} state={{ asal }} className={`-mx-2 grid gap-x-8 gap-y-1 px-2 py-3.5 hover:bg-kabut sm:grid-cols-[1fr_13rem] sm:items-center ${ket ? "" : "lg:grid-cols-[1fr_15rem_13rem]"}`}>
        <span className="min-w-0">
          <span className="block font-semibold break-words">{d.judul}</span>
          <span className="line-clamp-2 text-redup">{ket ?? konteksDokumen(d)}</span>
        </span>
        {!ket && <span className="text-redup sm:max-lg:col-start-1 sm:max-lg:row-start-2">{d.pemilik}</span>}
        <span>
          <LabelStatus status={d.versi.status} />
          <span className="flex items-center gap-1.5 text-base text-redup">
            {d.akses === "RAHASIA" && <LockKeyhole aria-label={LABEL_AKSES.RAHASIA} className="size-4" />}
            {waktu(d.versi.waktu)}
          </span>
        </span>
      </Link>
      {aksi && <div className="pb-2">{aksi}</div>}
    </li>
  );
}
