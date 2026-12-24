import type { DataAwal } from "@pkim/shared";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./gaya.css";
import { BerandaPublik } from "./halaman/publik/beranda.tsx";
import { Agenda, DaftarBerita, RinciBerita } from "./halaman/publik/berita.tsx";
import { KepuasanMahasiswa } from "./halaman/publik/kepuasan.tsx";
import { CekSurat } from "./halaman/publik/cek-surat.tsx";
import { CaraCek, DaftarDosen, DokumenProdi, Kontak, Kurikulum, ProfilProdi, RinciDosen } from "./halaman/publik/halaman.tsx";
import { Memuat, PenyediaKabar } from "./komponen/dasar.tsx";
import { GagalDibuka } from "./komponen/gagal-dibuka.tsx";
import { KerangkaPublik, TidakDitemukan } from "./komponen/kerangka-publik.tsx";
import { klienData } from "./lib/data.ts";

/*
 * File ini ikut di-download setiap pengunjung website. Halaman portal ditaruh di portal.tsx, dan
 * nilai (bukan tipe) dari @pkim/shared jangan di-import dari sini karena membawa seluruh validasinya.
 */
const muatPortal = () => import("./portal.tsx");

// Data yang disisipkan server ke halaman ini, supaya isinya tampil tanpa menunggu permintaan kedua
const awal = document.getElementById("data-awal")?.textContent;
if (awal) for (const { kunci, isi } of JSON.parse(awal) as DataAwal) klienData.setQueryData(["website", ...kunci], isi);

const router = createBrowserRouter(
  [
    {
      errorElement: <GagalDibuka />,
      hydrateFallbackElement: <div className="wadah"><Memuat /></div>,
      children: [
        {
          element: <KerangkaPublik />,
          children: [
            { path: "/", element: <BerandaPublik /> },
            { path: "/profil/:alamat?", element: <ProfilProdi /> },
            { path: "/dosen", element: <DaftarDosen /> },
            { path: "/dosen/:alamat", element: <RinciDosen /> },
            { path: "/kurikulum", element: <Kurikulum /> },
            { path: "/dokumen", element: <DokumenProdi /> },
            { path: "/kontak", element: <Kontak /> },
            { path: "/cek", element: <CaraCek /> },
            { path: "/berita", element: <DaftarBerita /> },
            { path: "/berita/:alamat", element: <RinciBerita /> },
            { path: "/kepuasan-mahasiswa", element: <KepuasanMahasiswa /> },
            { path: "/agenda", element: <Agenda /> },
            { path: "*", element: <TidakDitemukan /> },
          ],
        },
        {
          path: "/login",
          lazy: async () => {
            void muatPortal(); // selagi orang mengetik password
            return { Component: (await import("./halaman/auth/masuk.tsx")).Masuk };
          },
        },
        { path: "/atur-password", lazy: async () => ({ Component: (await import("./halaman/auth/atur-sandi.tsx")).AturSandi }) },
        { path: "/cek/:kode", element: <CekSurat /> },
      ],
    },
  ],
  {
    async patchRoutesOnNavigation({ path, patch }) {
      if (path === "/portal" || path.startsWith("/portal/")) patch(null, [{ errorElement: <GagalDibuka />, children: [(await muatPortal()).rutePortal] }]);
    },
  },
);

createRoot(document.getElementById("akar")!).render(
  <StrictMode>
    <QueryClientProvider client={klienData}>
      <PenyediaKabar>
        <RouterProvider router={router} />
      </PenyediaKabar>
    </QueryClientProvider>
  </StrictMode>,
);
