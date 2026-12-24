import type { Agenda, WebsitePublik } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Mail, MapPin } from "lucide-react";
import { Link } from "react-router";
import { Lambang, useJudul } from "../../komponen/dasar.tsx";
import { DeretKurikulum, perSemester } from "../../komponen/peta-kurikulum.tsx";
import { hariAgenda, jamAgenda } from "../../lib/format.ts";
import { opsiDaftarBerita, opsiDaftarDosen, opsiKurikulum, opsiWebsite } from "../../lib/website.ts";
import { SusunanBerita } from "./berita.tsx";

const BILANGAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan"];

export function BerandaPublik() {
  useJudul("Beranda");
  const w = useQuery(opsiWebsite).data;
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="wadah relative z-10 pt-10 sm:pt-16 lg:flex lg:min-h-[38rem] lg:items-center lg:pt-0 lg:pb-10">
          <div className="max-w-xl">
            <h1 className="text-[2.875rem]! leading-[1.04]! sm:text-7xl!">Program Studi Pendidikan Kimia</h1>
            {w?.pengantar && <p className="mt-6 max-w-md text-xl">{w.pengantar}</p>}
            {w && (w.menu.kurikulum
              ? <Link to="/kurikulum" className="tombol tombol-utama mt-8">Lihat kurikulum</Link>
              : w.profil[0] && <Link to={`/profil/${w.profil[0].alamat}`} className="tombol tombol-utama mt-8">Kenali prodi</Link>)}
          </div>
        </div>
        {/* Lambang tumbuh dari pita di bawahnya, sekali saat halaman dibuka */}
        <div aria-hidden className="tumbuh relative -mb-28 ml-[8%] mt-10 w-[112%] text-biru sm:ml-[20%] sm:w-[88%] lg:absolute lg:right-[max(-7rem,calc(50%-46rem))] lg:bottom-0 lg:m-0 lg:-mb-32 lg:w-[45rem]">
          <Lambang className="w-full" />
        </div>
      </section>
      {w?.agendaTerdekat ? <PitaAgenda a={w.agendaTerdekat} /> : <Pita kontak={w?.kontak ?? null} />}
      {w?.menu.berita && <Berita />}
      {w?.menu.kurikulum && <Kurikulum />}
      {w?.menu.dosen && <Dosen />}
    </>
  );
}

function Pita({ kontak }: { kontak: WebsitePublik["kontak"] }) {
  const ada = kontak?.alamat || kontak?.email;
  return (
    <section aria-label={ada ? "Kontak prodi" : "Portal"} className="bidang-gelap relative z-10 bg-biru-tua text-white">
      <div className="wadah flex flex-wrap items-center gap-x-10 gap-y-3 py-6">
        {ada ? (
          <>
            {kontak.alamat && <p className="flex min-w-0 flex-1 basis-72 gap-2.5"><MapPin aria-hidden className="mt-1 size-5 shrink-0 text-biru-langit" />{kontak.alamat}</p>}
            {kontak.email && <a href={`mailto:${kontak.email}`} className="flex min-h-11 min-w-0 items-center gap-2.5 underline-offset-4 hover:underline"><Mail aria-hidden className="size-5 shrink-0 text-biru-langit" /><span className="min-w-0 break-words">{kontak.email}</span></a>}
            <Link to="/kontak" className="font-semibold underline underline-offset-4">Semua kontak</Link>
          </>
        ) : (
          <>
            <p className="min-w-0 flex-1 basis-72 text-xl">Dosen dan mahasiswa mengurus dokumen dan surat lewat portal.</p>
            <Link to="/login" className="font-semibold underline underline-offset-4">Login ke portal</Link>
          </>
        )}
      </div>
    </section>
  );
}

function PitaAgenda({ a }: { a: Agenda }) {
  const ket = [jamAgenda(a), a.tempat].filter(Boolean).join(", ");
  return (
    <section aria-label="Agenda terdekat" className="bidang-gelap relative z-10 bg-biru-tua text-white">
      <div className="wadah flex flex-wrap items-center gap-x-10 gap-y-3 py-6">
        <p className="font-judul text-2xl">{hariAgenda(a)}</p>
        <div className="min-w-0 flex-1 basis-72">
          <p className="font-semibold break-words">{a.judul}</p>
          {ket && <p className="break-words text-biru-langit first-letter:uppercase">{ket}</p>}
        </div>
        <Link to="/agenda" className="font-semibold underline underline-offset-4">Semua agenda</Link>
      </div>
    </section>
  );
}

function Berita() {
  const daftar = useQuery(opsiDaftarBerita()).data?.berita;
  if (!daftar?.length) return null;
  return (
    <section className="wadah py-16 sm:py-24">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-4xl!">Berita</h2><Link to="/berita" className="tautan">Semua berita</Link>
      </div>
      <SusunanBerita daftar={daftar.slice(0, 3)} />
    </section>
  );
}

function Kurikulum() {
  const daftar = useQuery(opsiKurikulum).data?.mataKuliah;
  if (!daftar?.length) return null;
  const jumlah = perSemester(daftar).length;
  return (
    <section className="bg-kabut">
      <div className="wadah grid items-end gap-x-16 gap-y-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.6fr]">
        <div className="lg:pb-8">
          <h2 className="text-4xl! sm:text-5xl!">{daftar.reduce((n, m) => n + m.sks, 0)} SKS dalam {BILANGAN[jumlah] ?? jumlah} semester</h2>
          <p className="mt-5 max-w-md">Setiap kotak adalah satu mata kuliah. Makin tinggi kotaknya, makin besar SKS-nya.</p>
          <Link to="/kurikulum" className="tombol tombol-utama mt-7">Buka peta kurikulum</Link>
        </div>
        <DeretKurikulum daftar={daftar} />
      </div>
    </section>
  );
}

function Dosen() {
  const daftar = useQuery(opsiDaftarDosen).data;
  if (!daftar?.length) return null;
  return (
    <section className="wadah py-16 sm:py-24">
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-4xl!">Dosen</h2><Link to="/dosen" className="tautan">Semua profil dosen</Link>
      </div>
      <ul>
        {daftar.map((d) => (
          <li key={d.alamat} className="group relative grid gap-x-8 py-3 sm:grid-cols-[1.4fr_1fr] sm:items-baseline">
            <Link to={`/dosen/${d.alamat}`} className="font-judul text-2xl underline-offset-4 group-hover:underline after:absolute after:inset-0 sm:text-3xl">{d.nama}</Link>
            <span className="text-redup">{d.bidang}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
