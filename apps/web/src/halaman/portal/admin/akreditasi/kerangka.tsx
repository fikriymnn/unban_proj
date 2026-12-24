import type { ReactNode } from "react";
import { Halaman, Tab } from "../../../../komponen/dasar.tsx";
import { AKREDITASI } from "../../../../lib/evaluasi.ts";

const TAB: [string, string][] = [
  [`${AKREDITASI}/bukti`, "Bukti"], [`${AKREDITASI}/kuesioner`, "Kuesioner"], [`${AKREDITASI}/pertanyaan`, "Pertanyaan"], [`${AKREDITASI}/ekspor`, "Ekspor"],
];
export function KerangkaAkreditasi({ ket, aksi, children }: { ket?: ReactNode; aksi?: ReactNode; children: ReactNode }) {
  return (
    <Halaman judul="Akreditasi" ket={ket} aksi={aksi}>
      <Tab label="Bagian akreditasi" isi={TAB} />
      {children}
    </Halaman>
  );
}
