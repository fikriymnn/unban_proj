import type { Peran } from "@pkim/shared";
import { CalendarDays, History, House, IdCard, type LucideIcon, UsersRound } from "lucide-react";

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
      { ke: "/portal/admin/pengguna", label: "Dosen dan mahasiswa", ikon: UsersRound },
      { ke: "/portal/admin/tahun-akademik", label: "Tahun akademik", ikon: CalendarDays },
      { ke: "/portal/admin/riwayat", label: "Riwayat aktivitas", ikon: History },
    ],
  },
  {
    peran: "DOSEN", jalur: "/portal/dosen", nama: "Ruang dosen",
    menu: [
      { ke: "/portal/dosen", label: "Beranda", ikon: House },
      { ke: "/portal/dosen/profil", label: "Profil saya", ikon: IdCard },
    ],
  },
  {
    peran: "MAHASISWA", jalur: "/portal/mahasiswa", nama: "Ruang mahasiswa",
    menu: [
      { ke: "/portal/mahasiswa", label: "Beranda", ikon: House },
      { ke: "/portal/mahasiswa/profil", label: "Profil saya", ikon: IdCard },
    ],
  },
];
export const ruangMilik = (peran: Peran[]) => RUANG.filter((r) => peran.includes(r.peran));
