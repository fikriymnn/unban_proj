import type { FormulirKuesioner, KuesionerSaya, PertanyaanPeriode } from "@pkim/shared";
import { LABEL_BAGIAN, SKALA } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { Bungkus, Formulir, GagalMemuat, Halaman, Kelompok, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { jumlahPengisi, RekapAspekProdi, RekapPertanyaanProdi } from "../../../komponen/evaluasi.tsx";
import { api } from "../../../lib/api.ts";
import { opsiHasilProdi, opsiKuesionerSaya, segarkanEvaluasi } from "../../../lib/evaluasi.ts";
import { tanggal } from "../../../lib/format.ts";
import { namaSemester } from "../../../lib/semester.ts";

const DAFTAR = { ke: "/portal/mahasiswa/kuesioner", label: "Kuesioner" };
const jalur = (periodeId: string, kunci: string) => `${DAFTAR.ke}/${periodeId}/${encodeURIComponent(kunci)}`;
const judulFormulir = (f: FormulirKuesioner) => f.dosen ?? LABEL_BAGIAN[f.bagian];
const KET: Record<string, string> = { LAYANAN: "Staf dan pengelola yang mengurus administrasi akademik", FASILITAS: "Ruang kuliah, laboratorium, perpustakaan, dan internet" };

export function Kuesioner() {
  const q = useQuery(opsiKuesionerSaya);
  const hasil = useQuery(opsiHasilProdi);
  return (
    <Halaman judul="Kuesioner" ket="Penilaian Anda untuk dosen, layanan, dan fasilitas">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <>
          {q.data.map((k) => <Terbuka key={k.id} k={k} />)}
          {!q.data.length && <p className="text-redup">Tidak ada kuesioner yang sedang terbuka. Prodi membukanya menjelang akhir semester.</p>}
        </>
      )}
      {hasil.data?.map((h) => (
        <section key={h.periodeId} className="mt-14">
          <h2>Hasil {namaSemester(h.semester)}</h2>
          <p className="mb-4 text-redup">{jumlahPengisi(h)}. Hasil per dosen hanya dilihat dosen itu sendiri dan kaprodi.</p>
          <RekapAspekProdi h={h} />
          <RekapPertanyaanProdi h={h} />
        </section>
      ))}
    </Halaman>
  );
}

function Terbuka({ k }: { k: KuesionerSaya }) {
  const sudah = k.formulir.filter((f) => f.sudah).length;
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2>{namaSemester(k.semester)}</h2>
        <p className="text-redup">{sudah === k.formulir.length ? "Semua sudah diisi, terima kasih" : `${sudah} dari ${k.formulir.length} sudah diisi, terbuka sampai ${tanggal(k.tutup)}`}</p>
      </div>
      <ul className="border-t border-garis">
        {k.formulir.map((f) => (
          <li key={f.kunci} className="flex items-center justify-between gap-6 border-b border-garis py-3.5">
            <span className="min-w-0">
              <span className="block font-semibold break-words">{judulFormulir(f)}</span>
              <span className="block break-words text-redup">{f.kelas ?? KET[f.bagian]}</span>
            </span>
            {f.sudah ? <span className="flex shrink-0 items-center gap-1.5 text-sukses"><Check aria-hidden className="size-5" />Sudah diisi</span>
              : <Link to={jalur(k.id, f.kunci)} className="tombol tombol-biasa shrink-0" aria-label={`Isi kuesioner ${judulFormulir(f)}${f.kelas ? `, ${f.kelas}` : ""}`}>Isi</Link>}
          </li>
        ))}
      </ul>
      <Kerahasiaan />
    </section>
  );
}

const Kerahasiaan = () => (
  <div className="mt-6 max-w-3xl bg-kabut p-5">
    <p className="font-semibold">Siapa yang melihat jawaban Anda?</p>
    <p className="mt-1">
      Jawaban disimpan tanpa nama dan tanpa waktu pengisian. Dosen dan kaprodi baru bisa melihat rekapnya setelah semester berakhir dan nilai keluar.
      Kaprodi hanya bisa melihat siapa yang belum mengisi. Karena mahasiswa prodi ini masih sedikit, jawaban tetap mungkin ditebak dari rekapnya.
    </p>
  </div>
);

export function IsiKuesioner() {
  const { id = "", kunci = "" } = useParams();
  const q = useQuery(opsiKuesionerSaya);
  if (q.isPending) return <Halaman judul="Kuesioner" kembali={DAFTAR}><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Kuesioner" kembali={DAFTAR}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  const k = q.data.find((x) => x.id === id);
  const f = k?.formulir.find((x) => x.kunci === kunci);
  if (!k || !f || f.sudah)
    return (
      <Halaman judul={f?.sudah ? "Sudah diisi" : "Kuesioner tidak tersedia"} kembali={DAFTAR}>
        <p>{f?.sudah ? "Formulir ini sudah Anda kirim. Jawaban yang sudah dikirim tidak bisa diubah." : "Kuesioner ini mungkin sudah ditutup."}</p>
      </Halaman>
    );
  return <Isi key={kunci} k={k} f={f} />;
}

function Isi({ k, f }: { k: KuesionerSaya; f: FormulirKuesioner }) {
  const pergi = useNavigate();
  const kabar = useKabar();
  const ke = k.formulir.indexOf(f);
  // Yang belum diisi setelah ini, lalu yang terlewat sebelumnya
  const berikut = [...k.formulir.slice(ke + 1), ...k.formulir.slice(0, ke)].find((x) => !x.sudah);
  return (
    <Halaman judul={judulFormulir(f)} kembali={DAFTAR} ket={<>{f.kelas ?? KET[f.bagian]}<br />Formulir {ke + 1} dari {k.formulir.length}</>}>
      <Formulir tombol={berikut ? "Kirim dan lanjut" : "Kirim"} className="max-w-3xl" kirim={async (d) => {
        const nilai: Record<string, number> = {};
        for (const p of k.pertanyaan) if (d.has(p.kode)) nilai[p.kode] = Number(d.get(p.kode));
        await api(`/kuesioner/${k.id}/jawaban`, "POST", { kunci: f.kunci, nilai, komentar: d.get("komentar") });
        await segarkanEvaluasi();
        kabar(berikut ? `Terkirim. Lanjut ke ${judulFormulir(berikut)}` : "Terkirim. Semua kuesioner sudah diisi, terima kasih");
        void pergi(berikut ? jalur(k.id, berikut.kunci) : DAFTAR.ke, { replace: true });
        scrollTo(0, 0);
      }}>
        <div className="space-y-8">
          {k.pertanyaan.filter((p) => p.bagian === f.bagian).map((p, i) => <Pertanyaan key={p.kode} p={p} nomor={i + 1} />)}
        </div>
        {f.bagian !== "DOSEN" && (
          <Bungkus label="Saran atau keluhan (opsional)" name="komentar" petunjuk="Hanya dibaca kaprodi, tanpa nama. Hindari menulis hal yang bisa menunjukkan siapa Anda.">
            {(p) => <textarea {...p} name="komentar" rows={4} maxLength={1000} className="isian" />}
          </Bungkus>
        )}
        <p className="border-t border-garis pt-5 text-redup">Jawaban dikirim tanpa nama, jadi tidak bisa diubah setelah dikirim.</p>
      </Formulir>
    </Halaman>
  );
}

const Pertanyaan = ({ p, nomor }: { p: PertanyaanPeriode; nomor: number }) => (
  <Kelompok label={`${nomor}. ${p.teks}`} name={p.kode} className="mt-2 grid grid-cols-4">
    {SKALA.map((s, i) => (
      <label key={s} className="-ml-px flex min-h-14 cursor-pointer items-center justify-center border border-[#7f8ca3] px-1.5 text-center leading-tight first:ml-0 first:rounded-l-kotak last:rounded-r-kotak hover:bg-kabut has-checked:z-10 has-checked:border-biru has-checked:bg-biru has-checked:font-semibold has-checked:text-white has-focus-visible:z-10 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-biru">
        <input type="radio" name={p.kode} value={i + 1} className="sr-only" />{s}
      </label>
    ))}
  </Kelompok>
);
