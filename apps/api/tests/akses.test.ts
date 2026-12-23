import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { ruteAdmin } from "../src/rute/v1/admin.ts";
import { akun, app, aturSandi, dosen, kaprodi, klien, kosongkan, mahasiswa, masuk, SANDI, token } from "./bantuan.ts";
import request from "supertest";

type Orang = Awaited<ReturnType<typeof akun>>;
let admin: Orang, dsn: Orang, mhs: Orang;
beforeAll(async () => {
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  mhs = await mahasiswa();
});
afterAll(() => db.$disconnect());

// Diambil dari router-nya langsung, jadi rute admin baru otomatis ikut diuji
const ruteTerdaftar = (ruteAdmin.stack as unknown as { route: { path: string; methods: Record<string, boolean> } }[])
  .flatMap(({ route }) => Object.keys(route.methods).map((m) => [m, `/api/v1/admin${route.path}`] as const));

describe("rute admin", () => {
  it("terdaftar", () => expect(ruteTerdaftar.length).toBeGreaterThanOrEqual(11));
  it.each(ruteTerdaftar)("%s %s menolak dosen, mahasiswa, dan tamu", async (metode, jalur) => {
    const m = metode as "get";
    const alamat = jalur.replace(":id", admin.id);
    expect((await dsn.k[m](alamat)).status).toBe(403);
    expect((await mhs.k[m](alamat)).status).toBe(403);
    expect((await klien()[m](alamat)).status).toBe(401);
  });
  it("terbuka untuk kaprodi", async () => {
    const res = await admin.k.get("/api/v1/admin/pengguna");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.text).not.toMatch(/password|token/i);
  });
  it("mengikuti peran terbaru tanpa login ulang", async () => {
    const isi = { nama: "Akun Uji", email: dsn.email, dosen: { nidn: "0000000002" } };
    await admin.k.put(`/api/v1/admin/pengguna/${dsn.id}`).send({ ...isi, peran: ["DOSEN", "ADMIN"] }).expect(200);
    await dsn.k.get("/api/v1/admin/pengguna").expect(200);
    await admin.k.put(`/api/v1/admin/pengguna/${dsn.id}`).send({ ...isi, peran: ["DOSEN"] }).expect(200);
    await dsn.k.get("/api/v1/admin/pengguna").expect(403);
  });
});

describe("masuk", () => {
  it("kaprodi mendapat dua peran dalam satu akun", async () => {
    const { body } = await admin.k.get("/api/v1/saya").expect(200);
    expect([...body.peran].sort()).toEqual(["ADMIN", "DOSEN"]);
    expect(body.dosen.nidn).toBe("0000000001");
  });
  it("jawaban sandi salah sama dengan email tidak dikenal", async () => {
    const a = await masuk(mhs.email, "sandi-yang-salah");
    const b = await masuk("tidak-ada@uji.test", "sandi-yang-salah");
    expect(a.res.status).toBe(401);
    expect([b.res.status, b.res.body]).toEqual([a.res.status, a.res.body]);
  });
  it("percobaan berulang dibatasi walau X-Real-IP dipalsukan", async () => {
    const status: number[] = [];
    for (let i = 0; i < 10; i++)
      status.push((await request(app).post("/api/v1/auth/sign-in/email")
        .set({ "X-Forwarded-For": "10.9.9.9", "X-Real-IP": `1.1.1.${i}` })
        .send({ email: mhs.email, password: "sandi-yang-salah" })).status);
    expect(status.slice(0, 8)).toEqual(Array(8).fill(401));
    expect(status.slice(8)).toEqual([429, 429]);
  });
  it("cookie sesi tidak bisa dibaca skrip", async () => {
    const { res } = await masuk(mhs.email);
    expect(String(res.headers["set-cookie"])).toMatch(/HttpOnly.*SameSite=Lax/i);
  });
  it("keluar mencabut sesi", async () => {
    const { k } = await masuk(mhs.email);
    await k.get("/api/v1/saya").expect(200);
    await k.post("/api/v1/auth/sign-out").set("Origin", "http://localhost:5173").expect(200);
    await k.get("/api/v1/saya").expect(401);
  });
  it.each(["sign-up/email", "update-user", "change-email", "delete-user", "request-password-reset", "change-password", "sign-in/social"])(
    "endpoint bawaan %s tertutup", async (jalur) => {
      const res = await mhs.k.post(`/api/v1/auth/${jalur}`)
        .send({ email: "baru@uji.test", password: SANDI, name: "Baru", aktif: true });
      expect(res.status).toBe(404);
    });
  it("menolak permintaan dari website lain", async () => {
    await admin.k.post(`/api/v1/admin/pengguna/${mhs.id}/tautan-sandi`).set("Origin", "https://jahat.test").expect(403);
    await mhs.k.post("/api/v1/auth/sign-out").set("Origin", "https://jahat.test").expect(403);
  });
});

describe("tautan sandi", () => {
  const buat = async () =>
    token((await admin.k.post(`/api/v1/admin/pengguna/${mhs.id}/tautan-sandi`).expect(201)).body.tautan);

  it("hanya bisa dipakai sekali dan mencabut sesi lama", async () => {
    const t = await buat();
    expect((await aturSandi(t)).status).toBe(200);
    await mhs.k.get("/api/v1/saya").expect(401);
    expect((await aturSandi(t)).status).toBe(400);
    mhs.k = (await masuk(mhs.email)).k;
  });
  it("tautan baru membatalkan tautan lama", async () => {
    const lama = await buat();
    const baru = await buat();
    expect((await aturSandi(lama)).status).toBe(400);
    expect((await aturSandi(baru)).status).toBe(200);
    mhs.k = (await masuk(mhs.email)).k;
  });
  it("kedaluwarsa dan sandi pendek ditolak", async () => {
    const t = await buat();
    expect((await aturSandi(t, "pendek")).status).toBe(400);
    await db.verification.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await aturSandi(t)).status).toBe(400);
  });
  it("token tidak tersimpan apa adanya di database", async () => {
    const t = await buat();
    expect(JSON.stringify(await db.verification.findMany())).not.toContain(t);
  });
});

describe("akun nonaktif", () => {
  it("langsung kehilangan akses, tidak bisa masuk, dan tautannya batal", async () => {
    const t = token((await admin.k.post(`/api/v1/admin/pengguna/${dsn.id}/tautan-sandi`)).body.tautan);
    await dsn.k.get("/api/v1/saya").expect(200);
    await admin.k.put(`/api/v1/admin/pengguna/${dsn.id}/status`).send({ aktif: false }).expect(200);
    await dsn.k.get("/api/v1/saya").expect(401);
    const gagal = await masuk(dsn.email);
    expect(gagal.res.status).toBe(401);
    expect(gagal.res.headers["set-cookie"]).toBeUndefined();
    expect((await aturSandi(t)).status).toBe(400);
    await admin.k.post(`/api/v1/admin/pengguna/${dsn.id}/tautan-sandi`).expect(409);
    await admin.k.put(`/api/v1/admin/pengguna/${dsn.id}/status`).send({ aktif: true }).expect(200);
    expect((await masuk(dsn.email)).res.status).toBe(200);
  });
});
