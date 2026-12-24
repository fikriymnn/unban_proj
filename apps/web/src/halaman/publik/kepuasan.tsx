import { useQuery } from "@tanstack/react-query";
import { BelumTampil, HalamanPublik } from "../../komponen/kerangka-publik.tsx";
import { BarisSebaran, DaftarSebaran } from "../../komponen/sebaran.tsx";
import { opsiKepuasan } from "../../lib/website.ts";

export function KepuasanMahasiswa() {
  const q = useQuery(opsiKepuasan);
  if (!q.data) return <BelumTampil q={q} />;
  return (
    <HalamanPublik judul="Kepuasan mahasiswa" pengantar="Setiap akhir semester, mahasiswa menilai dosen, layanan administrasi, dan fasilitas. Ini hasilnya di tingkat prodi, beserta yang akan diperbaiki.">
      <div className="max-w-5xl space-y-16">
        {q.data.map((p) => (
          <section key={p.semester}>
            <h2>{p.semester}</h2>
            <p className="mb-5 text-redup">Diisi {p.pengisi} dari {p.peserta} mahasiswa</p>
            <DaftarSebaran>
              {p.aspek.map((a) => (
                <BarisSebaran key={a.nama} judul={a.nama} ket={a.uraian} persen={a.persen}>
                  {a.rencana && <p className="mt-3 max-w-3xl break-words whitespace-pre-line"><strong>Tindak lanjut:</strong> {a.rencana}</p>}
                </BarisSebaran>
              ))}
            </DaftarSebaran>
          </section>
        ))}
      </div>
    </HalamanPublik>
  );
}
