import type { CatatanRiwayat } from "@pkim/shared";
import { db, type Transaksi } from "../db.ts";

type Rincian = NonNullable<CatatanRiwayat["rincian"]>;

/** Rincian hanya memuat nama kolom, bukan isinya: jangan pernah mencatat sandi, tautan, atau data rahasia. */
export function catat(
  tx: Transaksi,
  data: { pelakuId: string | null; aksi: string; objek: string; objekId: string; rincian?: Rincian },
) {
  return tx.riwayatAktivitas.create({ data });
}

const PER_HALAMAN = 30;

export async function daftarRiwayat(sebelum?: bigint) {
  const baris = await db.riwayatAktivitas.findMany({
    where: sebelum ? { id: { lt: sebelum } } : undefined,
    orderBy: { id: "desc" },
    take: PER_HALAMAN + 1,
    include: { pelaku: { select: { name: true } } },
  });
  const halaman = baris.slice(0, PER_HALAMAN);
  const pengguna = await db.user.findMany({
    where: { id: { in: halaman.filter((b) => b.objek === "pengguna" && b.objekId).map((b) => b.objekId!) } },
    select: { id: true, name: true },
  });
  const nama = new Map(pengguna.map((p) => [p.id, p.name]));
  const catatan: CatatanRiwayat[] = halaman.map((b) => ({
    id: String(b.id),
    aksi: b.aksi,
    pelaku: b.pelaku?.name ?? null,
    objek: b.objek,
    namaObjek: (b.objekId && nama.get(b.objekId)) || null,
    rincian: b.rincian as Rincian | null,
    waktu: b.createdAt.toISOString(),
  }));
  return { catatan, berikutnya: baris.length > PER_HALAMAN ? catatan.at(-1)!.id : null };
}
