import type { Peran } from "@pkim/shared";
import {
  Archive, Award, BookOpen, ChartBarStacked, ListChecks, ClipboardCheck, FlaskConical, FolderOpen, Globe, HandHeart, House, IdCard, type LucideIcon, Mail, Newspaper, Settings2, UsersRound,
} from "lucide-react";

export interface Ruang {
  peran: Peran;
  jalur: string;
  nama: string;
  menu: { ke: string; label: string; ikon: LucideIcon }[];
}

/** Hanya memuat halaman yang sudah berfungsi. Hak akses sesungguhnya diperiksa di API. */
export const RUANG: Ruang[] = [
  {
    peran: "ADMIN", jalur: "/portal/admin", nama: "Ruang admin",
    menu: [
      { ke: "/portal/admin", label: "Dashboard", ikon: House },
      { ke: "/portal/admin/periksa", label: "Perlu diperiksa", ikon: ClipboardCheck },
      { ke: "/portal/admin/arsip", label: "Arsip prodi", ikon: Archive },
      { ke: "/portal/admin/perkuliahan", label: "Perkuliahan", ikon: BookOpen },
      { ke: "/portal/admin/kegiatan", label: "Penelitian dan PkM", ikon: FlaskConical },
      { ke: "/portal/admin/akreditasi", label: "Akreditasi", ikon: Award },
      { ke: "/portal/admin/surat", label: "Persuratan", ikon: Mail },
      { ke: "/portal/admin/pengguna", label: "Anggota", ikon: UsersRound },
      { ke: "/portal/admin/website", label: "Website", ikon: Globe },
      { ke: "/portal/admin/pengaturan", label: "Pengaturan", ikon: Settings2 },
    ],
  },
  {
    peran: "DOSEN", jalur: "/portal/dosen", nama: "Ruang dosen",
    menu: [
      { ke: "/portal/dosen", label: "Beranda", ikon: House },
      { ke: "/portal/dosen/pengajaran", label: "Pengajaran", ikon: BookOpen },
      { ke: "/portal/dosen/penelitian", label: "Penelitian", ikon: FlaskConical },
      { ke: "/portal/dosen/pkm", label: "PkM", ikon: HandHeart },
      { ke: "/portal/dosen/evaluasi", label: "Hasil evaluasi", ikon: ChartBarStacked },
      { ke: "/portal/dosen/surat", label: "Surat", ikon: Mail },
      { ke: "/portal/dosen/berita", label: "Berita", ikon: Newspaper },
      { ke: "/portal/dosen/dokumen", label: "Dokumen saya", ikon: FolderOpen },
      { ke: "/portal/dosen/arsip", label: "Arsip dokumen", ikon: Archive },
      { ke: "/portal/dosen/profil", label: "Profil saya", ikon: IdCard },
    ],
  },
  {
    peran: "MAHASISWA", jalur: "/portal/mahasiswa", nama: "Ruang mahasiswa",
    menu: [
      { ke: "/portal/mahasiswa", label: "Beranda", ikon: House },
      { ke: "/portal/mahasiswa/arsip", label: "Dokumen kuliah", ikon: BookOpen },
      { ke: "/portal/mahasiswa/kuesioner", label: "Kuesioner", ikon: ListChecks },
      { ke: "/portal/mahasiswa/surat", label: "Surat", ikon: Mail },
      { ke: "/portal/mahasiswa/profil", label: "Profil saya", ikon: IdCard },
    ],
  },
];
export const PENGATURAN = { ke: "/portal/admin/pengaturan", label: "Pengaturan" };
export const ruangMilik = (peran: Peran[]) => RUANG.filter((r) => peran.includes(r.peran));
