import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import { kaprodi, kosongkan } from "./bantuan.ts";
import type { Orang } from "./pintu.ts";

let admin: Orang, folder: string;
beforeAll(async () => {
  await kosongkan();
  admin = await kaprodi();
  folder = await mkdtemp(join(tmpdir(), "pkim-status-"));
});
afterAll(async () => {
  konfigurasi.CADANGAN_STATUS = "";
  await rm(folder, { recursive: true, force: true });
  await db.$disconnect();
});
const baca = async () => (await admin.k.get("/api/v1/admin/cadangan").expect(200)).body;
const lalu = (jam: number) => new Date(Date.now() - jam * 3_600_000).toISOString();

it("tidak menampilkan apa pun bila cadangan tidak dipantau", async () => {
  expect(await baca()).toBeNull();
});
it("menandai cadangan yang lewat 26 jam, hilang, atau rusak", async () => {
  const file = (konfigurasi.CADANGAN_STATUS = join(folder, "cadangan.json"));
  expect(await baca()).toEqual({ terakhir: null, luar: null, terlambat: true, luarTerlambat: true });
  await writeFile(file, "{rusak");
  expect(await baca()).toMatchObject({ terlambat: true });
  await writeFile(file, JSON.stringify({ terakhir: lalu(25), luar: lalu(27), gagal: { waktu: lalu(1), tahap: "salinan luar" } }));
  const isi = await baca();
  expect(isi).toMatchObject({ terlambat: false, luarTerlambat: true });
  expect(isi).not.toHaveProperty("gagal");
});
