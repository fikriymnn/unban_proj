import { namaLengkap } from "@pkim/shared";
import { ChevronDown, KeyRound, LogOut, Menu, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router";
import { api } from "../lib/api.ts";
import { opsiAntrean } from "../lib/arsip.ts";
import { menungguDiperiksa, opsiSemuaBerita } from "../lib/berita.ts";
import { opsiSuratMenunggu } from "../lib/surat.ts";
import { klienData, useSaya } from "../lib/data.ts";
import { type Ruang, ruangMilik } from "../lib/menu.ts";
import { GagalMemuat, Identitas, Memuat, useKabar } from "./dasar.tsx";

function PindahRuang({ milik, tampil }: { milik: Ruang[]; tampil?: Ruang }) {
  if (milik.length < 2) return null;
  return (
    <nav aria-label="Pindah ruang" className="flex rounded-kotak border border-biru">
      {milik.map((r) => (
        <Link
          key={r.peran}
          to={r.jalur}
          aria-current={r === tampil ? "true" : undefined}
          className={`flex min-h-10 flex-1 items-center justify-center px-5 ${r === tampil ? "bg-biru font-semibold text-white" : "text-biru hover:bg-kabut"}`}
        >
          {r.peran === "ADMIN" ? "Admin" : r.peran === "DOSEN" ? "Dosen" : "Mahasiswa"}
        </Link>
      ))}
    </nav>
  );
}

export function KerangkaPortal() {
  const { data: saya, error, refetch, isPending } = useSaya();
  const { pathname } = useLocation();
  // Menu terikat pada halaman tempat ia dibuka, jadi tertutup sendiri setelah berpindah
  const [terbukaDi, setTerbukaDi] = useState<{ menu: "utama" | "akun"; jalur: string } | null>(null);
  const kabar = useKabar();
  const diAdmin = !!saya?.peran.includes("ADMIN") && pathname.startsWith("/portal/admin");
  const dokumenMenunggu = useQuery({ ...opsiAntrean, enabled: diAdmin }).data?.length ?? 0;
  const beritaMenunggu = menungguDiperiksa(useQuery({ ...opsiSemuaBerita, enabled: diAdmin }).data ?? []).length;
  const menunggu = dokumenMenunggu + beritaMenunggu + (useQuery({ ...opsiSuratMenunggu, enabled: diAdmin }).data?.length ?? 0);
  const labelMenu = (label: string, ke: string) => (ke === opsiAntrean.halaman && menunggu ? `${label} (${menunggu})` : label);

  if (isPending) return <main className="wadah"><Memuat /></main>;
  if (saya === undefined) return <main className="wadah"><GagalMemuat galat={error!} ulangi={() => void refetch()} /></main>;
  if (saya === null) return <Navigate to="/login" replace state={{ tujuan: pathname }} />;

  const milik = ruangMilik(saya.peran);
  const tampil = milik.find((r) => pathname === r.jalur || pathname.startsWith(`${r.jalur}/`)) ?? milik[0];
  const terbuka = (menu: "utama" | "akun") => terbukaDi?.menu === menu && terbukaDi.jalur === pathname;
  const alih = (menu: "utama" | "akun") => setTerbukaDi(terbuka(menu) ? null : { menu, jalur: pathname });

  async function keluar() {
    try {
      await api("/auth/sign-out", "POST", {});
      klienData.clear();
      location.assign("/login");
    } catch (e) {
      kabar((e as Error).message);
    }
  }

  const nama = namaLengkap(saya.nama, saya.dosen);
  const itemAkun = "flex min-h-11 w-full items-center gap-3 rounded-kotak px-3 hover:bg-kabut hover:text-biru";
  const menuAkun = (
    <>
      <NavLink to="/portal/akun" className={itemAkun}><KeyRound aria-hidden className="size-5" />Ganti password</NavLink>
      <button onClick={() => void keluar()} className={itemAkun}><LogOut aria-hidden className="size-5" />Logout</button>
    </>
  );

  return (
    <div className="min-h-dvh" onKeyDown={(e) => e.key === "Escape" && setTerbukaDi(null)}>
      <a href="#isi" className="sr-only z-50 bg-white p-3 focus:not-sr-only focus:fixed">Langsung ke isi</a>
      <header className="print:hidden">
        <div className="wadah flex min-h-20 items-center justify-between gap-6 py-3">
          <Link to="/portal"><Identitas /></Link>
          <div className="hidden items-center gap-6 xl:flex">
            <PindahRuang milik={milik} tampil={tampil} />
            <div
              className="relative"
              onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && terbuka("akun") && setTerbukaDi(null)}
            >
              <button className="flex min-h-11 items-center gap-2 text-left hover:text-biru" aria-expanded={terbuka("akun")} onClick={() => alih("akun")}>
                <span className="font-semibold">{nama}</span>
                <ChevronDown aria-hidden className={`size-5 transition-transform ${terbuka("akun") ? "rotate-180" : ""}`} />
              </button>
              {terbuka("akun") && (
                // tabIndex menjaga fokus tetap di dalam saat bagian kosongnya diklik
                <div tabIndex={-1} className="absolute right-0 z-20 mt-2 w-72 rounded-kotak border border-garis bg-white p-2 shadow-[0_12px_32px_-12px_#0e2f5266]">
                  <p className="px-3 pt-1 pb-2 break-words text-redup">{saya.email}</p>
                  {menuAkun}
                </div>
              )}
            </div>
          </div>
          <button className="tombol tombol-biasa px-3! xl:hidden" aria-expanded={terbuka("utama")} aria-controls="menu-ponsel" onClick={() => alih("utama")}>
            {terbuka("utama") ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            {terbuka("utama") ? "Tutup" : "Menu"}
          </button>
        </div>

        <nav aria-label={tampil?.nama ?? "Menu"} className="bidang-gelap hidden border-b border-white/15 bg-biru-tua text-white xl:block">
          <ul className="wadah flex gap-5 whitespace-nowrap">
            {tampil?.menu.map(({ ke, label }) => (
              <li key={ke}>
                <NavLink to={ke} end={ke === tampil.jalur} className={({ isActive }) =>
                  `flex min-h-13 items-center border-b-4 pt-1 ${isActive ? "border-white font-semibold" : "border-transparent text-biru-langit hover:border-biru-langit hover:text-white"}`}>
                  {labelMenu(label, ke)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div id="menu-ponsel" hidden={!terbuka("utama")} className="border-t border-garis pb-4 xl:hidden">
          <div className="wadah space-y-4 pt-4">
            <PindahRuang milik={milik} tampil={tampil} />
            <nav aria-label={tampil?.nama ?? "Menu"}>
              {tampil?.menu.map(({ ke, label, ikon: Ikon }) => (
                <NavLink key={ke} to={ke} end={ke === tampil.jalur} className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-kotak px-3 ${isActive ? "bg-biru font-semibold text-white" : "hover:bg-kabut"}`}>
                  <Ikon aria-hidden className="size-5 shrink-0" />{labelMenu(label, ke)}
                </NavLink>
              ))}
            </nav>
            <div className="border-t border-garis pt-3">
              <p className="px-3 font-semibold">{nama}</p>
              <p className="mb-1 px-3 break-words text-redup">{saya.email}</p>
              {menuAkun}
            </div>
          </div>
        </div>
      </header>
      <main id="isi"><Outlet /></main>
    </div>
  );
}
