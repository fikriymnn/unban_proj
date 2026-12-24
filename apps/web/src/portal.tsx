import type { JenisKegiatan, Peran } from "@pkim/shared";
import type { ReactNode } from "react";
import { Link, Navigate, Outlet, type RouteObject } from "react-router";
import { Dasbor } from "./halaman/portal/admin/dasbor.tsx";
import { PenggunaBaru, UbahPengguna } from "./halaman/portal/admin/pengguna-form.tsx";
import { DaftarPengguna } from "./halaman/portal/admin/pengguna.tsx";
import { Riwayat } from "./halaman/portal/admin/riwayat.tsx";
import { DokumenProdi } from "./halaman/portal/admin/dokumen-prodi.tsx";
import { JenisDokumen } from "./halaman/portal/admin/jenis-dokumen.tsx";
import { Pengaturan } from "./halaman/portal/admin/pengaturan.tsx";
import { PerluDiperiksa } from "./halaman/portal/admin/periksa.tsx";
import { DaftarKelas, DaftarMataKuliah } from "./halaman/portal/admin/perkuliahan.tsx";
import { NomorSurat } from "./halaman/portal/admin/nomor-surat.tsx";
import { DaftarJenisSurat, HalamanJenisSurat } from "./halaman/portal/admin/jenis-surat.tsx";
import { BukuNomor } from "./halaman/portal/admin/buku-nomor.tsx";
import { DaftarSuratMasuk, RinciSuratMasuk } from "./halaman/portal/admin/surat-masuk.tsx";
import { Persuratan } from "./halaman/portal/admin/persuratan.tsx";
import { TempatSampah } from "./halaman/portal/admin/sampah.tsx";
import { TahunAkademik } from "./halaman/portal/admin/tahun-akademik.tsx";
import { PetaElemen } from "./halaman/portal/admin/akreditasi/bukti.tsx";
import { Ekspor } from "./halaman/portal/admin/akreditasi/ekspor.tsx";
import { HalamanElemen } from "./halaman/portal/admin/akreditasi/elemen.tsx";
import { CetakKuesioner } from "./halaman/portal/admin/akreditasi/cetak.tsx";
import { DaftarKuesioner } from "./halaman/portal/admin/akreditasi/kuesioner.tsx";
import { PertanyaanKuesioner } from "./halaman/portal/admin/akreditasi/pertanyaan.tsx";
import { RinciKuesioner } from "./halaman/portal/admin/akreditasi/rinci.tsx";
import { AgendaDiWebsite } from "./halaman/portal/admin/website/agenda.tsx";
import { DokumenDiWebsite, DosenDiWebsite, KontakDiWebsite, KurikulumDiWebsite } from "./halaman/portal/admin/website/bagian.tsx";
import { DaftarHalaman, SuntingHalaman } from "./halaman/portal/admin/website/halaman.tsx";
import { GantiSandi } from "./halaman/portal/akun/ganti-sandi.tsx";
import { ArsipDokumen } from "./halaman/portal/arsip/daftar.tsx";
import { RinciDokumen } from "./halaman/portal/arsip/rinci.tsx";
import { BeritaDiWebsite, BeritaSaya } from "./halaman/portal/berita/daftar.tsx";
import { HalamanTulisBerita } from "./halaman/portal/berita/tulis.tsx";
import { Beranda } from "./halaman/portal/beranda.tsx";
import { DokumenSaya } from "./halaman/portal/dosen/dokumen-saya.tsx";
import { HasilEvaluasi } from "./halaman/portal/dosen/evaluasi.tsx";
import { Pengajaran } from "./halaman/portal/dosen/pengajaran.tsx";
import { DaftarKegiatan } from "./halaman/portal/kegiatan/daftar.tsx";
import { FormulirKegiatan } from "./halaman/portal/kegiatan/formulir.tsx";
import { HalamanKegiatan } from "./halaman/portal/kegiatan/rinci.tsx";
import { HalamanKelas } from "./halaman/portal/kelas/rinci.tsx";
import { IsiKuesioner, Kuesioner } from "./halaman/portal/mahasiswa/kuesioner.tsx";
import { Profil } from "./halaman/portal/profil.tsx";
import { FormulirSurat, PilihJenisSurat } from "./halaman/portal/surat/baru.tsx";
import { DaftarSurat } from "./halaman/portal/surat/daftar.tsx";
import { RinciSurat } from "./halaman/portal/surat/rinci.tsx";
import { Halaman, TidakAda } from "./komponen/dasar.tsx";
import { KerangkaPortal } from "./komponen/kerangka-portal.tsx";
import { useAkun } from "./lib/data.ts";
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
const kegiatan = (jenis: JenisKegiatan) => ({
  path: jenis.toLowerCase(),
  children: [
    { index: true, element: <DaftarKegiatan key={jenis} jenis={jenis} /> },
    { path: "baru", element: <FormulirKegiatan key={jenis} jenis={jenis} /> },
    { path: ":id", element: <HalamanKegiatan jenis={jenis} /> },
    { path: ":id/ubah", element: <FormulirKegiatan jenis={jenis} /> },
  ],
});

const surat = (daftar: ReactNode) => ({
  path: "surat",
  children: [
    { index: true, element: daftar },
    { path: "baru", element: <PilihJenisSurat /> },
    { path: "baru/:jenisId", element: <FormulirSurat /> },
    { path: ":id", element: <RinciSurat /> },
    { path: ":id/perbaiki", element: <FormulirSurat /> },
  ],
});

/** Seluruh portal. Hanya di-download oleh orang yang membukanya, tidak oleh pengunjung website. */
export const rutePortal: RouteObject = {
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
        { path: "periksa", element: <PerluDiperiksa /> },
        { path: "arsip", element: <ArsipDokumen bagian="admin" judul="Arsip prodi" ket="Semua dokumen dari semua dosen" /> },
        { path: "arsip/prodi", element: <DokumenProdi /> },
        { path: "arsip/:id", element: <RinciDokumen /> },
        { path: "kegiatan", children: [{ index: true, element: <Navigate to="penelitian" replace /> }, kegiatan("PENELITIAN"), kegiatan("PKM")] },
        { path: "perkuliahan", element: <DaftarKelas /> },
        { path: "perkuliahan/mata-kuliah", element: <DaftarMataKuliah /> },
        { path: "perkuliahan/:id", element: <HalamanKelas /> },
        { path: "surat/buku-nomor", element: <BukuNomor /> },
        { path: "surat/masuk", element: <DaftarSuratMasuk /> },
        { path: "surat/masuk/:id", element: <RinciSuratMasuk /> },
        surat(<Persuratan />),
        { path: "akreditasi", element: <Navigate to="bukti" replace /> },
        { path: "akreditasi/bukti", element: <PetaElemen /> },
        { path: "akreditasi/bukti/:nomor", element: <HalamanElemen /> },
        { path: "akreditasi/ekspor", element: <Ekspor /> },
        { path: "akreditasi/kuesioner", element: <DaftarKuesioner /> },
        { path: "akreditasi/kuesioner/cetak/:semesterId", element: <CetakKuesioner /> },
        { path: "akreditasi/kuesioner/:id", element: <RinciKuesioner /> },
        { path: "akreditasi/pertanyaan", element: <PertanyaanKuesioner /> },
        { path: "website", element: <DaftarHalaman /> },
        { path: "website/halaman/:alamat", element: <SuntingHalaman /> },
        { path: "website/berita", element: <BeritaDiWebsite /> },
        { path: "website/berita/:id", element: <HalamanTulisBerita /> },
        { path: "website/agenda", element: <AgendaDiWebsite /> },
        { path: "website/dosen", element: <DosenDiWebsite /> },
        { path: "website/kurikulum", element: <KurikulumDiWebsite /> },
        { path: "website/dokumen", element: <DokumenDiWebsite /> },
        { path: "website/kontak", element: <KontakDiWebsite /> },
        { path: "pengaturan", element: <Pengaturan /> },
        { path: "pengaturan/jenis-surat", element: <DaftarJenisSurat /> },
        { path: "pengaturan/jenis-surat/:id", element: <HalamanJenisSurat /> },
        { path: "pengaturan/nomor-surat", element: <NomorSurat /> },
        { path: "pengaturan/tahun-akademik", element: <TahunAkademik /> },
        { path: "pengaturan/jenis-dokumen/:modul?", element: <JenisDokumen /> },
        { path: "pengaturan/sampah", element: <TempatSampah /> },
        { path: "pengaturan/riwayat", element: <Riwayat /> },
      ],
    },
    {
      path: "dosen",
      element: <KhususPeran peran="DOSEN" />,
      children: [
        { index: true, element: <Beranda bagian="dosen" /> },
        { path: "pengajaran", element: <Pengajaran /> },
        { path: "pengajaran/:id", element: <HalamanKelas /> },
        kegiatan("PENELITIAN"),
        kegiatan("PKM"),
        surat(<DaftarSurat />),
        { path: "evaluasi", element: <HasilEvaluasi /> },
        { path: "berita", element: <BeritaSaya /> },
        { path: "berita/:id", element: <HalamanTulisBerita /> },
        { path: "dokumen", element: <DokumenSaya /> },
        { path: "arsip", element: <ArsipDokumen bagian="dosen" judul="Arsip dokumen" ket="Dokumen Anda dan dokumen terverifikasi dari dosen lain" /> },
        { path: "arsip/:id", element: <RinciDokumen /> },
        { path: "profil", element: <Profil bagian="dosen" /> },
      ],
    },
    {
      path: "mahasiswa",
      element: <KhususPeran peran="MAHASISWA" />,
      children: [
        { index: true, element: <Beranda bagian="mahasiswa" /> },
        { path: "kuesioner", element: <Kuesioner /> },
        { path: "kuesioner/:id/:kunci", element: <IsiKuesioner /> },
        { path: "arsip", element: <ArsipDokumen bagian="mahasiswa" judul="Dokumen kuliah" ket="RPS dan dokumen lain yang dibagikan prodi" /> },
        { path: "arsip/:id", element: <RinciDokumen /> },
        surat(<DaftarSurat />),
        { path: "profil", element: <Profil bagian="mahasiswa" /> },
      ],
    },
  ],
};
