import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { aturStatusAkun } from "../src/layanan/pengguna.ts";
import { akun, dosen, kaprodi, kosongkan, mahasiswa, masuk } from "./bantuan.ts";

type Orang = Awaited<ReturnType<typeof akun>>;
let admin: Orang, dsn: Orang, mhs: Orang;
beforeAll(async () => {
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  mhs = await mahasiswa();
});
afterAll(() => db.$disconnect());
const aksi = async () => (await db.riwayatAktivitas.findMany({ orderBy: { id: "asc" } })).map((r) => r.aksi);

describe("pengguna", () => {
  it("data kembar ditolak dengan pesan pada isiannya, tanpa sisa data", async () => {
    const jumlah = await db.user.count();
    const kirim = (isi: object) => admin.k.post("/api/v1/admin/pengguna").send({ nama: "Baru", ...isi });
    const a = await kirim({ email: "MHS@uji.test", peran: ["ADMIN"] });
    expect([a.status, a.body.isian]).toEqual([409, { email: "Email ini sudah dipakai akun lain" }]);
    const b = await kirim({ email: "x@uji.test", peran: ["MAHASISWA"], mahasiswa: { nim: "UJI-001", angkatan: 2026 } });
    expect([b.status, b.body.isian]).toEqual([409, { "mahasiswa.nim": "NIM ini sudah terdaftar" }]);
    const c = await kirim({ email: "y@uji.test", peran: ["DOSEN"], dosen: { nidn: "0000000002" } });
    expect(c.body.isian).toEqual({ "dosen.nidn": "NIDN ini sudah terdaftar" });
    const d = await kirim({ email: "z@uji.test", peran: ["DOSEN"] });
    expect([d.status, d.body.isian]).toEqual([422, { dosen: "Lengkapi data dosen" }]);
    expect(await db.user.count()).toBe(jumlah);
  });
  it("beberapa dosen boleh belum punya nomor induk", async () => {
    for (const n of [1, 2])
      await admin.k.post("/api/v1/admin/pengguna")
        .send({ nama: "Tanpa Nomor", email: `kosong${n}@uji.test`, peran: ["DOSEN"], dosen: { nip: "", nidn: " " } }).expect(201);
  });
  it("admin terakhir tidak bisa dicabut atau dinonaktifkan", async () => {
    const isi = { nama: "Akun Uji", email: admin.email, peran: ["DOSEN"], dosen: { nidn: "0000000001" } };
    const a = await admin.k.put(`/api/v1/admin/pengguna/${admin.id}`).send(isi);
    expect([a.status, a.body.kode]).toEqual([409, "ADMIN_TERAKHIR"]);
    await admin.k.put(`/api/v1/admin/pengguna/${admin.id}/status`).send({ aktif: false }).expect(409);
  });
  it("dua admin yang saling menonaktifkan bersamaan tetap menyisakan satu", async () => {
    const kedua = await akun("admin2@uji.test", { peran: ["ADMIN"] });
    const hasil = await Promise.allSettled([
      aturStatusAkun(admin.id, kedua.id, false),
      aturStatusAkun(kedua.id, admin.id, false),
    ]);
    expect(hasil.filter((h) => h.status === "fulfilled")).toHaveLength(1);
    expect(await db.user.count({ where: { aktif: true, peran: { some: { peran: "ADMIN" } } } })).toBe(1);
    await db.user.updateMany({ data: { aktif: true } });
    admin.k = (await masuk(admin.email)).k;
  });
});

describe("profil sendiri", () => {
  it("dosen mengubah datanya, bukan nama atau peran", async () => {
    const res = await dsn.k.patch("/api/v1/saya/profil")
      .send({ nama: "Diganti", peran: ["ADMIN"], dosen: { nidn: "0000000002", gelarBelakang: "M.Pd." } }).expect(200);
    expect(res.body).toMatchObject({ nama: "Akun Uji", peran: ["DOSEN"], dosen: { gelarBelakang: "M.Pd." } });
  });
  it("mahasiswa hanya bisa mengubah telepon", async () => {
    const res = await mhs.k.patch("/api/v1/saya/profil")
      .send({ mahasiswa: { telepon: "0812 0000 0000", nim: "PALSU", status: "LULUS" }, dosen: { nidn: "0000000099" } }).expect(200);
    expect(res.body.mahasiswa).toEqual({ nim: "UJI-001", angkatan: 2026, status: "AKTIF", telepon: "0812 0000 0000" });
    expect(res.body.dosen).toBeNull();
  });
  it("ganti sandi mencabut perangkat lain, perangkat ini tetap masuk", async () => {
    const lain = (await masuk(mhs.email)).k;
    const kirim = (sandiLama: string) => mhs.k.post("/api/v1/saya/sandi").send({ sandiLama, sandiBaru: "sandi-baru-uji" });
    expect((await kirim("keliru-sekali")).body.isian).toHaveProperty("sandiLama");
    await kirim("sandi-untuk-uji").expect(204);
    await mhs.k.get("/api/v1/saya").expect(200);
    await lain.get("/api/v1/saya").expect(401);
    expect((await masuk(mhs.email, "sandi-baru-uji")).res.status).toBe(200);
  });
});

describe("tahun akademik", () => {
  const isi = {
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" },
    genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  };
  it("hanya ada satu semester aktif dan tanggalnya tidak bergeser", async () => {
    const { body } = await admin.k.post("/api/v1/admin/tahun-akademik").send(isi).expect(201);
    const [ganjil, genap] = body[0].semester;
    expect(ganjil).toMatchObject(isi.ganjil);
    await admin.k.post(`/api/v1/admin/semester/${ganjil.id}/aktifkan`).expect(200);
    await admin.k.post(`/api/v1/admin/semester/${genap.id}/aktifkan`).expect(200);
    expect(await db.semester.count({ where: { penandaAktif: true } })).toBe(1);
    expect((await dsn.k.get("/api/v1/saya")).body.semesterAktif).toMatchObject({ jenis: "GENAP", tahunMulai: 2026 });
    await admin.k.put(`/api/v1/admin/semester/${ganjil.id}`)
      .send({ tanggalMulai: "2026-08-31", tanggalSelesai: "2027-02-10" }).expect(409);
  });
  it("tahun kembar dan tanggal terbalik ditolak", async () => {
    expect((await admin.k.post("/api/v1/admin/tahun-akademik").send(isi)).body.isian).toHaveProperty("tahunMulai");
    const terbalik = { ...isi, tahunMulai: 2027, ganjil: { tanggalMulai: "2027-12-01", tanggalSelesai: "2027-08-01" } };
    await admin.k.post("/api/v1/admin/tahun-akademik").send(terbalik).expect(422);
  });
});

it("riwayat mencatat perubahan tanpa isi rahasia", async () => {
  expect(await aksi()).toEqual(expect.arrayContaining([
    "pengguna.dibuat", "pengguna.sandi_dibuat", "pengguna.dinonaktifkan", "profil.diubah",
    "pengguna.sandi_diganti", "tahun_akademik.dibuat", "semester.diaktifkan",
  ]));
  const { body, text } = await admin.k.get("/api/v1/admin/riwayat").expect(200);
  expect(body.catatan.length).toBeGreaterThan(5);
  expect(text).not.toMatch(/0812 0000 0000|sandi-baru-uji|atur-sandi/);
});
