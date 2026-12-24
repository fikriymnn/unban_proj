import { type BeritaRingkas, LABEL_STATUS_BERITA, type StatusBerita } from "@pkim/shared";
import { Check, Clock, type LucideIcon, PenLine, Undo2 } from "lucide-react";
import { Link } from "react-router";
import { useRuang } from "../lib/arsip.ts";
import { jalurBerita } from "../lib/berita.ts";
import { waktu } from "../lib/format.ts";
import type { Asal } from "./dasar.tsx";

const RUPA: Record<StatusBerita, { ikon: LucideIcon; teks: string }> = {
  DRAF: { ikon: PenLine, teks: "text-redup" },
  DIAJUKAN: { ikon: Clock, teks: "text-biru" },
  DIKEMBALIKAN: { ikon: Undo2, teks: "text-bahaya" },
  TERBIT: { ikon: Check, teks: "text-sukses" },
};
export function BarisBerita({ b, asal }: { b: BeritaRingkas; asal: Asal }) {
  const ruang = useRuang();
  const { ikon: Ikon, teks } = RUPA[b.status];
  return (
    <li className="border-b border-garis">
      <Link to={`${jalurBerita(ruang)}/${b.id}`} state={{ asal }} className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-3.5 hover:bg-kabut sm:grid-cols-[1fr_14rem] sm:items-center">
        <span className="min-w-0">
          <span className="block font-semibold break-words">{b.judul}</span>
          <span className="line-clamp-2 break-words text-redup">
            {b.status === "DIKEMBALIKAN" && b.milikSaya ? b.catatan : ruang === "/portal/admin" ? b.penulis : b.ringkasan}
          </span>
        </span>
        <span>
          <span className={`inline-flex items-center gap-1.5 font-semibold ${teks}`}><Ikon aria-hidden className="size-4.5 shrink-0" />{LABEL_STATUS_BERITA[b.status]}</span>
          <span className="block text-base text-redup">{waktu((b.status === "TERBIT" && b.terbitPada) || (b.status === "DIAJUKAN" && b.diajukanPada) || b.diubahPada)}</span>
        </span>
      </Link>
    </li>
  );
}
