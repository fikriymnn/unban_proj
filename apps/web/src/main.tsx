import type { Peran } from "@pkim/shared";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider } from "react-router";
import "./gaya.css";
import { AturSandi } from "./halaman/auth/atur-sandi.tsx";
import { Masuk } from "./halaman/auth/masuk.tsx";
import { Dasbor } from "./halaman/portal/admin/dasbor.tsx";
import { PenggunaBaru, UbahPengguna } from "./halaman/portal/admin/pengguna-form.tsx";
import { DaftarPengguna } from "./halaman/portal/admin/pengguna.tsx";
import { Riwayat } from "./halaman/portal/admin/riwayat.tsx";
import { TahunAkademik } from "./halaman/portal/admin/tahun-akademik.tsx";
import { GantiSandi } from "./halaman/portal/akun/ganti-sandi.tsx";
import { Beranda } from "./halaman/portal/beranda.tsx";
import { Profil } from "./halaman/portal/profil.tsx";
import { BerandaPublik } from "./halaman/publik/beranda.tsx";
import { Halaman, PenyediaKabar } from "./komponen/dasar.tsx";
import { KerangkaPortal } from "./komponen/kerangka-portal.tsx";
import { klienData, useAkun } from "./lib/data.ts";
import { ruangMilik } from "./lib/menu.ts";

function KeRuangSendiri() {
  const ruang = ruangMilik(useAkun().peran)[0];
  return ruang ? <Navigate to={ruang.jalur} replace /> : <TidakAda />;
}

/** Hanya mengatur tampilan. API tetap memeriksa peran pada setiap permintaan. */
function KhususPeran({ peran }: { peran: Peran }) {
  if (useAkun().peran.includes(peran)) return <Outlet />;
  return (
    <Halaman judul="Bagian ini bukan untuk akun Anda">
      <p className="mb-5 text-redup">Bila seharusnya bisa dibuka, minta admin prodi memeriksa peran akun Anda.</p>
      <Link to="/portal" className="tombol tombol-utama">Kembali ke beranda</Link>
    </Halaman>
  );
}
function TidakAda() {
  return (
    <main>
      <Halaman judul="Halaman tidak ditemukan">
        <Link to="/" className="tautan">Kembali ke beranda</Link>
      </Halaman>
    </main>
  );
}

const router = createBrowserRouter([
  { path: "/", element: <BerandaPublik /> },
  { path: "/login", element: <Masuk /> },
  { path: "/atur-password", element: <AturSandi /> },
  {
    path: "/portal",
    element: <KerangkaPortal />,
    children: [
      { index: true, element: <KeRuangSendiri /> },
      { path: "akun", element: <GantiSandi /> },
      {
        path: "admin",
        element: <KhususPeran peran="ADMIN" />,
        children: [
          { index: true, element: <Dasbor /> },
          { path: "pengguna", element: <DaftarPengguna /> },
          { path: "pengguna/baru", element: <PenggunaBaru /> },
          { path: "pengguna/:id", element: <UbahPengguna /> },
          { path: "tahun-akademik", element: <TahunAkademik /> },
          { path: "riwayat", element: <Riwayat /> },
        ],
      },
      {
        path: "dosen",
        element: <KhususPeran peran="DOSEN" />,
        children: [
          { index: true, element: <Beranda bagian="dosen" /> },
          { path: "profil", element: <Profil bagian="dosen" /> },
        ],
      },
      {
        path: "mahasiswa",
        element: <KhususPeran peran="MAHASISWA" />,
        children: [
          { index: true, element: <Beranda bagian="mahasiswa" /> },
          { path: "profil", element: <Profil bagian="mahasiswa" /> },
        ],
      },
    ],
  },
  { path: "*", element: <TidakAda /> },
]);

createRoot(document.getElementById("akar")!).render(
  <StrictMode>
    <QueryClientProvider client={klienData}>
      <PenyediaKabar>
        <RouterProvider router={router} />
      </PenyediaKabar>
    </QueryClientProvider>
  </StrictMode>,
);
