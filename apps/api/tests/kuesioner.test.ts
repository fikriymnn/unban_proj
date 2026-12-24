import type { EvaluasiSaya, HasilProdi, KepuasanPublik, KuesionerAdmin, KuesionerSaya, PeriodeRinci, PesertaRinci, WebsitePublik } from "@pkim/shared";
import { hariIni } from "@pkim/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { akun, kaprodi, klien, kosongkan } from "./bantuan.ts";
import { type Orang, pdf } from "./pintu.ts";

let admin: Orang, dsn: Orang, lain: Orang;
let mhs: Orang[];
let dosenId: Record<"dsn" | "lain", string>;
let mhsId: string[];
let semesterId: string, kelasA: string, kelasB: string;
const tamu = klien();
const geser = (n: number) => new Date(Date.parse(hariIni()) + n * 86_400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await akun("aisyah@uji.test", { nama: "Siti Aisyah", peran: ["DOSEN"], dosen: { nidn: "0000000002" } });
  lain = await akun("lain@uji.test", { nama: "Rekan Uji", peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  mhs = [];
  for (const n of [1, 2, 3, 4]) mhs.push(await akun(`m${n}@uji.test`, { nama: `Mahasiswa ${n}`, peran: ["MAHASISWA"], mahasiswa: { nim: `UJI-00${n}`, angkatan: 2026 } }));
  const id = async (o: Orang) => (await db.dosen.findUniqueOrThrow({ where: { userId: o.id } })).id;
  dosenId = { dsn: await id(dsn), lain: await id(lain) };
  mhsId = await Promise.all(mhs.map(async (o) => (await db.mahasiswa.findUniqueOrThrow({ where: { userId: o.id } })).id));
});
beforeEach(async () => {
  await db.jawabanKuesioner.deleteMany();
  await db.periodeKuesioner.deleteMany();
  await db.dokumen.deleteMany();
  await db.kelas.deleteMany();
  await db.mataKuliah.deleteMany();
  await db.semester.deleteMany();
  await db.tahunAkademik.deleteMany();
  await db.pengaturanWebsite.updateMany({ data: { tampilKepuasan: false } });
  await db.riwayatAktivitas.deleteMany();
  // Semester yang sudah berakhir kemarin
  const t = await db.tahunAkademik.create({ data: { tahunMulai: 2026, semester: { create: { jenis: "GANJIL", tanggalMulai: new Date(geser(-120)), tanggalSelesai: new Date(geser(-1)) } } }, include: { semester: true } });
  semesterId = t.semester[0]!.id;
  const kelas = async (kode: string, pengampu: string[]) => {
    const mk = await db.mataKuliah.create({ data: { kode, nama: `Kimia ${kode}`, sks: 3, semesterKe: 1 } });
    return (await db.kelas.create({ data: { mataKuliahId: mk.id, semesterId, nama: "A", pengampu: { create: pengampu.map((d) => ({ dosenId: d })) } } })).id;
  };
  kelasA = await kelas("A1", [dosenId.dsn, dosenId.lain]);
  kelasB = await kelas("B1", [dosenId.lain]);
});
afterAll(() => db.$disconnect());

const aturPeserta = (kelas: string, siapa: number[]) => admin.k.put(`/api/v1/admin/kelas/${kelas}/peserta`).send({ mahasiswaId: siapa.map((i) => mhsId[i]) });
const buka = async (tutup = geser(7)) => {
  const res = await admin.k.post("/api/v1/admin/kuesioner").send({ semesterId, tutup });
  expect(res.status, res.text).toBe(201);
  return res.body.id as string;
};
/** Tiga mahasiswa di kelas A, dua di antaranya juga di kelas B. */
const siap = async () => {
  await aturPeserta(kelasA, [0, 1, 2]).expect(200);
  await aturPeserta(kelasB, [0, 1]).expect(200);
  return buka();
};
const punya = async (o: Orang): Promise<KuesionerSaya[]> => (await o.k.get("/api/v1/kuesioner").expect(200)).body;
const kirim = (o: Orang, id: string, kunci: string, nilai: Record<string, number>, komentar = "") => o.k.post(`/api/v1/kuesioner/${id}/jawaban`).send({ kunci, nilai, komentar });
/** Menjawab semua pertanyaan satu formulir dengan nilai yang sama. */
async function isi(o: Orang, pilih: (kunci: string) => boolean, nilai: number, komentar = "") {
  const [k] = await punya(o);
  for (const f of k!.formulir.filter((x) => !x.sudah && pilih(x.kunci)))
    expect((await kirim(o, k!.id, f.kunci, Object.fromEntries(k!.pertanyaan.filter((p) => p.bagian === f.bagian).map((p) => [p.kode, nilai])), komentar)).status).toBe(204);
}
const semua = () => true;
const rinci = async (id: string): Promise<PeriodeRinci> => (await admin.k.get(`/api/v1/admin/kuesioner/${id}`).expect(200)).body;
const tandaiNilai = async (...kelas: string[]) => { for (const k of kelas) await admin.k.put(`/api/v1/admin/kelas/${k}/nilai-diumumkan`).send({ diumumkan: true }).expect(204); };
const terbitkan = (id: string) => admin.k.post(`/api/v1/admin/kuesioner/${id}/terbitkan`);
const terbit = async (id: string): Promise<PeriodeRinci> => {
  await admin.k.post(`/api/v1/admin/kuesioner/${id}/tutup`).expect(200);
  await tandaiNilai(kelasA, kelasB);
  return (await terbitkan(id).expect(200)).body;
};

describe("menyiapkan kuesioner", () => {
  it("ditolak sebelum ada peserta, dan hanya sekali per semester", async () => {
    await admin.k.post("/api/v1/admin/kuesioner").send({ semesterId, tutup: geser(3) }).expect(409);
    await aturPeserta(kelasA, [0]).expect(200);
    await admin.k.post("/api/v1/admin/kuesioner").send({ semesterId, tutup: geser(-1) }).expect(422);
    await buka();
    await admin.k.post("/api/v1/admin/kuesioner").send({ semesterId, tutup: geser(3) }).expect(409);
  });
  it("peserta dipilih dari mahasiswa, bisa diubah, dan tercatat", async () => {
    await aturPeserta(kelasA, [0, 1, 1]).expect(200);
    const res = await aturPeserta(kelasA, [1, 2]).expect(200);
    expect((res.body as PesertaRinci[]).filter((p) => p.ikut).map((p) => p.nim)).toEqual(["UJI-002", "UJI-003"]);
    await admin.k.put(`/api/v1/admin/kelas/${kelasA}/peserta`).send({ mahasiswaId: ["tidak-ada"] }).expect(422);
    expect(await db.riwayatAktivitas.count({ where: { aksi: "kelas.peserta_diubah" } })).toBe(2);
  });
  it("pertanyaan yang diubah tidak memengaruhi kuesioner yang sudah dibuka", async () => {
    await siap();
    const lama = (await admin.k.get("/api/v1/admin/pertanyaan-kuesioner").expect(200)).body;
    const [sebelum] = await punya(mhs[0]!);
    const baru = [["DOSEN", "KEANDALAN"], ["LAYANAN", "EMPATI"], ["FASILITAS", "SARANA"]].map(([bagian, aspek]) => ({ bagian, aspek, teks: "Pertanyaan pengganti" }));
    try {
      await admin.k.put("/api/v1/admin/pertanyaan-kuesioner").send({ pertanyaan: baru.slice(0, 2) }).expect(422); // fasilitas kosong
      expect((await admin.k.put("/api/v1/admin/pertanyaan-kuesioner").send({ pertanyaan: baru }).expect(200)).body).toHaveLength(3);
      expect((await punya(mhs[0]!))[0]!.pertanyaan).toEqual(sebelum!.pertanyaan);
    } finally {
      await admin.k.put("/api/v1/admin/pertanyaan-kuesioner").send({ pertanyaan: lama }).expect(200);
    }
  });
  it("bisa dibatalkan hanya selama belum ada yang mengisi", async () => {
    const id = await siap();
    await admin.k.delete(`/api/v1/admin/kuesioner/${id}`).expect(204);
    const lagi = await buka();
    await isi(mhs[0]!, (k) => k === "LAYANAN", 3);
    await admin.k.delete(`/api/v1/admin/kuesioner/${lagi}`).expect(409);
  });
});

describe("mengisi", () => {
  it("mahasiswa hanya menilai dosen di kelasnya", async () => {
    const id = await siap();
    const [a] = await punya(mhs[0]!);
    expect(a!.formulir.map((f) => f.kunci).sort()).toEqual([`DOSEN:${kelasA}:${dosenId.dsn}`, `DOSEN:${kelasA}:${dosenId.lain}`, `DOSEN:${kelasB}:${dosenId.lain}`, "FASILITAS", "LAYANAN"].sort());
    expect(await punya(mhs[3]!)).toEqual([]); // tidak terdaftar di kelas mana pun
    const nilai = Object.fromEntries(a!.pertanyaan.map((p) => [p.kode, 1]));
    await kirim(mhs[2]!, id, `DOSEN:${kelasB}:${dosenId.lain}`, nilai).expect(404);
    await kirim(mhs[0]!, id, `DOSEN:${kelasB}:${dosenId.dsn}`, nilai).expect(404);
    await kirim(mhs[3]!, id, "LAYANAN", nilai).expect(404);
    expect(await db.jawabanKuesioner.count()).toBe(0);
  });
  it("harus lengkap, nilainya 1 sampai 4, dan hanya sekali", async () => {
    const id = await siap();
    const [a] = await punya(mhs[0]!);
    const kode = a!.pertanyaan.filter((p) => p.bagian === "LAYANAN").map((p) => p.kode);
    const penuh = Object.fromEntries(kode.map((k) => [k, 4]));
    const kurang = await kirim(mhs[0]!, id, "LAYANAN", { [kode[0]!]: 4 }).expect(422);
    expect(Object.keys(kurang.body.isian)).toEqual(kode.slice(1));
    await kirim(mhs[0]!, id, "LAYANAN", { ...penuh, [kode[0]!]: 5 }).expect(422);
    // Dua kiriman bersamaan hanya menghasilkan satu jawaban
    const hasil = await Promise.all([1, 2, 3].map(() => kirim(mhs[0]!, id, "LAYANAN", { ...penuh, asing: 2 })));
    expect(hasil.map((r) => r.status).sort()).toEqual([204, 409, 409]);
    const [j, ...sisa] = await db.jawabanKuesioner.findMany();
    expect(sisa).toEqual([]);
    expect(Object.keys(j!.nilai as object)).toEqual(kode); // kode asing dibuang
  });
  it("ditolak setelah ditutup atau lewat tanggalnya, dan bisa dibuka lagi", async () => {
    const id = await siap();
    await admin.k.post(`/api/v1/admin/kuesioner/${id}/tutup`).expect(200);
    expect(await punya(mhs[0]!)).toEqual([]);
    await kirim(mhs[0]!, id, "LAYANAN", {}).expect(409);
    await admin.k.put(`/api/v1/admin/kuesioner/${id}`).send({ tutup: geser(0) }).expect(200);
    expect(await punya(mhs[0]!)).toHaveLength(1);
    await db.periodeKuesioner.update({ where: { id }, data: { tutup: new Date(geser(-1)) } });
    await kirim(mhs[0]!, id, "LAYANAN", {}).expect(409);
  });
  it("peserta yang sudah mengisi tidak bisa dikeluarkan, dan kelas yang dinilai tidak bisa dihapus", async () => {
    await siap();
    await isi(mhs[0]!, (k) => k.startsWith(`DOSEN:${kelasB}`), 3);
    await aturPeserta(kelasB, [1]).expect(409);
    await aturPeserta(kelasA, [1, 2]).expect(200); // kelas A belum diisinya
    await aturPeserta(kelasB, [0]).expect(200);
    await admin.k.delete(`/api/v1/admin/kelas/${kelasB}`).expect(409);
  });
  it("hanya untuk mahasiswa", async () => {
    const id = await siap();
    for (const o of [admin, dsn]) {
      await o.k.get("/api/v1/kuesioner").expect(403);
      await kirim(o, id, "LAYANAN", {}).expect(403);
    }
    await tamu.get("/api/v1/kuesioner").expect(401);
  });
});

describe("kerahasiaan jawaban", () => {
  it("tidak ada kolom, riwayat, atau urutan yang menghubungkan jawaban dengan orangnya", async () => {
    await siap();
    const sebelum = await db.riwayatAktivitas.count();
    for (const o of mhs.slice(0, 3)) await isi(o, semua, 3, "Komentar uji");
    expect(await db.riwayatAktivitas.count()).toBe(sebelum);
    const jawaban = await db.jawabanKuesioner.findMany();
    expect(Object.keys(jawaban[0]!).sort()).toEqual(["bagian", "dosenId", "id", "kelasId", "komentar", "nilai", "periodeId"]);
    expect(jawaban.some((j) => j.bagian === "DOSEN" && j.komentar)).toBe(false);
    for (const j of jawaban) expect(j.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/); // UUID v4, tidak memuat waktu
    const teks = JSON.stringify(jawaban);
    for (const [i, o] of mhs.entries()) for (const jejak of [o.id, o.email, mhsId[i]!]) expect(teks).not.toContain(jejak);
    expect(Object.keys((await db.pengisianKuesioner.findFirstOrThrow())!).sort()).toEqual(["kunci", "mahasiswaId", "periodeId"]);
  });
  it("tidak ada kolom waktu di kedua tabelnya", async () => {
    const kolom = await db.$queryRaw<{ t: string }[]>`SELECT DATA_TYPE AS t FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('PengisianKuesioner', 'JawabanKuesioner')`;
    expect(kolom.length).toBe(10);
    expect(kolom.filter((k) => /date|time|year/i.test(k.t))).toEqual([]);
  });
  it("sebelum terbit, hasilnya tidak keluar lewat pintu mana pun", async () => {
    const id = await siap();
    for (const o of mhs.slice(0, 3)) await isi(o, semua, 1, "Rahasia sekali");
    await admin.k.put("/api/v1/admin/website/kepuasan").send({ tampil: true }).expect(200);
    const r = await admin.k.get(`/api/v1/admin/kuesioner/${id}`).expect(200);
    expect(r.body.hasil).toBeNull();
    expect(r.text).not.toMatch(/Rahasia sekali|persen|jumlah/);
    expect((await dsn.k.get("/api/v1/evaluasi/saya").expect(200)).body).toEqual([]);
    for (const o of [admin, dsn, mhs[0]!]) expect((await o.k.get("/api/v1/evaluasi").expect(200)).body).toEqual([]);
    await tamu.get("/api/v1/publik/kepuasan").expect(404);
    await admin.k.put(`/api/v1/admin/kuesioner/${id}/tindak-lanjut/SARANA`).send({ rencana: "Menambah alat praktikum", status: "DIRENCANAKAN" }).expect(409);
  });
});

describe("menerbitkan hasil", () => {
  it("menunggu ditutup, semester berakhir, dan nilai semua kelas keluar", async () => {
    const id = await siap();
    const semester = (n: number) => db.semester.update({ where: { id: semesterId }, data: { tanggalSelesai: new Date(geser(n)) } });
    await tandaiNilai(kelasA, kelasB);
    await isi(mhs[0]!, semua, 3);
    await terbitkan(id).expect(409); // masih terbuka
    await admin.k.post(`/api/v1/admin/kuesioner/${id}/tutup`).expect(200);
    await semester(0);
    await terbitkan(id).expect(409); // hari terakhir semester
    await semester(-1);
    await admin.k.put(`/api/v1/admin/kelas/${kelasB}/nilai-diumumkan`).send({ diumumkan: false }).expect(204);
    await terbitkan(id).expect(409);
    expect((await rinci(id)).syarat).toMatchObject({ ditutup: true, semesterBerakhir: true, kelas: [{ nilai: "DIUMUMKAN" }, { nilai: null }] });
    // Dokumen Nilai yang baru diajukan belum cukup, setelah diverifikasi baru dihitung
    const d = (await lain.k.post(`/api/v1/kelas/${kelasB}/dokumen`).field({ jenisId: "jenis-nilai", judul: "Nilai kelas B", ajukan: "ya" }).attach("file", pdf(), "nilai.pdf").expect(201)).body;
    await terbitkan(id).expect(409);
    await admin.k.post(`/api/v1/admin/versi/${d.versi.id}/putusan`).send({ putusan: "VERIFIKASI" }).expect(200);
    expect((await rinci(id)).bolehTerbit).toBe(true);
    await terbitkan(id).expect(200);
    // Setelah terbit semuanya terkunci
    await admin.k.put(`/api/v1/admin/kuesioner/${id}`).send({ tutup: geser(5) }).expect(409);
    await aturPeserta(kelasA, [0, 1, 2, 3]).expect(409);
  });
  it("tidak bisa bila tidak ada yang mengisi", async () => {
    const id = await siap();
    await admin.k.post(`/api/v1/admin/kuesioner/${id}/tutup`).expect(200);
    await tandaiNilai(kelasA, kelasB);
    await terbitkan(id).expect(409);
  });
  it("persentase Tabel 5 cocok dengan hitungan manual", async () => {
    const id = await siap();
    for (const [i, n] of [4, 3, 1].entries()) await isi(mhs[i]!, semua, n);
    const { hasil } = await terbit(id);
    const aspek = Object.fromEntries(hasil!.aspek.map((a) => [a.aspek, a]));
    // Fasilitas: 5 pertanyaan dijawab 3 orang
    expect(aspek.SARANA).toMatchObject({ jumlah: [5, 0, 5, 5], persen: [33.3, 0, 33.3, 33.3] });
    // Keandalan: 3 pertanyaan dosen untuk 2 dosen kelas A, ditambah 1 pertanyaan layanan. Kelas B hanya diisi dua orang
    expect(aspek.KEANDALAN!.jumlah).toEqual([3 * 2 + 1, 0, 3 * 2 + 1, 3 * 2 + 1]);
    expect(hasil).toMatchObject({ pengisi: 3, peserta: 3, tidakDihitung: 2 });
    expect(hasil!.layanan).toHaveLength(5);
  });
});

describe("siapa melihat apa", () => {
  it("dosen hanya melihat kelasnya, dan kelas yang pengisinya sedikit ditahan", async () => {
    const id = await siap();
    for (const o of mhs.slice(0, 3)) await isi(o, semua, 3, "Loket tutup terlalu cepat");
    const { hasil } = await terbit(id);
    expect(hasil!.kelas.map((k) => [k.kelas, k.pengisi, !!k.pertanyaan])).toEqual([["Kimia A1 (A)", 3, true], ["Kimia A1 (A)", 3, true], ["Kimia B1 (A)", 2, false]]);
    expect(hasil!.komentar).toHaveLength(6);

    const saya = await dsn.k.get("/api/v1/evaluasi/saya").expect(200);
    expect((saya.body as EvaluasiSaya[])[0]!.kelas.map((k) => k.dosen)).toEqual(["Siti Aisyah"]);
    expect(saya.text).not.toMatch(/Rekan Uji|Loket/);
    expect((await admin.k.get("/api/v1/evaluasi/saya").expect(200)).body).toEqual([]); // kaprodi tidak mengajar di sini
    const rekan: EvaluasiSaya[] = (await lain.k.get("/api/v1/evaluasi/saya").expect(200)).body;
    expect(rekan[0]!.kelas.map((k) => !!k.pertanyaan)).toEqual([true, false]);

    await mhs[0]!.k.get("/api/v1/evaluasi/saya").expect(403);
    const umum = await mhs[0]!.k.get("/api/v1/evaluasi").expect(200);
    expect(umum.body as HasilProdi[]).toHaveLength(1);
    expect(umum.text).not.toMatch(/Rekan Uji|Aisyah|Loket|Kimia/);
    await tamu.get("/api/v1/evaluasi").expect(401);
  });
  it("rekap prodi dari dua orang hanya terlihat kaprodi", async () => {
    const id = await siap();
    for (const o of mhs.slice(0, 2)) await isi(o, semua, 3);
    const { hasil } = await terbit(id);
    expect(hasil!.pengisi).toBe(2);
    await admin.k.put("/api/v1/admin/website/kepuasan").send({ tampil: true }).expect(200);
    expect((await mhs[0]!.k.get("/api/v1/evaluasi").expect(200)).body).toEqual([]);
    await tamu.get("/api/v1/publik/kepuasan").expect(404);
  });
  it("website hanya memuat persentase prodi dan rencana, setelah dinyalakan", async () => {
    const id = await siap();
    for (const o of mhs.slice(0, 3)) await isi(o, semua, 4, "Loket tutup terlalu cepat");
    await terbit(id);
    const jalur = `/api/v1/admin/kuesioner/${id}/tindak-lanjut/SARANA`;
    await admin.k.put(jalur).send({ rencana: "Menambah alat praktikum", penanggungJawab: "Pak Hendra", status: "SELESAI" }).expect(422);
    await admin.k.put(jalur).send({ rencana: "Menambah alat praktikum", penanggungJawab: "Pak Hendra", status: "BERJALAN", pelaksanaan: "Sudah dipesan" }).expect(200);
    const menu = async () => ((await tamu.get("/api/v1/publik/website").expect(200)).body as WebsitePublik).menu.kepuasan;
    await tamu.get("/api/v1/publik/kepuasan").expect(404);
    expect(await menu()).toBe(false);
    await admin.k.put("/api/v1/admin/website/kepuasan").send({ tampil: true }).expect(200);
    const res = await tamu.get("/api/v1/publik/kepuasan").expect(200);
    const [p] = res.body as KepuasanPublik[];
    expect(p).toMatchObject({ semester: "Ganjil 2026/2027", pengisi: 3, peserta: 3 });
    expect(p!.aspek.find((a) => a.nama.startsWith("Sarana"))).toMatchObject({ persen: [0, 0, 0, 100], rencana: "Menambah alat praktikum" });
    expect(res.text).not.toMatch(/Hendra|dipesan|Loket|Kimia|Aisyah|Rekan|UJI-/);
    expect(await menu()).toBe(true);
  });
  it("kaprodi melihat siapa yang belum selesai, tanpa jawabannya", async () => {
    const id = await siap();
    await isi(mhs[0]!, semua, 2);
    const r = await rinci(id);
    expect(r.mahasiswa.map((m) => [m.nim, m.terisi, m.total])).toEqual([["UJI-001", 5, 5], ["UJI-002", 0, 5], ["UJI-003", 0, 4]]);
    const daftar: KuesionerAdmin = (await admin.k.get("/api/v1/admin/kuesioner").expect(200)).body;
    expect(daftar.periode).toMatchObject([{ status: "TERBUKA", terisi: 5, total: 14 }]);
    expect(daftar.persiapan).toEqual([]);
  });
});
