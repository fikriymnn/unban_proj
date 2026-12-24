import type { DataKegiatan, JenisKegiatan, KegiatanRingkas, PilihanAnggota } from "@pkim/shared";
import { namaLengkap } from "@pkim/shared";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { kegiatanKelolaan, type Pelaku } from "./akses-dokumen.ts";
import { daftarDosenAktif, pastikanDosen } from "./perkuliahan.ts";
import { catat } from "./riwayat.ts";

const relasi = {
  dosen: { include: { dosen: { include: { user: { select: { name: true } } } } } },
  mahasiswa: { include: { mahasiswa: { include: { user: { select: { name: true } } } } } },
  _count: { select: { dokumen: { where: { dokumen: { dihapusPada: null } } } } },
} satisfies Prisma.KegiatanInclude;

const ringkas = (k: Prisma.KegiatanGetPayload<{ include: typeof relasi }>): KegiatanRingkas => ({
  id: k.id, jenis: k.jenis, judul: k.judul, tahunMulai: k.tahunMulai, status: k.status,
  sumberDana: k.sumberDana, namaPendana: k.namaPendana, dana: Number(k.dana),
  dosen: k.dosen
    .map((d) => ({ dosenId: d.dosenId, nama: namaLengkap(d.dosen.user.name, d.dosen), ketua: d.penandaKetua === true }))
    .sort((a, b) => Number(b.ketua) - Number(a.ketua) || a.nama.localeCompare(b.nama)),
  mahasiswa: k.mahasiswa
    .map((m) => ({ mahasiswaId: m.mahasiswaId, nama: m.mahasiswa.user.name, nim: m.mahasiswa.nim, peran: m.peran }))
    .sort((a, b) => a.nama.localeCompare(b.nama)),
  jumlahDokumen: k._count.dokumen,
});

export async function daftarKegiatan(p: Pelaku, jenis: JenisKegiatan, milikSaya: boolean): Promise<KegiatanRingkas[]> {
  const daftar = await db.kegiatan.findMany({
    // Di ruang dosen, kaprodi hanya melihat kegiatan yang diikutinya sendiri
    where: { AND: [{ jenis }, kegiatanKelolaan(p), milikSaya ? { dosen: { some: { dosen: { userId: p.id } } } } : {}] },
    include: relasi,
    orderBy: [{ tahunMulai: "desc" }, { judul: "asc" }],
  });
  return daftar.map(ringkas);
}

const adalahKetua = (p: Pelaku): Prisma.KegiatanWhereInput =>
  p.peran.includes("ADMIN") ? {} : { dosen: { some: { penandaKetua: true, dosen: { userId: p.id } } } };

export async function bacaKegiatan(p: Pelaku, id: string) {
  const [k, bolehHapus] = await Promise.all([
    db.kegiatan.findFirst({ where: { AND: [{ id }, kegiatanKelolaan(p)] }, include: relasi }),
    // Dokumen di tempat sampah ikut dihitung, karena masih bisa dipulihkan
    db.kegiatan.count({ where: { AND: [{ id }, kegiatanKelolaan(p), adalahKetua(p), { dokumen: { none: {} } }] } }),
  ]);
  if (!k) throw tidakDitemukan("Kegiatan");
  return { kegiatan: ringkas(k), bolehHapus: bolehHapus > 0 };
}

export async function pilihanAnggota(p: Pelaku): Promise<PilihanAnggota> {
  const [dosen, mahasiswa, saya] = await Promise.all([
    daftarDosenAktif(),
    db.mahasiswa.findMany({
      where: { user: { aktif: true } }, select: { id: true, nim: true, user: { select: { name: true } } }, orderBy: { user: { name: "asc" } },
    }),
    db.dosen.findUnique({ where: { userId: p.id }, select: { id: true } }),
  ]);
  return { dosen, mahasiswa: mahasiswa.map((m) => ({ mahasiswaId: m.id, nama: m.user.name, nim: m.nim })), saya: saya?.id ?? null };
}

const isiTim = (d: DataKegiatan) => ({
  dosen: [...(d.ketuaId ? [{ dosenId: d.ketuaId, penandaKetua: true }] : []), ...d.anggota.map((dosenId) => ({ dosenId, penandaKetua: null }))],
  mahasiswa: d.mahasiswa,
});
/** Anggota lama yang akunnya kini nonaktif boleh dipertahankan; hanya tambahan baru yang diperiksa. */
async function periksaTim(tx: Transaksi, p: Pelaku, data: DataKegiatan, lama: { dosen: string[]; mahasiswa: string[] }) {
  const { dosen, mahasiswa } = isiTim(data);
  const idDosen = dosen.map((d) => d.dosenId);
  if (!p.peran.includes("ADMIN") && !(await tx.dosen.count({ where: { userId: p.id, id: { in: idDosen } } })))
    throw new GalatAplikasi(422, "ISIAN_BELUM_BENAR", "Periksa lagi isian yang ditandai.", {
      anggota: "Anda harus tetap ada di tim, sebagai ketua atau anggota",
    });
  await pastikanDosen(tx, idDosen.filter((d) => !lama.dosen.includes(d)));
  const mhsBaru = mahasiswa.map((m) => m.mahasiswaId).filter((m) => !lama.mahasiswa.includes(m));
  if ((await tx.mahasiswa.count({ where: { id: { in: mhsBaru } } })) !== mhsBaru.length)
    throw new GalatAplikasi(422, "MAHASISWA_TIDAK_ADA", "Ada mahasiswa pilihan yang tidak terdaftar. Muat ulang halaman ini.");
}
const isiKolom = ({ judul, tahunMulai, sumberDana, namaPendana, dana, status }: DataKegiatan) =>
  ({ judul, tahunMulai, sumberDana, namaPendana, dana: BigInt(dana), status });

export async function buatKegiatan(p: Pelaku, data: DataKegiatan) {
  return db.$transaction(async (tx) => {
    await periksaTim(tx, p, data, { dosen: [], mahasiswa: [] });
    const { dosen, mahasiswa } = isiTim(data);
    const k = await tx.kegiatan.create({
      data: { jenis: data.jenis, ...isiKolom(data), dosen: { create: dosen }, mahasiswa: { create: mahasiswa } },
    });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.dibuat", objek: "kegiatan", objekId: k.id, rincian: { nama: k.judul } });
    return { id: k.id };
  });
}

const kunciBaris = (tx: Transaksi, id: string) => tx.$queryRaw`SELECT id FROM Kegiatan WHERE id = ${id} FOR UPDATE`;

export async function ubahKegiatan(p: Pelaku, id: string, data: DataKegiatan) {
  await db.$transaction(async (tx) => {
    await kunciBaris(tx, id);
    const lama = await tx.kegiatan.findFirst({
      where: { AND: [{ id }, kegiatanKelolaan(p)] }, include: { dosen: true, mahasiswa: true },
    });
    if (!lama) throw tidakDitemukan("Kegiatan");
    if (lama.jenis !== data.jenis)
      throw new GalatAplikasi(409, "JENIS_TETAP", "Penelitian tidak bisa diubah menjadi PkM, atau sebaliknya. Buat catatan baru.");
    await periksaTim(tx, p, data, { dosen: lama.dosen.map((d) => d.dosenId), mahasiswa: lama.mahasiswa.map((m) => m.mahasiswaId) });

    const { dosen, mahasiswa } = isiTim(data);
    const kolomBaru = isiKolom(data);
    const kolom: string[] = (Object.keys(kolomBaru) as (keyof typeof kolomBaru)[]).filter((k) => lama[k] !== kolomBaru[k]);
    const sidik = (daftar: string[]) => daftar.sort().join();
    const timDosen = (d: { dosenId: string; penandaKetua: boolean | null }[]) => sidik(d.map((x) => `${x.dosenId}:${x.penandaKetua}`));
    const timMhs = (m: { mahasiswaId: string; peran: string | null }[]) => sidik(m.map((x) => JSON.stringify([x.mahasiswaId, x.peran])));
    if (timDosen(lama.dosen) !== timDosen(dosen)) {
      await tx.anggotaDosen.deleteMany({ where: { kegiatanId: id } });
      await tx.anggotaDosen.createMany({ data: dosen.map((d) => ({ kegiatanId: id, ...d })) });
      kolom.push("dosen");
    }
    if (timMhs(lama.mahasiswa) !== timMhs(mahasiswa)) {
      await tx.anggotaMahasiswa.deleteMany({ where: { kegiatanId: id } });
      await tx.anggotaMahasiswa.createMany({ data: mahasiswa.map((m) => ({ kegiatanId: id, ...m })) });
      kolom.push("mahasiswa");
    }
    if (!kolom.length) return;
    await tx.kegiatan.update({ where: { id }, data: kolomBaru });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.diubah", objek: "kegiatan", objekId: id, rincian: { nama: data.judul, kolom } });
  });
}

export async function hapusKegiatan(p: Pelaku, id: string) {
  await db.$transaction(async (tx) => {
    await kunciBaris(tx, id);
    const k = await tx.kegiatan.findFirst({
      where: { AND: [{ id }, kegiatanKelolaan(p)] }, include: { _count: { select: { dokumen: true } } },
    });
    if (!k) throw tidakDitemukan("Kegiatan");
    if (!(await tx.kegiatan.count({ where: { AND: [{ id }, adalahKetua(p)] } })))
      throw new GalatAplikasi(403, "KHUSUS_KETUA", "Hanya ketua tim atau admin prodi yang bisa menghapus.");
    if (k._count.dokumen)
      throw new GalatAplikasi(409, "MASIH_DIPAKAI", "Masih ada dokumennya, termasuk yang ada di tempat sampah, jadi tidak bisa dihapus.");
    await tx.kegiatan.delete({ where: { id } });
    await catat(tx, { pelakuId: p.id, aksi: "kegiatan.dihapus", objek: "kegiatan", objekId: id, rincian: { nama: k.judul } });
  });
}
