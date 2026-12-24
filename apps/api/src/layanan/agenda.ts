import { type Agenda, hariIni, type skemaAgenda } from "@pkim/shared";
import type { z } from "zod";
import { db } from "../db.ts";
import { tidakDitemukan } from "../galat.ts";
import type { Agenda as Baris } from "../generated/prisma/client.ts";
import { catat } from "./riwayat.ts";

const keTanggal = (s: string) => new Date(`${s}T00:00:00Z`);
const hari = (d: Date) => d.toISOString().slice(0, 10);
const keluar = (a: Baris): Agenda => ({ ...a, tanggal: hari(a.tanggal), sampai: a.sampai && hari(a.sampai) });

/** Kegiatan beberapa hari tetap dihitung akan datang sampai hari terakhirnya selesai. */
export async function agendaAkanDatang(take?: number) {
  const kini = keTanggal(hariIni());
  const daftar = await db.agenda.findMany({
    where: { OR: [{ tanggal: { gte: kini } }, { sampai: { gte: kini } }] }, orderBy: [{ tanggal: "asc" }, { jamMulai: "asc" }, { judul: "asc" }], take,
  });
  return daftar.map(keluar);
}
export async function agendaLewat(take?: number) {
  const kini = keTanggal(hariIni());
  const daftar = await db.agenda.findMany({
    where: { tanggal: { lt: kini }, OR: [{ sampai: null }, { sampai: { lt: kini } }] }, orderBy: [{ tanggal: "desc" }, { judul: "asc" }], take,
  });
  return daftar.map(keluar);
}

export async function simpanAgenda(pelakuId: string, id: string | null, isi: z.output<typeof skemaAgenda>) {
  const data = { ...isi, tanggal: keTanggal(isi.tanggal), sampai: isi.sampai ? keTanggal(isi.sampai) : null };
  await db.$transaction(async (tx) => {
    if (id && !(await tx.agenda.findUnique({ where: { id } }))) throw tidakDitemukan("Agenda");
    const a = id ? await tx.agenda.update({ where: { id }, data }) : await tx.agenda.create({ data });
    await catat(tx, { pelakuId, aksi: id ? "agenda.diubah" : "agenda.dibuat", objek: "agenda", objekId: a.id, rincian: { nama: a.judul } });
  });
}
export async function hapusAgenda(pelakuId: string, id: string) {
  await db.$transaction(async (tx) => {
    const a = await tx.agenda.findUnique({ where: { id } });
    if (!a) throw tidakDitemukan("Agenda");
    await tx.agenda.delete({ where: { id } });
    await catat(tx, { pelakuId, aksi: "agenda.dihapus", objek: "agenda", objekId: id, rincian: { nama: a.judul } });
  });
}
