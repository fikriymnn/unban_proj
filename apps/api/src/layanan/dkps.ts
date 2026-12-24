import {
  DAFTAR_MEDIA, DAFTAR_SUMBER_DANA, type JenisKegiatan, LABEL_ASPEK, LABEL_MEDIA, LABEL_SUMBER_DANA, namaLengkap, namaTahunAkademik,
  type SumberDana, URAIAN_ASPEK,
} from "@pkim/shared";
import { db } from "../db.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { konfigurasi } from "../konfigurasi.ts";
import { dokumenTerlihat, type Pelaku } from "./akses-dokumen.ts";
import type { Lembar, Sel } from "./excel.ts";
import { kepuasanTahun } from "./hasil-kuesioner.ts";

/*
 * Tabel DKPS yang bisa diisi dari data portal, untuk disalin ke template LAMDIK.
 * Yang tidak dicatat portal dibiarkan kosong dan kolomnya diberi warna, tidak pernah ditebak.
 */

export interface TabelTerisi { nomor: number; nama: string; jumlah: number; lengkapi: string | null; lembar: Lembar }

type Kolom = Lembar["kolom"];
const kosong = (n: number): null[] => Array<null>(n).fill(null);
export const linkDokumen = (id: string) => `${konfigurasi.APP_URL}/portal/admin/arsip/${id}`;
const denganGelar = { include: { user: { select: { name: true } } } } as const;
const namaDosen = (d: { user: { name: string }; gelarDepan: string | null; gelarBelakang: string | null }) => namaLengkap(d.user.name, d);

function tabel(nomor: number, nama: string, isi: {
  kolom: Kolom; baris: Sel[][]; lengkapi?: string; catatan?: string; jumlah?: boolean; /** Bila bukan jumlah barisnya. */ banyak?: number;
}): TabelTerisi {
  const { kolom, baris, lengkapi = null, catatan, jumlah = false } = isi;
  const pembuka = [`Tabel ${nomor}. ${nama}`, ...(catatan ? [catatan] : []), ...(lengkapi ? [`Kolom kuning dilengkapi sendiri: ${lengkapi}.`] : [])];
  return { nomor, nama, jumlah: isi.banyak ?? baris.length, lengkapi, lembar: { nama: `Tabel ${nomor}`, pembuka, kolom, baris, jumlah } };
}

export async function susunDkps(p: Pelaku, ts: number): Promise<TabelTerisi[]> {
  const tiga = [ts - 2, ts - 1, ts];
  const judulTiga: Kolom = tiga.map((t, i) => [`${i === 2 ? "TS" : `TS-${2 - i}`} (${namaTahunAkademik(t)})`, 16]);
  /** Dokumen terverifikasi dari satu jenis atau lebih. */
  const dokumen = (jenis: Prisma.JenisDokumenWhereInput) =>
    db.dokumen.findMany({
      where: { AND: [dokumenTerlihat(p), { jenis, versi: { some: { status: "TERVERIFIKASI" } } }] },
      include: {
        pemilik: { select: { id: true, name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } },
        dosen: { include: { dosen: denganGelar } }, semester: { include: { tahunAkademik: true } },
        kelas: { select: { kelas: { select: { mataKuliahId: true, semester: { select: { tanggalMulai: true } } } } } },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  const bukti = (d: { id: string; tautan: string | null }) => [d.tautan, linkDokumen(d.id)].filter(Boolean).join("\n");
  /** Pemilik dan semua dosen lain yang tercantum, masing-masing satu baris. */
  const perDosen = (d: Awaited<ReturnType<typeof dokumen>>[number]) =>
    [...new Set([namaLengkap(d.pemilik.name, d.pemilik.dosen), ...d.dosen.map((x) => namaDosen(x.dosen))])];

  const [kerjaSama, prestasi, rekognisi, pelatihan, publikasi, rps] = await Promise.all([
    dokumen({ id: "jenis-prodi-kerjasama" }), dokumen({ id: "jenis-prodi-prestasi" }), dokumen({ id: "jenis-dosen-rekognisi" }),
    dokumen({ id: "jenis-dosen-pelatihan" }), dokumen({ publikasi: true }), dokumen({ id: "jenis-rps" }),
  ]);
  const [mahasiswa, dosen, mataKuliah, kegiatan, kepuasan] = await Promise.all([
    db.mahasiswa.findMany({ select: { angkatan: true, status: true } }),
    db.dosen.findMany({
      where: { user: { aktif: true, peran: { some: { peran: "DOSEN" } } } },
      include: {
        user: { select: { name: true } }, profilPublik: { select: { bidang: true } },
        kelas: {
          where: { kelas: { semester: { tahunAkademik: { tahunMulai: { in: tiga } } } } },
          include: { kelas: { include: { mataKuliah: true, semester: { include: { tahunAkademik: true } }, _count: { select: { pengampu: true } } } } },
        },
      },
      orderBy: { user: { name: "asc" } },
    }),
    db.mataKuliah.findMany({ orderBy: [{ semesterKe: "asc" }, { kode: "asc" }] }),
    db.kegiatan.findMany({
      where: { status: { not: "DIUSULKAN" }, tahunMulai: { in: tiga } },
      include: {
        dosen: { include: { dosen: denganGelar }, orderBy: { penandaKetua: "desc" } },
        mahasiswa: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } },
      },
      orderBy: [{ tahunMulai: "asc" }, { judul: "asc" }],
    }),
    kepuasanTahun(ts),
  ]);

  /** Baris dan jumlahnya untuk tabel yang dihitung per tahun. */
  const hitungTiga = (kepala: string[][], cocok: (i: number, tahun: number) => number): Sel[][] => {
    const baris = kepala.map((k, i) => {
      const n = tiga.map((t) => cocok(i, t));
      return [...k, ...n, n.reduce((a, b) => a + b, 0)] as Sel[];
    });
    const total = [0, 1, 2, 3].map((i) => baris.reduce((a, b) => a + (b[kepala[0]!.length + i] as number), 0));
    return [...baris, [null, "Jumlah", ...total]];
  };
  const NOMOR_SUMBER: Record<SumberDana, string> = { PERGURUAN_TINGGI: "1a", MANDIRI: "1b", DALAM_NEGERI: "2", LUAR_NEGERI: "3" };
  const produktivitas = (nomor: number, jenis: JenisKegiatan, nama: string) => {
    const isi = kegiatan.filter((k) => k.jenis === jenis);
    return tabel(nomor, `Produktivitas ${nama} DTPS`, {
      kolom: [["No.", 6], ["Sumber pembiayaan", 38], ...judulTiga, ["Jumlah", 10]], jumlah: true, banyak: isi.length,
      catatan: `Jumlah judul ${nama} yang berjalan atau selesai. Yang masih diusulkan tidak dihitung.`,
      baris: hitungTiga(DAFTAR_SUMBER_DANA.map((s) => [NOMOR_SUMBER[s], LABEL_SUMBER_DANA[s]]), (i, t) =>
        isi.filter((k) => k.sumberDana === DAFTAR_SUMBER_DANA[i] && k.tahunMulai === t).length),
    });
  };
  const pelibatan = (nomor: number, jenis: JenisKegiatan, nama: string) => {
    const baris = kegiatan.filter((k) => k.jenis === jenis).flatMap((k) =>
      k.mahasiswa.map((m): Sel[] => [
        k.dosen.map((d) => namaDosen(d.dosen)).join("\n"), k.judul, `${m.mahasiswa.user.name} (${m.mahasiswa.nim})`, m.peran, namaTahunAkademik(k.tahunMulai),
      ]));
    return tabel(nomor, `Pelibatan mahasiswa dalam ${nama} DTPS`, {
      kolom: [["No.", 6], ["Nama dosen", 36], [`Judul atau tema ${nama}`, 48], ["Nama mahasiswa dan NIM", 34], ["Judul kegiatan mahasiswa", 40], ["Tahun", 12]],
      baris: [...baris.map((b, i) => [i + 1, ...b]), [null, "Jumlah mahasiswa", null, baris.length]], jumlah: true, banyak: baris.length,
    });
  };

  const rpsTerbaru = new Map<string, { id: string; mulai: number }>();
  for (const d of rps)
    for (const { kelas: k } of d.kelas) {
      const mulai = Number(k.semester.tanggalMulai);
      if (mulai >= (rpsTerbaru.get(k.mataKuliahId)?.mulai ?? 0)) rpsTerbaru.set(k.mataKuliahId, { id: d.id, mulai });
    }

  return [
    tabel(1, "Kerja sama tridharma", {
      kolom: [["No.", 6], ["Lembaga mitra", 32, true], ["Tingkat", 16, true], ["Judul kegiatan kerja sama", 48], ["Manfaat bagi prodi", 36, true], ["Waktu dan durasi", 20, true], ["Bukti kerja sama", 48], ["Pendidikan, penelitian, atau PkM", 22, true]],
      baris: kerjaSama.map((d, i) => [i + 1, null, null, d.judul, null, null, bukti(d), null]),
      lengkapi: "lembaga mitra, tingkat, manfaat, waktu, dan bidangnya",
    }),
    tabel(2, "Kualitas input mahasiswa", {
      kolom: [["Tahun akademik", 22], ["Daya tampung", 14, true], ["Pendaftar", 12, true], ["Lulus seleksi", 14, true], ["Mahasiswa baru reguler", 14], ["Mahasiswa baru transfer", 14, true], ["Mahasiswa aktif reguler", 14, true], ["Mahasiswa aktif transfer", 14, true]],
      baris: [4, 3, 2, 1, 0].map((n) => [
        `TS${n ? `-${n}` : ""} (${namaTahunAkademik(ts - n)})`, null, null, null, mahasiswa.filter((m) => m.angkatan === ts - n).length, null, null, null,
      ]),
      catatan: `Mahasiswa baru dihitung dari angkatan akun di portal, termasuk bila ada yang pindahan. Yang berstatus aktif hari ini: ${mahasiswa.filter((m) => m.status === "AKTIF").length} orang.`,
      lengkapi: "daya tampung, pendaftar, hasil seleksi, mahasiswa transfer, dan mahasiswa aktif per tahun",
      banyak: mahasiswa.filter((m) => m.angkatan <= ts && m.angkatan >= ts - 4).length,
    }),
    tabel(3, "Prestasi mahasiswa", {
      kolom: [["No.", 6], ["Nama kegiatan", 48], ["Tahun", 12, true], ["Jenis prestasi", 18, true], ["Tingkat", 18, true], ["Prestasi yang dicapai", 32, true], ["Bukti", 48]],
      baris: prestasi.map((d, i) => [i + 1, d.judul, null, null, null, null, bukti(d)]),
      lengkapi: "tahun, jenis, tingkat, dan prestasinya",
    }),
    tabel(5, "Kepuasan mahasiswa", {
      kolom: [["No.", 6], ["Aspek yang diukur", 56], ["Sangat baik (%)", 12], ["Baik (%)", 12], ["Cukup (%)", 12], ["Kurang (%)", 12], ["Rencana tindak lanjut", 56]],
      baris: (kepuasan ?? []).map((a, i) => [i + 1, `${LABEL_ASPEK[a.aspek]}: ${URAIAN_ASPEK[a.aspek]}`, ...a.persen.toReversed(), a.rencana]),
      catatan: kepuasan ? `Dari kuesioner yang sudah terbit di ${namaTahunAkademik(ts)}.` : `Belum ada hasil kuesioner yang bisa dipakai di ${namaTahunAkademik(ts)}.`,
    }),
    tabel(6, "Profil dosen tetap prodi", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["NIDN atau NIDK", 16], ["NUPTK", 20], ["Magister", 28, true], ["Doktor", 28, true], ["Bidang keahlian", 32], ["Sesuai kompetensi inti prodi", 16, true], ["Jabatan akademik", 18, true], ["Sertifikat pendidik", 18, true], ["Mata kuliah di prodi (TS-2 s.d. TS)", 44], ["Sesuai bidang keahlian", 14, true], ["Mata kuliah di prodi lain", 28, true]],
      baris: dosen.map((d, i) => [
        i + 1, namaDosen(d), d.nidn, d.nuptk, null, null, d.profilPublik?.bidang ?? null, null, null, null,
        [...new Set(d.kelas.map((k) => k.kelas.mataKuliah.nama))].sort((a, b) => a.localeCompare(b)).join("\n"), null, null,
      ]),
      catatan: "Bidang keahlian diambil dari profil website dosen.",
      lengkapi: "pendidikan, kesesuaian bidang, jabatan, sertifikat pendidik, dan mata kuliah di prodi lain",
    }),
    tabel(7, "Beban kerja dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["DTPS", 8], ["sks mengajar di prodi ini", 14], ["Prodi lain di kampus", 14, true], ["Prodi lain di luar kampus", 14, true], ["Penelitian", 12, true], ["PkM", 12, true], ["Tugas tambahan dan penunjang", 16, true], ["Jumlah sks", 12, true], ["Rata-rata per semester", 14, true]],
      baris: dosen.map((d, i) => {
        const sks = d.kelas.filter(({ kelas: k }) => k.semester.tahunAkademik.tahunMulai === ts).reduce((n, { kelas: k }) => n + k.mataKuliah.sks / k._count.pengampu, 0);
        return [i + 1, namaDosen(d), "V", Math.round(sks * 100) / 100, ...kosong(7)];
      }),
      catatan: `sks mengajar di ${namaTahunAkademik(ts)}, dibagi rata bila satu kelas diampu beberapa dosen. Cocokkan dengan BKD.`,
      lengkapi: "beban di luar mengajar di prodi ini, dari BKD",
    }),
    tabel(8, "Rekognisi dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["Bidang keahlian", 28, true], ["Rekognisi dan bukti", 56], ["Tahun", 12, true], ["Tingkat", 18, true]],
      baris: rekognisi.flatMap((d) => perDosen(d).map((nama): Sel[] => [nama, null, `${d.judul}\n${bukti(d)}`, null, null])).map((b, i) => [i + 1, ...b]),
      catatan: "Memuat semua rekognisi yang terverifikasi. Hapus yang berada di luar TS-2 sampai TS.",
      lengkapi: "bidang keahlian, tahun, dan tingkatnya",
    }),
    tabel(9, "Pengembangan kompetensi dosen", {
      kolom: [["No.", 6], ["Nama dosen", 36], ["Jenis kegiatan", 48], ["Tempat", 24, true], ["Waktu", 18, true], ["Manfaat", 36, true], ["Bukti", 48]],
      baris: pelatihan.flatMap((d) => perDosen(d).map((nama): Sel[] => [nama, d.judul, null, null, null, bukti(d)])).map((b, i) => [i + 1, ...b]),
      catatan: "Memuat semua sertifikat pelatihan yang terverifikasi. Hapus yang berada di luar TS-2 sampai TS.",
      lengkapi: "tempat, waktu, dan manfaatnya",
    }),
    tabel(16, "Kurikulum dan rencana pembelajaran", {
      kolom: [["No.", 6], ["Semester", 10], ["Kode", 14], ["Nama mata kuliah", 40], ["Kompetensi inti", 12, true], ["Jumlah sks", 10], ["sks kuliah", 10, true], ["sks seminar", 10, true], ["sks praktikum", 10, true], ["Dokumen RPS", 48], ["Dokumen asesmen CPL", 32, true], ["Unit penyelenggara", 24, true]],
      baris: mataKuliah.map((m, i) => {
        const r = rpsTerbaru.get(m.id);
        return [i + 1, m.semesterKe, m.kode, m.nama, null, m.sks, null, null, null, r ? linkDokumen(r.id) : null, null, null];
      }),
      lengkapi: "kompetensi inti, pembagian sks, asesmen CPL, dan unit penyelenggara",
    }),
    produktivitas(27, "PENELITIAN", "penelitian"),
    pelibatan(28, "PENELITIAN", "penelitian"),
    tabel(29, "Publikasi ilmiah DTPS", {
      kolom: [["No.", 6], ["Jenis media", 62], ...judulTiga, ["Jumlah", 10]], jumlah: true,
      banyak: publikasi.filter((d) => d.mediaPublikasi && tiga.includes(d.tahunTerbit!)).length,
      catatan: "Dari dokumen publikasi yang terverifikasi, menurut jenis media dan tahun akademik terbitnya.",
      baris: hitungTiga(DAFTAR_MEDIA.map((m, i) => [String(i + 1), LABEL_MEDIA[m]]), (i, t) =>
        publikasi.filter((d) => d.mediaPublikasi === DAFTAR_MEDIA[i] && d.tahunTerbit === t).length),
    }),
    produktivitas(32, "PKM", "PkM"),
    pelibatan(33, "PKM", "PkM"),
  ];
}
