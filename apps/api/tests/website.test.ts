import type { DokumenRinci, DosenPublik, GambarRinci, HalamanWebsiteRinci, KurikulumPublik, WebsiteAdmin, WebsitePublik } from "@pkim/shared";
import { skemaKelas, skemaMataKuliah, skemaTahunAkademik, skemaTulisan } from "@pkim/shared";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { buatKelas, daftarMataKuliah, simpanMataKuliah } from "../src/layanan/perkuliahan.ts";
import { buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import { akun, kaprodi, klien, kosongkan, mahasiswa } from "./bantuan.ts";
import { type Orang, pdf } from "./pintu.ts";

let admin: Orang, dsn: Orang, lain: Orang, mhs: Orang;
let kelas: string, id: Record<"dsn" | "lain", string>;
const tamu = klien();

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await akun("aisyah@uji.test", {
    nama: "Siti Aïsyah", peran: ["DOSEN"], dosen: { nip: "198001012005012001", nidn: "0000000002", nuptk: "1234567890123456", gelarBelakang: "M.Pd.", telepon: "081234567890" },
  });
  lain = await akun("lain@uji.test", { nama: "Siti Aisyah", peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  mhs = await mahasiswa();
  await buatTahunAkademik(admin.id, skemaTahunAkademik.parse({
    tahunMulai: 2026, ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" }, genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  for (const [kode, nama, semesterKe] of [["KIM101", "Kimia Dasar", 1], ["KIM201", "Kimia Organik", 2]] as const)
    await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode, nama, sks: 3, semesterKe }));
  const cari = async (o: Orang) => (await db.dosen.findUniqueOrThrow({ where: { userId: o.id } })).id;
  id = { dsn: await cari(dsn), lain: await cari(lain) };
  kelas = (await buatKelas(admin.id, skemaKelas.parse({
    mataKuliahId: (await daftarMataKuliah())[0]!.id, semesterId: (await daftarTahunAkademik())[0]!.semester[0]!.id, nama: "A", pengampu: [id.dsn],
  }))).id;
});
beforeEach(async () => {
  await db.dokumen.deleteMany();
  await db.profilPublik.deleteMany();
  for (const h of (await admin.k.get("/api/v1/admin/website")).body.halaman) if (h.terbitPada) await admin.k.post(`/api/v1/admin/website/halaman/${h.alamat}/tarik`);
});
afterAll(() => db.$disconnect());

const p = (text: string, marks?: object[]) => ({ type: "paragraph", content: [{ type: "text", text, ...(marks && { marks }) }] });
const doc = (...content: object[]) => ({ type: "doc", content });
const foto = (g: GambarRinci, alt = "Bagan struktur prodi") => ({ type: "gambar", attrs: { id: g.id, alt } });
const jpg = (w = 60, h = 40) => sharp({ create: { width: w, height: h, channels: 3, background: "#195d9d" } }).jpeg();
const unggah = (o: Orang, isi: Buffer, nama = "foto.jpg") => o.k.post("/api/v1/gambar").attach("file", isi, nama);
const gambarBaru = async (o: Orang): Promise<GambarRinci> => (await unggah(o, await jpg().toBuffer()).expect(201)).body;
const simpan = (isi: object, terbitkan = true, alamat = "struktur", o = admin) => o.k.put(`/api/v1/admin/website/halaman/${alamat}`).send({ isi, terbitkan });
const halaman = (alamat = "struktur") => tamu.get(`/api/v1/publik/halaman/${alamat}`);
const lihat = async (g: GambarRinci, o?: Orang) => (await (o?.k ?? tamu).get(`/api/v1/${o ? "" : "publik/"}gambar/${g.id}`)).status;
const kerangka = async (): Promise<WebsitePublik> => (await tamu.get("/api/v1/publik/website").expect(200)).body;

describe("isi tulisan", () => {
  it("bagian yang dikenal tersimpan, atribut lain dibuang", () => {
    const hasil = skemaTulisan.parse(doc(
      { type: "heading", attrs: { level: 2, textAlign: "center" }, content: [{ type: "text", text: "Judul" }] },
      p("Buka situs", [{ type: "link", attrs: { href: "https://contoh.test/a?b=1", target: "_blank", onclick: "x()" } }]),
      { type: "bulletList", content: [{ type: "listItem", content: [p("satu"), { type: "orderedList", attrs: { start: 1 }, content: [{ type: "listItem", content: [p("dalam")] }] }] }] },
      { type: "blockquote", content: [p("kutipan")] },
      { type: "paragraph" },
    ));
    expect(JSON.stringify(hasil)).not.toMatch(/onclick|textAlign|_blank|start/);
    expect(hasil.content).toHaveLength(5);
  });
  it("link dan bagian berbahaya ditolak dengan pesan yang bisa dipahami", async () => {
    for (const href of ["javascript:alert(1)", " javascript:alert(1)", "data:text/html,x", "//jahat.test", "/\\jahat.test", "vbscript:x", ""]) {
      const res = await simpan(doc(p("klik", [{ type: "link", attrs: { href } }]))).expect(422);
      expect(res.body.isian.isi, href).toBe("Ada link yang tidak bisa dipakai");
    }
    for (const isi of [doc({ type: "iframe", attrs: { src: "https://x.test" } }), doc({ type: "heading", attrs: { level: 1 } }), { type: "paragraph" }, "teks", null])
      expect((await simpan(isi as object).expect(422)).body.isian.isi).toMatch(/^Tulisan ini memuat bagian/);
    expect((await simpan(doc({ type: "gambar", attrs: { id: "x", alt: " " } })).expect(422)).body.isian.isi).toMatch(/keterangan singkat/);
  });
  it("daftar yang terlalu bertingkat ditolak tanpa membebani server", async () => {
    let isi: object = p("dasar");
    for (let i = 0; i < 900; i++) isi = { type: "bulletList", content: [{ type: "listItem", content: [isi] }] };
    expect((await simpan(doc(isi)).expect(422)).body.isian.isi).toMatch(/bertingkat/);
  });
});

describe("halaman", () => {
  it("draf tidak terlihat sampai diterbitkan, dan mengubahnya tidak mengganggu yang sedang tampil", async () => {
    await simpan(doc(p("Rancangan")), false).expect(200);
    await halaman().expect(404);
    expect((await kerangka()).profil).toEqual([]);
    await simpan(doc(p("Versi satu"))).expect(200);
    expect((await halaman().expect(200)).body).toEqual({ alamat: "struktur", judul: "Struktur organisasi", isi: doc(p("Versi satu")) });
    expect((await kerangka()).profil).toEqual([{ alamat: "struktur", judul: "Struktur organisasi" }]);

    const d: HalamanWebsiteRinci = (await simpan(doc(p("Versi dua")), false).expect(200)).body;
    expect([d.adaDraf, d.isi]).toEqual([true, doc(p("Versi dua"))]);
    const publik = await halaman().expect(200);
    expect(publik.text).toContain("Versi satu");
    expect(publik.text).not.toContain("Versi dua");
    const kembali: HalamanWebsiteRinci = (await admin.k.delete("/api/v1/admin/website/halaman/struktur/draf").expect(200)).body;
    expect([kembali.adaDraf, kembali.isi]).toEqual([false, doc(p("Versi satu"))]);
  });
  it("halaman yang ditarik hilang dari website tetapi isinya tersimpan", async () => {
    await simpan(doc(p("Isi lama"))).expect(200);
    const h: HalamanWebsiteRinci = (await admin.k.post("/api/v1/admin/website/halaman/struktur/tarik").expect(200)).body;
    expect([h.terbitPada, h.adaDraf, h.isi]).toEqual([null, true, doc(p("Isi lama"))]);
    await halaman().expect(404);
    await admin.k.delete("/api/v1/admin/website/halaman/struktur/draf").expect(409); // satu-satunya isi
  });
  it("halaman kosong tidak bisa terbit, dan alamat yang tidak ada ditolak", async () => {
    await simpan(doc({ type: "paragraph" })).expect(422);
    await simpan(doc(p("x")), true, "tidak-ada").expect(404);
    await simpan(doc(p("x")), true, "struktur", dsn).expect(403);
  });
});

describe("foto", () => {
  it("data lokasi dan kamera dihapus, foto miring ditegakkan, dan ukurannya dikecilkan", async () => {
    const asli = await jpg(2400, 1200).withExif({ IFD0: { Make: "KameraRahasia" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "6/1 54/1 0/1" } }).withMetadata({ orientation: 6 }).toBuffer();
    expect((await sharp(asli).metadata()).exif).toBeDefined();
    const g: GambarRinci = (await unggah(dsn, asli).expect(201)).body;
    expect([g.lebar, g.tinggi]).toEqual([900, 1800]);
    for (const [ukuran, tinggi] of [["", 1800], ["?ukuran=kecil", 800]] as const) {
      const res = await dsn.k.get(`/api/v1/gambar/${g.id}${ukuran}`).expect(200).expect("Content-Type", "image/webp");
      const m = await sharp(res.body).metadata();
      expect([m.format, m.height, m.exif, m.xmp, m.iptc]).toEqual(["webp", tinggi, undefined, undefined, undefined]);
      expect((res.body as Buffer).includes("KameraRahasia")).toBe(false);
    }
  });
  it("selain JPG dan PNG yang sah ditolak, dan tidak meninggalkan file", async () => {
    const isi = async () => (await readdir(join(process.env.STORAGE_DIR!, "gambar"), { recursive: true, withFileTypes: true }).catch(() => [])).filter((f) => f.isFile()).length;
    const sebelum = await isi();
    expect((await unggah(dsn, pdf(), "a.pdf").expect(415)).body.isian.file).toMatch(/JPG atau PNG/);
    expect((await unggah(dsn, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)])).expect(415)).body.isian.file).toMatch(/rusak/);
    await unggah(mhs, await jpg().toBuffer()).expect(403);
    await tamu.post("/api/v1/gambar").attach("file", await jpg().toBuffer(), "a.jpg").expect(401);
    expect(await isi()).toBe(sebelum);
  });
  it("foto di draf tertutup, lalu mengikuti halamannya saat terbit dan ditarik", async () => {
    const g = await gambarBaru(admin);
    const pintu = async () => [await lihat(g), await lihat(g, dsn), await lihat(g, mhs), await lihat(g, admin)];
    expect(await pintu()).toEqual([404, 404, 404, 200]);
    await simpan(doc(foto(g)), false).expect(200);
    expect(await pintu()).toEqual([404, 404, 404, 200]);
    const h: HalamanWebsiteRinci = (await simpan(doc(foto(g))).expect(200)).body;
    expect(h.isi!.content[0]).toMatchObject({ attrs: { lebar: 60, tinggi: 40, alt: "Bagan struktur prodi", keterangan: null } });
    expect(await pintu()).toEqual([200, 200, 200, 200]);
    // Draf tanpa foto itu tidak memutus foto yang masih tampil
    await simpan(doc(p("tanpa foto")), false).expect(200);
    expect(await lihat(g)).toBe(200);
    await simpan(doc(p("tanpa foto"))).expect(200);
    expect(await lihat(g)).toBe(404);
  });
  it("foto yang tidak ada tidak bisa disisipkan", async () => {
    await simpan(doc(foto({ id: "tidakada", lebar: 1, tinggi: 1 }))).expect(422);
  });
});

const PROFIL = { tampil: true, emailTampil: false, fotoId: null, bidang: "Kimia analitik", riwayat: "Mengajar sejak 2005.", sinta: "", scholar: "", orcid: "" };
const profil = (isi: object = {}, o = dsn) => o.k.put("/api/v1/saya/profil-publik").send({ ...PROFIL, ...isi });
const atur = (dosenId: string, isi: object = {}) => admin.k.put(`/api/v1/admin/website/dosen/${dosenId}`).send({ disembunyikan: false, ...isi });
const urutkan = (...dosenId: string[]) => admin.k.put("/api/v1/admin/website/urutan-dosen").send({ dosenId });
const nama = async () => (await tamu.get("/api/v1/publik/dosen").expect(200)).body.map((d: DosenPublik) => d.nama);

describe("profil dosen", () => {
  it("tidak ada yang tampil sebelum dosennya sendiri menyalakan", async () => {
    expect((await dsn.k.get("/api/v1/saya/profil-publik").expect(200)).body).toMatchObject({ tampil: false, emailTampil: false, alamat: null });
    await profil({ tampil: false }).expect(200);
    await urutkan(id.dsn, id.lain).expect(200); // kaprodi mengurutkan, tidak menyalakan
    await admin.k.put(`/api/v1/admin/website/dosen/${id.dsn}`).send({ disembunyikan: false, tampil: true }).expect(200);
    expect(await nama()).toEqual([]);
    expect((await kerangka()).menu.dosen).toBe(false);
    await tamu.get("/api/v1/publik/dosen/siti-aisyah").expect(404);
    await profil().expect(200);
    expect(await nama()).toEqual(["Siti Aïsyah, M.Pd."]);
    expect((await kerangka()).menu.dosen).toBe(true);
  });
  it("NIP, NIDN, NUPTK, dan telepon tidak pernah keluar; email hanya bila dipilih", async () => {
    await profil().expect(200);
    for (const alamat of ["dosen", "dosen/siti-aisyah", "website"])
      expect((await tamu.get(`/api/v1/publik/${alamat}`).expect(200)).text, alamat).not.toMatch(/198001012005012001|0000000002|1234567890123456|081234567890|uji\.test/);
    await profil({ emailTampil: true }).expect(200);
    const d: DosenPublik = (await tamu.get("/api/v1/publik/dosen/siti-aisyah").expect(200)).body;
    expect(d.email).toBe("aisyah@uji.test");
    expect((await tamu.get("/api/v1/publik/dosen")).text).not.toContain("uji.test");
  });
  it("nama yang sama mendapat alamat berbeda, dan urutannya diatur kaprodi", async () => {
    await profil().expect(200);
    expect((await profil({}, lain).expect(200)).body.alamat).toBe("siti-aisyah-2");
    await urutkan(id.lain, id.dsn).expect(200);
    expect(await nama()).toEqual(["Siti Aisyah", "Siti Aïsyah, M.Pd."]);
  });
  it("yang disembunyikan, dimatikan, atau akunnya nonaktif ikut menutup fotonya", async () => {
    const g = await gambarBaru(dsn);
    const pintu = async () => [(await nama()).length, (await tamu.get("/api/v1/publik/dosen/siti-aisyah")).status, await lihat(g)];
    await profil({ fotoId: g.id }).expect(200);
    expect(await pintu()).toEqual([1, 200, 200]);
    await atur(id.dsn, { disembunyikan: true }).expect(200);
    expect(await pintu()).toEqual([0, 404, 404]);
    await profil({ fotoId: g.id, bidang: "Lain" }).expect(200); // dosen tidak bisa membatalkan keputusan kaprodi
    expect(await pintu()).toEqual([0, 404, 404]);
    await atur(id.dsn).expect(200);
    await profil({ fotoId: g.id, tampil: false }).expect(200);
    expect(await pintu()).toEqual([0, 404, 404]);
    await profil({ fotoId: g.id }).expect(200);
    await db.user.update({ where: { id: dsn.id }, data: { aktif: false } });
    expect(await pintu()).toEqual([0, 404, 404]);
    await db.user.update({ where: { id: dsn.id }, data: { aktif: true } });
    expect(await pintu()).toEqual([1, 200, 200]);
  });
  it("foto orang lain tidak bisa dipakai, dan mahasiswa tidak punya profil", async () => {
    const g = await gambarBaru(lain);
    await profil({ fotoId: g.id }).expect(422);
    expect(await lihat(g)).toBe(404);
    await profil({}, mhs).expect(403);
    await mhs.k.get("/api/v1/saya/profil-publik").expect(403);
  });
  it("link akademik diperiksa, dan ORCID dirapikan", async () => {
    const salah = { sinta: "https://contoh.test/x", scholar: "javascript:alert(1)", orcid: "123" };
    expect(Object.keys((await profil(salah).expect(422)).body.isian).sort()).toEqual(["orcid", "scholar", "sinta"]);
    const res = await profil({ sinta: "https://sinta.kemdiktisaintek.go.id/authors/profile/1", scholar: "https://scholar.google.co.id/citations?user=x", orcid: "0000-0002-1825-009x" }).expect(200);
    expect(res.body.orcid).toBe("https://orcid.org/0000-0002-1825-009X");
  });
});

describe("kurikulum dan dokumen", () => {
  const buat = async (jenis: string, akses: string, { verifikasi = true, judul = `${jenis} ${akses}` } = {}): Promise<DokumenRinci> => {
    const d: DokumenRinci = (await dsn.k.post(`/api/v1/kelas/${kelas}/dokumen`).field("jenisId", `jenis-${jenis}`).field("judul", judul).field("ajukan", "ya")
      .attach("file", pdf(), "a.pdf").expect(201)).body;
    if (verifikasi) await admin.k.post(`/api/v1/admin/versi/${d.versi.id}/putusan`).send({ putusan: "VERIFIKASI" }).expect(200);
    if (akses === "PUBLIK") await admin.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul, akses }).expect(200);
    return d;
  };
  const sakelar = (tampil: boolean) => admin.k.put("/api/v1/admin/website/dokumen").send({ tampil }).expect(200);
  const kurikulum = (isi: object = {}) => admin.k.put("/api/v1/admin/website/kurikulum").send({ tampil: true, pengantar: "", disembunyikan: [], ...isi }).expect(200);
  const file = async (d: DokumenRinci) => (await tamu.get(`/api/v1/publik/dokumen/${d.id}/file`)).status;

  it("hanya dokumen publik yang terverifikasi yang keluar, dan hanya setelah dinyalakan", async () => {
    const buka = await buat("rps", "PUBLIK");
    const tutup = [await buat("rps", "INTERNAL"), await buat("materi", "PUBLIK", { verifikasi: false }), await buat("nilai", "RAHASIA")];
    const dibuang = await buat("materi", "PUBLIK", { judul: "Dibuang" });
    await admin.k.delete(`/api/v1/dokumen/${dibuang.id}`).expect(204);
    // Dipaksa lewat database: jenis yang terkunci dan salinan surat tetap tidak boleh lolos
    await db.dokumen.update({ where: { id: tutup[2]!.id }, data: { akses: "PUBLIK" } });

    const daftar: WebsiteAdmin = (await sakelar(false)).body;
    expect(daftar.dokumen.daftar.map((d) => d.id)).toEqual([buka.id]); // kaprodi bisa memeriksa sebelum menyalakan
    await tamu.get("/api/v1/publik/dokumen").expect(404);
    expect([await file(buka), (await kerangka()).menu.dokumen]).toEqual([404, false]);

    await sakelar(true);
    const publik = await tamu.get("/api/v1/publik/dokumen").expect(200);
    expect(publik.body.map((d: { id: string }) => d.id)).toEqual([buka.id]);
    expect(publik.text).not.toMatch(/Aïsyah|uji\.test|namaAsli/);
    expect(await file(buka)).toBe(200);
    for (const d of [...tutup, dibuang]) expect(await file(d), d.judul).toBe(404);
  });
  it("versi baru yang belum diperiksa tidak ikut terbuka", async () => {
    await sakelar(true);
    const d = await buat("rps", "PUBLIK");
    const lama = (await tamu.get(`/api/v1/publik/dokumen/${d.id}/file`).expect(200)).body as Buffer;
    await dsn.k.post(`/api/v1/dokumen/${d.id}/versi`).field("ajukan", "ya").attach("file", pdf("RAHASIA BARU"), "b.pdf").expect(201);
    expect(Buffer.compare((await tamu.get(`/api/v1/publik/dokumen/${d.id}/file`).expect(200)).body as Buffer, lama)).toBe(0);
  });
  it("kurikulum mengikuti data portal, tanpa yang disembunyikan", async () => {
    await admin.k.put("/api/v1/admin/website/kurikulum").send({ tampil: false, pengantar: "", disembunyikan: [] }).expect(200);
    await tamu.get("/api/v1/publik/kurikulum").expect(404);
    await sakelar(true);
    const rps = await buat("rps", "PUBLIK");
    await kurikulum({ pengantar: "Kurikulum 2026" });
    const semua: KurikulumPublik = (await tamu.get("/api/v1/publik/kurikulum").expect(200)).body;
    expect(semua).toEqual({ pengantar: "Kurikulum 2026", mataKuliah: [
      { kode: "KIM101", nama: "Kimia Dasar", sks: 3, semesterKe: 1, rpsId: rps.id }, { kode: "KIM201", nama: "Kimia Organik", sks: 3, semesterKe: 2, rpsId: null },
    ] });
    await sakelar(false);
    expect((await tamu.get("/api/v1/publik/kurikulum")).body.mataKuliah[0].rpsId).toBeNull();
    const w: WebsiteAdmin = (await kurikulum()).body;
    await kurikulum({ disembunyikan: [w.kurikulum.mataKuliah[0]!.id] });
    expect((await tamu.get("/api/v1/publik/kurikulum")).body.mataKuliah.map((m: { kode: string }) => m.kode)).toEqual(["KIM201"]);
    await kurikulum();
    expect((await tamu.get("/api/v1/publik/kurikulum")).body.mataKuliah).toHaveLength(2);
  });
});

describe("kontak", () => {
  it("menu kontak muncul setelah diisi, dan link diperiksa", async () => {
    expect((await kerangka()).kontak).toBeNull();
    const isi = { pengantar: "Kalimat pembuka", alamat: "Jl. Contoh 1", email: "", telepon: "", jamLayanan: "", peta: "", instagram: "", youtube: "" };
    const kirim = (x: object) => admin.k.put("/api/v1/admin/website/pengaturan").send({ ...isi, ...x });
    expect(Object.keys((await kirim({ email: "x", telepon: "abc", peta: "http://x.test", instagram: "https://contoh.test" }).expect(422)).body.isian).sort()).toEqual(["email", "instagram", "peta", "telepon"]);
    await kirim({ alamat: "" }).expect(200);
    expect(await kerangka()).toMatchObject({ pengantar: "Kalimat pembuka", kontak: null });
    await kirim({}).expect(200);
    expect((await kerangka()).kontak).toMatchObject({ alamat: "Jl. Contoh 1", email: null });
  });
});
