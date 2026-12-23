import { Link } from "react-router";
import { Lambang, useJudul } from "../../komponen/dasar.tsx";

/** Halaman sementara sampai Tahap 4. */
export function BerandaPublik() {
  useJudul("Beranda");
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="wadah py-5">
        <img src="/logo-universitas-bandung.svg" alt="Universitas Bandung" className="h-24 w-auto sm:h-28" />
      </header>
      <main className="bidang-gelap relative flex flex-1 items-start sm:items-center overflow-hidden bg-biru-tua text-white">
        <Lambang className="absolute top-[24rem] -right-24 w-[34rem] text-biru/55 sm:-top-[12%] sm:-right-[14%] sm:w-[max(52rem,72vw)]" />
        <div className="wadah relative py-16">
          <h1 className="max-w-2xl text-[2.75rem]! leading-[1.08]! sm:text-7xl!">Program Studi Pendidikan Kimia</h1>
          <p className="mt-6 max-w-lg text-xl text-white/90">
            Halaman profil, dosen, dan berita sedang disiapkan. Dosen dan mahasiswa sudah bisa login ke portal.
          </p>
          <Link to="/login" className="tombol tombol-terang mt-8">Login ke portal</Link>
        </div>
      </main>
    </div>
  );
}
