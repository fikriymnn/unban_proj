import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { FormulirSurat, HasilCekSurat, JenisSuratRinci, PengaturanNomor, SuratRinci, SuratRingkas } from "@pkim/shared";
import { skemaTahunAkademik } from "@pkim/shared";
import JSZip from "jszip";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { contohDocx, p, TEMPLATE_CONTOH } from "../prisma/contoh-docx.ts";
import { db } from "../src/db.ts";
import { konfigurasi } from "../src/konfigurasi.ts";
import { ambilNomor } from "../src/layanan/nomor-surat.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { aktifkanSemester, buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import { akun, dosen, kaprodi, klien, kosongkan, mahasiswa } from "./bantuan.ts";
import { type Orang, pdf } from "./pintu.ts";

// Sebagian besar uji memakai hasil Word supaya cepat; LibreOffice diuji sendiri di bagian akhir
const LIBREOFFICE = konfigurasi.SOFFICE_BIN;
konfigurasi.SOFFICE_BIN = "";

let admin: Orang, dsn: Orang, mhs: Orang, mhs2: Orang;
let aktif: JenisSuratRinci, pengantar: JenisSuratRinci, tugas: JenisSuratRinci;
let idMhs: string, idMhs2: string;
const AKAR = process.env.STORAGE_DIR!;
const FORMAT = { format: "{urut}/{jenis}/{prodi}/{bulan}/{tahun}", kodeProdi: "PKIM", ulang: "TAHUN", perJenis: false, digit: 3 };

const unggahTemplate = (id: string, file: Buffer, nama = "template.docx") => admin.k.post(`/api/v1/admin/jenis-surat/${id}/template`).attach("file", file, nama);
async function buatJenis(nama: string, kode: string, isi: object, docx?: Buffer): Promise<JenisSuratRinci> {
  const j = await admin.k.post("/api/v1/admin/jenis-surat")
    .send({ nama, kode, jalur: "PRODI", untukMahasiswa: true, untukDosen: false, aktif: true, ...isi }).expect(201);
  if (!docx) return j.body;
  const res = await unggahTemplate(j.body.id, docx);
  expect(res.status, res.text).toBe(200);
  return res.body;
}
const ajukan = async (o: Orang, jenis: { id: string }, isian: object): Promise<SuratRinci> => {
  const res = await o.k.post("/api/v1/surat").send({ jenisId: jenis.id, isian });
  expect(res.status, res.text).toBe(201);
  return res.body;
};
const baca = async (o: Orang, id: string): Promise<SuratRinci> => (await o.k.get(`/api/v1/surat/${id}`).expect(200)).body;
const tindak = (id: string, apa: string, isi: object = {}) => admin.k.post(`/api/v1/admin/surat/${id}/${apa}`).send(isi);
const setujui = async (id: string) => tindak(id, "setujui", { sidik: (await baca(admin, id)).sidik });
const disetujui = async (o: Orang, jenis: { id: string }, isian: object): Promise<SuratRinci> => {
  const res = await setujui((await ajukan(o, jenis, isian)).id);
  expect(res.status, res.text).toBe(200);
  return res.body;
};
const terbitkan = (id: string, file: Buffer = pdf(), nama = "bertanda-tangan.pdf") => admin.k.post(`/api/v1/admin/surat/${id}/terbitkan`).attach("file", file, nama);
const aktifkanNomor = (isi: object = {}) => admin.k.put("/api/v1/admin/nomor-surat").send({ ...FORMAT, ...isi });
const urut = (s: { nomor: string | null }) => Number(s.nomor!.split("/")[0]);
const isiPengantar = () => ({
  tujuan_surat: "Kepala SMA Contoh", bentuk_kegiatan: "PLP", tanggal_mulai: "2027-02-01", tanggal_selesai: "2027-03-01", mahasiswa_peserta: [idMhs, idMhs2],
});

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  mhs = await mahasiswa();
  mhs2 = await akun("mhs2@uji.test", { nama: "Rahasia Sekali", peran: ["MAHASISWA"], mahasiswa: { nim: "UJI-002", angkatan: 2026 } });
  const cari = async (o: Orang) => (await db.mahasiswa.findUniqueOrThrow({ where: { userId: o.id } })).id;
  [idMhs, idMhs2] = [await cari(mhs), await cari(mhs2)];
  await buatTahunAkademik(admin.id, skemaTahunAkademik.parse({
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" }, genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  await aktifkanSemester(admin.id, (await daftarTahunAkademik())[0]!.semester[0]!.id);
  aktif = await buatJenis("Keterangan aktif kuliah", "SKA", {}, await TEMPLATE_CONTOH.aktif());
  pengantar = await buatJenis("Pengantar PLP", "SP", { untukDosen: true }, await TEMPLATE_CONTOH.pengantar());
  tugas = await buatJenis("Surat tugas", "ST", { untukMahasiswa: false, untukDosen: true }, await TEMPLATE_CONTOH.tugas());
});
beforeEach(async () => {
  await db.dokumen.deleteMany();
  await db.nomorSurat.deleteMany();
  await db.urutanNomor.deleteMany();
  await db.fileSurat.deleteMany();
  await db.surat.deleteMany();
  await aktifkanNomor().expect(200);
});
afterAll(() => db.$disconnect());

describe("template", () => {
  it("menemukan kode, menebak tipenya, dan mengenali kode bawaan", () => {
    expect(aktif.isian.map((i) => [i.kode, i.tipe, i.wajib])).toEqual([["keperluan", "TEKS", true]]);
    expect(aktif.otomatis).toEqual(expect.arrayContaining(["nomor", "tanggal", "qr", "nama", "nim", "kaprodi"]));
    expect(pengantar.isian.find((i) => i.kode === "mahasiswa_peserta")).toMatchObject({ tipe: "MAHASISWA", berulang: true });
    expect(pengantar.isian.find((i) => i.kode === "tanggal_mulai")).toMatchObject({ tipe: "TANGGAL", berulang: false });
    expect(tugas.isian.find((i) => i.kode === "dosen_ditugaskan")).toMatchObject({ tipe: "DOSEN" });
  });

  it("menolak template yang rusak, mengambil isi dari luar, atau bukan Word", async () => {
    const j = await buatJenis("Uji tolak", "TOLAK", {});
    const NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const kasus: [string, Buffer, string?][] = [
      ["kurung", await contohDocx(p("Kepada {tujuan"))],
      ["huruf besar", await contohDocx(p("{Tujuan Surat}"))],
      ["daftar tidak ditutup", await contohDocx(p("{#dosen}{nama}"))],
      ["daftar bertumpuk", await contohDocx(p("{#dosen}") + p("{#mahasiswa}{nama}{/mahasiswa}") + p("{/dosen}"))],
      ["gambar luar", await contohDocx(p("{a}"), {}, `<Relationship Id="rId9" Type="${NS}/image" Target="http://127.0.0.1/x.png" TargetMode="External"/>`)],
      ["template luar", await contohDocx(p("{a}"), {}, `<Relationship TargetMode='External' Id="rId9" Type="${NS}/attachedTemplate" Target="file:///etc/passwd"/>`)],
      ["perintah", await contohDocx(p("{a}") + '<w:p><w:r><w:instrText> INCLUDE</w:instrText></w:r><w:r><w:instrText>TEXT "/etc/passwd"</w:instrText></w:r></w:p>')],
      ["pdf", pdf(), "template.pdf"],
    ];
    for (const [nama, file, namaFile] of kasus) {
      const res = await unggahTemplate(j.id, file, namaFile);
      expect([nama, res.status, res.body.kode]).toEqual([nama, 422, "TEMPLATE_DITOLAK"]);
    }
    expect((await admin.k.get(`/api/v1/admin/jenis-surat/${j.id}`)).body.template).toBeNull();
    // Link biasa di teks tetap boleh
    await unggahTemplate(j.id, await contohDocx(p("{a}"), {}, `<Relationship Id="rId9" Type="${NS}/hyperlink" Target="https://contoh.test" TargetMode="External"/>`)).expect(200);
  });

  it("mempertahankan pengaturan isian saat template diganti", async () => {
    const j = await buatJenis("Uji ganti", "GANTI", {}, await contohDocx(p("{kota} {jenis_izin}")));
    const isian = j.isian.map((i) => (i.kode === "jenis_izin" ? { ...i, label: "Jenis izin", tipe: "PILIHAN", pilihan: ["Observasi", "Penelitian"], petunjuk: "" } : { ...i, petunjuk: "" }));
    await admin.k.put(`/api/v1/admin/jenis-surat/${j.id}/isian`).send({ isian }).expect(200);
    const baru: JenisSuratRinci = (await unggahTemplate(j.id, await contohDocx(p("{jenis_izin} {tambahan}"))).expect(200)).body;
    expect(baru.template!.nomor).toBe(2);
    expect(baru.isian.map((i) => [i.kode, i.tipe])).toEqual([["jenis_izin", "PILIHAN"], ["tambahan", "TEKS"]]);
    expect(baru.isian[0]!.pilihan).toEqual(["Observasi", "Penelitian"]);
    // Daftar kode mengikuti template, dan daftar orang tidak bisa menjadi teks
    await admin.k.put(`/api/v1/admin/jenis-surat/${j.id}/isian`).send({ isian }).expect(409);
    const salah = pengantar.isian.map((i) => ({ ...i, petunjuk: "", ...(i.berulang && { tipe: "TEKS" }) }));
    await admin.k.put(`/api/v1/admin/jenis-surat/${pengantar.id}/isian`).send({ isian: salah }).expect(422);
  });
});

describe("pengajuan", () => {
  it("menawarkan jenis surat sesuai peran, juga saat alamatnya ditulis langsung", async () => {
    const nama = async (o: Orang) => ((await o.k.get("/api/v1/surat/jenis").expect(200)).body as { nama: string }[]).map((j) => j.nama);
    expect(await nama(mhs)).toEqual(expect.arrayContaining(["Keterangan aktif kuliah", "Pengantar PLP"]));
    expect(await nama(mhs)).not.toContain("Surat tugas");
    expect(await nama(dsn)).toContain("Surat tugas");
    expect(await nama(dsn)).not.toContain("Keterangan aktif kuliah");
    await mhs.k.get(`/api/v1/surat/jenis/${tugas.id}`).expect(404);
    await mhs.k.post("/api/v1/surat").send({ jenisId: tugas.id, isian: {} }).expect(404);
  });

  it("tidak membocorkan NIM lewat pilihan nama", async () => {
    const res = await mhs.k.get(`/api/v1/surat/jenis/${pengantar.id}`).expect(200);
    expect((res.body as FormulirSurat).mahasiswa).toHaveLength(2);
    expect(res.text).not.toContain("UJI-00");
  });

  it("memeriksa isian menurut jenisnya", async () => {
    const res = await mhs.k.post("/api/v1/surat").send({
      jenisId: pengantar.id, isian: { ...isiPengantar(), tujuan_surat: " ", tanggal_mulai: "2027-02-31", mahasiswa_peserta: [] },
    }).expect(422);
    expect(Object.keys(res.body.isian).sort()).toEqual(["isian.mahasiswa_peserta", "isian.tanggal_mulai", "isian.tujuan_surat"]);
    await mhs.k.post("/api/v1/surat").send({ jenisId: pengantar.id, isian: { ...isiPengantar(), mahasiswa_peserta: ["asal"] } }).expect(422);
    await mhs.k.post("/api/v1/surat").send({ jenisId: aktif.id, isian: { keperluan: { _type: "rawXml", xml: "<w:p/>" } } }).expect(422);
  });

  it("dikembalikan, diperbaiki, lalu disetujui", async () => {
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    await mhs.k.put(`/api/v1/surat/${s.id}`).send({ isian: { keperluan: "x" } }).expect(409);
    const kembali: SuratRinci = (await tindak(s.id, "kembalikan", { catatan: "Tulis nama beasiswanya" }).expect(200)).body;
    expect(kembali.status).toBe("DIKEMBALIKAN");
    const f = (await mhs.k.get(`/api/v1/surat/${s.id}/perbaikan`).expect(200)).body;
    expect(f).toMatchObject({ nilai: { keperluan: "beasiswa" }, catatan: "Tulis nama beasiswanya" });
    await mhs2.k.put(`/api/v1/surat/${s.id}`).send({ isian: { keperluan: "x" } }).expect(404);
    await admin.k.put(`/api/v1/surat/${s.id}`).send({ isian: { keperluan: "x" } }).expect(404); // admin tidak mengubah isian orang lain
    const lagi: SuratRinci = (await mhs.k.put(`/api/v1/surat/${s.id}`).send({ isian: { keperluan: "Beasiswa Unggulan" } }).expect(200)).body;
    expect(lagi).toMatchObject({ status: "DIAJUKAN", catatan: null, isi: [{ label: "Keperluan", teks: "Beasiswa Unggulan" }] });
    await setujui(s.id).then((r) => expect(r.status).toBe(200));
  });

  it("menolak persetujuan bila isinya berubah sejak dilihat", async () => {
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    const { sidik } = await baca(admin, s.id);
    await tindak(s.id, "kembalikan", { catatan: "Perbaiki lagi" }).expect(200);
    await mhs.k.put(`/api/v1/surat/${s.id}`).send({ isian: { keperluan: "keperluan lain" } }).expect(200);
    expect((await tindak(s.id, "setujui", { sidik }).expect(409)).body.kode).toBe("ISI_BERUBAH");
  });

  it("yang sudah ditarik tidak bisa disetujui, juga saat keduanya datang bersamaan", async () => {
    for (let i = 0; i < 5; i++) {
      const s = await ajukan(mhs, aktif, { keperluan: `uji ${i}` });
      const { sidik } = await baca(admin, s.id);
      const [t, y] = await Promise.all([mhs.k.post(`/api/v1/surat/${s.id}/tarik`), tindak(s.id, "setujui", { sidik })]);
      expect([t.status, y.status].sort()).toEqual([200, 409]);
      expect(await db.nomorSurat.count({ where: { suratId: s.id } })).toBe(y.status === 200 ? 1 : 0);
    }
  });
});

describe("nomor surat", () => {
  it("tidak ada persetujuan sebelum formatnya disimpan kaprodi", async () => {
    await db.pengaturanNomor.update({ where: { id: 1 }, data: { diaturPada: null } });
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    expect((await setujui(s.id)).body.kode).toBe("NOMOR_BELUM_DIATUR");
    expect((await baca(mhs, s.id)).status).toBe("DIAJUKAN");
  });

  it("20 persetujuan bersamaan mendapat 20 nomor berurutan", async () => {
    const surat: SuratRinci[] = [];
    for (let i = 0; i < 20; i++) surat.push(await ajukan(mhs, i % 2 ? aktif : pengantar, i % 2 ? { keperluan: `uji ${i}` } : isiPengantar()));
    const sidik = await Promise.all(surat.map(async (s) => (await baca(admin, s.id)).sidik));
    const hasil = await Promise.all(surat.map((s, i) => tindak(s.id, "setujui", { sidik: sidik[i] })));
    expect(hasil.map((h) => h.status)).toEqual(Array(20).fill(200));
    expect(hasil.map((h) => urut(h.body)).sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("menyetujui surat yang sama berkali-kali hanya memakai satu nomor", async () => {
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    const { sidik } = await baca(admin, s.id);
    const hasil = await Promise.all(Array.from({ length: 4 }, () => tindak(s.id, "setujui", { sidik })));
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 409, 409, 409]);
    expect(await db.nomorSurat.count()).toBe(1);
    expect(urut(await disetujui(mhs, aktif, { keperluan: "lain" }))).toBe(2);
  });

  it("nomor surat batal tetap tercatat dan tidak dipakai lagi", async () => {
    const s = await disetujui(mhs, aktif, { keperluan: "beasiswa" });
    await tindak(s.id, "batalkan", { alasan: "Salah keperluan" }).expect(200);
    expect(urut(await disetujui(mhs, aktif, { keperluan: "lain" }))).toBe(2);
    expect(await db.nomorSurat.findUnique({ where: { suratId: s.id } })).toMatchObject({ urut: 1, alasanBatal: "Salah keperluan" });
  });

  it("kembali ke 1 saat tahun berganti menurut WIB", async () => {
    const ambil = async (waktu: string) => {
      const s = await ajukan(mhs, aktif, { keperluan: waktu });
      return db.$transaction((tx) => ambilNomor(tx, { suratId: s.id, kodeJenis: "SKA", perihal: "Uji" }, new Date(waktu)));
    };
    expect(await ambil("2026-12-31T16:59:59Z")).toMatchObject({ nomor: "001/SKA/PKIM/XII/2026", tanggal: "2026-12-31" });
    expect(await ambil("2026-12-31T17:00:00Z")).toMatchObject({ nomor: "001/SKA/PKIM/I/2027", tanggal: "2027-01-01" });
    expect((await ambil("2027-02-01T00:00:00Z")).nomor).toBe("002/SKA/PKIM/II/2027");
  });

  it("melanjutkan buku manual dan tidak bisa mundur", async () => {
    const hasil: PengaturanNomor = (await admin.k.put("/api/v1/admin/nomor-surat/terakhir").send({ jenisId: null, terakhir: 41 }).expect(200)).body;
    expect(hasil.urutan[0]!.berikutnya).toMatch(/^042\//);
    expect(urut(await disetujui(mhs, aktif, { keperluan: "beasiswa" }))).toBe(42);
    const res = await admin.k.put("/api/v1/admin/nomor-surat/terakhir").send({ jenisId: null, terakhir: 41 }).expect(422);
    expect(res.body.isian.terakhir).toContain("42");
  });

  it("tidak mengulang nomor saat pengaturannya diubah di tengah tahun", async () => {
    await disetujui(mhs, aktif, { keperluan: "satu" });
    await disetujui(mhs, aktif, { keperluan: "dua" });
    await aktifkanNomor({ perJenis: true }).expect(200);
    expect(urut(await disetujui(mhs, aktif, { keperluan: "tiga" }))).toBe(3); // SKA sudah sampai 2
    expect(urut(await disetujui(mhs, pengantar, isiPengantar()))).toBe(1);
    await aktifkanNomor().expect(200);
    expect(urut(await disetujui(mhs, aktif, { keperluan: "empat" }))).toBeGreaterThan(3);
  });

  it("menolak format yang bisa menghasilkan nomor kembar", async () => {
    for (const isi of [
      { format: "{jenis}/{tahun}" }, { format: "{urut}/{jenis}" }, { format: "{urut}{tahun}" }, { format: "{urut}/{tahun}/{asing}" }, { format: "{urut}/{tahun" },
      { format: "{urut}/{tahun}", ulang: "BULAN" }, { format: "{urut}/{tahun}", perJenis: true }, { kodeProdi: "" },
    ]) expect([isi, (await aktifkanNomor(isi)).status]).toEqual([isi, 422]);
  });
});

describe("file dan akses", () => {
  const isiWord = async (id: string) => {
    const f = await db.fileSurat.findFirstOrThrow({ where: { suratId: id, sumber: "SISTEM" } });
    const zip = await JSZip.loadAsync(await readFile(join(AKAR, f.lokasi)));
    return { teks: (await zip.file("word/document.xml")!.async("text")).replace(/<[^>]+>/g, " "), gambar: Object.keys(zip.files).filter((n) => /^word\/media\/./.test(n)) };
  };

  it("mencetak isian, orang per baris, nomor, dan QR", async () => {
    const s = await disetujui(mhs, pengantar, { ...isiPengantar(), tujuan_surat: "Kepala <SMA> & {nomor}" });
    const { teks, gambar } = await isiWord(s.id);
    expect(teks).toContain(s.nomor!);
    expect(teks).toContain("Kepala &lt;SMA&gt; &amp; {nomor}"); // isian pemohon tidak pernah dibaca sebagai kode
    for (const t of ["Rahasia Sekali", "UJI-001", "UJI-002", "1 Februari 2027"]) expect(teks).toContain(t);
    expect(gambar).toHaveLength(1);
  });

  it("isi surat yang disetujui tidak ikut berubah", async () => {
    const s = await disetujui(mhs, aktif, { keperluan: "beasiswa" });
    await db.user.update({ where: { id: mhs.id }, data: { name: "Nama Baru" } });
    await db.fileSurat.deleteMany();
    await tindak(s.id, "buat-file").expect(200);
    await db.user.update({ where: { id: mhs.id }, data: { name: "Akun Uji" } });
    expect((await isiWord(s.id)).teks).not.toContain("Nama Baru");
  });

  it("hanya terbuka untuk pemohon, admin, dan yang tercantum setelah terbit", async () => {
    const s = await disetujui(mhs, pengantar, isiPengantar());
    const buka = async (o: Orang, file: string) => [(await o.k.get(`/api/v1/surat/${s.id}`)).status, (await o.k.get(`/api/v1/surat/file/${file}`)).status];
    const sistem = (await baca(admin, s.id)).fileSistem!.id;
    expect(await buka(admin, sistem)).toEqual([200, 200]);
    expect(await buka(mhs, sistem)).toEqual([200, 404]); // belum ditandatangani
    expect(await buka(mhs2, sistem)).toEqual([404, 404]);
    expect((await baca(mhs, s.id)).tautanCek).toBeNull();

    const terbit: SuratRinci = (await terbitkan(s.id).expect(200)).body;
    const file = terbit.file[0]!.id;
    expect(await buka(mhs, file)).toEqual([200, 200]);
    expect(await buka(mhs2, file)).toEqual([200, 200]);
    expect(await buka(dsn, file)).toEqual([404, 404]);
    await klien().get(`/api/v1/surat/file/${file}`).expect(401);
    const milik = async (o: Orang) => ((await o.k.get("/api/v1/surat").expect(200)).body as SuratRingkas[]).length;
    expect([await milik(mhs), await milik(mhs2), await milik(dsn), await milik(admin)]).toEqual([1, 1, 0, 0]);

    await tindak(s.id, "batalkan", { alasan: "Alasan pribadi pemohon" }).expect(200);
    expect(await buka(mhs, file)).toEqual([200, 404]);
    expect((await baca(mhs, s.id)).catatan).toBe("Alasan pribadi pemohon");
    expect((await mhs2.k.get(`/api/v1/surat/${s.id}`)).text).not.toContain("Alasan pribadi");
    expect((await mhs2.k.get("/api/v1/surat")).text).not.toContain("Alasan pribadi");
  });

  it("file bertanda tangan harus PDF atau foto, dan upload ulang menjadi versi baru", async () => {
    const s = await disetujui(mhs, aktif, { keperluan: "beasiswa" });
    await terbitkan(s.id, await contohDocx(p("x")), "surat.docx").expect(422);
    await terbitkan(s.id).expect(200);
    const lagi: SuratRinci = (await terbitkan(s.id).expect(200)).body;
    expect(lagi.file.map((f) => f.versi)).toEqual([2, 1]);
    expect((await baca(mhs, s.id)).file.map((f) => f.versi)).toEqual([2]);
    await mhs.k.get(`/api/v1/surat/file/${lagi.file[1]!.id}`).expect(200);
    const belum = await ajukan(mhs, aktif, { keperluan: "lain" });
    await terbitkan(belum.id).expect(409);
  });

  it("surat fakultas memakai nomor dari fakultas dan tidak mengurangi urutan prodi", async () => {
    const j = await buatJenis("Surat fakultas", "FAK", { jalur: "FAKULTAS" }, await contohDocx(p("Nomor {nomor}, {keperluan}")));
    const s = await disetujui(mhs, j, { keperluan: "izin" });
    expect(s).toMatchObject({ status: "DISETUJUI", nomor: null });
    expect((await terbitkan(s.id).expect(422)).body.isian).toHaveProperty("nomorFakultas");
    const res = await admin.k.post(`/api/v1/admin/surat/${s.id}/terbitkan`).field("nomorFakultas", "77/FKIP/2027").attach("file", pdf(), "a.pdf").expect(200);
    expect(res.body).toMatchObject({ status: "TERBIT", nomor: "77/FKIP/2027" });
    expect(await db.nomorSurat.count()).toBe(0);
  });

  it("tindakan admin tertutup bagi pemohon", async () => {
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    const sidik = "a".repeat(64);
    for (const apa of ["setujui", "kembalikan", "batalkan", "buat-file"])
      await mhs.k.post(`/api/v1/admin/surat/${s.id}/${apa}`).send({ sidik }).expect(403);
    expect((await baca(mhs, s.id)).sidik).toBeNull();
    await dsn.k.get(`/api/v1/admin/surat/${s.id}/pratinjau`).expect(403);
  });
});

describe("cek keaslian", () => {
  it("terbuka tanpa login, tanpa nama lengkap, NIM, atau isi surat", async () => {
    const s = await disetujui(mhs2, pengantar, isiPengantar());
    const kode = (await baca(admin, s.id)).tautanCek!.split("/cek/")[1]!;
    const cek = async () => {
      const res = await klien().get(`/api/v1/publik/surat/${kode}`).expect(200);
      for (const rahasia of ["Rahasia", "Sekali", "UJI-00", "SMA Contoh", mhs2.id, s.id]) expect(res.text).not.toContain(rahasia);
      return res.body as HasilCekSurat;
    };
    expect(await cek()).toMatchObject({ status: "MENUNGGU", nomor: s.nomor, jenis: "Pengantar PLP" });
    await terbitkan(s.id).expect(200);
    expect(await cek()).toMatchObject({ status: "BERLAKU", inisial: ["R. S.", "A. U."] });
    await tindak(s.id, "batalkan", { alasan: "Alasan pribadi" }).expect(200);
    expect((await cek()).status).toBe("BATAL");
  });

  it("menolak kode asal dan permintaan beruntun", async () => {
    const k = klien();
    await k.get("/api/v1/publik/surat/abc").expect(404);
    const hasil = [];
    for (let i = 0; i < 32; i++) hasil.push((await k.get(`/api/v1/publik/surat/${"a".repeat(20)}`)).status);
    expect(hasil.at(0)).toBe(404);
    expect(hasil.at(-1)).toBe(429);
  });
});

describe.skipIf(!LIBREOFFICE)("PDF lewat LibreOffice", () => {
  beforeAll(() => void (konfigurasi.SOFFICE_BIN = LIBREOFFICE));
  afterAll(() => void (konfigurasi.SOFFICE_BIN = ""));

  it("pratinjau dan surat jadi berupa PDF", async () => {
    const s = await ajukan(mhs, aktif, { keperluan: "beasiswa" });
    const pratinjau = await admin.k.get(`/api/v1/admin/surat/${s.id}/pratinjau`).expect(200).expect("Content-Type", "application/pdf");
    expect((pratinjau.body as Buffer).subarray(0, 5).toString()).toBe("%PDF-");
    const jadi: SuratRinci = (await setujui(s.id)).body;
    expect(jadi.fileSistem).toMatchObject({ mime: "application/pdf", namaAsli: expect.stringMatching(/^Keterangan aktif kuliah 001-SKA-PKIM-.*\.pdf$/) });
    await terbitkan(s.id, await readFile(join(AKAR, (await db.fileSurat.findFirstOrThrow({ where: { suratId: s.id } })).lokasi))).expect(422);
  }, 60_000);

  it("kegagalan LibreOffice tidak membatalkan nomor, dan file bisa dibuat lagi", async () => {
    konfigurasi.SOFFICE_BIN = "/usr/bin/false";
    const s = await disetujui(mhs, aktif, { keperluan: "beasiswa" });
    expect(s).toMatchObject({ status: "DISETUJUI", fileSistem: null });
    expect(urut(s)).toBe(1);
    konfigurasi.SOFFICE_BIN = LIBREOFFICE;
    expect((await tindak(s.id, "buat-file").expect(200)).body.fileSistem.mime).toBe("application/pdf");
  }, 60_000);
});

