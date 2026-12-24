import type { MataKuliahPublik } from "@pkim/shared";
import { fileDokumen } from "../lib/website.ts";

/*
 * Tinggi setiap kotak mengikuti SKS-nya; satuannya cukup besar supaya nama tiga baris tetap muat
 * di 2 SKS. Warnanya makin pekat tiap semester, seperti deret larutan dari yang encer.
 */
const PEKAT = [
  "bg-[#d3e4f4]", "bg-[#bad5ee]", "bg-[#9fc5e8]", "bg-[#80b1dd]",
  "bg-[#2f73b3] text-white", "bg-biru text-white", "bg-[#14467a] text-white", "bg-biru-tua text-white",
];
export const warnaSemester = (n: number) => PEKAT[Math.min(n, PEKAT.length) - 1]!;

export function perSemester(daftar: MataKuliahPublik[]) {
  return Array.from({ length: Math.max(0, ...daftar.map((m) => m.semesterKe)) }, (_, i) => {
    const isi = daftar.filter((m) => m.semesterKe === i + 1);
    return { ke: i + 1, isi, sks: isi.reduce((n, m) => n + m.sks, 0) };
  }).filter((s) => s.isi.length);
}

export function PetaKurikulum({ daftar }: { daftar: MataKuliahPublik[] }) {
  return (
    <ol className="grid [--sks:1.5rem] sm:[--sks:2.4rem] xl:[--sks:2.95rem] gap-x-1.5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
      {perSemester(daftar).map((s) => (
        <li key={s.ke} className="min-w-0">
          <h2 className="text-xl!">Semester {s.ke}</h2>
          <p className="mb-3 text-[0.9375rem] text-redup">{s.sks} SKS</p>
          <ul className="space-y-1">
            {s.isi.map((m) => (
              <li key={m.kode} style={{ minHeight: `calc(${m.sks} * var(--sks))` }} className={`flex items-baseline justify-between gap-x-4 px-3 py-1.5 sm:flex-col sm:items-start sm:justify-start ${warnaSemester(s.ke)}`}>
                <span className="text-[1.0625rem] leading-tight font-semibold xl:text-base xl:leading-tight">{m.nama.replace(/ (I+)$/, "\u00a0$1")}</span>
                <span className="shrink-0 text-[0.9375rem] max-sm:flex max-sm:flex-row-reverse max-sm:gap-3 sm:mt-0.5">
                  {m.sks} SKS{m.rpsId && <> <a href={fileDokumen(m.rpsId)} aria-label={`Download RPS ${m.nama}`} className="sm:ml-2 font-semibold underline underline-offset-4">RPS</a></>}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/** Bentuk ringkas tanpa tulisan untuk beranda. */
export function DeretKurikulum({ daftar }: { daftar: MataKuliahPublik[] }) {
  return (
    <div aria-hidden className="flex h-64 items-end gap-1 sm:h-80 sm:gap-1.5">
      {perSemester(daftar).map((s) => (
        <div key={s.ke} className="flex h-full flex-1 flex-col justify-end gap-0.5 sm:gap-1">
          {s.isi.map((m) => <span key={m.kode} title={m.nama} style={{ height: `${m.sks * 3.9}%` }} className={`block shrink-0 ${warnaSemester(s.ke)}`} />)}
          <span className="pt-1 text-center text-redup">{s.ke}</span>
        </div>
      ))}
    </div>
  );
}
