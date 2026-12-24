import type { HasilKelas, HasilProdi, RekapAspek } from "@pkim/shared";
import { LABEL_ASPEK, LABEL_STATUS_RENCANA, MIN_PENGISI, URAIAN_ASPEK } from "@pkim/shared";
import type { ReactNode } from "react";
import { BarisSebaran, DaftarSebaran } from "./sebaran.tsx";

export const jumlahPengisi = (h: { pengisi: number; peserta: number }) => `${h.pengisi} dari ${h.peserta} mahasiswa mengisi`;

/** Lima aspek kepuasan beserta rencana tindak lanjutnya. */
export function RekapAspekProdi({ h, aksi }: { h: HasilProdi; aksi?: (a: RekapAspek) => ReactNode }) {
  return (
    <DaftarSebaran>
      {h.aspek.map((a) => (
        <BarisSebaran key={a.aspek} judul={LABEL_ASPEK[a.aspek]} ket={URAIAN_ASPEK[a.aspek]} persen={a.persen}>
          {(a.tindakLanjut || aksi) && (
            <div className="mt-3 flex flex-wrap items-start justify-between gap-x-8 gap-y-2 bg-kabut px-4 py-3">
              {a.tindakLanjut ? (
                <div className="min-w-0 flex-1 basis-80">
                  <p className="break-words whitespace-pre-line"><strong>Tindak lanjut:</strong> {a.tindakLanjut.rencana}</p>
                  <p className="text-base break-words text-redup">{LABEL_STATUS_RENCANA[a.tindakLanjut.status]}{a.tindakLanjut.penanggungJawab && `, penanggung jawab ${a.tindakLanjut.penanggungJawab}`}</p>
                  {a.tindakLanjut.pelaksanaan && <p className="mt-1 break-words whitespace-pre-line">{a.tindakLanjut.pelaksanaan}</p>}
                </div>
              ) : <p className="text-redup">Belum ada rencana tindak lanjut</p>}
              {aksi?.(a)}
            </div>
          )}
        </BarisSebaran>
      ))}
    </DaftarSebaran>
  );
}

export function RekapPertanyaanProdi({ h }: { h: HasilProdi }) {
  return (
    <>
      {([["Layanan administrasi", h.layanan], ["Fasilitas", h.fasilitas]] as const).map(([judul, daftar]) => (
        <section key={judul} className="mt-12">
          <h2 className="mb-3">{judul}</h2>
          <DaftarSebaran>{daftar.map((p) => <BarisSebaran key={p.teks} judul={p.teks} persen={p.persen} />)}</DaftarSebaran>
        </section>
      ))}
    </>
  );
}

export function RekapKelas({ k, judul, ket }: { k: HasilKelas; judul: string; ket: string }) {
  return (
    <section>
      <h3 className="text-xl font-semibold">{judul}</h3>
      <p className="mb-3 text-redup">{ket}</p>
      {k.pertanyaan ? <DaftarSebaran>{k.pertanyaan.map((p) => <BarisSebaran key={p.teks} judul={p.teks} persen={p.persen} />)}</DaftarSebaran>
        : <p className="border-y border-garis py-4">Hasilnya tidak ditampilkan karena pengisinya kurang dari {MIN_PENGISI} orang, sehingga jawabannya mudah ditebak.</p>}
    </section>
  );
}
