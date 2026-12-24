import { rm } from "node:fs/promises";
import { type DataProfilPublik, skemaKurikulumWebsite, skemaMataKuliah, skemaPengaturanWebsite, skemaProfilPublik, skemaTulisan } from "@pkim/shared";
import sharp from "sharp";
import { db } from "../src/db.ts";
import type { Pelaku } from "../src/layanan/akses-dokumen.ts";
import { ubahDokumen } from "../src/layanan/dokumen.ts";
import { simpanGambar } from "../src/layanan/gambar.ts";
import { dariBuffer } from "../src/layanan/penyimpanan.ts";
import { simpanMataKuliah } from "../src/layanan/perkuliahan.ts";
import { aturDokumenWebsite, aturKurikulum, aturWebsite, simpanHalaman, simpanProfilPublik, urutkanDosen } from "../src/layanan/website.ts";

/* Isi website contoh. Semuanya karangan, termasuk kurikulum dan fotonya. */

const SEMESTER: Record<number, [string, number][]> = {
  1: [["Fisika Dasar", 3], ["Biologi Umum", 2], ["Pendidikan Agama", 2], ["Bahasa Indonesia", 2]],
  2: [["Praktikum Kimia Dasar II", 1], ["Psikologi Pendidikan", 2], ["Statistika", 3], ["Keselamatan Laboratorium", 2], ["Pancasila", 2], ["Bahasa Inggris", 2], ["Belajar dan Pembelajaran", 3]],
  3: [["Kimia Organik I", 3], ["Kimia Analitik I", 3], ["Kimia Anorganik I", 3], ["Termodinamika Kimia", 3], ["Praktikum Kimia Analitik", 1], ["Kurikulum Kimia Sekolah", 3], ["Kewarganegaraan", 2]],
  4: [["Kimia Organik II", 3], ["Kimia Analitik II", 3], ["Kimia Anorganik II", 3], ["Kinetika Kimia", 3], ["Praktikum Kimia Organik", 1], ["Strategi Pembelajaran Kimia", 3], ["Asesmen Pembelajaran Kimia", 3]],
  5: [["Biokimia", 3], ["Kimia Kuantum dan Ikatan", 3], ["Praktikum Kimia Fisika", 1], ["Media Pembelajaran Kimia", 3], ["Perencanaan Pembelajaran", 3], ["Metodologi Penelitian Pendidikan", 3], ["Kewirausahaan", 2]],
  6: [["Pembelajaran Mikro", 3], ["Kimia Bahan Alam", 2], ["Pengelolaan Laboratorium", 2], ["Analisis Data Penelitian", 3], ["Kimia Pangan", 2], ["Etnosains dalam Kimia", 2], ["Seminar Proposal", 2]],
  7: [["Pengenalan Lapangan Persekolahan", 4], ["Kuliah Kerja Nyata", 4], ["Kimia Hijau", 2], ["Inovasi Pembelajaran Kimia", 2], ["Literasi Sains", 2]],
  8: [["Skripsi", 6], ["Seminar Pendidikan Kimia", 2], ["Publikasi Ilmiah", 2]],
};

export const gambar = async (p: Pelaku, lebar: number, tinggi: number, isi: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}" font-family="sans-serif">${isi}</svg>`;
  const file = await dariBuffer(await sharp(Buffer.from(svg)).png().toBuffer(), "contoh.png");
  const g = await simpanGambar(p, file);
  await rm(file.jalur, { force: true });
  return g;
};
const potret = (p: Pelaku, latar: string, baju: string) => gambar(p, 960, 1200,
  `<rect width="960" height="1200" fill="${latar}"/><circle cx="480" cy="500" r="190" fill="#f4e3d3"/><path d="M110 1200c0-270 160-420 370-420s370 150 370 420z" fill="${baju}"/>
   <text x="40" y="60" font-size="34" fill="#0e2f52">Foto contoh</text>`);

const teks = (text: string, tebal = false) => ({ type: "text", text, ...(tebal && { marks: [{ type: "bold" }] }) });
export const p = (...isi: (string | object)[]) => ({ type: "paragraph", content: isi.map((x) => (typeof x === "string" ? teks(x) : x)) });
export const h2 = (isi: string) => ({ type: "heading", attrs: { level: 2 }, content: [teks(isi)] });
export const daftar = (jenis: "bulletList" | "orderedList", ...isi: string[]) => ({ type: jenis, content: isi.map((x) => ({ type: "listItem", content: [p(x)] })) });
export const tulisan = (...content: object[]) => skemaTulisan.parse({ type: "doc", content });

export async function isiWebsite(orang: (nama: string) => Promise<Pelaku & { dosenId: string }>) {
  const [admin, bagus, laila, hendra, nurul] = await Promise.all([orang("kaprodi"), orang("bagus"), orang("laila"), orang("hendra"), orang("nurul")]);

  for (const [ke, isi] of Object.entries(SEMESTER))
    for (const [i, [nama, sks]] of isi.entries())
      if (!(await db.mataKuliah.findFirst({ where: { nama } })))
        await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode: `KIM${ke}${11 + i}`, nama, sks, semesterKe: Number(ke) }));
  await aturKurikulum(admin.id, skemaKurikulumWebsite.parse({ tampil: true, pengantar: "Kurikulum contoh. Mulai dari dasar kimia dan pendidikan, lalu makin banyak praktik mengajar.", disembunyikan: [] }));

  await aturWebsite(admin.id, skemaPengaturanWebsite.parse({
    pengantar: "Kami menyiapkan guru kimia yang terampil di laboratorium dan percaya diri di depan kelas.",
    alamat: "Gedung Contoh lantai 2, Jalan Contoh No. 1, Kota Bandung", email: "pendidikan.kimia@contoh.test", telepon: "022-0000-0000", jamLayanan: "Senin sampai Jumat, 08.00–15.00",
  }));

  await simpanHalaman(admin, "visi-keilmuan", { terbitkan: true, isi: tulisan(
    p("Teks contoh. Ganti dengan rumusan yang sudah disahkan."),
    { type: "blockquote", content: [p("Menjadi rujukan pendidikan guru kimia yang mengajar lewat percobaan dan kearifan lokal.")] },
    h2("Misi"),
    daftar("orderedList", "Menyelenggarakan pendidikan guru kimia yang berpijak pada kerja laboratorium.", "Meneliti cara belajar kimia yang cocok untuk sekolah dengan alat terbatas.", "Mendampingi guru kimia di sekolah mitra."),
    h2("Tujuan"),
    p("Lulusan mampu ", teks("merancang, mengajar, dan menilai", true), " pembelajaran kimia di SMA, SMK, dan madrasah."),
  ) });
  const bagan = await gambar(admin, 1600, 900, `<rect width="1600" height="900" fill="#eef4fa"/>
    <path d="M800 260v170M300 560V430h1000v130M800 430v130" fill="none" stroke="#195d9d" stroke-width="6"/>
    ${[[560, 120, "Ketua program studi"], [60, 560, "Penjaminan mutu"], [560, 560, "Laboratorium"], [1060, 560, "Kemahasiswaan"]].map(([x, y, t]) => `<rect x="${x}" y="${y}" width="480" height="140" fill="#0e2f52"/><text x="${Number(x) + 240}" y="${Number(y) + 84}" font-size="40" fill="#fff" text-anchor="middle">${t}</text>`).join("")}
    <text x="60" y="840" font-size="32" fill="#0e2f52">Bagan contoh</text>`);
  await simpanHalaman(admin, "struktur", { terbitkan: true, isi: tulisan(
    p("Prodi dipimpin seorang ketua program studi yang dibantu tiga penanggung jawab bidang."),
    { type: "gambar", attrs: { id: bagan.id, alt: "Bagan: ketua program studi membawahi penjaminan mutu, laboratorium, dan kemahasiswaan", keterangan: "Struktur organisasi, contoh" } },
  ) });
  await simpanHalaman(admin, "sejarah", { terbitkan: false, isi: tulisan(p("Draf contoh. Tulis kapan prodi berdiri, nomor SK pendiriannya, dan siapa yang merintisnya.")) });

  const profil = (o: Pelaku, isi: Partial<Record<keyof DataProfilPublik, unknown>>) =>
    simpanProfilPublik(o, skemaProfilPublik.parse({ tampil: true, emailTampil: false, fotoId: null, ...isi }));
  await profil(admin, {
    fotoId: (await potret(admin, "#c9dcee", "#0e2f52")).id, bidang: "Asesmen pembelajaran kimia", emailTampil: true, orcid: "0000-0000-0000-0000",
    riwayat: "Teks contoh. Menempuh pendidikan doktor di bidang pendidikan sains, dengan penelitian tentang cara menilai kerja siswa di laboratorium.\n\nSaat ini mengampu Kimia Dasar I dan Asesmen Pembelajaran Kimia.",
  });
  await profil(bagus, { fotoId: (await potret(bagus, "#dbe7f3", "#195d9d")).id, bidang: "Kimia organik dan etnosains", riwayat: "Teks contoh. Meneliti pewarna alam sebagai bahan ajar asam dan basa." });
  await profil(laila, { fotoId: (await potret(laila, "#b9d3ea", "#172032")).id, bidang: "Media pembelajaran kimia" });
  await profil(hendra, { bidang: "Kimia analitik" });
  await urutkanDosen(admin.id, [admin, bagus, laila, hendra, nurul].map((o) => o.dosenId));

  for (const judul of ["Rumusan visi keilmuan prodi", "RPS Kimia Dasar I (A)"]) {
    const d = await db.dokumen.findFirst({ where: { judul, dihapusPada: null, versi: { some: { status: "TERVERIFIKASI" } } } });
    if (d) await ubahDokumen(admin, d.id, { judul, akses: "PUBLIK", tautan: d.tautan });
  }
  await aturDokumenWebsite(admin.id, true);
  console.log("Isi website contoh dibuat: 3 halaman, 4 profil dosen, kurikulum, dan 2 dokumen publik.");
}
