import { useEffect } from "react";
import { useRouteError } from "react-router";
import { Halaman } from "./dasar.tsx";

const PENANDA = "dimuat-ulang";
/**
 * Setelah website diperbarui, halaman yang sudah lama terbuka masih mencari file versi lama.
 * Memuat ulang sekali mengambil versi baru; bila tetap gagal, pengguna yang memutuskan.
 */
export function GagalDibuka() {
  const galat = useRouteError();
  const fileHilang = galat instanceof TypeError && /import|module/i.test(galat.message);
  useEffect(() => {
    console.error(galat);
    if (!fileHilang || Date.now() - Number(sessionStorage.getItem(PENANDA)) < 60_000) return;
    sessionStorage.setItem(PENANDA, String(Date.now()));
    location.reload();
  }, [galat, fileHilang]);
  return (
    <main>
      <Halaman judul="Halaman belum bisa dibuka">
        <p className="mb-5 text-redup">{fileHilang ? "Periksa koneksi internet, lalu muat ulang." : "Terjadi gangguan saat menampilkan halaman ini."}</p>
        <button className="tombol tombol-utama" onClick={() => location.reload()}>Muat ulang</button>
      </Halaman>
    </main>
  );
}
