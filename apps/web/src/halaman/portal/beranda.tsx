import { namaLengkap, type SemesterRingkas } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Halaman, Memuat } from "../../komponen/dasar.tsx";
import { BarisBerita } from "../../komponen/berita.tsx";
import { BarisDokumen, BarisKelas } from "../../komponen/dokumen.tsx";
import { SemesterBerjalan } from "../../komponen/semester-berjalan.tsx";
import { opsiCari, opsiDaftarKelas } from "../../lib/arsip.ts";
import { opsiKuesionerSaya } from "../../lib/evaluasi.ts";
import { tanggal } from "../../lib/format.ts";
import { useAkun } from "../../lib/data.ts";
import { BarisSurat } from "../../komponen/surat.tsx";
import { opsiBeritaSaya } from "../../lib/berita.ts";
import { opsiSuratSaya } from "../../lib/surat.ts";

export function Beranda({ bagian }: { bagian: "dosen" | "mahasiswa" }) {
  const saya = useAkun();
  const kurang =
    bagian === "dosen"
      ? [
          !saya.dosen?.nidn && !saya.dosen?.nuptk && "NIDN atau NUPTK",
          !saya.dosen?.gelarBelakang && "gelar",
          !saya.dosen?.telepon && "nomor telepon",
        ].filter(Boolean)
      : [!saya.mahasiswa?.telepon && "nomor telepon"].filter(Boolean);
  return (
    <Halaman
      judul={`Halo, ${bagian === "dosen" ? namaLengkap(saya.nama, saya.dosen) : saya.nama}`}
      ket={saya.mahasiswa && bagian === "mahasiswa" ? `NIM ${saya.mahasiswa.nim}, angkatan ${saya.mahasiswa.angkatan}` : undefined}
    >
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">{bagian === "dosen" ? <TugasDosen semester={saya.semesterAktif} /> : <><KuesionerTerbuka /><SuratTerbaru /><DokumenKuliah /></>}</div>
        <aside className="space-y-8 self-start bg-kabut p-6">
          <section aria-label="Semester berjalan"><SemesterBerjalan s={saya.semesterAktif} /></section>
          <section className="border-t border-garis pt-6">
            <h2 className="mb-1">{kurang.length ? "Profil belum lengkap" : "Profil sudah lengkap"}</h2>
            {kurang.length > 0 && <p className="mb-2">Masih kosong: {kurang.join(", ")}.</p>}
            <Link to={`/portal/${bagian}/profil`} className="tautan">{kurang.length ? "Lengkapi profil" : "Lihat profil"}</Link>
          </section>
        </aside>
      </div>
    </Halaman>
  );
}

const BERANDA = { ke: "/portal/dosen", label: "Beranda" };
function TugasDosen({ semester }: { semester: SemesterRingkas | null }) {
  const kembali = useQuery(opsiCari(new URLSearchParams({ status: "DIKEMBALIKAN", milikSaya: "ya" }))).data;
  const surat = useQuery(opsiSuratSaya).data?.filter((s) => s.status === "DIKEMBALIKAN") ?? [];
  const berita = useQuery(opsiBeritaSaya).data?.filter((b) => b.status === "DIKEMBALIKAN") ?? [];
  const kelas = useQuery({ ...opsiDaftarKelas({ milikSaya: "ya", semesterId: semester?.id ?? "" }), enabled: !!semester });
  return (
    <>
      {(!!kembali?.jumlah || surat.length + berita.length > 0) && (
        <section>
          <h2 className="mb-3">Perlu diperbaiki</h2>
          <ul className="border-t border-garis">
            {surat.map((s) => <BarisSurat key={s.id} s={s} asal={BERANDA} />)}
            {berita.map((b) => <BarisBerita key={b.id} b={b} asal={BERANDA} />)}
            {kembali?.dokumen.map((d) => (
              <BarisDokumen key={d.id} d={d} asal={BERANDA} ket={<span className="line-clamp-2">{d.versi.catatan}</span>} />
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="mb-3">Kelas semester ini</h2>
        {!semester ? <p className="text-redup">Belum ada semester aktif.</p> : kelas.isPending ? <Memuat /> : (
          <ul className="border-t border-garis">
            {kelas.data?.map((k) => <BarisKelas key={k.id} k={k} ke={`/portal/dosen/pengajaran/${k.id}`} />)}
            {!kelas.data?.length && <li className="py-3 text-redup">Belum ada kelas atas nama Anda. Admin prodi yang menambahkannya.</li>}
          </ul>
        )}
      </section>
    </>
  );
}

function KuesionerTerbuka() {
  const belum = useQuery(opsiKuesionerSaya).data?.map((k) => ({ ...k, sisa: k.formulir.filter((f) => !f.sudah).length })).filter((k) => k.sisa) ?? [];
  return belum.map((k) => (
    <section key={k.id} className="bg-biru p-6 text-white">
      <h2>Kuesioner akhir semester</h2>
      <p className="mt-1 mb-4">{k.sisa} formulir pendek belum Anda isi. Terbuka sampai {tanggal(k.tutup)}.</p>
      <Link to="kuesioner" className="tombol tombol-terang">Isi kuesioner</Link>
    </section>
  ));
}

function SuratTerbaru() {
  const q = useQuery(opsiSuratSaya);
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2>Surat</h2>
        {!!q.data?.length && <Link to="surat" className="tautan">Lihat semua</Link>}
      </div>
      {q.isPending ? <Memuat /> : (
        <ul className="border-t border-garis">
          {q.data?.slice(0, 3).map((s) => <BarisSurat key={s.id} s={s} asal={{ ke: "/portal/mahasiswa", label: "Beranda" }} />)}
        </ul>
      )}
      {q.data?.length === 0 && <p className="border-b border-garis py-3 text-redup">Belum ada. Surat keterangan, izin, dan pengantar bisa diajukan di sini.</p>}
      <Link to="surat/baru" className="tombol tombol-biasa mt-4">Ajukan surat</Link>
    </section>
  );
}

function DokumenKuliah() {
  const q = useQuery(opsiCari(new URLSearchParams()));
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2>Dokumen kuliah terbaru</h2>
        {!!q.data?.jumlah && <Link to="arsip" className="tautan">Lihat semua</Link>}
      </div>
      {q.isPending ? <Memuat /> : (
        <ul className="border-t border-garis">
          {q.data?.dokumen.slice(0, 5).map((d) => <BarisDokumen key={d.id} d={d} asal={{ ke: "/portal/mahasiswa", label: "Beranda" }} />)}
          {!q.data?.jumlah && <li className="py-3 text-redup">Belum ada. RPS akan muncul di sini setelah diverifikasi prodi.</li>}
        </ul>
      )}
    </section>
  );
}
