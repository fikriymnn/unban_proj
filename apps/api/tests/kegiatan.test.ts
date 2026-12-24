import type { DokumenPerJenis, DokumenRinci, KegiatanRinci, KegiatanRingkas } from "@pkim/shared";
import { skemaKelas, skemaMataKuliah, skemaTahunAkademik } from "@pkim/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/db.ts";
import { siapkanPenyimpanan } from "../src/layanan/penyimpanan.ts";
import { buatKelas, daftarMataKuliah, simpanMataKuliah } from "../src/layanan/perkuliahan.ts";
import { buatTahunAkademik, daftarTahunAkademik } from "../src/layanan/semester.ts";
import { akun, dosen, kaprodi, klien, kosongkan, mahasiswa } from "./bantuan.ts";
import { type Orang, pdf, pintu } from "./pintu.ts";

let admin: Orang, dsn: Orang, lain: Orang, mhs: Orang;
let idDosen: Record<"admin" | "dsn" | "lain", string>, idMhs: string, kelas: string, ganjil: string, genap: string;

beforeAll(async () => {
  await siapkanPenyimpanan();
  await kosongkan();
  admin = await kaprodi();
  dsn = await dosen();
  lain = await akun("lain@uji.test", { peran: ["DOSEN"], dosen: { nidn: "0000000003" } });
  mhs = await mahasiswa();
  const cari = async (o: Orang) => (await db.dosen.findUniqueOrThrow({ where: { userId: o.id } })).id;
  idDosen = { admin: await cari(admin), dsn: await cari(dsn), lain: await cari(lain) };
  idMhs = (await db.mahasiswa.findUniqueOrThrow({ where: { userId: mhs.id } })).id;
  await buatTahunAkademik(admin.id, skemaTahunAkademik.parse({
    tahunMulai: 2026,
    ganjil: { tanggalMulai: "2026-08-31", tanggalSelesai: "2027-01-15" },
    genap: { tanggalMulai: "2027-02-01", tanggalSelesai: "2027-06-30" },
  }));
  [ganjil, genap] = (await daftarTahunAkademik())[0]!.semester.map((s) => s.id) as [string, string];
  await simpanMataKuliah(admin.id, null, skemaMataKuliah.parse({ kode: "KIM101", nama: "Kimia Dasar", sks: 3, semesterKe: 1 }));
  const [mk] = await daftarMataKuliah();
  kelas = (await buatKelas(admin.id, skemaKelas.parse({ mataKuliahId: mk!.id, semesterId: ganjil, nama: "A", pengampu: [idDosen.dsn] }))).id;
});
beforeEach(async () => {
  await db.dokumen.deleteMany();
  await db.kegiatan.deleteMany();
});
afterAll(() => db.$disconnect());

const isian = (isi: object = {}) => ({
  jenis: "PENELITIAN", judul: "Media reaksi redoks", tahunMulai: 2026, sumberDana: "PERGURUAN_TINGGI", dana: "Rp 7.500.000", status: "BERJALAN",
  ketuaId: idDosen.dsn, anggota: [], mahasiswa: [], ...isi,
});
const buatKegiatan = async (isi: object = {}, o = dsn): Promise<string> => {
  const res = await o.k.post("/api/v1/kegiatan").send(isian(isi));
  expect(res.status, res.text).toBe(201);
  return res.body.id;
};
const baca = async (id: string, o = dsn): Promise<KegiatanRinci> => (await o.k.get(`/api/v1/kegiatan/${id}`).expect(200)).body;
const kirim = (o: Orang, jalur: string, jenis: string, isi: Record<string, string> = {}, file = pdf()) => {
  const r = o.k.post(`/api/v1${jalur}`);
  for (const [k, v] of Object.entries({ jenisId: `jenis-${jenis}`, judul: "Dokumen uji", ...isi })) r.field(k, v);
  return r.attach("file", file, "a.pdf");
};
const upload = async (...a: Parameters<typeof kirim>): Promise<DokumenRinci> => {
  const res = await kirim(...a);
  expect(res.status, res.text).toBe(201);
  return res.body;
};
const verifikasi = async (d: DokumenRinci) =>
  (await admin.k.post(`/api/v1/admin/versi/${d.versi.id}/putusan`).send({ putusan: "VERIFIKASI" }).expect(200)).body as DokumenRinci;

describe("siapa melihat apa", () => {
  it.each([
    ["penelitian-proposal", true],
    ["penelitian-kontrak", false],
    ["penelitian-mahasiswa", false],
    ["dosen-ijazah", false],
    ["dosen-bkd", false],
    ["dosen-pelatihan", true],
    ["prodi-notulen", true],
    ["prodi-mahasiswa", false],
  ])("%s: tertutup sebelum diverifikasi, sesudahnya dosen lain %s dan mahasiswa tidak", async (jenis, bolehDosen) => {
    const modul = jenis.split("-")[0];
    const [o, jalur] =
      modul === "penelitian" ? [dsn, `/kegiatan/${await buatKegiatan()}/dokumen`] : modul === "dosen" ? [dsn, "/dokumen-saya"] : [admin, "/admin/dokumen-prodi"];
    const d = await upload(o, jalur, jenis, { judul: `Bukti ${jenis}`, semesterId: ganjil, ajukan: "ya" });
    expect([await pintu(o, d), await pintu(admin, d), await pintu(lain, d), await pintu(mhs, d)]).toEqual([true, true, false, false]);
    await verifikasi(d);
    expect([await pintu(lain, d), await pintu(mhs, d)]).toEqual([bolehDosen, false]);
    await klien().get(`/api/v1/versi/${d.versi.id}/file`).expect(401);
  });
  it.each(["dosen-ijazah", "penelitian-mahasiswa", "pkm-hadir", "prodi-mahasiswa", "prodi-prestasi"])("%s dikunci rahasia, bahkan bagi admin", async (jenis) => {
    const modul = jenis.split("-")[0];
    const jalur = modul === "dosen" ? "/dokumen-saya" : modul === "prodi" ? "/admin/dokumen-prodi"
      : `/kegiatan/${await buatKegiatan({ jenis: modul === "pkm" ? "PKM" : "PENELITIAN", ketuaId: idDosen.admin }, admin)}/dokumen`;
    const d = await upload(admin, jalur, jenis);
    expect(d).toMatchObject({ akses: "RAHASIA", aksesDikunci: true });
    await admin.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: "INTERNAL" }).expect(409);
  });
  it("data kegiatan, termasuk nama mahasiswanya, hanya terbuka bagi tim dan admin", async () => {
    const id = await buatKegiatan({ mahasiswa: [{ mahasiswaId: idMhs, peran: "Tugas akhir" }] });
    const coba = (o: { k: Orang["k"] }) => [
      o.k.get(`/api/v1/kegiatan/${id}`),
      o.k.put(`/api/v1/kegiatan/${id}`).send(isian({ judul: "Diambil alih", ketuaId: idDosen.lain })),
      o.k.delete(`/api/v1/kegiatan/${id}`),
      o.k.post(`/api/v1/kegiatan/${id}/dokumen`).field("jenisId", "jenis-penelitian-proposal").field("judul", "Titipan").attach("file", pdf(), "a.pdf"),
    ];
    for (const r of coba(lain)) expect((await r).status).toBe(404);
    for (const r of coba(mhs)) expect((await r).status).toBe(403);
    for (const r of coba({ k: klien() })) expect((await r).status).toBe(401);
    for (const jalur of ["/kegiatan?jenis=PENELITIAN", "/kegiatan/pilihan-anggota", "/dokumen-saya", "/semester"]) await mhs.k.get(`/api/v1${jalur}`).expect(403);
    const daftar = async (o: Orang, q = "") => (await o.k.get(`/api/v1/kegiatan?jenis=PENELITIAN${q}`).expect(200)).body.length;
    expect([await daftar(dsn), await daftar(lain), await daftar(admin), await daftar(admin, "&milikSaya=ya")]).toEqual([1, 0, 1, 0]);
    expect((await baca(id)).kegiatan).toMatchObject({ judul: "Media reaksi redoks", dana: 7_500_000, mahasiswa: [{ nim: "UJI-001", peran: "Tugas akhir" }] });
  });
  it("anggota tim ikut membuka dokumen rahasianya, dan kehilangan akses begitu dikeluarkan", async () => {
    const id = await buatKegiatan({ anggota: [idDosen.lain] });
    const d = await upload(dsn, `/kegiatan/${id}/dokumen`, "penelitian-kontrak");
    expect(await pintu(lain, d)).toBe(true);
    await dsn.k.put(`/api/v1/kegiatan/${id}`).send(isian()).expect(204);
    expect(await pintu(lain, d)).toBe(false);
    await lain.k.get(`/api/v1/kegiatan/${id}`).expect(404);
  });
  it("kaprodi yang sudah diganti tidak lagi mengelola dokumen prodi yang dulu di-upload-nya", async () => {
    const lama = await akun("kaprodi-lama@uji.test", { peran: ["ADMIN", "DOSEN"], dosen: { nidn: "0000000009" } });
    const d = await upload(lama, "/admin/dokumen-prodi", "prodi-anggaran", { judul: "Anggaran 2026" });
    expect(await pintu(lama, d)).toBe(true);
    await db.peranPengguna.deleteMany({ where: { userId: lama.id, peran: "ADMIN" } });
    expect(await pintu(lama, d)).toBe(false);
    await lama.k.delete(`/api/v1/dokumen/${d.id}`).expect(404);
    await lama.k.get("/api/v1/admin/dokumen-prodi").expect(403);
    await kirim(lama, "/admin/dokumen-prodi", "prodi-visi").expect(403);
  });
  it("Dokumen saya hanya berisi milik sendiri", async () => {
    await upload(dsn, "/dokumen-saya", "dosen-ijazah", { judul: "Ijazah S2" });
    const isi = async (o: Orang) => ((await o.k.get("/api/v1/dokumen-saya").expect(200)).body as DokumenPerJenis[]).flatMap((x) => x.dokumen.map((d) => d.judul));
    expect([await isi(dsn), await isi(lain), await isi(admin)]).toEqual([["Ijazah S2"], [], []]);
  });
});

describe("data kegiatan", () => {
  const galat = async (isi: object) => {
    const res = await dsn.k.post("/api/v1/kegiatan").send(isian(isi));
    expect(res.status, res.text).toBe(422);
    return res.body.isian as Record<string, string>;
  };
  it("menolak isian yang akan merusak rekap akreditasi", async () => {
    for (const dana of ["", "lima juta", "7,5", "-1", null]) expect(await galat({ dana }), String(dana)).toHaveProperty("dana");
    expect(await galat({ sumberDana: "DALAM_NEGERI" })).toEqual({ namaPendana: "Tulis nama lembaganya" });
    expect(await galat({ ketuaId: null })).toEqual({ anggota: "Pilih minimal satu dosen prodi" });
    expect(await galat({ ketuaId: idDosen.lain })).toEqual({ anggota: "Anda harus tetap ada di tim, sebagai ketua atau anggota" });
    expect(await galat({ mahasiswa: [{ mahasiswaId: idMhs }, { mahasiswaId: idMhs }] })).toHaveProperty("mahasiswa");
    await dsn.k.post("/api/v1/kegiatan").send(isian({ mahasiswa: [{ mahasiswaId: "tidak-ada" }] })).expect(422);
    await dsn.k.post("/api/v1/kegiatan").send(isian({ anggota: ["tidak-ada"] })).expect(422);
    expect(await db.kegiatan.count()).toBe(0);
  });
  it("menerima dana nol, ketua dari luar prodi, dan lembaga pendana", async () => {
    const id = await buatKegiatan({ jenis: "PKM", dana: "0", ketuaId: null, anggota: [idDosen.dsn], sumberDana: "LUAR_NEGERI", namaPendana: "Yayasan Contoh" });
    expect((await baca(id)).kegiatan).toMatchObject({ dana: 0, namaPendana: "Yayasan Contoh", dosen: [{ dosenId: idDosen.dsn, ketua: false }] });
    const mandiri = await buatKegiatan({ sumberDana: "MANDIRI", namaPendana: "Sisa isian lama" });
    expect((await baca(mandiri)).kegiatan.namaPendana).toBeNull();
  });
  it("mengubah tim dan mencatat kolomnya saja, tanpa identitas mahasiswa", async () => {
    const id = await buatKegiatan();
    await dsn.k.put(`/api/v1/kegiatan/${id}`).send(isian({ ketuaId: idDosen.lain, anggota: [idDosen.dsn], mahasiswa: [{ mahasiswaId: idMhs }], dana: 9_000_000 })).expect(204);
    const { kegiatan } = await baca(id);
    expect(kegiatan.dosen.map((d) => [d.dosenId, d.ketua])).toEqual([[idDosen.lain, true], [idDosen.dsn, false]]);
    await dsn.k.put(`/api/v1/kegiatan/${id}`).send(isian({ jenis: "PKM" })).expect(409);
    const riwayat = await db.riwayatAktivitas.findMany({ where: { objekId: id }, orderBy: { id: "asc" } });
    expect(riwayat.map((r) => [r.aksi, (r.rincian as { kolom?: string[] }).kolom])).toEqual([
      ["kegiatan.dibuat", undefined], ["kegiatan.diubah", ["dana", "dosen", "mahasiswa"]],
    ]);
    expect(JSON.stringify(riwayat.map((r) => r.rincian))).not.toMatch(/UJI-001|9000000/);
  });
  it("perubahan bersamaan tetap menyisakan satu ketua", async () => {
    const id = await buatKegiatan({ anggota: [idDosen.lain] });
    const ubah = (ketuaId: string, anggota: string[]) => admin.k.put(`/api/v1/kegiatan/${id}`).send(isian({ ketuaId, anggota }));
    const hasil = await Promise.all([ubah(idDosen.lain, [idDosen.dsn]), ubah(idDosen.admin, [idDosen.dsn]), ubah(idDosen.dsn, [idDosen.admin])]);
    expect(hasil.map((h) => h.status)).toEqual([204, 204, 204]);
    const tim = (await baca(id, admin)).kegiatan.dosen;
    expect([tim.length, tim.filter((d) => d.ketua).length]).toEqual([2, 1]);
  });
  it("hanya ketua atau admin yang menghapus, dan tidak selama masih ada dokumennya", async () => {
    const id = await buatKegiatan({ anggota: [idDosen.lain] });
    await lain.k.delete(`/api/v1/kegiatan/${id}`).expect(403);
    expect([(await baca(id)).bolehHapus, (await baca(id, lain)).bolehHapus]).toEqual([true, false]);
    const d = await upload(lain, `/kegiatan/${id}/dokumen`, "penelitian-laporan");
    await dsn.k.delete(`/api/v1/kegiatan/${id}`).expect(409);
    await dsn.k.delete(`/api/v1/dokumen/${d.id}`).expect(204);
    const rinci = await baca(id);
    expect([rinci.kegiatan.jumlahDokumen, rinci.bolehHapus]).toEqual([0, false]); // masih di tempat sampah
    await dsn.k.delete(`/api/v1/kegiatan/${id}`).expect(409);
    await admin.k.delete(`/api/v1/admin/sampah/${d.id}`).expect(204);
    await dsn.k.delete(`/api/v1/kegiatan/${id}`).expect(204);
    expect(await db.anggotaDosen.count()).toBe(0);
  });
});

describe("dokumen di luar kelas", () => {
  it("jenis dari bagian lain ditolak, jadi ijazah tidak bisa menyusup ke kelas", async () => {
    const id = await buatKegiatan();
    for (const [jalur, jenis] of [
      [`/kelas/${kelas}/dokumen`, "dosen-ijazah"], [`/kegiatan/${id}/dokumen`, "pkm-proposal"], [`/kegiatan/${id}/dokumen`, "rps"],
      ["/dokumen-saya", "prodi-visi"], ["/dokumen-saya", "rps"],
    ] as const) await kirim(dsn, jalur, jenis).expect(404);
    const ijazah = await upload(dsn, "/dokumen-saya", "dosen-ijazah");
    const kelasnya = await dsn.k.post(`/api/v1/dokumen/${ijazah.id}/kelas`).send({ kelasId: kelas });
    const kegiatannya = await dsn.k.post(`/api/v1/dokumen/${ijazah.id}/kegiatan`).send({ kegiatanId: id });
    expect([kelasnya.body.kode, kegiatannya.body.kode]).toEqual(["BEDA_MODUL", "BEDA_MODUL"]);
  });
  it("satu dokumen dipakai di dua penelitian tanpa di-upload ulang", async () => {
    const [satu, dua, pkm] = [await buatKegiatan(), await buatKegiatan({ judul: "Penelitian kedua" }), await buatKegiatan({ jenis: "PKM" })];
    const file = pdf();
    const d = await upload(dsn, `/kegiatan/${satu}/dokumen`, "penelitian-publikasi", { judul: "Artikel redoks" }, file);
    const sama = await kirim(dsn, `/kegiatan/${dua}/dokumen`, "penelitian-publikasi", {}, file).expect(409);
    expect(sama.body.dokumenSama).toEqual({ id: d.id, judul: "Artikel redoks", bisaDipakai: true });
    expect((await kirim(dsn, `/kegiatan/${pkm}/dokumen`, "pkm-publikasi", {}, file)).body.dokumenSama.bisaDipakai).toBe(false);
    await dsn.k.post(`/api/v1/dokumen/${d.id}/kegiatan`).send({ kegiatanId: pkm }).expect(409);
    const dipakai = await dsn.k.post(`/api/v1/dokumen/${d.id}/kegiatan`).send({ kegiatanId: dua }).expect(200);
    expect(dipakai.body.kegiatan.map((k: KegiatanRingkas) => k.judul).sort()).toEqual(["Media reaksi redoks", "Penelitian kedua"]);
    await lain.k.delete(`/api/v1/dokumen/${d.id}/kegiatan/${dua}`).expect(404);
    await dsn.k.delete(`/api/v1/dokumen/${d.id}/kegiatan/${satu}`).expect(204);
    expect((await dsn.k.delete(`/api/v1/dokumen/${d.id}/kegiatan/${dua}`)).body.kode).toBe("KAITAN_TERAKHIR");
    expect((await dsn.k.get(`/api/v1/dokumen/${d.id}`)).body.kegiatan).toHaveLength(1);
  });
  it("BKD wajib punya semester, bisa dibetulkan, dan ikut tersaring", async () => {
    expect((await kirim(dsn, "/dokumen-saya", "dosen-bkd").expect(422)).body.isian).toEqual({ semesterId: "Pilih semester" });
    await kirim(dsn, "/dokumen-saya", "dosen-bkd", { semesterId: "tidak-ada" }).expect(404);
    const d = await upload(dsn, "/dokumen-saya", "dosen-bkd", { semesterId: ganjil });
    const cari = async (q: object) => (await dsn.k.get("/api/v1/dokumen").query(q).expect(200)).body.jumlah;
    expect([await cari({ semesterId: ganjil }), await cari({ semesterId: genap }), await cari({ modul: "DOSEN" }), await cari({ modul: "PKM" })]).toEqual([1, 0, 1, 0]);
    const ubah = await dsn.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: d.akses, semesterId: genap }).expect(200);
    expect(ubah.body.semester.jenis).toBe("GENAP");
    expect((await dsn.k.get("/api/v1/dokumen/pilihan")).body.semester.map((s: { id: string }) => s.id)).toEqual([genap]);
    // Jenis yang tidak per semester mengabaikannya
    expect((await upload(dsn, "/dokumen-saya", "dosen-pelatihan", { semesterId: ganjil })).semester).toBeNull();
  });
  it("DOI menjadi link, dan link yang bisa menjalankan skrip ditolak", async () => {
    const jalur = `/kegiatan/${await buatKegiatan()}/dokumen`;
    const d = await upload(dsn, jalur, "penelitian-publikasi", { tautan: "doi: 10.1000/contoh.123" });
    expect(d.tautan).toBe("https://doi.org/10.1000/contoh.123");
    for (const tautan of ["javascript:alert(1)", "data:text/html,x", "www.contoh.test", "10.1000"]) {
      expect((await kirim(dsn, jalur, "penelitian-publikasi", { tautan }).expect(422)).body.isian, tautan).toHaveProperty("tautan", expect.stringContaining("Tulis link lengkap"));
      await dsn.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: d.akses, tautan }).expect(422);
    }
    const ubah = async (isi: object) => (await dsn.k.patch(`/api/v1/dokumen/${d.id}`).send({ judul: d.judul, akses: d.akses, ...isi }).expect(200)).body.tautan;
    expect([await ubah({}), await ubah({ tautan: "" })]).toEqual([d.tautan, null]); // tidak dikirim berarti tidak berubah
  });
  it("sifat jenis dokumen mengikuti modulnya, dan modulnya tetap", async () => {
    const isi = {
      modul: "PENELITIAN", nama: "Etik penelitian", daftarPeriksa: true, perSemester: true, terlihatMahasiswa: true,
      aksesBawaan: "INTERNAL", selaluRahasia: false, aktif: true, kriteria: [7],
    };
    const jenis = (await admin.k.post("/api/v1/admin/jenis-dokumen").send(isi).expect(201)).body.find((j: { nama: string }) => j.nama === isi.nama);
    expect(jenis).toMatchObject({ daftarPeriksa: false, perSemester: false, terlihatMahasiswa: false });
    await admin.k.put(`/api/v1/admin/jenis-dokumen/${jenis.id}`).send({ ...isi, modul: "DOSEN" }).expect(409);
    await admin.k.post("/api/v1/admin/jenis-dokumen").send(isi).expect(409);
    await admin.k.post("/api/v1/admin/jenis-dokumen").send({ ...isi, modul: "PKM" }).expect(201); // nama sama di bagian lain
    expect((await dsn.k.get(`/api/v1/kelas/${kelas}`)).body.kelas.wajib).toBe(6);
  });
});
