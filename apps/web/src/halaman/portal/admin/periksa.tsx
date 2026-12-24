import { useQuery } from "@tanstack/react-query";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { BarisBerita } from "../../../komponen/berita.tsx";
import { BarisDokumen, konteksDokumen } from "../../../komponen/dokumen.tsx";
import { BarisSurat } from "../../../komponen/surat.tsx";
import { opsiAntrean } from "../../../lib/arsip.ts";
import { menungguDiperiksa, opsiSemuaBerita } from "../../../lib/berita.ts";
import { opsiSuratMenunggu } from "../../../lib/surat.ts";

const ASAL = { ke: opsiAntrean.halaman, label: "Perlu diperiksa" };
export function PerluDiperiksa() {
  const dokumen = useQuery(opsiAntrean);
  const surat = useQuery(opsiSuratMenunggu);
  const semua = useQuery(opsiSemuaBerita);
  const berita = menungguDiperiksa(semua.data ?? []);
  const galat = dokumen.error ?? surat.error ?? semua.error;
  return (
    <Halaman judul="Perlu diperiksa" ket="Yang paling lama menunggu ada di atas">
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void dokumen.refetch(); void surat.refetch(); void semua.refetch(); }} /> : !dokumen.data || !surat.data || !semua.data ? <Memuat />
        : dokumen.data.length + surat.data.length + berita.length === 0 ? (
          <p className="text-redup">Tidak ada yang menunggu. Surat, dokumen, dan berita yang diajukan akan muncul di sini.</p>
        ) : (
          <div className="space-y-10">
            {surat.data.length > 0 && (
              <section>
                <h2 className="mb-3">Surat</h2>
                <ul className="border-t border-garis">{surat.data.toReversed().map((s) => <BarisSurat key={s.id} s={s} asal={ASAL} />)}</ul>
              </section>
            )}
            {berita.length > 0 && (
              <section>
                <h2 className="mb-3">Berita</h2>
                <ul className="border-t border-garis">{berita.map((b) => <BarisBerita key={b.id} b={b} asal={ASAL} />)}</ul>
              </section>
            )}
            {dokumen.data.length > 0 && (
              <section>
                <h2 className="mb-3">Dokumen</h2>
                <ul className="border-t border-garis">
                  {dokumen.data.map((d) => <BarisDokumen key={d.id} d={d} asal={ASAL} ket={<>{d.pemilik}<br />{konteksDokumen(d)}</>} />)}
                </ul>
              </section>
            )}
          </div>
        )}
    </Halaman>
  );
}
