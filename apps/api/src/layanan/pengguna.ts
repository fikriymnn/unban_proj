import { randomUUID } from "node:crypto";
import type { DataPengguna, DataProfilSendiri, PenggunaRinci, Saya } from "@pkim/shared";
import { db, type Transaksi } from "../db.ts";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import { catat } from "./riwayat.ts";
import { semesterAktif } from "./semester.ts";
import { batalkanTautanSandi, buatTautanSandi } from "./tautan-sandi.ts";

const relasi = {
  peran: { select: { peran: true } },
  dosen: { select: { nip: true, nidn: true, nuptk: true, gelarDepan: true, gelarBelakang: true, telepon: true } },
  mahasiswa: { select: { nim: true, angkatan: true, status: true, telepon: true } },
  // Hanya untuk tahu apakah sandi sudah dibuat; hash-nya tidak pernah diambil
  accounts: { where: { password: { not: null } }, select: { id: true } },
} satisfies Prisma.UserInclude;
type Baris = Prisma.UserGetPayload<{ include: typeof relasi }>;

const rinci = (u: Baris): PenggunaRinci => {
  const peran = u.peran.map((p) => p.peran);
  return {
    id: u.id,
    nama: u.name,
    email: u.email,
    aktif: u.aktif,
    sudahAktivasi: u.accounts.length > 0,
    peran,
    // Data profil tetap disimpan saat perannya dicabut, tetapi tidak ditampilkan
    dosen: peran.includes("DOSEN") ? u.dosen : null,
    mahasiswa: peran.includes("MAHASISWA") ? u.mahasiswa : null,
  };
};

export async function daftarPengguna() {
  return (await db.user.findMany({ include: relasi, orderBy: { name: "asc" } })).map(rinci);
}

async function ambil(id: string, tx: Transaksi = db) {
  const u = await tx.user.findUnique({ where: { id }, include: relasi });
  if (!u) throw tidakDitemukan("Pengguna");
  return rinci(u);
}
export const ambilPengguna = (id: string) => ambil(id);

export async function saya(id: string): Promise<Saya> {
  const [{ aktif: _a, sudahAktivasi: _s, ...u }, semester] = await Promise.all([ambil(id), semesterAktif()]);
  return { ...u, semesterAktif: semester };
}

async function simpanProfil(tx: Transaksi, userId: string, data: DataPengguna) {
  if (data.peran.includes("DOSEN") && data.dosen)
    await tx.dosen.upsert({ where: { userId }, create: { userId, ...data.dosen }, update: data.dosen });
  if (data.peran.includes("MAHASISWA") && data.mahasiswa)
    await tx.mahasiswa.upsert({ where: { userId }, create: { userId, ...data.mahasiswa }, update: data.mahasiswa });
}

export async function buatPengguna(pelakuId: string | null, data: DataPengguna) {
  const id = randomUUID();
  await db.$transaction(async (tx) => {
    await tx.user.create({
      data: { id, name: data.nama, email: data.email, peran: { create: data.peran.map((peran) => ({ peran })) } },
    });
    await simpanProfil(tx, id, data);
    await catat(tx, {
      pelakuId, aksi: "pengguna.dibuat", objek: "pengguna", objekId: id, rincian: { peran: data.peran },
    });
  });
  return { id, ...(await buatTautanSandi(id)) };
}

/**
 * Mengunci baris semua admin, sehingga dua permintaan bersamaan tidak bisa
 * saling mencabut dan meninggalkan prodi tanpa admin.
 */
async function pastikanMasihAdaAdmin(tx: Transaksi, selainId: string) {
  const admin = await tx.$queryRaw<{ id: string }[]>`
    SELECT u.id FROM PeranPengguna p JOIN User u ON u.id = p.userId
    WHERE p.peran = 'ADMIN' AND u.aktif = 1 FOR UPDATE`;
  if (!admin.some((a) => a.id !== selainId))
    throw new GalatAplikasi(
      409, "ADMIN_TERAKHIR", "Ini satu-satunya admin aktif. Beri peran admin ke akun lain terlebih dahulu.",
    );
}

function kolomBerubah(lama: PenggunaRinci, baru: DataPengguna) {
  const kolom: string[] = [];
  if (lama.nama !== baru.nama) kolom.push("nama");
  if (lama.email !== baru.email) kolom.push("email");
  if ([...lama.peran].sort().join() !== [...baru.peran].sort().join()) kolom.push("peran");
  return [...kolom, ...profilBerubah(lama, baru)];
}
function profilBerubah(lama: Pick<PenggunaRinci, "dosen" | "mahasiswa">, baru: DataProfilSendiri) {
  return (["dosen", "mahasiswa"] as const).flatMap((bagian) => {
    const l = lama[bagian] as Record<string, unknown> | null;
    return Object.entries(baru[bagian] ?? {}).filter(([k, v]) => (l?.[k] ?? null) !== v).map(([k]) => k);
  });
}

export async function ubahPengguna(pelakuId: string, id: string, data: DataPengguna) {
  await db.$transaction(async (tx) => {
    if (!data.peran.includes("ADMIN")) {
      const jadiAdmin = await tx.peranPengguna.findUnique({ where: { userId_peran: { userId: id, peran: "ADMIN" } } });
      if (jadiAdmin) await pastikanMasihAdaAdmin(tx, id);
    }
    const lama = await ambil(id, tx);
    const kolom = kolomBerubah(lama, data);
    if (kolom.length === 0) return;
    await tx.user.update({ where: { id }, data: { name: data.nama, email: data.email } });
    await tx.peranPengguna.deleteMany({ where: { userId: id, peran: { notIn: data.peran } } });
    await tx.peranPengguna.createMany({
      data: data.peran.filter((p) => !lama.peran.includes(p)).map((peran) => ({ userId: id, peran })),
    });
    await simpanProfil(tx, id, data);
    await catat(tx, {
      pelakuId, aksi: "pengguna.diubah", objek: "pengguna", objekId: id,
      rincian: kolom.includes("peran") ? { kolom, peran: data.peran } : { kolom },
    });
  });
  return ambil(id);
}

export async function aturStatusAkun(pelakuId: string, id: string, aktif: boolean) {
  await db.$transaction(async (tx) => {
    if (!aktif) await pastikanMasihAdaAdmin(tx, id);
    const lama = await ambil(id, tx);
    if (lama.aktif === aktif) return;
    await tx.user.update({ where: { id }, data: { aktif } });
    if (!aktif) {
      await tx.session.deleteMany({ where: { userId: id } });
      await batalkanTautanSandi(tx, id);
    }
    await catat(tx, {
      pelakuId, aksi: aktif ? "pengguna.diaktifkan" : "pengguna.dinonaktifkan", objek: "pengguna", objekId: id,
    });
  });
  return ambil(id);
}

export async function tautanSandiBaru(pelakuId: string | null, id: string) {
  const { aktif } = await ambil(id);
  if (!aktif) throw new GalatAplikasi(409, "AKUN_NONAKTIF", "Aktifkan akun ini dulu sebelum membuat link password.");
  const tautan = await buatTautanSandi(id);
  await catat(db, { pelakuId, aksi: "pengguna.tautan_sandi", objek: "pengguna", objekId: id });
  return tautan;
}

export async function ubahProfilSendiri(id: string, data: DataProfilSendiri) {
  await db.$transaction(async (tx) => {
    const lama = await ambil(id, tx);
    // Bagian yang bukan perannya diabaikan
    const boleh: DataProfilSendiri = {
      dosen: lama.dosen ? data.dosen : undefined,
      mahasiswa: lama.mahasiswa ? data.mahasiswa : undefined,
    };
    const kolom = profilBerubah(lama, boleh);
    if (kolom.length === 0) return;
    if (boleh.dosen) await tx.dosen.update({ where: { userId: id }, data: boleh.dosen });
    if (boleh.mahasiswa) await tx.mahasiswa.update({ where: { userId: id }, data: { telepon: boleh.mahasiswa.telepon } });
    await catat(tx, { pelakuId: id, aksi: "profil.diubah", objek: "pengguna", objekId: id, rincian: { kolom } });
  });
  return saya(id);
}
