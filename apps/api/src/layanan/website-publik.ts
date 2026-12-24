import type { AgendaPublik, BeritaPublik, BeritaPublikRingkas, DokumenPublik, DosenPublik, DosenPublikRingkas, HalamanBerita, HalamanPublik, KurikulumPublik, Tulisan, WebsitePublik } from "@pkim/shared";
import { namaLengkap } from "@pkim/shared";
import { db } from "../db.ts";
import { tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { agendaAkanDatang, agendaLewat } from "./agenda.ts";
import { dokumenPublik } from "./akses-dokumen.ts";
import { beritaTerbit, profilTerlihat } from "./akses-website.ts";
import { adaKepuasan, kepuasanUntukUmum } from "./hasil-kuesioner.ts";

/*
 * Semua yang bisa dibaca tanpa login. Kolom selalu dipilih satu per satu, jangan mengirim baris
 * database utuh: NIP, NIDN, NUPTK, telepon dosen, dan data mahasiswa tidak boleh ikut.
 */

const pengaturan = () => db.pengaturanWebsite.findUniqueOrThrow({ where: { id: 1 } });
const terbit = { terbitPada: { not: null } } satisfies Prisma.HalamanWebsiteWhereInput;

export async function kerangkaWebsite(): Promise<WebsitePublik> {
  const [p, profil, dosen, mataKuliah, dokumen, berita, [agenda]] = await Promise.all([
    pengaturan(),
    db.halamanWebsite.findMany({ where: terbit, orderBy: { urutan: "asc" }, select: { alamat: true, judul: true } }),
    db.profilPublik.count({ where: profilTerlihat }),
    db.mataKuliah.count({ where: { disembunyikan: false } }),
    db.dokumen.count({ where: dokumenPublik }),
    db.berita.count({ where: beritaTerbit }),
    agendaAkanDatang(1),
  ]);
  const kepuasan = p.tampilKepuasan && (await adaKepuasan());
  const kontak = { alamat: p.alamat, email: p.email, telepon: p.telepon, jamLayanan: p.jamLayanan, peta: p.peta, instagram: p.instagram, youtube: p.youtube };
  return {
    pengantar: p.pengantar,
    kontak: Object.values(kontak).some(Boolean) ? kontak : null,
    profil,
    menu: { dosen: dosen > 0, kurikulum: p.tampilKurikulum && mataKuliah > 0, dokumen: p.tampilDokumen && dokumen > 0, berita: berita > 0, agenda: !!agenda, kepuasan },
    agendaTerdekat: agenda ?? null,
  };
}

export async function halamanPublik(alamat: string): Promise<HalamanPublik> {
  const h = await db.halamanWebsite.findFirst({ where: { alamat, ...terbit } });
  if (!h) throw tidakDitemukan("Halaman");
  return { alamat: h.alamat, judul: h.judul, isi: h.isi as unknown as Tulisan };
}

const kolomDosen = {
  alamat: true, bidang: true, foto: { select: { id: true, lebar: true, tinggi: true } },
  dosen: { select: { gelarDepan: true, gelarBelakang: true, user: { select: { name: true } } } },
} satisfies Prisma.ProfilPublikSelect;
const dosenRingkas = (d: Prisma.ProfilPublikGetPayload<{ select: typeof kolomDosen }>): DosenPublikRingkas => ({
  alamat: d.alamat, nama: namaLengkap(d.dosen.user.name, d.dosen), bidang: d.bidang, foto: d.foto,
});

export async function daftarDosenPublik() {
  const daftar = await db.profilPublik.findMany({ where: profilTerlihat, select: { ...kolomDosen, urutan: true } });
  return daftar.sort((a, b) => a.urutan - b.urutan || a.dosen.user.name.localeCompare(b.dosen.user.name)).map(dosenRingkas);
}
export async function dosenPublik(alamat: string): Promise<DosenPublik> {
  const where = { alamat, ...profilTerlihat };
  const d = await db.profilPublik.findFirst({ where, select: { ...kolomDosen, riwayat: true, sinta: true, scholar: true, orcid: true, emailTampil: true } });
  if (!d) throw tidakDitemukan("Dosen");
  const email = d.emailTampil ? (await db.user.findFirst({ where: { dosen: { profilPublik: where } }, select: { email: true } }))?.email ?? null : null;
  return { ...dosenRingkas(d), riwayat: d.riwayat, sinta: d.sinta, scholar: d.scholar, orcid: d.orcid, email };
}

const PER_HALAMAN = 10;
const kolomBerita = {
  alamat: true, judul: true, ringkasan: true, terbitPada: true, sampulAlt: true, sampul: { select: { id: true, lebar: true, tinggi: true } },
} satisfies Prisma.BeritaSelect;
const beritaRingkas = (b: Prisma.BeritaGetPayload<{ select: typeof kolomBerita }>): BeritaPublikRingkas => ({
  alamat: b.alamat!, judul: b.judul, ringkasan: b.ringkasan ?? "", terbitPada: b.terbitPada!.toISOString(), sampul: b.sampul && { ...b.sampul, alt: b.sampulAlt ?? "" },
});
const urutBerita = [{ terbitPada: "desc" }, { id: "desc" }] satisfies Prisma.BeritaOrderByWithRelationInput[];

export async function daftarBeritaPublik(halaman = 1): Promise<HalamanBerita> {
  const daftar = await db.berita.findMany({ where: beritaTerbit, select: kolomBerita, orderBy: urutBerita, skip: (halaman - 1) * PER_HALAMAN, take: PER_HALAMAN + 1 });
  return { berita: daftar.slice(0, PER_HALAMAN).map(beritaRingkas), halaman, adaLagi: daftar.length > PER_HALAMAN };
}
export async function beritaPublik(alamat: string): Promise<BeritaPublik> {
  const b = await db.berita.findFirst({ where: { alamat, ...beritaTerbit }, select: { ...kolomBerita, isi: true, atasNamaProdi: true, penulisId: true } });
  if (!b) throw tidakDitemukan("Berita");
  const [lain, penulis] = await Promise.all([
    db.berita.findMany({ where: { ...beritaTerbit, alamat: { not: alamat } }, select: kolomBerita, orderBy: urutBerita, take: 2 }),
    // Nama dosen hanya disebut bila profilnya memang ditampilkan
    b.atasNamaProdi ? null : db.profilPublik.findFirst({ where: { ...profilTerlihat, dosen: { ...profilTerlihat.dosen, userId: b.penulisId } }, select: kolomDosen }),
  ]);
  const d = penulis && dosenRingkas(penulis);
  return { ...beritaRingkas(b), isi: b.isi as unknown as Tulisan, penulis: d && { nama: d.nama, alamat: d.alamat }, lain: lain.map(beritaRingkas) };
}
export async function agendaPublik(): Promise<AgendaPublik> {
  const [akanDatang, lewat] = await Promise.all([agendaAkanDatang(), agendaLewat(10)]);
  return { akanDatang, lewat };
}

export async function kepuasanPublik() {
  const daftar = (await pengaturan()).tampilKepuasan ? await kepuasanUntukUmum() : [];
  if (!daftar.length) throw tidakDitemukan("Kepuasan mahasiswa");
  return daftar;
}

export async function kurikulumPublik(): Promise<KurikulumPublik> {
  const p = await pengaturan();
  if (!p.tampilKurikulum) throw tidakDitemukan("Kurikulum");
  const mataKuliah = await db.mataKuliah.findMany({
    where: { disembunyikan: false },
    orderBy: [{ semesterKe: "asc" }, { kode: "asc" }],
    select: {
      kode: true, nama: true, sks: true, semesterKe: true,
      kelas: {
        orderBy: { semester: { tanggalMulai: "desc" } },
        select: { dokumen: { where: { dokumen: { ...dokumenPublik, jenisId: "jenis-rps" } }, select: { dokumenId: true } } },
      },
    },
  });
  return {
    pengantar: p.pengantarKurikulum,
    mataKuliah: mataKuliah.map(({ kelas, ...m }) => ({ ...m, rpsId: (p.tampilDokumen && kelas.flatMap((k) => k.dokumen)[0]?.dokumenId) || null })),
  };
}

/** Versi terverifikasi yang terakhir; versi baru yang masih diperiksa tidak ikut terlihat. */
const versiTampil = { where: { status: "TERVERIFIKASI" }, orderBy: { nomor: "desc" }, take: 1 } satisfies Prisma.Dokumen$versiArgs;

/** Tanpa melihat sakelar halaman Dokumen, karena kaprodi memeriksa daftar ini sebelum menyalakannya. */
export async function daftarDokumenPublik(): Promise<DokumenPublik[]> {
  const daftar = await db.dokumen.findMany({
    where: dokumenPublik,
    orderBy: [{ jenis: { modul: "asc" } }, { jenis: { urutan: "asc" } }, { judul: "asc" }],
    select: { id: true, judul: true, tautan: true, jenis: { select: { nama: true, modul: true } }, versi: { ...versiTampil, select: { mime: true, ukuran: true } } },
  });
  return daftar.map((d) => ({ id: d.id, judul: d.judul, jenis: d.jenis.nama, modul: d.jenis.modul, tautan: d.tautan, ...d.versi[0]! }));
}
export async function dokumenWebsite() {
  if (!(await pengaturan()).tampilDokumen) throw tidakDitemukan("Halaman dokumen");
  return daftarDokumenPublik();
}
export async function bukaDokumenPublik(id: string) {
  const [p, d] = await Promise.all([pengaturan(), db.dokumen.findFirst({ where: { AND: [{ id }, dokumenPublik] }, select: { versi: versiTampil } })]);
  const v = d?.versi[0];
  if (!p.tampilDokumen || !v) throw tidakDitemukan("Dokumen");
  return { lokasi: v.lokasi, namaAsli: v.namaAsli, mime: v.mime };
}

/** Hanya alamat yang memang bisa dibuka pengunjung saat ini. */
export async function petaSitus(): Promise<{ jalur: string; diubah?: Date }[]> {
  const [w, halaman, dosen, berita] = await Promise.all([
    kerangkaWebsite(),
    db.halamanWebsite.findMany({ where: terbit, select: { alamat: true, terbitPada: true } }),
    db.profilPublik.findMany({ where: profilTerlihat, select: { alamat: true } }),
    db.berita.findMany({ where: beritaTerbit, select: { alamat: true, updatedAt: true }, orderBy: urutBerita }),
  ]);
  return [
    { jalur: "/" },
    ...(["berita", "agenda", "dosen", "kurikulum", "dokumen"] as const).filter((m) => w.menu[m]).map((m) => ({ jalur: `/${m}` })),
    ...(w.menu.kepuasan ? [{ jalur: "/kepuasan-mahasiswa" }] : []),
    ...(w.kontak ? [{ jalur: "/kontak" }] : []),
    ...halaman.map((h) => ({ jalur: `/profil/${h.alamat}`, diubah: h.terbitPada! })),
    ...dosen.map((d) => ({ jalur: `/dosen/${d.alamat}` })),
    ...berita.map((b) => ({ jalur: `/berita/${b.alamat}`, diubah: b.updatedAt })),
  ];
}
