import { readdir } from "node:fs/promises";
import { type AddressInfo, connect } from "node:net";
import { join } from "node:path";
import { crc32 } from "node:zlib";
import type { DokumenRinci, KelasRinci } from "@pkim/shared";
import { skemaKelas, skemaMataKuliah, skemaTahunAkademik } from "@pkim/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { buatKelas, daftarMataKuliah, simpanMataKuliah } from "../src/layanan/perkuliahan.ts";
import { buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import { akun, app, dosen, kaprodi, klien, kosongkan, mahasiswa, SANDI } from "./bantuan.ts";
import { type Orang, pdf, pintu } from "./pintu.ts";

let admin: Orang, dsn: Orang, lain: Orang, mhs: Orang;
let kelasA: string, kelasB: string, kelasLain: string, idDosen: Record<"dsn" | "lain", string>;
const AKAR = process.env.STORAGE_DIR!;

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  lain = await akun("lain@uji.test", { peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  mhs = await mahasiswa();
  await buatTahunAkademik(admin.id, skemaTahunAkademik.parse({
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" },
    genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  const [tahun] = await daftarTahunAkademik();
  await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode: "kim101", nama: "Kimia Dasar", sks: 3, semesterKe: 1 }));
  const [mk] = await daftarMataKuliah();
  const cari = async (id: string) => (await db.dosen.findUniqueOrThrow({ where: { userId: id } })).id;
  idDosen = { dsn: await cari(dsn.id), lain: await cari(lain.id) };
  const kelas = async (nama: string, pengampu: string) =>
    (await buatKelas(admin.id, skemaKelas.parse({
      mataKuliahId: mk!.id, semesterId: tahun!.semester[0]!.id, nama, pengampu: [pengampu],
    }))).id;
  kelasA = await kelas("A", idDosen.dsn);
  kelasB = await kelas("B", idDosen.dsn);
  kelasLain = await kelas("C", idDosen.lain);
});
beforeEach(async () => {
  await db.dokumen.deleteMany();
});
afterAll(() => db.$disconnect());

interface Kirim { jenis?: string; judul?: string; file?: Buffer; nama?: string; kelas?: string; ajukan?: boolean; tetap?: boolean }
const kirim = (o: Orang, i: Kirim = {}) => {
  const r = o.k.post(`/api/v1/kelas/${i.kelas ?? kelasA}/dokumen`)
    .field("jenisId", `jenis-${i.jenis ?? "rps"}`).field("judul", i.judul ?? "Dokumen uji");
  if (i.ajukan) r.field("ajukan", "ya");
  if (i.tetap) r.field("tetapUpload", "ya");
  return r.attach("file", i.file ?? pdf(), i.nama ?? "contoh.pdf");
};
const buat = async (o: Orang, i: Kirim = {}): Promise<DokumenRinci> => {
  const res = await kirim(o, i);
  expect(res.status, res.text).toBe(201);
  return res.body;
};
const putuskan = (d: DokumenRinci, isi: object = { putusan: "VERIFIKASI" }, o = admin) =>
  o.k.post(`/api/v1/admin/versi/${d.versi.id}/putusan`).send(isi);
const terverifikasi = async (i: Kirim = {}, o = dsn): Promise<DokumenRinci> =>
  (await putuskan(await buat(o, { ...i, ajukan: true })).expect(200)).body;
const versiBaru = (o: Orang, id: string, ajukan = false, file = pdf()) =>
  o.k.post(`/api/v1/dokumen/${id}/versi`).field("ajukan", ajukan ? "ya" : "tidak").attach("file", file, "versi.pdf");
const isiFolder = async (nama: string) =>
  (await readdir(join(AKAR, nama), { recursive: true, withFileTypes: true }).catch(() => [])).filter((f) => f.isFile()).length;

describe("siapa melihat apa", () => {
  it("draf dan yang menunggu diperiksa hanya terlihat pengelolanya", async () => {
    for (const ajukan of [false, true]) {
      const d = await buat(dsn, { ajukan, judul: `Rancangan ${ajukan}` });
      expect([await pintu(dsn, d), await pintu(admin, d)]).toEqual([true, true]);
      expect([await pintu(lain, d), await pintu(mhs, d)]).toEqual([false, false]);
    }
  });
  it.each([
    ["rps", true, true],
    ["kontrak", true, false],
    ["refleksi", true, false],
    ["nilai", false, false],
    ["soal", false, false],
    ["presensi", false, false],
  ])("%s terverifikasi: dosen lain %s, mahasiswa %s", async (jenis, bolehDosen, bolehMhs) => {
    const d = await terverifikasi({ jenis, judul: `Bukti ${jenis}` });
    expect([await pintu(lain, d), await pintu(mhs, d)]).toEqual([bolehDosen, bolehMhs]);
    await klien().get(`/api/v1/versi/${d.versi.id}/file`).expect(401);
    await klien().get(`/api/v1/dokumen/${d.id}`).expect(401);
  });
  it("RPS yang dibuat rahasia tertutup bagi dosen lain dan mahasiswa", async () => {
    const d = await terverifikasi();
    await dsn.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: "RAHASIA" }).expect(200);
    expect([await pintu(lain, d), await pintu(mhs, d), await pintu(dsn, d)]).toEqual([false, false, true]);
  });
  it("versi baru yang belum diperiksa tidak bocor, versi sah tetap terbuka", async () => {
    const d = await terverifikasi({ judul: "RPS lama" });
    const baru: DokumenRinci = (await versiBaru(dsn, d.id, true).expect(201)).body;
    expect(baru).toMatchObject({ versi: { nomor: 2, status: "DIAJUKAN" }, versiSah: 1 });
    for (const o of [lain, mhs]) {
      const { body } = await o.k.get(`/api/v1/dokumen/${d.id}`).expect(200);
      expect(body.versiSemua.map((v: { nomor: number }) => v.nomor)).toEqual([1]);
      expect(body.bolehKelola).toBe(false);
      await o.k.get(`/api/v1/versi/${d.versi.id}/file`).expect(200);
      await o.k.get(`/api/v1/versi/${baru.versi.id}/file`).expect(404);
      const cari = await o.k.get("/api/v1/dokumen").query({ status: "DIAJUKAN" });
      expect(cari.body.jumlah).toBe(0);
    }
  });
  it("yang bukan pengelola tidak bisa mengubah apa pun", async () => {
    const d = await terverifikasi();
    const coba = (o: { k: Orang["k"] }) => [
      o.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: "Diganti", akses: "PUBLIK" }),
      o.k.delete(`/api/v1/dokumen/${d.id}`),
      o.k.post(`/api/v1/dokumen/${d.id}/ajukan`),
      o.k.post(`/api/v1/dokumen/${d.id}/kelas`).send({ kelasId: kelasLain }),
      o.k.delete(`/api/v1/dokumen/${d.id}/kelas/${kelasA}`),
      o.k.post(`/api/v1/dokumen/${d.id}/versi`).attach("file", pdf(), "a.pdf"),
      o.k.post(`/api/v1/kelas/${kelasA}/dokumen`).field("jenisId", "jenis-rps").field("judul", "Titipan").attach("file", pdf(), "a.pdf"),
      o.k.get(`/api/v1/kelas/${kelasA}`),
    ];
    for (const r of coba(lain)) expect((await r).status).toBe(404);
    for (const r of coba(mhs)) expect((await r).status).toBe(403);
    for (const r of coba({ k: klien() })) expect((await r).status).toBe(401);
    expect((await dsn.k.get(`/api/v1/dokumen/${d.id}`)).body).toMatchObject({ judul: d.judul, versi: { nomor: 1 } });
  });
  it("dosen hanya melihat kelas yang diampu, dan kehilangan akses begitu dicabut", async () => {
    const daftar = async (o: Orang) => (await o.k.get("/api/v1/kelas").expect(200)).body.map((k: { id: string }) => k.id).sort();
    expect(await daftar(lain)).toEqual([kelasLain]);
    expect(await daftar(admin)).toEqual([kelasA, kelasB, kelasLain].sort());
    const ubah = (pengampu: string[]) => admin.k.put(`/api/v1/admin/kelas/${kelasA}`).send({ nama: "A", pengampu }).expect(204);
    const d = await buat(dsn, { jenis: "nilai" });
    await ubah([idDosen.dsn, idDosen.lain]);
    expect(await pintu(lain, d)).toBe(true); // pengampu bersama
    await ubah([idDosen.dsn]);
    expect(await pintu(lain, d)).toBe(false);
  });
});

describe("versi dan verifikasi", () => {
  it("alur lengkap: draf, ajukan, kembalikan, perbaiki, verifikasi", async () => {
    const d = await buat(dsn, { judul: "RPS Kimia Dasar" });
    expect(d).toMatchObject({ akses: "INTERNAL", versi: { nomor: 1, status: "DRAF" }, kriteria: [{ nomor: 6 }] });
    await putuskan(d).expect(409); // belum diajukan
    await dsn.k.post(`/api/v1/dokumen/${d.id}/ajukan`).expect(200);
    expect((await admin.k.get("/api/v1/admin/perlu-diperiksa")).body.map((x: DokumenRinci) => x.id)).toEqual([d.id]);
    const tanpaCatatan = await putuskan(d, { putusan: "KEMBALIKAN" });
    expect([tanpaCatatan.status, tanpaCatatan.body.isian]).toEqual([422, { catatan: "Tulis apa yang perlu diperbaiki" }]);
    await putuskan(d, { putusan: "KEMBALIKAN", catatan: "Lengkapi CPMK." }).expect(200);
    const kembali = (await dsn.k.get(`/api/v1/dokumen/${d.id}`)).body;
    expect(kembali.versi).toMatchObject({ status: "DIKEMBALIKAN", catatan: "Lengkapi CPMK." });
    await dsn.k.post(`/api/v1/dokumen/${d.id}/ajukan`).expect(409); // harus versi baru
    const v2 = (await versiBaru(dsn, d.id, true).expect(201)).body;
    const akhir = (await putuskan(v2).expect(200)).body;
    expect(akhir).toMatchObject({ versiSah: 2, versi: { nomor: 2, status: "TERVERIFIKASI" } });
    expect(akhir.versiSemua).toHaveLength(2);
    const aksi = (await db.riwayatAktivitas.findMany({ where: { objekId: d.id }, orderBy: { id: "asc" } })).map((r) => r.aksi);
    expect(aksi).toEqual([
      "dokumen.diupload", "dokumen.diajukan", "dokumen.dikembalikan", "dokumen.versi_baru", "dokumen.diajukan", "dokumen.diverifikasi",
    ]);
  });
  it("versi lama tidak ditimpa dan tidak bisa diverifikasi lagi", async () => {
    const isi = pdf("Isi versi pertama");
    const d = await buat(dsn, { ajukan: true, file: isi });
    await versiBaru(dsn, d.id, true).expect(201);
    const basi = await putuskan(d);
    expect([basi.status, basi.body.kode]).toEqual([409, "SUDAH_BERUBAH"]);
    expect(await db.versiDokumen.findUnique({ where: { id: d.versi.id } })).toMatchObject({ status: "DRAF", penandaTerbaru: null });
    const lama = await dsn.k.get(`/api/v1/versi/${d.versi.id}/file`).buffer().parse((r, cb) => {
      const p: Buffer[] = [];
      r.on("data", (b: Buffer) => p.push(b)).on("end", () => cb(null, Buffer.concat(p)));
    });
    expect(isi.equals(lama.body)).toBe(true);
  });
  it("lima upload versi bersamaan tetap berurutan", async () => {
    const d = await buat(dsn);
    const hasil = await Promise.all(Array.from({ length: 5 }, () => versiBaru(dsn, d.id)));
    expect(hasil.map((h) => h.status)).toEqual(Array(5).fill(201));
    const versi = await db.versiDokumen.findMany({ where: { dokumenId: d.id }, orderBy: { nomor: "asc" } });
    expect(versi.map((v) => v.nomor)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(versi.filter((v) => v.penandaTerbaru).map((v) => v.nomor)).toEqual([6]);
  });
  it("dua putusan bersamaan hanya satu yang berlaku", async () => {
    const d = await buat(dsn, { ajukan: true });
    const hasil = await Promise.all([putuskan(d), putuskan(d)]);
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 409]);
  });
  it("kaprodi boleh memverifikasi dokumennya sendiri dan itu tercatat", async () => {
    const d = await buat(admin, { ajukan: true });
    await putuskan(d).expect(200);
    const r = await db.riwayatAktivitas.findFirst({ where: { objekId: d.id, aksi: "dokumen.diverifikasi" } });
    expect(r?.pelakuId).toBe(admin.id);
    expect(d.pemilik).toBe((await admin.k.get(`/api/v1/dokumen/${d.id}`)).body.versiSemua[0].pemeriksa);
  });
});

/** ZIP tanpa kompresi, cukup untuk meniru struktur file Office. */
function zip(...nama: string[]) {
  const isi = Buffer.from("<x/>");
  const lokal: Buffer[] = [], pusat: Buffer[] = [];
  let letak = 0;
  for (const n of nama) {
    const umum = Buffer.alloc(26);
    umum.writeUInt16LE(20, 0);
    umum.writeUInt32LE(crc32(isi), 10);
    umum.writeUInt32LE(isi.length, 14);
    umum.writeUInt32LE(isi.length, 18);
    umum.writeUInt16LE(n.length, 22);
    const l = Buffer.concat([Buffer.from("PK\x03\x04"), umum, Buffer.from(n), isi]);
    const ekor = Buffer.alloc(14);
    ekor.writeUInt32LE(letak, 10);
    pusat.push(Buffer.concat([Buffer.from("PK\x01\x02\x14\x00"), umum, ekor, Buffer.from(n)]));
    lokal.push(l);
    letak += l.length;
  }
  const p = Buffer.concat(pusat);
  const akhir = Buffer.alloc(22);
  akhir.write("PK\x05\x06");
  akhir.writeUInt16LE(nama.length, 8);
  akhir.writeUInt16LE(nama.length, 10);
  akhir.writeUInt32LE(p.length, 12);
  akhir.writeUInt32LE(letak, 16);
  return Buffer.concat([...lokal, p, akhir]);
}

describe("file", () => {
  const TIPE = "[Content_Types].xml";
  it.each<[string, Buffer]>([
    ["surat.docx", zip(TIPE, "word/document.xml")],
    ["nilai.xlsx", zip(TIPE, "xl/workbook.xml")],
    ["materi.PPTX", zip(TIPE, "ppt/presentation.xml")],
    ["foto.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])],
    ["foto.jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
  ])("menerima %s", async (nama, file) => {
    expect((await buat(dsn, { nama, file })).versi.namaAsli.toLowerCase()).toBe(nama.toLowerCase());
  });
  it.each<[string, string, Buffer, number]>([
    ["program yang diganti nama", "laporan.pdf", Buffer.from("MZ\x90\x00program"), 415],
    ["halaman web berakhiran gambar", "foto.png", Buffer.from("<html><script>alert(1)</script>"), 415],
    ["akhiran yang tidak didukung", "laporan.html", pdf(), 415],
    ["file tanpa akhiran", "laporan", pdf(), 415],
    ["ZIP biasa berakhiran docx", "arsip.docx", zip("isi.txt"), 415],
    ["Excel berakhiran docx", "nilai.docx", zip(TIPE, "xl/workbook.xml"), 415],
    ["dokumen bermakro", "surat.docx", zip(TIPE, "word/document.xml", "word/vbaProject.bin"), 415],
    ["ZIP rusak", "surat.docx", zip(TIPE, "word/document.xml").subarray(0, 60), 415],
    ["file kosong", "kosong.pdf", Buffer.alloc(0), 422],
    ["file di atas 25 MB", "besar.pdf", Buffer.concat([pdf(), Buffer.alloc(25 * 1024 * 1024)]), 413],
  ])("menolak %s tanpa menyisakan apa pun", async (_ket, nama, file, status) => {
    const [tetap, jumlah] = [await isiFolder("dokumen"), await db.dokumen.count()];
    const res = await kirim(dsn, { nama, file });
    expect(res.status, res.text).toBe(status);
    expect(res.body.isian.file).toBeTruthy();
    expect([await isiFolder("dokumen"), await db.dokumen.count(), await isiFolder(".sementara")]).toEqual([tetap, jumlah, 0]);
  });
  it("isian yang salah atau tanpa file ditolak dan filenya dibuang", async () => {
    const tetap = await isiFolder("dokumen");
    expect((await kirim(dsn, { judul: "x" })).body.isian).toEqual({ judul: "Judul minimal 3 huruf" });
    await kirim(dsn, { jenis: "tidak-ada" }).expect(404);
    const kosong = await dsn.k.post(`/api/v1/kelas/${kelasA}/dokumen`).field("judul", "Tanpa file");
    expect([kosong.status, kosong.body.kode]).toEqual([422, "TANPA_FILE"]);
    await dsn.k.post(`/api/v1/kelas/${kelasA}/dokumen`).send({ judul: "JSON" }).expect(422);
    expect([await isiFolder("dokumen"), await isiFolder(".sementara")]).toEqual([tetap, 0]);
  });
  it("upload yang terputus di tengah jalan dibersihkan", async () => {
    const server = app.listen(0, "127.0.0.1");
    await new Promise((ok) => server.once("listening", ok));
    const cookie = await cookieBaru();
    const soket = connect((server.address() as AddressInfo).port, "127.0.0.1");
    soket.write([
      `POST /api/v1/kelas/${kelasA}/dokumen HTTP/1.1`, "Host: x", `Cookie: ${cookie}`, "Content-Length: 900000",
      "Content-Type: multipart/form-data; boundary=batas", "", "--batas",
      'Content-Disposition: form-data; name="file"; filename="putus.pdf"', "Content-Type: application/pdf", "", "%PDF-1.4 " + "x".repeat(200_000),
    ].join("\r\n"));
    await expect.poll(() => isiFolder(".sementara"), { timeout: 5000 }).toBe(1);
    soket.destroy();
    await expect.poll(() => isiFolder(".sementara"), { timeout: 5000 }).toBe(0);
    expect(await db.dokumen.count()).toBe(0);
    await new Promise((ok) => server.close(ok));
  });
  const cookieBaru = async () => {
    const res = await klien().post("/api/v1/auth/sign-in/email").send({ email: dsn.email, password: SANDI }).expect(200);
    return ([res.headers["set-cookie"]].flat() as string[]).map((c) => c.split(";")[0]).join("; ");
  };
  it("nama dari pengguna tidak menentukan lokasi dan tidak merusak header", async () => {
    const d = await buat(dsn, { nama: '..\\..\\etc\\RPS "Kimia" \u202Efdp.é.pdf' });
    expect(d.versi.namaAsli).toBe('RPS "Kimia" fdp.é.pdf');
    const { lokasi } = await db.versiDokumen.findUniqueOrThrow({ where: { id: d.versi.id } });
    expect(lokasi).toMatch(/^dokumen\/[0-9a-f]{2}\/[0-9a-f-]{36}$/);
    const res = await dsn.k.get(`/api/v1/versi/${d.versi.id}/file`).expect(200);
    expect(res.headers["content-disposition"]).toBe(
      `attachment; filename="RPS 'Kimia' fdp.e.pdf"; filename*=UTF-8''RPS%20%22Kimia%22%20fdp.%C3%A9.pdf`,
    );
    expect(res.headers).toMatchObject({ "x-content-type-options": "nosniff", "cache-control": "no-store", "content-type": "application/pdf" });
    expect(JSON.stringify(d)).not.toContain(lokasi);
  });
  it("hanya PDF dan gambar yang bisa tampil di browser", async () => {
    const buka = async (d: DokumenRinci) =>
      (await dsn.k.get(`/api/v1/versi/${d.versi.id}/file?tampil=1`).expect(200)).headers["content-disposition"]!.split(";")[0];
    expect(await buka(await buat(dsn))).toBe("inline");
    expect(await buka(await buat(dsn, { nama: "a.docx", file: zip(TIPE, "word/document.xml", "word/lain.xml") }))).toBe("attachment");
  });
  it("membuka dokumen rahasia tercatat, dokumen biasa tidak", async () => {
    const [rahasia, biasa] = [await buat(dsn, { jenis: "nilai" }), await buat(dsn)];
    for (const d of [rahasia, biasa]) await admin.k.get(`/api/v1/versi/${d.versi.id}/file`).expect(200);
    const catatan = await db.riwayatAktivitas.findMany({ where: { aksi: "dokumen.dibuka", objekId: { in: [rahasia.id, biasa.id] } } });
    expect(catatan.map((c) => [c.objekId, c.pelakuId])).toEqual([[rahasia.id, admin.id]]);
  });
});

describe("file yang sama", () => {
  it("diperingatkan, bisa dipakai di kelas lain, atau tetap di-upload", async () => {
    const file = pdf();
    const d = await buat(dsn, { file, judul: "RPS bersama" });
    const res = await kirim(dsn, { file, kelas: kelasB });
    expect([res.status, res.body.kode]).toEqual([409, "FILE_SUDAH_ADA"]);
    expect(res.body.dokumenSama).toEqual({ id: d.id, judul: "RPS bersama", bisaDipakai: true });
    expect((await kirim(dsn, { file, kelas: kelasA })).body.dokumenSama.bisaDipakai).toBe(false); // sudah di kelas itu
    expect((await kirim(dsn, { file, kelas: kelasB, jenis: "kontrak" })).body.dokumenSama.bisaDipakai).toBe(false);
    const dipakai = await dsn.k.post(`/api/v1/dokumen/${d.id}/kelas`).send({ kelasId: kelasB }).expect(200);
    expect(dipakai.body.kelas).toHaveLength(2);
    expect(await db.versiDokumen.count()).toBe(1);
    await buat(dsn, { file, tetap: true });
    await dsn.k.delete(`/api/v1/dokumen/${d.id}/kelas/${kelasB}`).expect(204);
    expect((await dsn.k.delete(`/api/v1/dokumen/${d.id}/kelas/${kelasA}`)).body.kode).toBe("KAITAN_TERAKHIR");
  });
  it("tidak membocorkan dokumen rahasia milik dosen lain", async () => {
    const file = pdf();
    await buat(dsn, { file, jenis: "nilai", judul: "Nilai rahasia" });
    const res = await kirim(lain, { file, kelas: kelasLain });
    expect(res.status).toBe(201);
    expect(res.text).not.toContain("Nilai rahasia");
  });
});

describe("tingkat akses", () => {
  it("nilai tidak bisa dibuka, dan hanya admin yang boleh membuat publik", async () => {
    const ubah = (o: Orang, d: DokumenRinci, isi: object) => o.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, ...isi });
    const nilai = await buat(dsn, { jenis: "nilai" });
    expect(nilai).toMatchObject({ akses: "RAHASIA", aksesDikunci: true });
    for (const o of [dsn, admin]) await ubah(o, nilai, { akses: "INTERNAL" }).expect(409);
    const rps = await buat(dsn);
    await ubah(dsn, rps, { akses: "PUBLIK" }).expect(403);
    expect((await ubah(dsn, rps, { akses: "INTERNAL", kriteria: [1] })).body.kriteria).toMatchObject([{ nomor: 6 }]); // diabaikan
    expect((await ubah(admin, rps, { akses: "PUBLIK", kriteria: [9, 6, 6] })).body).toMatchObject({
      akses: "PUBLIK", kriteria: [{ nomor: 6 }, { nomor: 9 }],
    });
    await ubah(dsn, rps, { akses: "PUBLIK" }).expect(200); // dosen tetap bisa mengganti judul dokumen yang sudah publik
  });
  it("mengunci sebuah jenis ikut mengunci dokumennya dan tidak bisa dibatalkan", async () => {
    const isi = {
      modul: "KELAS", nama: "Berita acara", daftarPeriksa: false, perSemester: false, aksesBawaan: "PUBLIK", selaluRahasia: false, terlihatMahasiswa: true, aktif: true, kriteria: [6],
    };
    const semua = (await admin.k.post("/api/v1/admin/jenis-dokumen").send(isi).expect(201)).body as { id: string; nama: string }[];
    const { id } = semua.find((j) => j.nama === "Berita acara")!;
    const d: DokumenRinci = (await dsn.k.post(`/api/v1/kelas/${kelasA}/dokumen`)
      .field("jenisId", id).field("judul", "Berita acara ujian").field("ajukan", "ya").attach("file", pdf(), "a.pdf").expect(201)).body;
    await putuskan(d).expect(200);
    expect([await pintu(lain, d), await pintu(mhs, d)]).toEqual([true, true]);
    await admin.k.put(`/api/v1/admin/jenis-dokumen/${id}`).send({ ...isi, selaluRahasia: true }).expect(200);
    expect([await pintu(lain, d), await pintu(mhs, d)]).toEqual([false, false]);
    await admin.k.put(`/api/v1/admin/jenis-dokumen/${id}`).send(isi).expect(409);
    await admin.k.post("/api/v1/admin/jenis-dokumen").send({ ...isi, nama: "berita ACARA" }).expect(409);
  });
});

describe("tempat sampah", () => {
  it("dokumen yang dibuang hilang dari semua pintu, bisa dipulihkan, lalu dihapus permanen", async () => {
    const d = await terverifikasi({ judul: "Akan dibuang" });
    await versiBaru(dsn, d.id).expect(201);
    const awal = await isiFolder("dokumen");
    await admin.k.delete(`/api/v1/admin/sampah/${d.id}`).expect(404); // belum di tempat sampah
    await dsn.k.delete(`/api/v1/dokumen/${d.id}`).expect(204);
    for (const o of [admin, dsn, lain, mhs]) expect(await pintu(o, d)).toBe(false);
    const sampah = (await admin.k.get("/api/v1/admin/sampah")).body;
    expect(sampah).toMatchObject([{ id: d.id, judul: "Akan dibuang", jumlahVersi: 2, dihapusOleh: "Akun Uji" }]);
    await admin.k.delete(`/api/v1/admin/kelas/${kelasA}`).expect(409); // masih punya dokumen di sampah
    await admin.k.post(`/api/v1/admin/sampah/${d.id}/pulihkan`).expect(204);
    expect(await pintu(lain, d)).toBe(true);
    await dsn.k.delete(`/api/v1/dokumen/${d.id}`).expect(204);
    await admin.k.delete(`/api/v1/admin/sampah/${d.id}`).expect(204);
    expect(await isiFolder("dokumen")).toBe(awal - 2);
    expect(await db.versiDokumen.count()).toBe(0);
    const terakhir = await db.riwayatAktivitas.findFirst({ orderBy: { id: "desc" } });
    expect(terakhir).toMatchObject({ aksi: "dokumen.dihapus_permanen", rincian: { nama: "Akan dibuang" } });
  });
});

describe("perkuliahan dan pencarian", () => {
  it("daftar periksa menghitung yang masuk dan yang terverifikasi", async () => {
    await buat(dsn, { jenis: "rps" }); // draf belum dihitung
    await buat(dsn, { jenis: "kontrak", ajukan: true });
    await terverifikasi({ jenis: "nilai" });
    const { kelas, daftar } = (await dsn.k.get(`/api/v1/kelas/${kelasA}`).expect(200)).body as KelasRinci;
    expect(kelas).toMatchObject({ wajib: 6, masuk: 2, terverifikasi: 1, belum: ["RPS", "Presensi", "Soal", "Refleksi"] });
    expect(daftar.slice(0, 6).map((d) => [d.jenis.nama, d.dokumen.length])).toEqual([
      ["RPS", 1], ["Kontrak kuliah", 1], ["Presensi", 0], ["Soal", 0], ["Nilai", 1], ["Refleksi", 0],
    ]);
  });
  it("mencari menurut kata, jenis, semester, status, dan milik sendiri", async () => {
    await terverifikasi({ judul: "Rancangan larutan" });
    await buat(admin, { judul: "Rancangan stoikiometri", jenis: "materi", kelas: kelasB });
    const cari = async (o: Orang, q: object) => (await o.k.get("/api/v1/dokumen").query(q).expect(200)).body.dokumen.map((d: DokumenRinci) => d.judul);
    expect(await cari(admin, { cari: "larutan RANCANGAN" })).toEqual(["Rancangan larutan"]);
    expect(await cari(admin, { cari: "kim101" })).toHaveLength(2);
    expect(await cari(admin, { cari: "%" })).toHaveLength(0);
    expect(await cari(admin, { jenisId: "jenis-materi" })).toEqual(["Rancangan stoikiometri"]);
    expect(await cari(admin, { milikSaya: "ya" })).toEqual(["Rancangan stoikiometri"]);
    expect(await cari(admin, { status: "DRAF" })).toEqual(["Rancangan stoikiometri"]);
    expect(await cari(admin, { status: "TERVERIFIKASI" })).toEqual(["Rancangan larutan"]);
    expect(await cari(admin, { semesterId: "tidak-ada" })).toEqual([]);
    await admin.k.get("/api/v1/dokumen").query({ status: "APA" }).expect(422);
  });
  it("mata kuliah dan kelas menolak data kembar dan penghapusan yang masih dipakai", async () => {
    const [mk] = (await admin.k.get("/api/v1/admin/mata-kuliah")).body;
    const kembar = await admin.k.post("/api/v1/admin/mata-kuliah").send({ kode: "KIM101", nama: "Lain", sks: 2, semesterKe: 2 });
    expect([kembar.status, kembar.body.isian]).toEqual([409, { kode: "Kode mata kuliah ini sudah dipakai" }]);
    await admin.k.delete(`/api/v1/admin/mata-kuliah/${mk.id}`).expect(409);
    const { semesterId } = await db.kelas.findUniqueOrThrow({ where: { id: kelasA } });
    const kelas = (isi: object) => admin.k.post("/api/v1/admin/kelas").send({ mataKuliahId: mk.id, semesterId, nama: "A", pengampu: [idDosen.dsn], ...isi });
    expect((await kelas({})).body.isian).toEqual({ nama: "Kelas dengan nama ini sudah ada di semester yang sama" });
    expect((await kelas({ nama: "Z", pengampu: [] })).body.isian).toEqual({ pengampu: "Pilih minimal satu dosen" });
    await kelas({ nama: "Z", pengampu: ["tidak-ada"] }).expect(422);
    const { body } = await kelas({ nama: "Z" }).expect(201);
    await admin.k.delete(`/api/v1/admin/kelas/${body.id}`).expect(204);
  });
});
