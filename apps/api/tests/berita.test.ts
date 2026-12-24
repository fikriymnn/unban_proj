import { type Agenda, type BeritaPublik, type BeritaRinci, type GambarRinci, hariIni, type HalamanBerita, type WebsitePublik } from "@pkim/shared";
import express from "express";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { tanganiGalat } from "../src/middleware/galat.ts";
import { buatRuteHalaman } from "../src/rute/halaman.ts";
import { akun, kaprodi, klien, kosongkan, mahasiswa } from "./bantuan.ts";
import type { Orang } from "./pintu.ts";

let admin: Orang, dsn: Orang, lain: Orang, mhs: Orang;
const tamu = klien();
beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await akun("aisyah@uji.test", { nama: "Siti Aisyah", peran: ["DOSEN"], dosen: { nidn: "0000000002", gelarBelakang: "M.Pd." } });
  lain = await akun("lain@uji.test", { nama: "Rekan Uji", peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  mhs = await mahasiswa();
});
beforeEach(async () => {
  await db.berita.deleteMany();
  await db.agenda.deleteMany();
  await db.profilPublik.deleteMany();
});
afterAll(() => db.$disconnect());

const doc = (...isi: (string | object)[]) => ({ type: "doc", content: isi.map((x) => (typeof x === "string" ? { type: "paragraph", content: [{ type: "text", text: x }] } : x)) });
const ISI = { judul: "Praktikum pertama selesai", ringkasan: "Sepuluh percobaan selesai dalam satu semester.", isi: doc("Isi berita."), sampulId: null, sampulAlt: "", atasNamaProdi: false };
const tulis = (o: Orang, isi: object = {}) => o.k.post("/api/v1/berita").send({ ...ISI, lalu: "SIMPAN", ...isi });
const buat = async (o: Orang, isi: object = {}): Promise<BeritaRinci> => {
  const res = await tulis(o, isi);
  expect(res.status, res.text).toBe(201);
  return res.body;
};
const ubah = (o: Orang, b: BeritaRinci, isi: object = {}) => o.k.put(`/api/v1/berita/${b.id}`).send({ ...ISI, lalu: "SIMPAN", revisi: b.revisi, ...isi });
const putuskan = (b: BeritaRinci, isi: object = { putusan: "TERBITKAN" }, o = admin) => o.k.post(`/api/v1/admin/berita/${b.id}/putusan`).send({ revisi: b.revisi, ...isi });
const publik = (alamat: string | null) => tamu.get(`/api/v1/publik/berita/${alamat}`);
const daftar = async (): Promise<HalamanBerita> => (await tamu.get("/api/v1/publik/berita").expect(200)).body;
const gambar = async (o: Orang): Promise<GambarRinci> =>
  (await o.k.post("/api/v1/gambar").attach("file", await sharp({ create: { width: 1600, height: 1000, channels: 3, background: "#195d9d" } }).jpeg().toBuffer(), "a.jpg").expect(201)).body;
const lihat = async (g: GambarRinci, o?: Orang) => (await (o?.k ?? tamu).get(`/api/v1/${o ? "" : "publik/"}gambar/${g.id}`)).status;
const nyalakan = (tampil: boolean) =>
  dsn.k.put("/api/v1/saya/profil-publik").send({ tampil, emailTampil: false, fotoId: null, bidang: "", riwayat: "", sinta: "", scholar: "", orcid: "" }).expect(200);

describe("alur berita", () => {
  it("dosen menulis, diajukan, dikembalikan, diperbaiki, lalu terbit", async () => {
    const draf = await buat(dsn, { ringkasan: "", isi: doc() });
    expect(draf).toMatchObject({ status: "DRAF", bolehUbah: true, bolehPutuskan: false, alamat: null });
    // Yang belum lengkap tidak bisa diajukan
    expect(Object.keys((await ubah(dsn, draf, { ringkasan: "", isi: doc(), lalu: "AJUKAN" }).expect(422)).body.isian).sort()).toEqual(["isi", "ringkasan"]);
    const ajuan: BeritaRinci = (await ubah(dsn, draf, { lalu: "AJUKAN" }).expect(200)).body;
    expect(ajuan).toMatchObject({ status: "DIAJUKAN", bolehUbah: false, bolehTarik: true });
    await ubah(dsn, ajuan).expect(409); // sedang diperiksa
    await putuskan(ajuan, { putusan: "KEMBALIKAN", catatan: "" }).expect(422);
    const kembali: BeritaRinci = (await putuskan(ajuan, { putusan: "KEMBALIKAN", catatan: "Tambahkan tanggalnya." }).expect(200)).body;
    expect(kembali).toMatchObject({ status: "DIKEMBALIKAN", catatan: "Tambahkan tanggalnya." });
    expect((await daftar()).berita).toEqual([]);
    const lagi: BeritaRinci = (await ubah(dsn, kembali, { judul: "Praktikum Pertama: Selesai!", lalu: "AJUKAN" }).expect(200)).body;
    const terbit: BeritaRinci = (await putuskan(lagi).expect(200)).body;
    expect(terbit).toMatchObject({ status: "TERBIT", alamat: "praktikum-pertama-selesai", catatan: null });
    expect((await publik(terbit.alamat).expect(200)).body).toMatchObject({ judul: "Praktikum Pertama: Selesai!", isi: ISI.isi, lain: [] });
    await ubah(dsn, terbit).expect(409); // yang terbit hanya diubah kaprodi
    await dsn.k.delete(`/api/v1/berita/${terbit.id}`).expect(409);
    await dsn.k.post(`/api/v1/berita/${terbit.id}/tarik`).expect(409);
  });
  it("dosen tidak bisa menerbitkan sendiri, dan mahasiswa tidak bisa menulis", async () => {
    await tulis(dsn, { lalu: "TERBITKAN" }).expect(403);
    const b = await buat(dsn, { lalu: "AJUKAN" });
    await putuskan(b, undefined, dsn).expect(403);
    await tulis(mhs).expect(403);
    await mhs.k.get("/api/v1/berita").expect(403);
    await tamu.get("/api/v1/berita").expect(401);
    expect(await db.berita.count({ where: { status: "TERBIT" } })).toBe(0);
  });
  it("kaprodi tidak bisa menerbitkan isi yang belum dilihatnya", async () => {
    const lama = await buat(dsn, { lalu: "AJUKAN" });
    const draf: BeritaRinci = (await dsn.k.post(`/api/v1/berita/${lama.id}/tarik`).expect(200)).body;
    await putuskan(draf).expect(409); // sudah ditarik
    await ubah(dsn, draf, { judul: "Judul yang berbeda", lalu: "AJUKAN" }).expect(200);
    expect((await putuskan(lama).expect(409)).body.kode).toBe("SUDAH_BERUBAH");
    // Dua jendela yang terbuka bersamaan juga tidak saling menimpa
    const sendiri = await buat(admin);
    await ubah(admin, sendiri, { judul: "Dari jendela satu" }).expect(200);
    await ubah(admin, sendiri, { judul: "Dari jendela dua" }).expect(409);
  });
  it("rancangan dosen hanya terlihat dosen itu dan kaprodi, dan kaprodi tidak mengubahnya", async () => {
    const b = await buat(dsn);
    const buka = async (o: Orang) => (await o.k.get(`/api/v1/berita/${b.id}`)).status;
    expect([await buka(dsn), await buka(admin), await buka(lain)]).toEqual([200, 200, 404]);
    expect((await lain.k.get("/api/v1/berita")).body).toEqual([]);
    await ubah(admin, b, { lalu: "TERBITKAN" }).expect(409);
    await admin.k.delete(`/api/v1/berita/${b.id}`).expect(409);
    await ubah(lain, b).expect(404);
    await lain.k.delete(`/api/v1/berita/${b.id}`).expect(404);
  });
  it("alamat tetap walaupun judul berubah, dan judul yang sama mendapat alamat lain", async () => {
    const a = await buat(admin, { lalu: "TERBITKAN" });
    const b = await buat(admin, { lalu: "TERBITKAN" });
    expect([a.alamat, b.alamat]).toEqual(["praktikum-pertama-selesai", "praktikum-pertama-selesai-2"]);
    const baru: BeritaRinci = (await ubah(admin, a, { judul: "Judul baru sama sekali" }).expect(200)).body;
    expect([baru.alamat, baru.terbitPada, baru.status]).toEqual([a.alamat, a.terbitPada, "TERBIT"]);
    await ubah(admin, baru, { isi: doc() }).expect(422); // yang tampil harus tetap lengkap
    const tarik: BeritaRinci = (await admin.k.post(`/api/v1/berita/${a.id}/tarik`).expect(200)).body;
    await publik(a.alamat).expect(404);
    const lagi: BeritaRinci = (await ubah(admin, tarik, { lalu: "TERBITKAN" }).expect(200)).body;
    expect([lagi.alamat, lagi.terbitPada]).toEqual([a.alamat, a.terbitPada]);
  });
  it("yang dibuang langsung tertutup, dan dipulihkan sebagai draf", async () => {
    const g = await gambar(admin);
    const b = await buat(admin, { sampulId: g.id, sampulAlt: "Tabung reaksi", lalu: "TERBITKAN" });
    expect(await lihat(g)).toBe(200);
    await admin.k.delete(`/api/v1/berita/${b.id}`).expect(204);
    await publik(b.alamat).expect(404);
    expect([await lihat(g), (await daftar()).berita]).toEqual([404, []]);
    expect((await admin.k.get("/api/v1/admin/sampah-berita").expect(200)).body).toMatchObject([{ id: b.id, judul: ISI.judul }]);
    await admin.k.delete(`/api/v1/admin/sampah-berita/${(await buat(admin)).id}`).expect(404); // yang belum dibuang
    await admin.k.post(`/api/v1/admin/sampah-berita/${b.id}/pulihkan`).expect(204);
    await publik(b.alamat).expect(404);
    expect((await admin.k.get(`/api/v1/berita/${b.id}`)).body.status).toBe("DRAF");
  });
  it("hapus permanen ikut menghapus foto yang tidak dipakai di tempat lain", async () => {
    const isi = async () => (await readdir(join(process.env.STORAGE_DIR!, "gambar"), { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).length;
    const awal = await isi();
    const [sendiri, bersama] = [await gambar(admin), await gambar(admin)];
    const foto = (g: GambarRinci) => ({ type: "gambar", attrs: { id: g.id, alt: "Foto uji" } });
    const b = await buat(admin, { isi: doc(foto(sendiri), foto(bersama)), lalu: "TERBITKAN" });
    await buat(admin, { isi: doc(foto(bersama)), lalu: "TERBITKAN" });
    expect(await isi()).toBe(awal + 6);
    await admin.k.delete(`/api/v1/berita/${b.id}`).expect(204);
    await admin.k.delete(`/api/v1/admin/sampah-berita/${b.id}`).expect(204);
    expect([await isi(), await lihat(sendiri, admin), await lihat(bersama)]).toEqual([awal + 3, 404, 200]);
  });
});

describe("foto dan nama di berita", () => {
  it("foto draf tertutup, dan foto dari kaprodi terlihat penulisnya", async () => {
    const [g, dariAdmin] = [await gambar(dsn), await gambar(admin)];
    await tulis(dsn, { sampulId: dariAdmin.id, sampulAlt: "Foto orang lain" }).expect(422);
    await tulis(dsn, { sampulId: g.id, sampulAlt: "" }).expect(422);
    const b = await buat(dsn, { sampulId: g.id, sampulAlt: "Tabung reaksi", lalu: "AJUKAN" });
    expect([await lihat(g), await lihat(g, lain), await lihat(g, dsn), await lihat(g, admin)]).toEqual([404, 404, 200, 200]);
    const diubah: BeritaRinci = (await ubah(admin, b, { sampulId: dariAdmin.id, sampulAlt: "Pengganti" }).expect(200)).body;
    expect([diubah.status, await lihat(dariAdmin, dsn), await lihat(dariAdmin, lain)]).toEqual(["DIAJUKAN", 200, 404]);
    const kembali: BeritaRinci = (await putuskan(diubah, { putusan: "KEMBALIKAN", catatan: "Sudah saya ganti fotonya." }).expect(200)).body;
    await ubah(dsn, kembali, { sampulId: dariAdmin.id, sampulAlt: "Pengganti", lalu: "AJUKAN" }).expect(200);
  });
  it("nama penulis hanya disebut bila profilnya ditampilkan", async () => {
    const b: BeritaRinci = (await putuskan(await buat(dsn, { lalu: "AJUKAN" })).expect(200)).body;
    const penulis = async () => ((await publik(b.alamat).expect(200)).body as BeritaPublik).penulis;
    expect(b.tertulis).toBe("Program Studi Pendidikan Kimia");
    expect(await penulis()).toBeNull();
    expect((await publik(b.alamat)).text).not.toMatch(/Aisyah|penulisId|uji\.test/);
    await nyalakan(true);
    expect(await penulis()).toEqual({ nama: "Siti Aisyah, M.Pd.", alamat: "siti-aisyah" });
    await ubah(admin, b, { atasNamaProdi: true }).expect(200);
    expect(await penulis()).toBeNull();
  });
  it("daftar publik per sepuluh berita, dari yang terbaru", async () => {
    for (let i = 1; i <= 11; i++) await buat(admin, { judul: `Berita nomor ${i}`, lalu: "TERBITKAN" });
    const satu = await daftar();
    expect([satu.berita.length, satu.berita[0]!.judul, satu.adaLagi]).toEqual([10, "Berita nomor 11", true]);
    const dua: HalamanBerita = (await tamu.get("/api/v1/publik/berita?halaman=2")).body;
    expect([dua.berita.map((b) => b.judul), dua.adaLagi]).toEqual([["Berita nomor 1"], false]);
    await tamu.get("/api/v1/publik/berita?halaman=abc").expect(200);
  });
});

const hari = (geser: number) => new Date(Date.parse(hariIni()) + geser * 86_400_000).toISOString().slice(0, 10);
describe("agenda", () => {
  const simpan = (isi: object) => admin.k.post("/api/v1/admin/agenda").send({ judul: "Kuliah tamu", tanggal: hari(3), ...isi });
  it("yang akan datang urut dari terdekat, dan kegiatan beberapa hari tampil sampai selesai", async () => {
    await simpan({ judul: "Sudah lewat", tanggal: hari(-3) }).expect(204);
    await simpan({ judul: "Sedang berjalan", tanggal: hari(-2), sampai: hari(0) }).expect(204);
    await simpan({ judul: "Sore ini", tanggal: hari(0), jamMulai: "15:00", jamSelesai: "16:00", tempat: "Lab" }).expect(204);
    await simpan({ judul: "Minggu depan" , tanggal: hari(7), sampai: hari(7) }).expect(204);
    const a: { akanDatang: Agenda[]; lewat: Agenda[] } = (await tamu.get("/api/v1/publik/agenda").expect(200)).body;
    expect([a.akanDatang.map((x) => x.judul), a.lewat.map((x) => x.judul)]).toEqual([["Sedang berjalan", "Sore ini", "Minggu depan"], ["Sudah lewat"]]);
    expect(a.akanDatang[2]).toMatchObject({ tanggal: hari(7), sampai: null });
    const w: WebsitePublik = (await tamu.get("/api/v1/publik/website")).body;
    expect([w.menu.agenda, w.agendaTerdekat?.judul]).toEqual([true, "Sedang berjalan"]);
    const { id, ...isi } = a.akanDatang[1]!;
    await admin.k.put(`/api/v1/admin/agenda/${id}`).send({ ...isi, tempat: "Aula" }).expect(204);
    await admin.k.delete(`/api/v1/admin/agenda/${a.lewat[0]!.id}`).expect(204);
    expect(await db.agenda.findMany({ select: { tempat: true }, where: { OR: [{ id }, { id: a.lewat[0]!.id }] } })).toEqual([{ tempat: "Aula" }]);
  });
  it("tanggal dan jam yang tidak masuk akal ditolak", async () => {
    for (const [isi, kolom] of [
      [{ tanggal: "2026-02-31" }, "tanggal"], [{ sampai: hari(1) }, "sampai"], [{ jamSelesai: "10:00" }, "jamMulai"], [{ jamMulai: "25:00" }, "jamMulai"],
      [{ jamMulai: "10:00", jamSelesai: "09:00" }, "jamSelesai"], [{ tautan: "javascript:alert(1)" }, "tautan"],
    ] as const) expect(Object.keys((await simpan(isi).expect(422)).body.isian), JSON.stringify(isi)).toEqual([kolom]);
    await dsn.k.post("/api/v1/admin/agenda").send({ judul: "Kuliah tamu", tanggal: hari(3) }).expect(403);
  });
});

describe("halaman yang dikirim ke browser", () => {
  let folder: string;
  let web: ReturnType<typeof request>;
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), "pkim-web-"));
    await writeFile(join(folder, "index.html"), '<!doctype html><html><head>\n<meta name="description" content="lama" />\n<title>Lama</title></head><body><div id="akar"></div></body></html>');
    await writeFile(join(folder, "logo.svg"), "<svg/>");
    web = request(express().use(buatRuteHalaman(folder)).use(tanganiGalat));
  });
  afterAll(async () => {
    konfigurasi.TAMPIL_DI_GOOGLE = "tidak";
    await rm(folder, { recursive: true });
  });
  const data = (html: string) => JSON.parse(/<script type="application\/json" id="data-awal">(.*?)<\/script>/s.exec(html)![1]!);

  it("berita punya judul, ringkasan, dan gambar pratinjau JPG", async () => {
    const g = await gambar(admin);
    const b = await buat(admin, { judul: "Guru & siswa \"belajar\" $& </title><script>alert(1)</script>", sampulId: g.id, sampulAlt: "Tabung", isi: doc("</script><script>alert(2)</script>"), lalu: "TERBITKAN" });
    const res = await web.get(`/berita/${b.alamat}`).expect(200).expect("Content-Type", /html/);
    expect(res.text.match(/<script/g)).toHaveLength(1);
    expect(res.text.match(/<title>/g)).toHaveLength(1);
    expect(res.text).not.toMatch(/Lama|"lama"|alert\(1\)<\/script>/);
    expect(res.text).toContain(`<meta property="og:image" content="${konfigurasi.APP_URL}/api/v1/publik/gambar/${g.id}?ukuran=pratinjau" />`);
    expect(res.text).toContain(`<meta property="og:description" content="${ISI.ringkasan}" />`);
    expect(data(res.text).map((d: { kunci: string[] }) => d.kunci)).toEqual([["kerangka"], ["berita", "rinci", b.alamat]]);
    expect(data(res.text)[1].isi.judul).toBe(b.judul);
    const pratinjau = await tamu.get(`/api/v1/publik/gambar/${g.id}?ukuran=pratinjau`).expect("Content-Type", "image/jpeg");
    const m = await sharp(pratinjau.body).metadata();
    expect([m.format, m.width, m.height]).toEqual(["jpeg", 1200, 630]);
  });
  it("yang tidak ada, ditarik, atau masih draf dijawab 404 tanpa menyebut isinya", async () => {
    const b = await buat(admin, { lalu: "TERBITKAN" });
    await web.get(`/berita/${b.alamat}/`).expect(200);
    await admin.k.post(`/api/v1/berita/${b.id}/tarik`).expect(200);
    for (const j of [`/berita/${b.alamat}`, "/profil/sejarah", "/dosen/siti-aisyah", "/kurikulum", "/dokumen", "/tidak-ada", "/a/b/c"]) {
      const res = await web.get(j).expect(404);
      expect(res.text, j).toContain("Halaman tidak ditemukan");
      expect(res.text, j).toContain('content="noindex"');
      expect(res.text, j).not.toMatch(/Praktikum|Aisyah|canonical/);
    }
    await web.get("/assets/lama-abc.js").expect(404).expect("Content-Type", /json/);
    await web.get("/logo.svg").expect(200).expect("Content-Type", /svg/);
    await web.get("/%E0%A4%A").expect(400);
  });
  it("portal, login, dan hasil cek surat tidak untuk mesin pencari", async () => {
    for (const j of ["/portal", "/portal/admin/arsip", "/login", "/atur-password", "/cek/abcdefghij0123456789"]) {
      const res = await web.get(j).expect(200);
      expect(res.text, j).toContain('content="noindex"');
      expect(res.text, j).not.toContain("data-awal");
    }
  });
  it("peta situs tertutup sampai dinyalakan, lalu hanya memuat yang tampil", async () => {
    await web.get("/sitemap.xml").expect(404);
    expect((await web.get("/robots.txt").expect(200)).text).not.toContain("Sitemap");
    expect((await tamu.get("/api/v1/publik/website")).headers["x-robots-tag"]).toBe("noindex, nofollow");
    konfigurasi.TAMPIL_DI_GOOGLE = "ya";
    const b = await buat(admin, { lalu: "TERBITKAN" });
    await buat(admin, { judul: "Masih rancangan" });
    await nyalakan(false);
    const peta = async () => [...(await web.get("/sitemap.xml").expect(200)).text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!.replace(konfigurasi.APP_URL, ""));
    expect(await peta()).toEqual(["/", "/berita", `/berita/${b.alamat}`]);
    await nyalakan(true);
    expect(await peta()).toEqual(["/", "/berita", "/dosen", "/dosen/siti-aisyah", `/berita/${b.alamat}`]);
    expect((await web.get("/robots.txt")).text).toContain(`Sitemap: ${konfigurasi.APP_URL}/sitemap.xml`);
  });
});
