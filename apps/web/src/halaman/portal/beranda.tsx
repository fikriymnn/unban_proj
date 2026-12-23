import { namaLengkap } from "@pkim/shared";
import { Link } from "react-router";
import { Halaman } from "../../komponen/dasar.tsx";
import { SemesterBerjalan } from "../../komponen/semester-berjalan.tsx";
import { useAkun } from "../../lib/data.ts";

export function Beranda({ bagian }: { bagian: "dosen" | "mahasiswa" }) {
  const saya = useAkun();
  const kurang =
    bagian === "dosen"
      ? [
          !saya.dosen?.nidn && !saya.dosen?.nuptk && "NIDN atau NUPTK",
          !saya.dosen?.gelarBelakang && "gelar",
          !saya.dosen?.telepon && "nomor telepon",
        ].filter(Boolean)
      : [!saya.mahasiswa?.telepon && "nomor telepon"].filter(Boolean);
  return (
    <Halaman
      judul={`Halo, ${bagian === "dosen" ? namaLengkap(saya.nama, saya.dosen) : saya.nama}`}
      ket={saya.mahasiswa && bagian === "mahasiswa" ? `NIM ${saya.mahasiswa.nim}, angkatan ${saya.mahasiswa.angkatan}` : undefined}
    >
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
        <section>
          <h2>{kurang.length ? "Profil Anda belum lengkap" : "Profil Anda sudah lengkap"}</h2>
          <p className="mt-1 mb-5 text-redup">
            {kurang.length ? `Masih kosong: ${kurang.join(", ")}.` : "Periksa lagi bila ada data yang berubah."}
          </p>
          <Link to={`/portal/${bagian}/profil`} className={`tombol ${kurang.length ? "tombol-utama" : "tombol-biasa"}`}>
            {kurang.length ? "Lengkapi profil" : "Lihat profil"}
          </Link>
        </section>
        <section aria-label="Semester berjalan" className="self-start bg-kabut p-6"><SemesterBerjalan s={saya.semesterAktif} /></section>
      </div>
    </Halaman>
  );
}
