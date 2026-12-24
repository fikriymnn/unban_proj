import { CalendarDays, FileCheck, Hash, History, MailPlus, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { Halaman } from "../../../komponen/dasar.tsx";

const ISI = [
  { ke: "tahun-akademik", nama: "Tahun akademik", ket: "Tanggal semester dan semester yang sedang aktif", ikon: CalendarDays },
  { ke: "jenis-dokumen", nama: "Jenis dokumen", ket: "Daftar periksa kelas, serta tingkat akses dan kriteria akreditasi tiap jenis", ikon: FileCheck },
  { ke: "jenis-surat", nama: "Jenis surat", ket: "Template Word dan isian tiap surat, serta siapa yang bisa mengajukannya", ikon: MailPlus },
  { ke: "nomor-surat", nama: "Nomor surat", ket: "Format nomor dan nomor terakhir yang sudah dipakai", ikon: Hash },
  { ke: "sampah", nama: "Tempat sampah", ket: "Pulihkan dokumen yang terhapus, atau hapus permanen", ikon: Trash2 },
  { ke: "riwayat", nama: "Riwayat aktivitas", ket: "Siapa mengubah apa, dan kapan", ikon: History },
];

export function Pengaturan() {
  return (
    <Halaman judul="Pengaturan">
      <ul className="border-t border-garis">
        {ISI.map(({ ke, nama, ket, ikon: Ikon }) => (
          <li key={ke} className="border-b border-garis">
            <Link to={ke} className="-mx-2 flex items-center gap-5 px-2 py-4 hover:bg-kabut">
              <Ikon aria-hidden className="size-6 shrink-0 text-biru" />
              <span><span className="block font-semibold">{nama}</span><span className="block text-redup">{ket}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </Halaman>
  );
}
