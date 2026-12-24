import { createServer } from "node:http";
import { rm } from "node:fs/promises";
import { connect } from "node:net";
import type { DokumenRinci, ElemenRinci, ElemenRingkas, IsiEkspor, PetaBukti } from "@pkim/shared";
import JSZip from "jszip";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { Prisma } from "../src/generated/prisma/client.ts";
import { jalurTetap, siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { akun, app, kaprodi, kosongkan } from "./bantuan.ts";
import { type Orang, pdf } from "./pintu.ts";

let admin: Orang, dsn: Orang, mhsId: string, dosenId: string, kelasId: string;
beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await akun("aisyah@uji.test", { nama: "Siti Aisyah", peran: ["DOSEN"], dosen: { nidn: "0000000002", gelarBelakang: "M.Pd." } });
  const m = await akun("m1@uji.test", { nama: "Mahasiswa Satu", peran: ["MAHASISWA"], mahasiswa: { nim: "UJI-001", angkatan: 2026 } });
  mhsId = (await db.mahasiswa.findUniqueOrThrow({ where: { userId: m.id } })).id;
  dosenId = (await db.dosen.findUniqueOrThrow({ where: { userId: dsn.id } })).id;
  const t = await db.tahunAkademik.create({
    data: { tahunMulai: 2026, semester: { create: { jenis: "GANJIL", tanggalMulai: new Date("2026-09-01"), tanggalSelesai: new Date("2027-01-15") } } }, include: { semester: true },
  });
  const mk = await db.mataKuliah.create({ data: { kode: "KIM101", nama: "Kimia Dasar", sks: 3, semesterKe: 1 } });
  kelasId = (await db.kelas.create({
    data: { mataKuliahId: mk.id, semesterId: t.semester[0]!.id, nama: "A", pengampu: { create: [{ dosenId }, { dosenId: (await db.dosen.findUniqueOrThrow({ where: { userId: admin.id } })).id }] } },
  })).id;
});
beforeEach(async () => {
  await db.dokumen.deleteMany();
  await db.kegiatan.deleteMany();
  await db.periodeKuesioner.deleteMany();
  await db.elemenAkreditasi.updateMany({ data: { penilaian: null, catatan: null, dinilaiDari: Prisma.DbNull } });
  await db.riwayatAktivitas.deleteMany();
});
afterAll(() => db.$disconnect());

const A = "/api/v1/admin";
async function upload(o: Orang, jalur: string, jenis: string, isi: Record<string, string> = {}, terverifikasi = true): Promise<DokumenRinci> {
  let r = o.k.post(`/api/v1${jalur}`).field("jenisId", `jenis-${jenis}`).field("judul", isi.judul ?? `Dokumen ${jenis}`).field("ajukan", "ya");
  for (const [k, v] of Object.entries(isi)) if (k !== "judul") r = r.field(k, v);
  const res = await r.attach("file", pdf(), "contoh.pdf");
  expect(res.status, res.text).toBe(201);
  if (terverifikasi) await verifikasi(res.body);
  return res.body;
}
const verifikasi = (d: DokumenRinci) => admin.k.post(`${A}/versi/${d.versi.id}/putusan`).send({ putusan: "VERIFIKASI" }).expect(200);
const rps = (isi?: Record<string, string>, sah = true) => upload(dsn, `/kelas/${kelasId}/dokumen`, "rps", isi, sah);
const prodi = (jenis: string, isi?: Record<string, string>, sah = true) => upload(admin, "/admin/dokumen-prodi", `prodi-${jenis}`, isi, sah);
const peta = async () => (await admin.k.get(`${A}/bukti`).expect(200)).body as PetaBukti;
const elemen = async (n: number): Promise<ElemenRingkas> => (await peta()).kriteria.flatMap((k) => k.elemen).find((e) => e.nomor === n)!;
const rinci = async (n: number) => (await admin.k.get(`${A}/bukti/${n}`).expect(200)).body as ElemenRinci;
const nilai = (n: number, isi: object) => admin.k.put(`${A}/bukti/${n}`).send(isi);

describe("peta bukti", () => {
  it("memuat 65 elemen dalam sembilan kriteria, semuanya kosong di awal", async () => {
    const { kriteria } = await peta();
    expect(kriteria.map((k) => k.elemen.length)).toEqual([4, 4, 9, 7, 6, 21, 7, 3, 4]);
    expect(kriteria.flatMap((k) => k.elemen).every((e) => e.status === "KOSONG")).toBe(true);
  });
  it("baru menghitung dokumen setelah diverifikasi", async () => {
    const d = await rps({}, false);
    expect(await elemen(32)).toMatchObject({ status: "KOSONG", terverifikasi: 0, belum: 1 });
    await verifikasi(d);
    expect(await elemen(32)).toMatchObject({ status: "ADA_BUKTI", terverifikasi: 1, belum: 0 });
    expect(await elemen(34)).toMatchObject({ status: "ADA_BUKTI" });
    expect(await elemen(31)).toMatchObject({ status: "KOSONG" });
  });
  it("versi baru yang belum diperiksa tidak menggugurkan versi sahnya", async () => {
    const d = await rps();
    await dsn.k.post(`/api/v1/dokumen/${d.id}/versi`).field("ajukan", "ya").attach("file", pdf(), "baru.pdf").expect(201);
    expect(await elemen(32)).toMatchObject({ status: "ADA_BUKTI", terverifikasi: 1, belum: 0 });
  });
  it("tanda cukup perlu bukti, gugur bila buktinya hilang, dan tidak hidup lagi karena dokumen lain", async () => {
    expect((await nilai(32, { penilaian: "CUKUP" }).expect(409)).body.kode).toBe("BELUM_ADA_BUKTI");
    const d = await rps();
    expect((await nilai(32, { penilaian: "CUKUP", catatan: "RPS lengkap" }).expect(200)).body).toMatchObject({ status: "CUKUP", catatan: "RPS lengkap" });
    await dsn.k.delete(`/api/v1/dokumen/${d.id}`).expect(204);
    expect(await elemen(32)).toMatchObject({ status: "KOSONG", perluDinilaiUlang: true });
    await rps();
    expect(await elemen(32)).toMatchObject({ status: "ADA_BUKTI", perluDinilaiUlang: true });
    await admin.k.post(`${A}/sampah/${d.id}/pulihkan`).expect(204);
    expect(await elemen(32)).toMatchObject({ status: "CUKUP", perluDinilaiUlang: false });
  });
  it("belum berlaku wajib beralasan dan bisa dibuka lagi", async () => {
    expect((await nilai(42, { penilaian: "BELUM_BERLAKU" }).expect(422)).body.isian).toHaveProperty("catatan");
    await nilai(42, { penilaian: "BELUM_BERLAKU", catatan: "Belum ada lulusan" }).expect(200);
    expect(await elemen(42)).toMatchObject({ status: "BELUM_BERLAKU", catatan: "Belum ada lulusan" });
    expect((await nilai(42, { penilaian: null }).expect(200)).body.status).toBe("KOSONG");
    const aksi = (await db.riwayatAktivitas.findMany({ orderBy: { id: "asc" } })).map((r) => r.aksi);
    expect(aksi).toEqual(["elemen.belum_berlaku", "elemen.dibuka_lagi"]);
  });
  it("satu dokumen bisa ditambahkan ke elemen lain dan dilepas lagi, kaitan dari jenisnya tidak", async () => {
    const d = await prodi("notulen", { semesterId: (await db.semester.findFirstOrThrow()).id });
    const tambah = (n: number) => admin.k.post(`${A}/bukti/${n}/dokumen`).send({ dokumenId: d.id });
    expect((await tambah(31).expect(201)).body.dokumen).toMatchObject([{ tambahan: true, dokumen: { id: d.id } }]);
    await tambah(31).expect(409);
    await tambah(6).expect(409);
    expect((await admin.k.get(`/api/v1/dokumen/${d.id}`)).body.elemen).toMatchObject([{ nomor: 6, tambahan: false }, { nomor: 31, tambahan: true }]);
    await admin.k.delete(`${A}/bukti/6/dokumen/${d.id}`).expect(404);
    await admin.k.delete(`${A}/bukti/31/dokumen/${d.id}`).expect(200);
    expect((await elemen(31)).status).toBe("KOSONG");
    await admin.k.post(`${A}/bukti/31/dokumen`).send({ dokumenId: "tidak-ada" }).expect(404);
    await admin.k.get(`${A}/bukti/66`).expect(422);
  });
  it("upload dari halaman elemen langsung menjadi bukti elemen itu saja", async () => {
    const d = await prodi("evaluasi", { elemen: "4" });
    expect(d.elemen).toEqual([{ nomor: 4, nama: "Evaluasi dan tindak lanjut kriteria visi keilmuan", tambahan: true }]);
    expect((await rinci(4)).dokumen).toHaveLength(1);
    expect((await elemen(8)).status).toBe("KOSONG");
    // Jenisnya sudah menjadi bukti elemen itu, jadi tidak dikaitkan dua kali
    expect((await prodi("roadmap", { elemen: "52" })).elemen).toMatchObject([{ nomor: 52, tambahan: false }]);
    // Dosen tidak bisa menitipkan elemen lewat upload biasa
    expect((await rps({ elemen: "4" })).elemen.map((e) => e.nomor)).toEqual([32, 34]);
  });
  it("kuesioner yang sudah terbit menjadi bukti elemen 16", async () => {
    const s = await db.semester.findFirstOrThrow();
    const q = await db.periodeKuesioner.create({ data: { semesterId: s.id, tutup: new Date("2027-01-10"), pertanyaan: [] } });
    expect((await elemen(16)).status).toBe("KOSONG");
    await db.periodeKuesioner.update({ where: { id: q.id }, data: { hasilPada: new Date() } });
    expect((await elemen(16)).status).toBe("ADA_BUKTI");
    expect((await rinci(16)).kuesioner).toMatchObject([{ id: q.id, semester: { tahunMulai: 2026 } }]);
    await nilai(16, { penilaian: "CUKUP" }).expect(200);
  });
  it("TS mengikuti tanggal pengajuan sampai kaprodi memilih sendiri", async () => {
    expect((await peta()).pengaturan).toEqual({ tanggalPengajuan: "2028-04-19", targetBukti: "2028-02-29", tsMulai: null, ts: 2026 });
    const atur = (isi: object) => admin.k.put(`${A}/bukti/pengaturan`).send({ tanggalPengajuan: "2028-04-19", targetBukti: "2028-02-29", tsMulai: null, ...isi });
    expect((await atur({ tanggalPengajuan: "2028-09-01" }).expect(200)).body.ts).toBe(2027);
    expect((await atur({ tsMulai: 2025 }).expect(200)).body.ts).toBe(2025);
    expect((await atur({ targetBukti: "2028-05-01" }).expect(422)).body.isian).toHaveProperty("targetBukti");
    await atur({}).expect(200);
  });
});

const biner = (res: NodeJS.ReadableStream, selesai: (e: Error | null, b: Buffer) => void) => {
  const isi: Buffer[] = [];
  res.on("data", (d: Buffer) => isi.push(d)).on("end", () => selesai(null, Buffer.concat(isi)));
};
const ambil = async (jalur: string) => {
  const res = await admin.k.get(`${A}/ekspor/${jalur}`).buffer(true).parse(biner as never).expect(200);
  return { res, zip: await JSZip.loadAsync(res.body as Buffer) };
};
/** Isi lembar Excel sebagai teks per baris, sel kosong dilewati. */
async function lembar(xlsx: JSZip, nama: string) {
  const buku = await xlsx.file("xl/workbook.xml")!.async("string");
  const nomor = new RegExp(`name="${nama}" sheetId="(\\d+)"`).exec(buku)![1];
  const isi = await xlsx.file(`xl/worksheets/sheet${nomor}.xml`)!.async("string");
  return [...isi.matchAll(/<row [^>]*>(.*?)<\/row>/gs)].map((b) => [...b[1]!.matchAll(/<(?:v|t)[^>]*>(.*?)<\/(?:v|t)>/gs)].map((x) => x[1]!));
}
const ekspor = async (ts = "") => (await admin.k.get(`${A}/ekspor${ts}`).expect(200)).body as IsiEkspor;

describe("rekap DKPS", () => {
  const kegiatan = (isi: object) =>
    db.kegiatan.create({ data: { jenis: "PENELITIAN", judul: "Penelitian uji", tahunMulai: 2026, sumberDana: "MANDIRI", status: "BERJALAN", dosen: { create: { dosenId, penandaKetua: true } }, ...isi } });

  it("menghitung penelitian dan PkM menurut sumber dana dan tahun, tanpa yang masih diusulkan", async () => {
    await kegiatan({ mahasiswa: { create: { mahasiswaId: mhsId, peran: "Analisis data" } } });
    await kegiatan({ sumberDana: "DALAM_NEGERI", tahunMulai: 2025, status: "SELESAI" });
    await kegiatan({ status: "DIUSULKAN" });
    await kegiatan({ tahunMulai: 2023 }); // di luar TS-2 sampai TS
    await kegiatan({ jenis: "PKM", judul: "=PkM uji" });
    const { zip, res } = await ambil("dkps");
    expect(res.headers["content-disposition"]).toContain("Rekap DKPS TS 2026-2027.xlsx");
    const t27 = (await lembar(zip, "Tabel 27")).slice(-5);
    expect(t27).toEqual([
      ["1a", "Perguruan tinggi", "0", "0", "0", "0"], ["1b", "Mandiri (biaya dosen)", "0", "0", "1", "1"],
      ["2", "Lembaga dalam negeri", "0", "1", "0", "1"], ["3", "Lembaga luar negeri", "0", "0", "0", "0"], ["Jumlah", "0", "1", "1", "2"],
    ]);
    expect((await lembar(zip, "Tabel 28")).slice(-2)).toEqual([
      ["1", "Siti Aisyah, M.Pd.", "Penelitian uji", "Mahasiswa Satu (UJI-001)", "Analisis data", "2026/2027"], ["Jumlah mahasiswa", "1"],
    ]);
    expect((await lembar(zip, "Tabel 32")).at(-1)).toEqual(["Jumlah", "0", "0", "1", "1"]);
    expect((await ekspor()).tabel.find((t) => t.nomor === 27)).toEqual({ nomor: 27, nama: "Produktivitas penelitian DTPS", jumlah: 2, lengkapi: null });
    expect((await db.riwayatAktivitas.findFirstOrThrow({ where: { aksi: "ekspor.dkps" } })).pelakuId).toBe(admin.id);
  });
  it("publikasi dihitung menurut media dan tahunnya, setelah diverifikasi", async () => {
    const k = await kegiatan({});
    const artikel = (isi: Record<string, string>, sah = true) => upload(dsn, `/kegiatan/${k.id}/dokumen`, "penelitian-publikasi", isi, sah);
    const d = await artikel({ judul: "Artikel satu", mediaPublikasi: "JURNAL_TERAKREDITASI", tahunTerbit: "2026" });
    expect(d.publikasi).toEqual({ media: "JURNAL_TERAKREDITASI", tahunTerbit: 2026 });
    await artikel({ judul: "Artikel draf", mediaPublikasi: "JURNAL_TERAKREDITASI", tahunTerbit: "2026" }, false);
    const tanpa = await artikel({ judul: "Buku ajar", mediaPublikasi: "", tahunTerbit: "" });
    expect((await ekspor()).publikasiTanpaMedia).toEqual([{ id: tanpa.id, judul: "Buku ajar" }]);
    const ubah = (isi: object) => dsn.k.patch(`/api/v1/dokumen/${tanpa.id}`).send({ judul: "Buku ajar", akses: "INTERNAL", ...isi });
    expect((await ubah({ mediaPublikasi: "SEMINAR_NASIONAL", tahunTerbit: null }).expect(422)).body.isian).toHaveProperty("tahunTerbit");
    await ubah({ mediaPublikasi: "SEMINAR_NASIONAL", tahunTerbit: 2025 }).expect(200);
    const baris = await lembar((await ambil("dkps")).zip, "Tabel 29");
    expect(baris.find((b) => b[0] === "2")!.slice(-4)).toEqual(["0", "0", "1", "1"]);
    expect(baris.find((b) => b[0] === "6")!.slice(-4)).toEqual(["0", "1", "0", "1"]);
    expect(baris.at(-1)).toEqual(["Jumlah", "0", "1", "1", "2"]);
    // Isian ini hanya untuk jenis publikasi
    expect((await rps({ mediaPublikasi: "SEMINAR_NASIONAL", tahunTerbit: "2026" })).publikasi).toBeNull();
  });
  it("beban mengajar dibagi rata di kelas yang diampu bersama, dan kolom yang tidak dicatat portal dibiarkan kosong", async () => {
    const { zip } = await ambil("dkps");
    expect((await lembar(zip, "Tabel 7")).at(-1)).toEqual(["2", "Siti Aisyah, M.Pd.", "V", "1.5"]);
    expect((await lembar(zip, "Tabel 6")).at(-1)).toEqual(["2", "Siti Aisyah, M.Pd.", "0000000002", "Kimia Dasar"]);
    expect((await lembar(zip, "Tabel 2")).at(-1)).toEqual(["TS (2026/2027)", "1"]);
    expect((await ambil("dkps?ts=2024")).zip).toBeTruthy();
    expect((await ekspor("?ts=2024")).ts).toBe(2024);
  });
});

describe("ZIP bukti", () => {
  it("satu folder per kriteria, sekali per dokumen, dan rahasia hanya bila diminta", async () => {
    await rps({ judul: "RPS: Kimia/Dasar" });
    await rps({ judul: "RPS Kimia Dasar" });
    await rps({ judul: "Belum diperiksa" }, false);
    await prodi("anggaran", { judul: "Anggaran 2026" });
    const { zip, res } = await ambil("bukti");
    expect(Object.keys(zip.files).sort()).toEqual(["6 Pendidikan/RPS Kimia Dasar (2).pdf", "6 Pendidikan/RPS Kimia Dasar.pdf", "Daftar bukti.xlsx"]);
    expect(Number(res.headers["content-length"])).toBe((res.body as Buffer).length);
    expect((await zip.file("6 Pendidikan/RPS Kimia Dasar.pdf")!.async("string")).startsWith("%PDF-")).toBe(true);
    const daftar = await lembar(await JSZip.loadAsync(await zip.file("Daftar bukti.xlsx")!.async("nodebuffer")), "Daftar bukti");
    expect(daftar.find((b) => b.includes("Anggaran 2026"))).toContain("Tidak disertakan karena rahasia");
    expect(daftar.flat()).not.toContain("Belum diperiksa");
    const catatan = await db.riwayatAktivitas.findFirstOrThrow({ where: { aksi: "ekspor.bukti" } });
    expect(catatan.rincian).toEqual({ nama: "semua kriteria, 2 file" });

    expect(Object.keys((await ambil("bukti?rahasia=ya")).zip.files)).toContain("5 Keuangan dan sarana prasarana/Anggaran 2026.pdf");
    expect(Object.keys((await ambil("bukti?rahasia=ya&kriteria=5")).zip.files).sort()).toEqual(["5 Keuangan dan sarana prasarana/Anggaran 2026.pdf", "Daftar bukti.xlsx"]);
    const { zip: jumlah } = await ekspor();
    expect(jumlah.semua).toMatchObject({ jumlah: 2, rahasia: 1 });
    expect(jumlah.kriteria.find((k) => k.nomor === 5)).toMatchObject({ jumlah: 0, rahasia: 1 });
  });
  it("mengambil versi terverifikasi terakhir, bukan versi yang masih diperiksa", async () => {
    const d = await rps({ judul: "RPS" });
    const lama = await db.versiDokumen.findFirstOrThrow({ where: { dokumenId: d.id } });
    await dsn.k.post(`/api/v1/dokumen/${d.id}/versi`).field("ajukan", "ya").attach("file", pdf("isi yang lebih panjang dari sebelumnya"), "baru.pdf").expect(201);
    const isi = await (await ambil("bukti")).zip.file("6 Pendidikan/RPS.pdf")!.async("nodebuffer");
    expect(isi.length).toBe(lama.ukuran);
  });
  it("tetap jadi bila ada file yang hilang dari disk, dan daftarnya menyebutkannya", async () => {
    const d = await rps({ judul: "Hilang" });
    await rps({ judul: "Ada" });
    await rm(jalurTetap((await db.versiDokumen.findFirstOrThrow({ where: { dokumenId: d.id } })).lokasi));
    const { zip } = await ambil("bukti");
    expect(Object.keys(zip.files).sort()).toEqual(["6 Pendidikan/Ada.pdf", "Daftar bukti.xlsx"]);
    expect((await lembar(await JSZip.loadAsync(await zip.file("Daftar bukti.xlsx")!.async("nodebuffer")), "Daftar bukti")).flat()).toContain("File tidak ditemukan di server");
  });
  it("menolak bila belum ada bukti, dan ZIP berikutnya tetap bisa dibuat", async () => {
    await admin.k.get(`${A}/ekspor/bukti`).expect(409);
    await rps();
    await ambil("bukti");
  });
  it("hanya satu pada satu waktu, dan terbuka lagi setelah download diputus", async () => {
    // Cukup besar supaya tidak habis tertampung di penyangga jaringan
    const besar = await rps({ judul: "Besar" });
    const { lokasi } = await db.versiDokumen.findFirstOrThrow({ where: { dokumenId: besar.id } });
    const { truncate } = await import("node:fs/promises");
    await truncate(jalurTetap(lokasi), 60 * 1024 * 1024);
    const server = createServer(app).listen(0, "127.0.0.1");
    await new Promise((ok) => server.once("listening", ok));
    try {
      const { port } = server.address() as { port: number };
      const kue = (admin.k as unknown as { jar: { getCookies: (a: object) => { toValueString: () => string }[] } }).jar
        .getCookies({ domain: "127.0.0.1", path: "/", secure: false, script: false }).map((c) => c.toValueString()).join("; ");
      const soket = connect(port, "127.0.0.1");
      soket.write(`GET ${A}/ekspor/bukti HTTP/1.1\r\nHost: localhost\r\nCookie: ${kue}\r\n\r\n`);
      await new Promise((ok) => soket.once("data", ok));
      soket.pause();
      expect((await admin.k.get(`${A}/ekspor/bukti`).expect(409)).body.kode).toBe("SEDANG_DIBUAT");
      expect((await ekspor()).zip.sedangDibuat).toBe(true);
      soket.destroy();
      await expect.poll(async () => (await ekspor()).zip.sedangDibuat, { timeout: 5000 }).toBe(false);
    } finally {
      server.close();
    }
  });
});
