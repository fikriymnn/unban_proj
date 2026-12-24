import type { BukuNomor, DokumenPerJenis, DokumenRinci, HalamanSuratMasuk, JenisSuratRinci, KegiatanRinci, SuratMasukRinci, SuratRinci } from "@pkim/shared";
import { hariIni, skemaTahunAkademik } from "@pkim/shared";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import JSZip from "jszip";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TEMPLATE_CONTOH } from "../prisma/contoh-docx.ts";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { aktifkanSemester, buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import { akun, dosen, kaprodi, kosongkan, mahasiswa } from "./bantuan.ts";
import { type Orang, pdf, pintu } from "./pintu.ts";

konfigurasi.SOFFICE_BIN = ""; // cukup hasil Word
const TAHUN = Number(hariIni().slice(0, 4));
let admin: Orang, dsn: Orang, rekan: Orang, luar: Orang, mhs: Orang;
let id: Record<"dsn" | "rekan" | "luar", string>;
let tugas: JenisSuratRinci;

const buku = async (q: object = {}): Promise<BukuNomor> => (await admin.k.get("/api/v1/admin/buku-nomor").query(q).expect(200)).body;
const catatNomor = (isi: object) => admin.k.post("/api/v1/admin/buku-nomor").send({ kode: "UND", perihal: "Undangan rapat", tujuan: "", ...isi });
const berikutnya = (isi: object = {}) => catatNomor({ cara: "BERIKUTNYA", ...isi });
const salin = (isi: object = {}) => catatNomor({ cara: "SUDAH_ADA", nomor: "001/UND/PKIM/LAMA", urut: 1, tanggal: hariIni(), ...isi });
const sambung = (terakhir: number) => admin.k.put("/api/v1/admin/nomor-surat/terakhir").send({ jenisId: null, terakhir });
const semuaFile = async () => (await readdir(process.env.STORAGE_DIR!, { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && !join(f.parentPath, f.name).includes("template")).length;

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  rekan = await akun("rekan@uji.test", { nama: "Rekan Uji", peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  luar = await akun("luar@uji.test", { nama: "Dosen Luar", peran: ["DOSEN"], dosen: { nidn: "0000000004" } });
  mhs = await mahasiswa();
  const cari = async (o: Orang) => (await db.dosen.findUniqueOrThrow({ where: { userId: o.id } })).id;
  id = { dsn: await cari(dsn), rekan: await cari(rekan), luar: await cari(luar) };
  await buatTahunAkademik(admin.id, skemaTahunAkademik.parse({
    tahunMulai: TAHUN,
    ganjil: { tanggalMulai: `${TAHUN}-01-01`, tanggalSelesai: `${TAHUN}-12-31` }, genap: { tanggalMulai: `${TAHUN + 1}-02-01`, tanggalSelesai: `${TAHUN + 1}-06-30` },
  }));
  await aktifkanSemester(admin.id, (await daftarTahunAkademik())[0]!.semester[0]!.id);
  const j = await admin.k.post("/api/v1/admin/jenis-surat")
    .send({ nama: "Surat tugas", kode: "ST", jalur: "PRODI", untukMahasiswa: false, untukDosen: true, aktif: true }).expect(201);
  tugas = (await admin.k.post(`/api/v1/admin/jenis-surat/${j.body.id}/template`).attach("file", await TEMPLATE_CONTOH.tugas(), "t.docx").expect(200)).body;
  // "tempat" dipinjam sebagai pilihan kegiatan
  const isian = tugas.isian.map((i) => ({ ...i, petunjuk: "", ...(i.kode === "tempat" && { tipe: "KEGIATAN", wajib: false }) }));
  await admin.k.put(`/api/v1/admin/jenis-surat/${tugas.id}/isian`).send({ isian }).expect(200);
});
beforeEach(async () => {
  await db.fileSuratMasuk.deleteMany();
  await db.suratMasuk.deleteMany();
  await db.dokumen.deleteMany();
  await db.kegiatan.deleteMany();
  await db.nomorSurat.deleteMany();
  await db.urutanNomor.deleteMany();
  await db.fileSurat.deleteMany();
  await db.surat.deleteMany();
  await admin.k.put("/api/v1/admin/nomor-surat")
    .send({ format: "{urut}/{jenis}/{prodi}/{bulan}/{tahun}", kodeProdi: "PKIM", ulang: "TAHUN", perJenis: false, digit: 3 }).expect(200);
  await admin.k.put(`/api/v1/admin/jenis-surat/${tugas.id}/arsip`).send({ arsip: ["jenis-pkm-sk", "jenis-dosen-tugas"] }).expect(200);
});
afterAll(() => db.$disconnect());

describe("buku nomor", () => {
  it("surat di luar portal ikut urutan yang sama, juga saat dicatat bersamaan", async () => {
    const hasil = await Promise.all(Array.from({ length: 10 }, () => berikutnya()));
    expect(hasil.map((r) => r.status)).toEqual(Array(10).fill(201));
    expect(hasil.map((r) => r.body.urut).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(hasil[0]!.body).toMatchObject({ kode: "UND", tanggal: hariIni(), suratId: null, tujuan: null });
  });

  it("menyalin buku lama tanpa memajukan urutan", async () => {
    expect((await salin().expect(422)).body.isian.urut).toContain("Nomor terakhir belum diisi");
    await sambung(12).expect(200);
    await salin().expect(201);
    expect((await salin({ nomor: "013/UND/X", urut: 13 }).expect(422)).body.isian.urut).toContain("baru 12");
    expect((await salin({ nomor: "1/UND/X" }).expect(422)).body.isian.urut).toContain("sudah dipakai");
    expect((await salin({ urut: 2 }).expect(422)).body.isian.nomor).toBe("Nomor ini sudah ada di buku");
    expect((await berikutnya().expect(201)).body.urut).toBe(13);
  });

  it("tahun lalu boleh berisi nomor urut yang sama, tetapi nomor lengkapnya tetap unik", async () => {
    const tanggal = `${TAHUN - 1}-05-02`;
    await salin({ tanggal, nomor: "005/A/LAMA", urut: 5 }).expect(201);
    await salin({ tanggal, nomor: "005/B/LAMA", urut: 5 }).expect(201);
    await salin({ tanggal, nomor: "005/B/LAMA", urut: 6 }).expect(422);
    expect((await berikutnya().expect(201)).body.urut).toBe(1);
    expect((await buku()).tahun).toEqual([TAHUN, TAHUN - 1]);
    await salin({ tanggal: `${TAHUN + 1}-01-01` }).expect(422);
  });

  it("bisa dicari dan disaring", async () => {
    await berikutnya({ perihal: "Diskon 100% alat", tujuan: "PT Kaca" }).expect(201);
    await berikutnya({ perihal: "Diskon 100 alat", kode: "SP" }).expect(201);
    const cari = async (q: object) => (await buku(q)).baris.map((b) => b.urut);
    expect(await cari({ cari: "100%" })).toEqual([1]);
    expect(await cari({ cari: "kaca diskon" })).toEqual([1]);
    expect(await cari({ kode: "SP" })).toEqual([2]);
    expect(await cari({ tahun: TAHUN })).toEqual([2, 1]);
    expect(await cari({ status: "BATAL" })).toEqual([]);
    expect((await buku()).kode).toEqual(["SP", "UND"]);
  });

  it("yang batal tetap tercatat dan nomornya tidak kembali", async () => {
    const n = (await berikutnya().expect(201)).body;
    await admin.k.put(`/api/v1/admin/buku-nomor/${n.id}`).send({ perihal: "Undangan sidang", tujuan: "Dekan" }).expect(200);
    await admin.k.post(`/api/v1/admin/buku-nomor/${n.id}/batalkan`).send({ alasan: "" }).expect(422);
    await admin.k.post(`/api/v1/admin/buku-nomor/${n.id}/batalkan`).send({ alasan: "Rapat ditunda" }).expect(200);
    await admin.k.put(`/api/v1/admin/buku-nomor/${n.id}`).send({ perihal: "Diubah lagi", tujuan: "" }).expect(409);
    expect((await buku({ status: "BATAL" })).baris[0]).toMatchObject({ perihal: "Undangan sidang", tujuan: "Dekan", batal: { alasan: "Rapat ditunda" } });
    expect((await berikutnya().expect(201)).body.urut).toBe(2);
  });

  it("ekspor Excel mengikuti saringan, dan teks tidak menjadi rumus", async () => {
    await berikutnya({ perihal: '=HYPERLINK("http://x.test") & <b>' }).expect(201);
    await berikutnya({ kode: "SP" }).expect(201);
    const res = await admin.k.get("/api/v1/admin/buku-nomor/ekspor").query({ kode: "UND" }).buffer(true)
      .parse((r, selesai) => { const b: Buffer[] = []; r.on("data", (d: Buffer) => b.push(d)); r.on("end", () => selesai(null, Buffer.concat(b))); }).expect(200);
    expect(res.headers["content-disposition"]).toContain("Buku nomor surat UND.xlsx");
    const lembar = await (await JSZip.loadAsync(res.body)).file("xl/worksheets/sheet1.xml")!.async("string");
    expect(lembar).toContain("=HYPERLINK(&quot;http://x.test&quot;) &amp; &lt;b&gt;");
    expect(lembar).not.toContain("<f>");
    expect(lembar.match(/<row /g)).toHaveLength(2);
    const serial = (Date.parse(hariIni()) - Date.UTC(1899, 11, 30)) / 86_400_000;
    expect(lembar).toContain(`<c r="C2" s="2"><v>${serial}</v></c>`);
  });
});

describe("surat masuk", () => {
  const ISI = { tanggalTerima: hariIni(), asal: "Dinas Pendidikan", nomor: "421/12", tanggalSurat: "", perihal: "Undangan sosialisasi" };
  const kirim = (isi: object = {}, file: Buffer = pdf(), nama = "scan.pdf") => {
    const r = admin.k.post("/api/v1/admin/surat-masuk");
    for (const [k, v] of Object.entries({ ...ISI, ...isi })) r.field(k, v as string);
    return r.attach("file", file, nama);
  };
  const catat = async (...a: Parameters<typeof kirim>): Promise<SuratMasukRinci> => {
    const res = await kirim(...a);
    expect(res.status, res.text).toBe(201);
    return res.body;
  };
  const daftar = async (q: object = {}): Promise<HalamanSuratMasuk> => (await admin.k.get("/api/v1/admin/surat-masuk").query(q).expect(200)).body;

  it("dicatat, ditindaklanjuti, lalu dibuka lagi", async () => {
    const s = await catat();
    expect(s).toMatchObject({ status: "BELUM", tanggalSurat: null, nomor: "421/12", file: [{ versi: 1, namaAsli: "scan.pdf" }] });
    expect((await daftar()).belum).toBe(1);
    const lanjut = (isi: object) => admin.k.put(`/api/v1/admin/surat-masuk/${s.id}/tindak-lanjut`).send(isi).expect(200);
    expect((await lanjut({ tindakLanjut: "Diteruskan ke dosen", selesai: true })).body).toMatchObject({ status: "SELESAI", tindakLanjut: "Diteruskan ke dosen" });
    expect([(await daftar({ status: "BELUM" })).jumlah, (await daftar({ status: "SELESAI" })).jumlah, (await daftar()).belum]).toEqual([0, 1, 0]);
    expect((await lanjut({ tindakLanjut: "Diteruskan ke dosen", selesai: false })).body).toMatchObject({ status: "BELUM", selesaiPada: null });
  });

  it("memeriksa isian dan filenya", async () => {
    const res = await kirim({ asal: "", tanggalSurat: hariIni(), tanggalTerima: `${TAHUN - 1}-01-01` }).expect(422);
    expect(Object.keys(res.body.isian)).toContain("asal");
    expect((await kirim({ tanggalSurat: hariIni(), tanggalTerima: `${TAHUN - 1}-01-01` }).expect(422)).body.isian).toHaveProperty("tanggalSurat");
    await kirim({ tanggalTerima: `${TAHUN + 1}-12-31` }).expect(422);
    expect((await kirim({}, await TEMPLATE_CONTOH.aktif(), "surat.docx").expect(422)).body.isian.file).toContain("PDF, JPG, atau PNG");
    const file = pdf();
    await catat({}, file);
    expect((await kirim({ asal: "Kantor lain" }, file).expect(422)).body.isian.file).toContain("Dinas Pendidikan");
    expect((await daftar()).jumlah).toBe(1);
  });

  it("upload ulang menjadi versi baru, dan hapus berarti tempat sampah", async () => {
    const s = await catat();
    const baru: SuratMasukRinci = (await admin.k.post(`/api/v1/admin/surat-masuk/${s.id}/file`).attach("file", pdf(), "ulang.pdf").expect(200)).body;
    expect(baru.file.map((f) => f.versi)).toEqual([2, 1]);
    for (const f of baru.file) await admin.k.get(`/api/v1/admin/surat-masuk/file/${f.id}`).expect(200);
    for (const o of [dsn, mhs]) await o.k.get(`/api/v1/admin/surat-masuk/file/${s.file[0]!.id}`).expect(403);

    await admin.k.delete(`/api/v1/admin/surat-masuk/${s.id}`).expect(204);
    expect([(await daftar()).jumlah, (await daftar()).belum, (await daftar({ status: "SAMPAH" })).jumlah]).toEqual([0, 0, 1]);
    await admin.k.put(`/api/v1/admin/surat-masuk/${s.id}`).send(ISI).expect(404);
    await admin.k.post(`/api/v1/admin/surat-masuk/${s.id}/pulihkan`).expect(204);
    await admin.k.put(`/api/v1/admin/surat-masuk/${s.id}`).send({ ...ISI, asal: "Dinas Kesehatan" }).expect(200);
    const riwayat = await db.riwayatAktivitas.findMany({ where: { objekId: s.id } });
    expect(new Set(riwayat.map((r) => r.aksi))).toEqual(new Set(["dicatat", "file_diganti", "dibuka", "dibuang", "dipulihkan", "diubah"].map((a) => `surat_masuk.${a}`)));
    expect(JSON.stringify(riwayat.map((r) => r.rincian))).not.toContain(ISI.perihal);
  });
});

describe("surat tugas ke arsip", () => {
  const ISIAN = () => ({ dosen_ditugaskan: [id.rekan, id.dsn], uraian_tugas: "menjadi juri lomba", tempat: "", tanggal_kegiatan: hariIni() });
  const baca = async (suratId: string): Promise<SuratRinci> => (await admin.k.get(`/api/v1/surat/${suratId}`).expect(200)).body;
  const ajukan = async (isian: object = {}, o = dsn): Promise<string> => {
    const res = await o.k.post("/api/v1/surat").send({ jenisId: tugas.id, isian: { ...ISIAN(), ...isian } });
    expect(res.status, res.text).toBe(201);
    return res.body.id;
  };
  const setujui = async (suratId: string) => admin.k.post(`/api/v1/admin/surat/${suratId}/setujui`).send({ sidik: (await baca(suratId)).sidik }).expect(200);
  const terbitkan = (suratId: string, file = pdf()) => admin.k.post(`/api/v1/admin/surat/${suratId}/terbitkan`).attach("file", file, "ttd.pdf").expect(200);
  const terbit = async (...a: Parameters<typeof ajukan>): Promise<SuratRinci> => {
    const suratId = await ajukan(...a);
    await setujui(suratId);
    return (await terbitkan(suratId)).body;
  };
  const dokumen = async (dokumenId: string, o = admin): Promise<DokumenRinci> => (await o.k.get(`/api/v1/dokumen/${dokumenId}`).expect(200)).body;
  const buatPkm = async (judul: string, anggota: string[] = []): Promise<string> =>
    (await dsn.k.post("/api/v1/kegiatan").send({
      jenis: "PKM", judul, tahunMulai: TAHUN, sumberDana: "PERGURUAN_TINGGI", dana: "Rp 5.000.000", status: "BERJALAN", ketuaId: id.dsn, anggota, mahasiswa: [],
    }).expect(201)).body.id;

  it("masuk sekali ke dokumen semua dosen yang tercantum, dan hanya mereka yang melihat", async () => {
    const suratId = await ajukan();
    expect((await baca(suratId)).arsip).toMatchObject({ dokumenId: null, masalah: null, tujuan: expect.stringContaining("Surat tugas") });
    await setujui(suratId);
    expect(await db.dokumen.count()).toBe(0);
    const s: SuratRinci = (await terbitkan(suratId)).body;
    const d = await dokumen(s.arsip!.dokumenId!);
    expect(d).toMatchObject({
      judul: `Surat tugas ${s.nomor}`, akses: "RAHASIA", jenis: { id: "jenis-dosen-tugas" }, versi: { nomor: 1, status: "TERVERIFIKASI" },
      dariSurat: { id: s.id, nomor: s.nomor }, dosenLain: ["Rekan Uji"], kriteria: [{ nomor: 4 }],
    });
    expect(await db.dokumen.count()).toBe(1);
    for (const o of [admin, dsn, rekan]) expect(await pintu(o, d)).toBe(true);
    for (const o of [luar, mhs]) expect(await pintu(o, d)).toBe(false);
    for (const o of [dsn, rekan]) {
      const saya: DokumenPerJenis[] = (await o.k.get("/api/v1/dokumen-saya").expect(200)).body;
      expect(saya.find((x) => x.jenis.id === "jenis-dosen-tugas")!.dokumen).toHaveLength(1);
      expect((await o.k.get("/api/v1/dokumen").query({ milikSaya: "ya" })).body.jumlah).toBe(1);
      expect((await dokumen(d.id, o)).bolehKelola).toBe(false);
      await o.k.delete(`/api/v1/dokumen/${d.id}`).expect(404);
    }
  });

  it("salinannya tidak bisa terbuka di website", async () => {
    const d = await dokumen((await terbit()).arsip!.dokumenId!);
    await admin.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: "PUBLIK" }).expect(409);
    await admin.k.put("/api/v1/admin/website/dokumen").send({ tampil: true }).expect(200);
    // Bahkan bila diubah langsung di database
    await db.dokumen.update({ where: { id: d.id }, data: { akses: "PUBLIK" } });
    expect((await admin.k.get("/api/v1/publik/dokumen").expect(200)).body).toEqual([]);
    await admin.k.get(`/api/v1/publik/dokumen/${d.id}/file`).expect(404);
  });

  it("yang menyebut PkM masuk ke PkM itu dan terbuka bagi timnya", async () => {
    const pkm = await buatPkm("Pelatihan sabun", [id.luar]);
    const s = await terbit({ tempat: pkm, dosen_ditugaskan: [id.dsn] });
    const d = await dokumen(s.arsip!.dokumenId!);
    expect(d).toMatchObject({ jenis: { id: "jenis-pkm-sk" }, kegiatan: [{ id: pkm }], kriteria: [{ nomor: 8 }] });
    expect(await pintu(luar, d)).toBe(true);
    expect(await pintu(rekan, d)).toBe(false);
    const isi: KegiatanRinci = (await dsn.k.get(`/api/v1/kegiatan/${pkm}`).expect(200)).body;
    expect(isi.daftar.find((x) => x.jenis.id === "jenis-pkm-sk")!.dokumen).toHaveLength(1);
  });

  it("tetap terbit walaupun tidak ada tempatnya di arsip", async () => {
    await admin.k.put(`/api/v1/admin/jenis-surat/${tugas.id}/arsip`).send({ arsip: ["jenis-pkm-sk"] }).expect(200);
    const s = await terbit();
    expect(s.status).toBe("TERBIT");
    expect(await db.dokumen.count()).toBe(0);
    const menunggu = await ajukan();
    expect((await baca(menunggu)).arsip!.masalah).toContain("PkM");
    await admin.k.put(`/api/v1/admin/jenis-surat/${tugas.id}/arsip`).send({ arsip: [] }).expect(200);
    expect((await baca(menunggu)).arsip).toBeNull();
    expect((await dsn.k.get(`/api/v1/surat/${menunggu}`).expect(200)).body.arsip).toBeNull();
  });

  it("filenya mengikuti surat dan tidak bisa diganti dari arsip", async () => {
    const s = await terbit();
    const dokumenId = s.arsip!.dokumenId!;
    await terbitkan(s.id);
    const d = await dokumen(dokumenId);
    expect(d.versiSemua.map((v) => [v.nomor, v.status])).toEqual([[2, "TERVERIFIKASI"], [1, "TERVERIFIKASI"]]);
    expect((await admin.k.post(`/api/v1/dokumen/${dokumenId}/versi`).attach("file", pdf(), "a.pdf").expect(409)).body.kode).toBe("DARI_SURAT");
    expect((await admin.k.post(`/api/v1/admin/versi/${d.versi.id}/putusan`).send({ putusan: "KEMBALIKAN", catatan: "Coba lagi" }).expect(409)).body.kode).toBe("DARI_SURAT");
    // Menghapus salinannya selamanya tidak menyentuh file surat
    await admin.k.delete(`/api/v1/dokumen/${dokumenId}`).expect(204);
    expect((await baca(s.id)).arsip!.masalah).toContain("tempat sampah");
    await admin.k.delete(`/api/v1/admin/sampah/${dokumenId}`).expect(204);
    await dsn.k.get(`/api/v1/surat/file/${(await baca(s.id)).file[0]!.id}`).expect(200);
  });

  it("surat yang dibatalkan ikut keluar dari arsip dan tidak bisa dipulihkan", async () => {
    const s = await terbit();
    const d = await dokumen(s.arsip!.dokumenId!);
    await admin.k.post(`/api/v1/admin/surat/${s.id}/batalkan`).send({ alasan: "Salah nama dosen" }).expect(200);
    expect(await pintu(rekan, d)).toBe(false);
    expect((await admin.k.post(`/api/v1/admin/sampah/${d.id}/pulihkan`).expect(409)).body.kode).toBe("SURAT_BATAL");
    expect((await buku({ status: "BATAL" })).baris[0]).toMatchObject({ suratId: s.id, nomor: s.nomor });
    // Nomor dari portal hanya diurus lewat suratnya
    const { id: nomorId } = (await buku()).baris[0]!;
    expect((await admin.k.post(`/api/v1/admin/buku-nomor/${nomorId}/batalkan`).send({ alasan: "Coba batal" }).expect(409)).body.kode).toBe("DARI_PORTAL");
  });

  it("penerbitan yang gagal tidak meninggalkan file atau dokumen", async () => {
    const suratId = await ajukan();
    const sebelum = await semuaFile();
    await admin.k.post(`/api/v1/admin/surat/${suratId}/terbitkan`).attach("file", pdf(), "ttd.pdf").expect(409); // belum disetujui
    expect(await semuaFile()).toBe(sebelum);
    await setujui(suratId);
    // Gagal setelah filenya disalin ke arsip: database menolak dokumennya
    const awal = await semuaFile();
    await db.$executeRaw`ALTER TABLE VersiDokumen ADD CONSTRAINT uji_gagal CHECK (nomor < 1)`;
    try {
      await admin.k.post(`/api/v1/admin/surat/${suratId}/terbitkan`).attach("file", pdf(), "ttd.pdf").expect(500);
    } finally {
      await db.$executeRaw`ALTER TABLE VersiDokumen DROP CONSTRAINT uji_gagal`;
    }
    expect((await baca(suratId)).status).toBe("DISETUJUI");
    expect([await semuaFile(), await db.dokumen.count()]).toEqual([awal, 0]);
    // Dua kali klik: satu menerbitkan, satu lagi menjadi versi baru dokumen yang sama
    await Promise.all([terbitkan(suratId), terbitkan(suratId)]);
    expect([await db.dokumen.count(), await db.versiDokumen.count(), await semuaFile()]).toEqual([1, 2, awal + 4]);
  });

  it("hanya menerima satu jenis dokumen di tiap bagian arsip", async () => {
    const atur = (arsip: string[]) => admin.k.put(`/api/v1/admin/jenis-surat/${tugas.id}/arsip`).send({ arsip });
    await atur(["jenis-dosen-tugas", "jenis-dosen-penunjang"]).expect(422);
    await atur(["jenis-prodi-izin"]).expect(404);
  });
});
