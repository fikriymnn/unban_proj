// Tanggal akademik tidak punya jam, jadi selalu dibaca sebagai UTC supaya tidak bergeser
const fTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fWaktu = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const tanggal = (s: string) => fTanggal.format(new Date(s));
export const waktu = (s: string) => fWaktu.format(new Date(s));
interface JadwalAgenda { tanggal: string; sampai: string | null; jamMulai: string | null; jamSelesai: string | null }
/** "Kamis, 7 Januari 2027" atau "4 sampai 15 Januari 2027". */
export function hariAgenda({ tanggal: a, sampai: b }: JadwalAgenda) {
  if (!b) return `${new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(new Date(a))}, ${tanggal(a)}`;
  const [hari, bulan, tahun] = tanggal(a).split(" ");
  const awal = a.slice(0, 7) === b.slice(0, 7) ? hari : a.slice(0, 4) === b.slice(0, 4) ? `${hari} ${bulan}` : `${hari} ${bulan} ${tahun}`;
  return `${awal} sampai ${tanggal(b)}`;
}
export const jamAgenda = ({ jamMulai, jamSelesai }: JadwalAgenda) =>
  jamMulai && `pukul ${jamMulai.replace(":", ".")}${jamSelesai ? ` sampai ${jamSelesai.replace(":", ".")}` : ""} WIB`;

const fAngka = new Intl.NumberFormat("id-ID");
export const angka = (n: number) => fAngka.format(n);
export const rupiah = (n: number) => `Rp ${angka(n)}`;
