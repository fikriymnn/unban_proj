import { LABEL_STATUS_SURAT, type StatusSurat, type SuratRinci, type SuratRingkas } from "@pkim/shared";
import { Ban, Check, Clock, type LucideIcon, PenLine, Undo2, X } from "lucide-react";
import { Link } from "react-router";
import { useRuang } from "../lib/arsip.ts";
import { tanggal, waktu } from "../lib/format.ts";
import type { Asal } from "./dasar.tsx";

const RUPA: Record<StatusSurat, { ikon: LucideIcon; teks: string }> = {
  DIAJUKAN: { ikon: Clock, teks: "text-biru" },
  DIKEMBALIKAN: { ikon: Undo2, teks: "text-bahaya" },
  DISETUJUI: { ikon: PenLine, teks: "text-biru" },
  TERBIT: { ikon: Check, teks: "text-sukses" },
  BATAL: { ikon: Ban, teks: "text-bahaya" },
  DITARIK: { ikon: X, teks: "text-redup" },
};

export function LabelStatusSurat({ status }: { status: StatusSurat }) {
  const { ikon: Ikon, teks } = RUPA[status];
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${teks}`}>
      <Ikon aria-hidden className="size-4.5 shrink-0" />{LABEL_STATUS_SURAT[status]}
    </span>
  );
}

export function BarisSurat({ s, asal }: { s: SuratRingkas; asal: Asal }) {
  const ruang = useRuang();
  const catatan = s.status === "DIKEMBALIKAN" && ruang !== "/portal/admin" ? s.catatan : null;
  return (
    <li className="border-b border-garis">
      <Link to={`${ruang}/surat/${s.id}`} state={{ asal }} className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-3.5 hover:bg-kabut sm:grid-cols-[1fr_14rem] sm:items-center">
        <span className="min-w-0">
          <span className="block font-semibold break-words">{s.jenis}</span>
          <span className="line-clamp-2 break-words text-redup">
            {catatan ?? [s.nomor && `Nomor ${s.nomor}`, (!s.milikSaya || ruang === "/portal/admin") && s.pemohon].filter(Boolean).join(", ")}
          </span>
        </span>
        <span>
          <LabelStatusSurat status={s.status} />
          <span className="block text-base text-redup">{waktu(s.waktu)}</span>
        </span>
      </Link>
    </li>
  );
}

type Keadaan = "sudah" | "tunggu" | "belum" | "berhenti";
const PETAK: Record<Keadaan, string> = {
  sudah: "border-biru bg-biru text-white",
  tunggu: "border-biru-langit bg-biru-langit text-biru-tua",
  belum: "border-dashed border-garis bg-white",
  berhenti: "border-bahaya bg-white text-bahaya",
};
/** Perjalanan surat dalam tiga langkah, dengan tanggalnya bila sudah terlewati. */
export function Perjalanan({ s }: { s: SuratRinci }) {
  const lewat = s.status === "DISETUJUI" || s.status === "TERBIT" || s.status === "BATAL";
  const kapan = waktu(s.waktu);
  const langkah: { nama: string; ket?: string | null; keadaan: Keadaan; ikon?: LucideIcon }[] = [
    { nama: "Diajukan", ket: waktu(s.diajukanPada), keadaan: "sudah", ikon: Check },
    lewat ? { nama: "Disetujui", ket: s.tanggalSurat && tanggal(s.tanggalSurat), keadaan: "sudah", ikon: Check }
      : s.status === "DIAJUKAN" ? { nama: "Diperiksa kaprodi", ket: "Sedang menunggu", keadaan: "tunggu", ikon: Clock }
      : { nama: s.status === "DITARIK" ? "Ditarik" : "Perlu diperbaiki", ket: kapan, keadaan: "berhenti", ikon: RUPA[s.status].ikon },
    s.status === "TERBIT" ? { nama: "Terbit", ket: kapan, keadaan: "sudah", ikon: Check }
      : s.status === "BATAL" ? { nama: "Dibatalkan", ket: kapan, keadaan: "berhenti", ikon: Ban }
      : s.status === "DISETUJUI" ? { nama: "Ditandatangani", ket: "Sedang menunggu", keadaan: "tunggu", ikon: PenLine }
      : { nama: "Terbit", keadaan: "belum" },
  ];
  return (
    <ol className="grid grid-cols-3">
      {langkah.map(({ nama, ket, keadaan, ikon: Ikon }, i) => (
        <li key={nama} className="relative pr-3">
          {i < 2 && <span aria-hidden className={`absolute top-5 right-0 left-11 h-0.5 ${langkah[i + 1]!.keadaan === "belum" ? "bg-garis" : "bg-biru"}`} />}
          <span aria-hidden className={`relative mb-2 grid size-11 place-items-center border-2 ${PETAK[keadaan]}`}>{Ikon && <Ikon className="size-5" />}</span>
          <span className={`block leading-tight font-semibold ${keadaan === "belum" ? "text-redup" : keadaan === "berhenti" ? "text-bahaya" : ""}`}>{nama}</span>
          {ket && <span className="block text-base leading-snug text-redup">{ket}</span>}
        </li>
      ))}
    </ol>
  );
}
