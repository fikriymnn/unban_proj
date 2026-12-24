import type { WebsitePublik } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Menu, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { GalatPermintaan } from "../lib/api.ts";
import { opsiWebsite } from "../lib/website.ts";
import { GagalMemuat, Identitas, Lambang, Memuat, useJudul } from "./dasar.tsx";

type Tautan = [ke: string, nama: string];
/** Bagian yang belum ada isinya tidak ditawarkan ke pengunjung. */
const menuDari = (w?: WebsitePublik): Tautan[] => [
  ...(w?.profil.length ? [["/profil", "Profil"] as Tautan] : []),
  ...(w?.menu.dosen ? [["/dosen", "Dosen"] as Tautan] : []),
  ...(w?.menu.kurikulum ? [["/kurikulum", "Kurikulum"] as Tautan] : []),
  ...(w?.menu.berita ? [["/berita", "Berita"] as Tautan] : []),
  ...(w?.menu.dokumen ? [["/dokumen", "Dokumen"] as Tautan] : []),
  ...(w?.kontak ? [["/kontak", "Kontak"] as Tautan] : []),
];

export function KerangkaPublik() {
  const { pathname } = useLocation();
  const [terbuka, setTerbuka] = useState(false);
  useEffect(() => setTerbuka(false), [pathname]);
  const w = useQuery(opsiWebsite).data;
  const menu = menuDari(w);
  return (
    <div className="flex min-h-dvh flex-col" onKeyDown={(e) => e.key === "Escape" && setTerbuka(false)}>
      <a href="#isi" className="tombol tombol-utama absolute top-2 left-2 z-50 not-focus:sr-only">Langsung ke isi</a>
      <header className="relative z-20 bg-white">
        <div className="wadah flex items-center justify-between gap-6 py-4">
          <Link to="/" aria-label="Pendidikan Kimia, Universitas Bandung, ke beranda"><Identitas /></Link>
          <nav aria-label="Menu utama" className="hidden items-center gap-7 lg:flex">
            {menu.map(([ke, nama]) => (
              <NavLink key={ke} to={ke} className={({ isActive }) =>
                `flex min-h-11 items-center border-b-2 pt-0.5 hover:text-biru ${isActive ? "border-biru font-semibold text-biru" : "border-transparent"}`}>{nama}</NavLink>
            ))}
            <Link to="/login" className="tombol tombol-biasa">Login</Link>
          </nav>
          <button className="tombol tombol-biasa px-3! lg:hidden" aria-expanded={terbuka} aria-controls="menu-publik" onClick={() => setTerbuka(!terbuka)}>
            {terbuka ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}Menu
          </button>
        </div>
        <nav id="menu-publik" aria-label="Menu utama" hidden={!terbuka} className="border-t border-garis pb-6 lg:hidden">
          <ul className="wadah pt-3">
            {menu.map(([ke, nama]) => (
              <li key={ke}><NavLink to={ke} className={({ isActive }) => `block py-2 font-judul text-2xl ${isActive ? "text-biru" : ""}`}>{nama}</NavLink></li>
            ))}
            <li className="mt-4"><Link to="/login" className="tombol tombol-utama w-full">Login ke portal</Link></li>
          </ul>
        </nav>
      </header>
      <main id="isi" tabIndex={-1} className="flex-1 outline-none"><Outlet /></main>
      <footer className="bidang-gelap bg-biru-tua text-white">
        <div className="wadah grid gap-x-12 gap-y-10 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-judul text-2xl">Program Studi Pendidikan Kimia</p>
            <p className="mt-1 text-biru-langit">Universitas Bandung</p>
            {w?.kontak && (
              <address className="mt-5 space-y-1 not-italic">
                {w.kontak.alamat && <p className="max-w-sm whitespace-pre-line">{w.kontak.alamat}</p>}
                {w.kontak.email && <p><a href={`mailto:${w.kontak.email}`} className="break-words underline-offset-4 hover:underline">{w.kontak.email}</a></p>}
                {w.kontak.telepon && <p><a href={`tel:${w.kontak.telepon.replace(/[\s-]/g, "")}`} className="underline-offset-4 hover:underline">{w.kontak.telepon}</a></p>}
              </address>
            )}
          </div>
          {menu.length > 0 && <TautanKaki label="Prodi" isi={menu} />}
          <TautanKaki label="Layanan" isi={[...(w?.menu.agenda ? [["/agenda", "Agenda"] as Tautan] : []), ...(w?.menu.kepuasan ? [["/kepuasan-mahasiswa", "Kepuasan mahasiswa"] as Tautan] : []), ["/login", "Login ke portal"], ["/cek", "Cek keaslian surat"]]} />
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}

const TautanKaki = ({ label, isi }: { label: string; isi: Tautan[] }) => (
  <nav aria-label={label}>
    <p className="mb-2 text-biru-langit">{label}</p>
    <ul>{isi.map(([ke, nama]) => <li key={ke}><Link to={ke} className="inline-flex min-h-9 items-center underline-offset-4 hover:underline">{nama}</Link></li>)}</ul>
  </nav>
);

/** Kepala halaman publik. Lebih lega dari halaman portal karena dibaca, bukan dikerjakan. */
export function HalamanPublik({ judul, pengantar, children }: { judul: string; pengantar?: ReactNode; children: ReactNode }) {
  useJudul(judul);
  return (
    <div className="wadah pt-10 pb-20 sm:pt-14">
      <h1 className="text-[2.75rem]! sm:text-6xl!">{judul}</h1>
      {pengantar && <div className="mt-4 max-w-2xl text-xl">{pengantar}</div>}
      <div className="mt-10 sm:mt-12">{children}</div>
    </div>
  );
}

export const TidakDitemukan = () => (
  <HalamanPublik judul="Halaman tidak ditemukan" pengantar="Alamatnya mungkin salah ketik, atau halamannya sudah tidak ditampilkan.">
    <Link to="/" className="tombol tombol-utama">Kembali ke beranda</Link>
  </HalamanPublik>
);

/** Yang belum diterbitkan dan yang memang tidak ada dijawab sama, supaya tidak membocorkan apa yang sedang disiapkan. */
export function BelumTampil({ q }: { q: { isPending: boolean; error: Error | null; refetch: () => unknown } }) {
  if (q.isPending) return <div className="wadah min-h-[60vh]"><Memuat /></div>;
  if (q.error instanceof GalatPermintaan && q.error.status === 404) return <TidakDitemukan />;
  return <div className="wadah min-h-[60vh]"><GagalMemuat galat={q.error ?? new Error("Halaman belum bisa dibuka.")} ulangi={() => void q.refetch()} /></div>;
}

export function FotoDosen({ foto, nama, alamat, className = "" }: { foto: { id: string } | null; nama: string; alamat: (id: string, kecil?: boolean) => string; className?: string }) {
  if (foto) return <img src={alamat(foto.id, true)} alt={`Foto ${nama}`} loading="lazy" className={`aspect-[4/5] rounded-kotak object-cover ${className}`} />;
  return <span aria-hidden className={`flex aspect-[4/5] items-end justify-end overflow-hidden rounded-kotak bg-kabut ${className}`}><Lambang className="-mr-[20%] -mb-[20%] w-[85%] text-biru-langit/50" /></span>;
}
