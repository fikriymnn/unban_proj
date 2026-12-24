import { hariIni, skemaAgenda, skemaBerita } from "@pkim/shared";
import { db } from "../src/db.ts";
import type { Pelaku } from "../src/layanan/akses-dokumen.ts";
import { simpanAgenda } from "../src/layanan/agenda.ts";
import { putuskanBerita, simpanBerita } from "../src/layanan/berita.ts";
import { daftar, gambar, h2, p, tulisan } from "./contoh-website.ts";

/* Berita dan agenda contoh. Semuanya karangan, termasuk fotonya. */

const hari = (geser: number) => new Date(Date.parse(hariIni()) + geser * 86_400_000).toISOString().slice(0, 10);
const tabung = (x: number, warna: string) =>
  `<g transform="translate(${x} 170)"><path d="M0 0h110v400a55 55 0 0 1-110 0z" fill="#fff" opacity=".75"/><path d="M10 180h90v220a45 45 0 0 1-90 0z" fill="${warna}"/><rect x="-12" y="-16" width="134" height="22" rx="5" fill="#fff"/></g>`;

export async function isiBerita(orang: (nama: string) => Promise<Pelaku>) {
  const [admin, bagus, laila, hendra] = await Promise.all([orang("kaprodi"), orang("bagus"), orang("laila"), orang("hendra")]);
  const tulis = (o: Pelaku, isi: object) => simpanBerita(o, null, skemaBerita.parse({ sampulId: null, atasNamaProdi: false, lalu: "SIMPAN", ...isi }));
  const tanggalkan = (id: string, geser: number) => db.berita.update({ where: { id }, data: { terbitPada: new Date(Date.now() + geser * 86_400_000) } });

  const foto = await gambar(bagus, 1600, 1000, `<rect width="1600" height="1000" fill="#c9dcee"/>${["#195d9d", "#5b94c8", "#a9cbea", "#e3eef8"].map((w, i) => tabung(430 + i * 215, w)).join("")}
    <text x="48" y="940" font-size="36" fill="#0e2f52">Foto contoh</text>`);
  const pelatihan = await tulis(bagus, {
    judul: "Guru SMA berlatih praktikum kimia dengan bahan dari dapur", lalu: "AJUKAN", sampulId: foto.id, sampulAlt: "Empat tabung berisi larutan biru dengan kepekatan berbeda",
    ringkasan: "Kubis ungu, cuka, dan soda kue dipakai untuk mengajarkan asam dan basa di sekolah yang belum punya laboratorium lengkap.",
    isi: tulisan(
      p("Berita contoh. Dua puluh guru dari delapan sekolah mencoba enam percobaan yang alatnya bisa dibeli di pasar. Setiap percobaan selesai dalam satu jam pelajaran, termasuk waktu membersihkan meja."),
      h2("Kubis ungu sebagai indikator"),
      p("Air rebusan kubis ungu berubah merah muda saat bertemu cuka dan hijau kebiruan saat bertemu soda kue. Peserta menyusun deret warnanya sendiri, lalu memakainya untuk menebak sifat sabun, air jeruk, dan air kapur."),
      { type: "blockquote", content: [p("Siswa saya akhirnya bisa melihat perubahan warnanya sendiri, tidak hanya dari gambar di buku.")] },
      p("Yang dibawa pulang setiap peserta:"),
      daftar("bulletList", "lembar kerja enam percobaan,", "daftar bahan beserta perkiraan harganya, dan", "panduan keselamatan untuk kelas tanpa laboratorium."),
    ),
  });
  await putuskanBerita(admin, pelatihan.id, { putusan: "TERBITKAN", revisi: pelatihan.revisi });
  await tanggalkan(pelatihan.id, -7);

  const praktikum = await tulis(admin, {
    judul: "Angkatan pertama menyelesaikan praktikum Kimia Dasar", lalu: "TERBITKAN", atasNamaProdi: true,
    ringkasan: "Sepuluh percobaan selesai dalam satu semester, dimulai dari keselamatan kerja di laboratorium.",
    isi: tulisan(p("Berita contoh. Percobaan terakhir adalah titrasi asam dan basa. Setiap mahasiswa menyusun laporan sendiri dan mempresentasikan satu percobaan pilihannya.")),
  });
  await tanggalkan(praktikum.id, -13);
  const jadwal = await tulis(admin, {
    judul: "Jadwal ujian akhir semester ganjil 2026/2027", lalu: "TERBITKAN", atasNamaProdi: true,
    ringkasan: "Ujian berlangsung selama dua minggu. Jadwal setiap mata kuliah dibagikan dosen pengampunya.",
    isi: tulisan(p("Berita contoh. Mahasiswa hadir lima belas menit sebelum ujian dimulai dan membawa kartu mahasiswa.")),
  });
  await tanggalkan(jadwal.id, -17);

  await tulis(laila, {
    judul: "Media ajar ikatan kimia buatan dosen dicoba di dua sekolah", lalu: "AJUKAN",
    ringkasan: "Siswa menyusun molekul dari kartu bermagnet, lalu menggambarkan strukturnya di buku.",
    isi: tulisan(p("Berita contoh. Uji coba berlangsung dua kali pertemuan di setiap sekolah.")),
  });
  const kunjungan = await tulis(hendra, {
    judul: "Kunjungan ke laboratorium pengujian air", lalu: "AJUKAN", ringkasan: "Mahasiswa melihat cara air minum diperiksa sebelum sampai ke rumah.",
    isi: tulisan(p("Berita contoh. Rombongan diterima petugas laboratorium pada pagi hari.")),
  });
  await putuskanBerita(admin, kunjungan.id, { putusan: "KEMBALIKAN", revisi: kunjungan.revisi, catatan: "Contoh catatan. Tambahkan tanggal kunjungan dan nama tempatnya." });

  for (const isi of [
    { judul: "Kuliah tamu: kimia hijau di sekolah", tanggal: hari(12), jamMulai: "09:00", jamSelesai: "11:30", tempat: "Aula contoh lantai 3", keterangan: "Terbuka untuk mahasiswa dan guru kimia. Kursi terbatas.", tautan: "https://contoh.test/daftar" },
    { judul: "Ujian akhir semester ganjil", tanggal: hari(18), sampai: hari(29) },
    { judul: "Rapat persiapan akreditasi", tanggal: hari(-10), jamMulai: "13:00", tempat: "Ruang prodi" },
  ]) await simpanAgenda(admin.id, null, skemaAgenda.parse(isi));
  console.log("Berita dan agenda contoh dibuat: 3 berita terbit, 1 menunggu diperiksa, 1 dikembalikan, dan 3 agenda.");
}
