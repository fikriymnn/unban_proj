import type { SemesterRingkas } from "@pkim/shared";
import { tanggal } from "../lib/format.ts";
import { namaSemester } from "../lib/semester.ts";

const MINGGU = 7 * 86_400_000;

export function SemesterBerjalan({ s }: { s: SemesterRingkas | null }) {
  if (!s) return <p className="text-redup">Belum ada semester aktif.</p>;
  const mulai = Date.parse(s.tanggalMulai);
  const selesai = Date.parse(s.tanggalSelesai) + 86_400_000;
  const kini = Date.now();
  const total = Math.ceil((selesai - mulai) / MINGGU);
  const ke = Math.floor((kini - mulai) / MINGGU) + 1;
  const ket = kini < mulai ? "Belum dimulai" : kini >= selesai ? "Sudah selesai" : `Minggu ke-${ke} dari ${total}`;
  const persen = Math.min(100, Math.max(0, ((kini - mulai) / (selesai - mulai)) * 100));
  return (
    <div>
      <p className="font-judul text-2xl">{namaSemester(s)}</p>
      <p className="mt-3 mb-1.5 font-semibold">{ket}</p>
      <div aria-hidden className="h-2 bg-biru-langit/60">
        <div className="h-full bg-biru" style={{ width: `${persen}%` }} />
      </div>
      <p className="mt-2 flex justify-between gap-4 text-base text-redup">
        <span>{tanggal(s.tanggalMulai)}</span>
        <span className="text-right">{tanggal(s.tanggalSelesai)}</span>
      </p>
    </div>
  );
}
