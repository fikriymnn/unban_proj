/** Mengisi database pengembangan dengan data contoh. Semua nama, NIM, dan nomor di sini fiktif. */
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import {
  type DataJenisSurat, type NilaiIsian, type Peran, skemaCatatNomor, skemaDefinisiIsian, skemaJenisSurat, skemaKegiatan, skemaKelas, skemaMataKuliah, skemaPengaturanNomor,
  skemaPengguna, skemaPutusan, skemaSandi, skemaSuratMasuk, skemaTahunAkademik, skemaTindakLanjut, skemaUploadBaru, type StatusVersi, type TipeIsian,
} from "@pkim/shared";
import { auth } from "../src/auth.ts";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import * as arsip from "../src/layanan/dokumen.ts";
import { buatKegiatan } from "../src/layanan/kegiatan.ts";
import { buatPengguna } from "../src/layanan/pengguna.ts";
import { aturFormatNomor, catatNomor } from "../src/layanan/nomor-surat.ts";
import { dariBuffer, siapkanPenyimpanan, terimaFile } from "../src/layanan/penyimpanan.ts";
import { buatKelas, simpanMataKuliah } from "../src/layanan/perkuliahan.ts";
import { aktifkanSemester, buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import * as surat from "../src/layanan/surat.ts";
import { catatSuratMasuk, tindakLanjuti } from "../src/layanan/surat-masuk.ts";
import { aturArsip, aturIsian, gantiTemplate, simpanJenisSurat } from "../src/layanan/template-surat.ts";
import { TEMPLATE_CONTOH } from "./contoh-docx.ts";
import { contohPdf } from "./contoh-pdf.ts";
import { isiBerita } from "./contoh-berita.ts";
import { isiKuesioner } from "./contoh-kuesioner.ts";
import { isiWebsite } from "./contoh-website.ts";

const DOMAIN = "@contoh.test";

/** Tiap bagian dilewati bila sudah terisi, jadi aman dijalankan lagi setelah ada bagian baru. */
async function isi() {
  if (konfigurasi.NODE_ENV === "production") throw new Error("Data contoh tidak boleh diisi di produksi.");
  if (await db.user.count({ where: { NOT: { email: { endsWith: DOMAIN } } } }))
    throw new Error("Database ini berisi akun selain akun contoh. Pengisian dibatalkan.");
  if (await db.user.count()) console.log("Akun contoh sudah ada, dilewati.");
  else await isiAkun();
  if (await db.mataKuliah.count()) console.log("Data perkuliahan sudah ada, dilewati.");
  else await isiPerkuliahan();
  if ((await db.kegiatan.count()) || (await db.dokumen.count({ where: { jenis: { modul: { not: "KELAS" } } } })))
    console.log("Penelitian, PkM, dan dokumen lain sudah ada, dilewati.");
  else await isiKegiatan();
  if (await db.jenisSurat.count()) console.log("Jenis surat sudah ada, dilewati.");
  else await isiSurat();
  if ((await db.suratMasuk.count()) || (await db.nomorSurat.count({ where: { suratId: null } }))) console.log("Buku nomor dan surat masuk sudah ada, dilewati.");
  else await isiBukuSurat();
  if ((await db.profilPublik.count()) || (await db.halamanWebsite.count({ where: { diubahPada: { not: null } } }))) console.log("Isi website sudah ada, dilewati.");
  else await isiWebsite(orang);
  if ((await db.berita.count()) || (await db.agenda.count())) console.log("Berita dan agenda sudah ada, dilewati.");
  else await isiBerita(orang);
  if ((await db.pesertaKelas.count()) || (await db.periodeKuesioner.count())) console.log("Peserta kelas dan kuesioner sudah ada, dilewati.");
  else await isiKuesioner(await orang("kaprodi"));
}

async function isiAkun() {
  const sandi = await (await auth.$context).password.hash(skemaSandi.parse(process.env.CONTOH_SANDI));
  const dosen = (n: number, gelarBelakang: string, gelarDepan = "") => ({
    nidn: `00000000${String(n).padStart(2, "0")}`, gelarDepan, gelarBelakang,
  });
  const akun = [
    { nama: "Ratna Wulandari", email: "kaprodi", peran: ["ADMIN", "DOSEN"], dosen: dosen(1, "M.Pd.", "Dr.") },
    { nama: "Bagus Prasetyo", email: "bagus", peran: ["DOSEN"], dosen: dosen(2, "M.Si.") },
    { nama: "Laila Kusuma", email: "laila", peran: ["DOSEN"], dosen: dosen(3, "M.Pd.") },
    { nama: "Hendra Saputra", email: "hendra", peran: ["DOSEN"], dosen: dosen(4, "M.Sc.") },
    { nama: "Nurul Aini", email: "nurul", peran: ["DOSEN"], dosen: dosen(5, "M.Pd.") },
    { nama: "Dimas Arya", email: "dimas", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-001", angkatan: 2026 } },
    { nama: "Salsa Maharani", email: "salsa", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-002", angkatan: 2026 } },
    { nama: "Yoga Pranata", email: "yoga", peran: ["MAHASISWA"], mahasiswa: { nim: "CONTOH-003", angkatan: 2026 } },
  ];
  const idAkun: string[] = [];
  for (const a of akun) {
    const { id } = await buatPengguna(null, skemaPengguna.parse({ ...a, email: a.email + DOMAIN }));
    idAkun.push(id);
    await db.account.create({
      data: { id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: sandi },
    });
  }
  await db.verification.deleteMany(); // tautan aktivasi tidak diperlukan, sandinya sudah diisi

  await buatTahunAkademik(idAkun[0]!, skemaTahunAkademik.parse({
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" },
    genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  const [tahun] = await daftarTahunAkademik();
  await aktifkanSemester(idAkun[0]!, tahun!.semester[0]!.id);
  console.log(`8 akun contoh dibuat (kaprodi${DOMAIN}, bagus${DOMAIN}, dimas${DOMAIN}, ...). Sandinya ada di CONTOH_SANDI pada .env.`);
}

const CONTOH: { kode: string; nama: string; sks: number; pengampu: string[]; dokumen: [jenis: string, nama: string, status: StatusVersi, baris: string[]][] }[] = [
  {
    kode: "KIM101", nama: "Kimia Dasar I", sks: 3, pengampu: ["bagus", "kaprodi"],
    dokumen: [
      ["rps", "RPS", "TERVERIFIKASI", ["Struktur atom dan sistem periodik", "Ikatan kimia", "Stoikiometri", "Termokimia"]],
      ["kontrak", "Kontrak kuliah", "TERVERIFIKASI", ["Kehadiran minimal 80 persen", "Tugas 30, UTS 30, UAS 40"]],
      ["presensi", "Presensi", "DIAJUKAN", ["Pertemuan 1 sampai 8", "CONTOH-001, CONTOH-002, CONTOH-003"]],
      ["materi", "Materi ajar", "DRAF", ["Pertemuan 3: ikatan ionik dan kovalen"]],
    ],
  },
  {
    kode: "KIM102", nama: "Matematika Kimia", sks: 2, pengampu: ["laila"],
    dokumen: [["rps", "RPS", "DIAJUKAN", ["Fungsi dan logaritma", "Turunan untuk laju reaksi"]]],
  },
  {
    kode: "KIM103", nama: "Praktikum Kimia Dasar I", sks: 1, pengampu: ["hendra"],
    dokumen: [["rps", "RPS", "DIKEMBALIKAN", ["Keselamatan kerja di laboratorium", "Titrasi asam basa"]]],
  },
  { kode: "PEN101", nama: "Pengantar Pendidikan", sks: 2, pengampu: ["nurul"], dokumen: [] },
];

const orang = async (nama: string) => {
  const u = await db.user.findUniqueOrThrow({ where: { email: nama + DOMAIN }, include: { peran: true, dosen: true } });
  return { id: u.id, peran: u.peran.map((p) => p.peran as Peran), dosenId: u.dosen!.id };
};
type Orang = Awaited<ReturnType<typeof orang>>;

interface ContohDokumen { jenis: string; judul: string; status: StatusVersi; baris: string[]; semesterId?: string; tautan?: string; catatan?: string }
async function uploadContoh(admin: Orang, pemilik: Orang, tujuan: arsip.Tujuan, c: ContohDokumen) {
  const isiFile = contohPdf(c.judul, ["Data contoh, bukan dokumen resmi prodi.", "", ...c.baris]);
  const file = await terimaFile(Readable.from([isiFile]), `${c.judul}.pdf`);
  const isi = skemaUploadBaru.parse({
    jenisId: `jenis-${c.jenis}`, judul: c.judul, semesterId: c.semesterId, tautan: c.tautan, ajukan: c.status === "DRAF" ? "tidak" : "ya",
  });
  const d = await arsip.buatDokumen(pemilik, tujuan, isi, file);
  if (c.status === "TERVERIFIKASI") await arsip.putuskan(admin, d.versi.id, skemaPutusan.parse({ putusan: "VERIFIKASI" }));
  if (c.status === "DIKEMBALIKAN") await arsip.putuskan(admin, d.versi.id, skemaPutusan.parse({ putusan: "KEMBALIKAN", catatan: c.catatan }));
}

async function isiPerkuliahan() {
  await siapkanPenyimpanan();
  const semester = await db.semester.findFirst({ where: { penandaAktif: true } });
  if (!semester) return console.log("Belum ada semester aktif, data perkuliahan dilewati.");
  const admin = await orang("kaprodi");
  for (const c of CONTOH) {
    await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode: c.kode, nama: c.nama, sks: c.sks, semesterKe: 1 }));
    const mk = await db.mataKuliah.findUniqueOrThrow({ where: { kode: c.kode } });
    const pengampu = await Promise.all(c.pengampu.map(orang));
    const kelas = await buatKelas(admin.id, skemaKelas.parse({
      mataKuliahId: mk.id, semesterId: semester.id, nama: "A", pengampu: pengampu.map((p) => p.dosenId),
    }));
    for (const [jenis, nama, status, baris] of c.dokumen)
      await uploadContoh(admin, pengampu[0]!, { modul: "KELAS", kelasId: kelas.id }, {
        jenis, judul: `${nama} ${c.nama} (A)`, status, baris, catatan: "Tambahkan CPMK untuk pertemuan 5 sampai 8, lalu lengkapi daftar pustaka.",
      });
  }
  await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode: "KIM104", nama: "Kimia Dasar II", sks: 3, semesterKe: 2 }));
  console.log("5 mata kuliah, 4 kelas, dan 6 dokumen contoh dibuat.");
}

async function isiKegiatan() {
  await siapkanPenyimpanan();
  const [admin, bagus, laila, hendra, nurul] = await Promise.all(["kaprodi", "bagus", "laila", "hendra", "nurul"].map(orang)) as
    [Orang, Orang, Orang, Orang, Orang];
  const mhs = async (nama: string) => (await db.mahasiswa.findFirstOrThrow({ where: { user: { email: nama + DOMAIN } } })).id;
  const [dimas, salsa, yoga] = [await mhs("dimas"), await mhs("salsa"), await mhs("yoga")];
  const kegiatan = async (p: Orang, isi: object) => (await buatKegiatan(p, skemaKegiatan.parse({ ketuaId: p.dosenId, anggota: [], mahasiswa: [], ...isi }))).id;

  const etnosains = await kegiatan(bagus, {
    jenis: "PENELITIAN", judul: "Pengembangan modul kimia hijau berbasis etnosains pewarna alam untuk siswa SMA", tahunMulai: 2026,
    sumberDana: "PERGURUAN_TINGGI", dana: "12.500.000", status: "BERJALAN", anggota: [laila.dosenId],
    mahasiswa: [{ mahasiswaId: dimas, peran: "Uji keterbacaan modul di sekolah mitra" }, { mahasiswaId: salsa }],
  });
  const PENELITIAN = { modul: "PENELITIAN", kegiatanId: etnosains } as const;
  await uploadContoh(admin, bagus, PENELITIAN, {
    jenis: "penelitian-proposal", judul: "Proposal modul kimia hijau", status: "TERVERIFIKASI", baris: ["Latar belakang", "Metode 4D", "Jadwal delapan bulan"],
  });
  await uploadContoh(admin, bagus, PENELITIAN, {
    jenis: "penelitian-kontrak", judul: "Kontrak penelitian modul kimia hijau", status: "DIAJUKAN", baris: ["Nilai kontrak Rp 12.500.000"],
  });
  await uploadContoh(admin, laila, PENELITIAN, {
    jenis: "penelitian-publikasi", judul: "Artikel: pewarna alam sebagai konteks belajar asam basa", status: "DRAF", tautan: "10.1234/contoh.2026.001",
    baris: ["Naskah untuk jurnal nasional terakreditasi"],
  });
  await kegiatan(hendra, {
    jenis: "PENELITIAN", judul: "Adsorpsi logam berat dengan arang tempurung kelapa", tahunMulai: 2025, sumberDana: "MANDIRI", dana: "3.000.000", status: "SELESAI",
  });

  const pkm = await kegiatan(nurul, {
    jenis: "PKM", judul: "Pelatihan praktikum kimia sederhana bagi guru SMA", tahunMulai: 2026, sumberDana: "DALAM_NEGERI", namaPendana: "Yayasan Contoh Pendidikan",
    dana: "8.000.000", status: "SELESAI", anggota: [bagus.dosenId], mahasiswa: [{ mahasiswaId: yoga, peran: "Pendamping praktik titrasi" }],
  });
  const PKM = { modul: "PKM", kegiatanId: pkm } as const;
  await uploadContoh(admin, nurul, PKM, {
    jenis: "pkm-sk", judul: "Surat tugas pelatihan praktikum", status: "TERVERIFIKASI", baris: ["Dua dosen dan satu mahasiswa"],
  });
  await uploadContoh(admin, nurul, PKM, {
    jenis: "pkm-hadir", judul: "Daftar hadir pelatihan praktikum", status: "DIKEMBALIKAN", baris: ["18 peserta"], catatan: "Tanda tangan peserta nomor 7 sampai 12 tidak terbaca.",
  });

  const semesterId = (await db.semester.findFirst({ where: { penandaAktif: true } }))?.id;
  const DOSEN = { modul: "DOSEN" } as const;
  await uploadContoh(admin, bagus, DOSEN, {
    jenis: "dosen-ijazah", judul: "Ijazah S2 Bagus Prasetyo", status: "TERVERIFIKASI", baris: ["Magister Sains, Kimia"],
  });
  if (semesterId)
    await uploadContoh(admin, bagus, DOSEN, { jenis: "dosen-bkd", judul: "BKD Bagus Prasetyo", status: "DIAJUKAN", semesterId, baris: ["Total 13 SKS"] });
  await uploadContoh(admin, laila, DOSEN, {
    jenis: "dosen-pelatihan", judul: "Sertifikat pelatihan asesmen berbasis kelas", status: "TERVERIFIKASI", baris: ["32 jam pelatihan"],
  });

  const PRODI = { modul: "PRODI" } as const;
  await uploadContoh(admin, admin, PRODI, { jenis: "prodi-visi", judul: "Rumusan visi keilmuan prodi", status: "TERVERIFIKASI", baris: ["Naskah contoh"] });
  if (semesterId)
    await uploadContoh(admin, admin, PRODI, {
      jenis: "prodi-notulen", judul: "Notulen rapat awal semester", status: "TERVERIFIKASI", semesterId, baris: ["Pembagian kelas", "Jadwal laboratorium"],
    });
  console.log("2 penelitian, 1 PkM, dan dokumen dosen serta prodi contoh dibuat.");
}

type AturanIsian = Record<string, { label: string; petunjuk?: string; tipe?: TipeIsian; pilihan?: string[] }>;
const TUJUAN = { label: "Surat ditujukan kepada", petunjuk: "Jabatan dan nama lembaga, misalnya Kepala SMA Negeri Contoh" };
type ContohJenis = Partial<DataJenisSurat> & { template: keyof typeof TEMPLATE_CONTOH; isian: AturanIsian };
const JENIS_SURAT: ContohJenis[] = [
  {
    template: "aktif", nama: "Surat keterangan aktif kuliah", kode: "SKA", untukMahasiswa: true, keterangan: "Untuk beasiswa, tunjangan orang tua, atau keperluan lain",
    isian: { keperluan: { label: "Untuk keperluan", petunjuk: "Misalnya pengajuan beasiswa, dengan nama beasiswanya" } },
  },
  {
    template: "izin", nama: "Surat izin observasi atau penelitian", kode: "SIP", untukMahasiswa: true, keterangan: "Untuk sekolah, laboratorium, atau lembaga tempat mengambil data",
    isian: {
      tujuan_surat: TUJUAN, bentuk_kegiatan: { label: "Bentuk kegiatan", tipe: "PILIHAN", pilihan: ["observasi", "penelitian tugas akhir", "pengambilan sampel"] },
      judul_penelitian: { label: "Judul atau topik", tipe: "PARAGRAF" }, tempat_penelitian: { label: "Tempat" },
      tanggal_mulai: { label: "Mulai" }, tanggal_selesai: { label: "Selesai" },
    },
  },
  {
    template: "pengantar", nama: "Surat pengantar PLP atau magang", kode: "SP", untukMahasiswa: true, untukDosen: true, keterangan: "Satu surat bisa memuat beberapa mahasiswa",
    isian: {
      tujuan_surat: TUJUAN, bentuk_kegiatan: { label: "Bentuk kegiatan", tipe: "PILIHAN", pilihan: ["Pengenalan Lapangan Persekolahan (PLP)", "magang"] },
      tanggal_mulai: { label: "Mulai" }, tanggal_selesai: { label: "Selesai" }, mahasiswa_peserta: { label: "Mahasiswa yang ikut" },
    },
  },
  {
    template: "tugas", nama: "Surat tugas dosen", kode: "ST", untukDosen: true, keterangan: "Untuk seminar, pelatihan, PkM, dan kegiatan lain di luar kelas",
    isian: {
      dosen_ditugaskan: { label: "Dosen yang ditugaskan" }, uraian_tugas: { label: "Tugasnya", tipe: "PARAGRAF", petunjuk: "Lanjutan dari kata “untuk”, misalnya menjadi narasumber pada ..." },
      tempat: { label: "Tempat" }, tanggal_kegiatan: { label: "Tanggal kegiatan" },
    },
  },
  {
    template: "undangan", nama: "Undangan rapat", kode: "UND", keterangan: "Rapat dosen dan rapat prodi",
    isian: {
      yang_diundang: { label: "Yang diundang", petunjuk: "Misalnya Bapak/Ibu dosen Prodi Pendidikan Kimia" }, tanggal_rapat: { label: "Tanggal rapat" },
      pukul: { label: "Pukul", petunjuk: "Misalnya 09.00 sampai 11.00 WIB" }, tempat: { label: "Tempat" }, agenda: { label: "Agenda", tipe: "PARAGRAF" },
    },
  },
];

async function buatJenisSurat(adminId: string, { template, isian, ...data }: ContohJenis) {
  const j = await simpanJenisSurat(adminId, null, skemaJenisSurat.parse({ jalur: "PRODI", untukMahasiswa: false, untukDosen: false, aktif: true, ...data }));
  const isi = await gantiTemplate(adminId, j.id, await dariBuffer(await TEMPLATE_CONTOH[template](), `Template ${j.nama}.docx`));
  await aturIsian(adminId, j.id, skemaDefinisiIsian.parse({ isian: isi.isian.map((d) => ({ ...d, petunjuk: "", ...isian[d.kode] })) }));
  return j.id;
}
const setujuiContoh = async (admin: Orang, id: string) => surat.setujuiSurat(admin, id, (await surat.rinciSurat(admin, id)).sidik!);

async function isiSurat() {
  await siapkanPenyimpanan();
  const pelaku = async (nama: string) => {
    const u = await db.user.findUniqueOrThrow({ where: { email: nama + DOMAIN }, include: { peran: true, dosen: true, mahasiswa: true } });
    return { id: u.id, peran: u.peran.map((p) => p.peran as Peran), dosenId: u.dosen?.id ?? "", mahasiswaId: u.mahasiswa?.id ?? "" };
  };
  const [admin, bagus, nurul, dimas, salsa, yoga] = [await pelaku("kaprodi"), await pelaku("bagus"), await pelaku("nurul"), await pelaku("dimas"), await pelaku("salsa"), await pelaku("yoga")];
  const jenis = {} as Record<keyof typeof TEMPLATE_CONTOH, string>;
  for (const j of JENIS_SURAT) jenis[j.template] = await buatJenisSurat(admin.id, j);
  await aturFormatNomor(admin.id, skemaPengaturanNomor.parse({ format: "{urut}/{jenis}/{prodi}/{bulan}/{tahun}", kodeProdi: "PKIM", ulang: "TAHUN", perJenis: false, digit: 3 }));

  const ajukan = async (p: typeof admin, template: keyof typeof jenis, isian: Record<string, NilaiIsian>) => (await surat.ajukanSurat(p, { jenisId: jenis[template], isian })).id;
  const setujui = (id: string) => setujuiContoh(admin, id);

  const terbit = await ajukan(dimas, "aktif", { keperluan: "pengajuan Beasiswa Contoh Nusantara" });
  await setujui(terbit);
  const pindaian = contohPdf("Surat keterangan aktif kuliah", ["Data contoh, pengganti hasil scan surat bertanda tangan."]);
  await surat.terbitkanSurat(admin, terbit, { nomorFakultas: null }, await dariBuffer(pindaian, "Hasil scan surat aktif kuliah.pdf"));
  await setujui(await ajukan(nurul, "tugas", {
    dosen_ditugaskan: [nurul.dosenId, bagus.dosenId], uraian_tugas: "menjadi narasumber Pelatihan Praktikum Kimia Sederhana bagi Guru SMA.",
    tempat: "SMA Contoh Mandiri, Bandung", tanggal_kegiatan: "2027-01-16",
  }));
  const kembali = await ajukan(salsa, "pengantar", {
    tujuan_surat: "Kepala SMA Contoh", bentuk_kegiatan: "Pengenalan Lapangan Persekolahan (PLP)", tanggal_mulai: "2027-02-01", tanggal_selesai: "2027-03-12",
    mahasiswa_peserta: [salsa.mahasiswaId, yoga.mahasiswaId],
  });
  await surat.kembalikanSurat(admin, kembali, "Tulis nama sekolahnya dengan lengkap, beserta kotanya.");
  await ajukan(dimas, "izin", {
    tujuan_surat: "Kepala SMA Contoh Mandiri, Bandung", bentuk_kegiatan: "penelitian tugas akhir", judul_penelitian: "Keterbacaan modul kimia hijau berbasis etnosains pewarna alam",
    tempat_penelitian: "SMA Contoh Mandiri", tanggal_mulai: "2027-01-18", tanggal_selesai: "2027-02-26",
  });
  console.log("5 jenis surat dan 4 surat contoh dibuat.");
}

/** Surat tugas yang masuk arsip, nomor surat dari luar portal, dan surat masuk. */
async function isiBukuSurat() {
  await siapkanPenyimpanan();
  const [admin, bagus, nurul] = [await orang("kaprodi"), await orang("bagus"), await orang("nurul")];
  const tugas = await db.jenisSurat.findUnique({ where: { kode: "ST" }, include: { arsip: true } });
  if (tugas && !tugas.arsip.length) await aturArsip(admin.id, tugas.id, { arsip: ["jenis-dosen-tugas"] });
  const pkm = await db.kegiatan.findFirst({ where: { jenis: "PKM", dosen: { some: { dosenId: nurul.dosenId } } } });
  const { diaturPada } = await db.pengaturanNomor.findUniqueOrThrow({ where: { id: 1 } });
  if (pkm && diaturPada && !(await db.jenisSurat.count({ where: { kode: "ST-PKM" } }))) {
    const jenisId = await buatJenisSurat(admin.id, {
      template: "tugasPkm", nama: "Surat tugas PkM", kode: "ST-PKM", untukDosen: true, keterangan: "Untuk PkM yang sudah tercatat di portal",
      isian: {
        dosen_ditugaskan: { label: "Dosen yang ditugaskan" }, judul_pkm: { label: "PkM", tipe: "KEGIATAN" },
        tempat: { label: "Tempat" }, tanggal_kegiatan: { label: "Tanggal kegiatan" },
      },
    });
    await aturArsip(admin.id, jenisId, { arsip: ["jenis-pkm-sk", "jenis-dosen-tugas"] });
    const { id } = await surat.ajukanSurat(nurul, {
      jenisId, isian: { dosen_ditugaskan: [nurul.dosenId, bagus.dosenId], judul_pkm: pkm.id, tempat: "SMA Contoh Mandiri, Bandung", tanggal_kegiatan: "2026-11-14" },
    });
    await setujuiContoh(admin, id);
    await surat.terbitkanSurat(admin, id, { nomorFakultas: null }, await dariBuffer(contohPdf("Surat tugas PkM", ["Data contoh, pengganti hasil scan surat bertanda tangan."]), "Hasil scan surat tugas PkM.pdf"));
  }
  if (diaturPada)
    await catatNomor(admin.id, skemaCatatNomor.parse({ cara: "BERIKUTNYA", kode: "UND", perihal: "Undangan kuliah tamu kimia bahan alam", tujuan: "Dr. Contoh Narasumber, M.Si." }));
  await catatNomor(admin.id, skemaCatatNomor.parse({
    cara: "SUDAH_ADA", kode: "UND", nomor: "014/UND/PKIM/XI/2025", urut: 14, tanggal: "2025-11-03", perihal: "Undangan rapat persiapan pembukaan prodi", tujuan: "Tim penyusun kurikulum",
  }));

  const masuk = async (isi: object, lanjut?: object) => {
    const data = skemaSuratMasuk.parse(isi);
    const s = await catatSuratMasuk(admin.id, data, await dariBuffer(contohPdf(data.perihal, ["Data contoh, pengganti hasil scan surat masuk.", `Dari: ${data.asal}`]), "Scan surat masuk.pdf"));
    if (lanjut) await tindakLanjuti(admin.id, s.id, skemaTindakLanjut.parse(lanjut));
  };
  await masuk(
    { asal: "Dinas Pendidikan Provinsi Contoh", perihal: "Undangan sosialisasi pendampingan guru kimia", nomor: "421.3/0871/Disdik", tanggalSurat: "2026-12-08", tanggalTerima: "2026-12-10" },
    { tindakLanjut: "Diwakili Nurul Aini pada 17 Desember.", selesai: true },
  );
  await masuk({ asal: "SMA Contoh Mandiri, Bandung", perihal: "Permohonan narasumber pelatihan praktikum", nomor: "112/SMA-CM/XII/2026", tanggalSurat: "2026-12-17", tanggalTerima: "2026-12-21" });
  console.log("Surat tugas PkM, 2 nomor dari luar portal, dan 2 surat masuk contoh dibuat.");
}

await isi()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
