import type { ReactNode } from "react";

/* Dipakai halaman publik juga, jadi tidak mengambil nilai apa pun dari @pkim/shared. */

/** Dari Sangat baik ke Kurang, urutan kolom Tabel 5. `ke` adalah letaknya di data, yang urut dari Kurang. */
const TINGKAT = [
  { label: "Sangat baik", ke: 3, warna: "bg-biru-tua" }, { label: "Baik", ke: 2, warna: "bg-biru" }, { label: "Cukup", ke: 1, warna: "bg-[#84b1da]" }, { label: "Kurang", ke: 0, warna: "bg-[#d3dce7]" },
];
const persenTeks = (n: number) => `${String(n).replace(".", ",")}%`;
const Tanda = ({ warna }: { warna: string }) => <span aria-hidden className={`size-3 shrink-0 ${warna}`} />;

export function DaftarSebaran({ children }: { children: ReactNode }) {
  return (
    <div>
      <p aria-hidden className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-base text-redup">
        {TINGKAT.map((t) => <span key={t.label} className="flex items-center gap-2"><Tanda warna={t.warna} />{t.label}</span>)}
      </p>
      <ul className="border-t border-garis">{children}</ul>
    </div>
  );
}

/** Satu pertanyaan atau aspek: batang empat tingkat, dengan angkanya tertulis di bawah. */
export function BarisSebaran({ judul, ket, persen, children }: { judul: string; ket?: string; persen: number[]; children?: ReactNode }) {
  const kosong = persen.every((n) => n === 0);
  return (
    <li className="border-b border-garis py-4">
      <div className="grid items-start gap-x-10 gap-y-2.5 md:grid-cols-[1fr_1.1fr]">
        <div className="min-w-0"><p className={ket ? "font-semibold" : ""}>{judul}</p>{ket && <p className="text-base text-redup">{ket}</p>}</div>
        {kosong ? <p className="text-redup">Belum ada jawaban yang bisa dihitung</p> : (
          <div>
            <div aria-hidden className="mt-1.5 flex h-4 gap-0.5">
              {TINGKAT.filter((t) => persen[t.ke]).map((t) => <span key={t.label} className={t.warna} style={{ width: `${persen[t.ke]}%` }} />)}
            </div>
            <ul className="mt-1.5 grid grid-cols-4 text-base tabular-nums">
              {TINGKAT.map((t) => (
                <li key={t.label} className={`flex items-center gap-1.5 ${persen[t.ke] ? "" : "text-redup"}`}><Tanda warna={t.warna} /><span className="sr-only">{t.label}</span>{persenTeks(persen[t.ke]!)}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {children}
    </li>
  );
}
