import { LABEL_SEMESTER, namaTahunAkademik, type SemesterRingkas } from "@pkim/shared";

// Tanggal akademik tidak punya jam, jadi selalu dibaca sebagai UTC supaya tidak bergeser
const fTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fWaktu = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const tanggal = (s: string) => fTanggal.format(new Date(s));
export const waktu = (s: string) => fWaktu.format(new Date(s));
export const namaSemester = (s: SemesterRingkas) => `${LABEL_SEMESTER[s.jenis]} ${namaTahunAkademik(s.tahunMulai)}`;
