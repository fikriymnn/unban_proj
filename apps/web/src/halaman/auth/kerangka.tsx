import type { ReactNode } from "react";
import { Link } from "react-router";
import { Lambang, useJudul } from "../../komponen/dasar.tsx";

export function KerangkaAuth({ judul, children }: { judul: string; children: ReactNode }) {
  useJudul(judul);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col px-6 py-8 sm:px-12 lg:px-20">
        <Link to="/" className="self-start">
          <img src="/logo-universitas-bandung.svg" alt="Universitas Bandung, ke beranda" className="h-28 w-auto" />
        </Link>
        <div className="flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="mb-6">{judul}</h1>
          {children}
        </div>
      </main>
      <aside className="relative hidden overflow-hidden bg-biru-tua text-white lg:block">
        <Lambang className="absolute -top-[8%] left-[12%] w-[72rem] text-biru/60" />
        <div className="absolute inset-x-0 bottom-0 p-14">
          <p className="max-w-md font-judul text-5xl leading-[1.1]">Portal Pendidikan Kimia</p>
          <p className="mt-4 max-w-sm text-xl text-white/90">Tempat dosen dan mahasiswa mengurus administrasi prodi.</p>
        </div>
      </aside>
    </div>
  );
}
