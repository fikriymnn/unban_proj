import {
  nomorElemen, skemaBuktiTambahan, skemaEksporDkps, skemaEksporZip, skemaNilaiElemen, skemaPengaturanAkreditasi,
  DAFTAR_ASPEK, skemaBukaKuesioner, skemaNilaiDiumumkan, skemaPertanyaan, skemaPesertaKelas, skemaRencanaKepuasan, skemaTutupKuesioner,
  DAFTAR_STATUS_SURAT, skemaArsipSurat, skemaAgenda, skemaBatalkanSurat, skemaCariMasuk, skemaDosenWebsite, skemaHalamanWebsite, skemaKurikulumWebsite, skemaPengaturanWebsite, skemaPutusanBerita, skemaTampil, skemaUrutanDosen, skemaCariNomor, skemaCatatNomor, skemaDefinisiIsian, skemaJenisDokumen, skemaJenisSurat, skemaKelas, skemaKembalikanSurat,
  skemaMataKuliah, skemaNomorTerakhir, skemaPengaturanNomor, skemaPengguna, skemaPutusan, skemaRentang, skemaSetujuiSurat, skemaStatusAkun,
  skemaSuratMasuk, skemaTahunAkademik, skemaTerbitkanSurat, skemaTindakLanjut, skemaUbahKelas, skemaUbahNomor, skemaUploadBaru,
} from "@pkim/shared";
import { Router } from "express";
import { z } from "zod";
import * as bukti from "../../layanan/bukti.ts";
import * as ekspor from "../../layanan/ekspor.ts";
import * as dokumen from "../../layanan/dokumen.ts";
import * as kuesioner from "../../layanan/kuesioner.ts";
import * as nomor from "../../layanan/nomor-surat.ts";
import * as pengguna from "../../layanan/pengguna.ts";
import * as kuliah from "../../layanan/perkuliahan.ts";
import { daftarRiwayat } from "../../layanan/riwayat.ts";
import * as semester from "../../layanan/semester.ts";
import * as surat from "../../layanan/surat.ts";
import * as masuk from "../../layanan/surat-masuk.ts";
import * as template from "../../layanan/template-surat.ts";
import { agendaAkanDatang, agendaLewat, hapusAgenda, simpanAgenda } from "../../layanan/agenda.ts";
import * as berita from "../../layanan/berita.ts";
import * as website from "../../layanan/website.ts";
import { keadaanCadangan } from "../../layanan/cadangan.ts";
import { kirimFile } from "../../middleware/kirim-file.ts";
import { denganUpload } from "../../middleware/upload.ts";

/** Dipasang di app.ts di balik wajibPeran("ADMIN"), jadi rute baru di sini otomatis khusus admin. */
export const ruteAdmin = Router();

ruteAdmin.get("/pengguna", async (_req, res) => {
  res.json(await pengguna.daftarPengguna());
});
ruteAdmin.post("/pengguna", async (req, res) => {
  res.status(201).json(await pengguna.buatPengguna(res.locals.pengguna.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.get("/pengguna/:id", async (req, res) => {
  res.json(await pengguna.ambilPengguna(req.params.id));
});
ruteAdmin.put("/pengguna/:id", async (req, res) => {
  res.json(await pengguna.ubahPengguna(res.locals.pengguna.id, req.params.id, skemaPengguna.parse(req.body)));
});
ruteAdmin.put("/pengguna/:id/status", async (req, res) => {
  const { aktif } = skemaStatusAkun.parse(req.body);
  res.json(await pengguna.aturStatusAkun(res.locals.pengguna.id, req.params.id, aktif));
});
ruteAdmin.post("/pengguna/:id/tautan-sandi", async (req, res) => {
  res.status(201).json(await pengguna.tautanSandiBaru(res.locals.pengguna.id, req.params.id));
});

ruteAdmin.get("/tahun-akademik", async (_req, res) => {
  res.json(await semester.daftarTahunAkademik());
});
ruteAdmin.post("/tahun-akademik", async (req, res) => {
  await semester.buatTahunAkademik(res.locals.pengguna.id, skemaTahunAkademik.parse(req.body));
  res.status(201).json(await semester.daftarTahunAkademik());
});
ruteAdmin.put("/semester/:id", async (req, res) => {
  await semester.ubahSemester(res.locals.pengguna.id, req.params.id, skemaRentang.parse(req.body));
  res.json(await semester.daftarTahunAkademik());
});
ruteAdmin.post("/semester/:id/aktifkan", async (req, res) => {
  await semester.aktifkanSemester(res.locals.pengguna.id, req.params.id);
  res.json(await semester.daftarTahunAkademik());
});

ruteAdmin.get("/dosen", async (_req, res) => {
  res.json(await kuliah.daftarDosenAktif());
});
ruteAdmin.get("/mata-kuliah", async (_req, res) => {
  res.json(await kuliah.daftarMataKuliah());
});
ruteAdmin.post("/mata-kuliah", async (req, res) => {
  await kuliah.simpanMataKuliah(res.locals.pengguna.id, null, skemaMataKuliah.parse(req.body));
  res.status(201).json(await kuliah.daftarMataKuliah());
});
ruteAdmin.put("/mata-kuliah/:id", async (req, res) => {
  await kuliah.simpanMataKuliah(res.locals.pengguna.id, req.params.id, skemaMataKuliah.parse(req.body));
  res.json(await kuliah.daftarMataKuliah());
});
ruteAdmin.delete("/mata-kuliah/:id", async (req, res) => {
  await kuliah.hapusMataKuliah(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});

ruteAdmin.post("/kelas", async (req, res) => {
  res.status(201).json(await kuliah.buatKelas(res.locals.pengguna.id, skemaKelas.parse(req.body)));
});
ruteAdmin.put("/kelas/:id", async (req, res) => {
  await kuliah.ubahKelas(res.locals.pengguna.id, req.params.id, skemaUbahKelas.parse(req.body));
  res.status(204).end();
});
ruteAdmin.delete("/kelas/:id", async (req, res) => {
  await kuliah.hapusKelas(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});

ruteAdmin.get("/kelas/:id/peserta", async (req, res) => {
  res.json(await kuesioner.pesertaKelas(req.params.id));
});
ruteAdmin.put("/kelas/:id/peserta", async (req, res) => {
  res.json(await kuesioner.aturPeserta(res.locals.pengguna.id, req.params.id, skemaPesertaKelas.parse(req.body).mahasiswaId));
});
ruteAdmin.put("/kelas/:id/nilai-diumumkan", async (req, res) => {
  await kuesioner.tandaiNilai(res.locals.pengguna.id, req.params.id, skemaNilaiDiumumkan.parse(req.body).diumumkan);
  res.status(204).end();
});

ruteAdmin.get("/pertanyaan-kuesioner", async (_req, res) => {
  res.json(await kuesioner.daftarPertanyaan());
});
ruteAdmin.put("/pertanyaan-kuesioner", async (req, res) => {
  res.json(await kuesioner.simpanPertanyaan(res.locals.pengguna.id, skemaPertanyaan.parse(req.body).pertanyaan));
});
ruteAdmin.get("/kuesioner", async (_req, res) => {
  res.json(await kuesioner.daftarKuesioner());
});
ruteAdmin.post("/kuesioner", async (req, res) => {
  res.status(201).json(await kuesioner.bukaKuesioner(res.locals.pengguna.id, skemaBukaKuesioner.parse(req.body)));
});
ruteAdmin.get("/kuesioner/:id", async (req, res) => {
  res.json(await kuesioner.rinciPeriode(req.params.id));
});
ruteAdmin.put("/kuesioner/:id", async (req, res) => {
  res.json(await kuesioner.ubahTutup(res.locals.pengguna.id, req.params.id, skemaTutupKuesioner.parse(req.body).tutup));
});
ruteAdmin.delete("/kuesioner/:id", async (req, res) => {
  await kuesioner.batalkanKuesioner(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});
ruteAdmin.post("/kuesioner/:id/tutup", async (req, res) => {
  res.json(await kuesioner.tutupSekarang(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.post("/kuesioner/:id/terbitkan", async (req, res) => {
  res.json(await kuesioner.terbitkanHasil(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.put("/kuesioner/:id/tindak-lanjut/:aspek", async (req, res) => {
  const aspek = z.enum(DAFTAR_ASPEK).parse(req.params.aspek);
  res.json(await kuesioner.simpanRencana(res.locals.pengguna.id, req.params.id, aspek, skemaRencanaKepuasan.parse(req.body)));
});

ruteAdmin.get("/bukti", async (_req, res) => {
  res.json(await bukti.petaBukti(res.locals.pengguna));
});
ruteAdmin.put("/bukti/pengaturan", async (req, res) => {
  res.json(await bukti.aturAkreditasi(res.locals.pengguna.id, skemaPengaturanAkreditasi.parse(req.body)));
});
ruteAdmin.get("/bukti/:nomor", async (req, res) => {
  res.json(await bukti.rinciElemen(res.locals.pengguna, nomorElemen.parse(req.params.nomor)));
});
ruteAdmin.put("/bukti/:nomor", async (req, res) => {
  res.json(await bukti.nilaiElemen(res.locals.pengguna, nomorElemen.parse(req.params.nomor), skemaNilaiElemen.parse(req.body)));
});
ruteAdmin.post("/bukti/:nomor/dokumen", async (req, res) => {
  res.status(201).json(await bukti.tambahBukti(res.locals.pengguna, nomorElemen.parse(req.params.nomor), skemaBuktiTambahan.parse(req.body).dokumenId));
});
ruteAdmin.delete("/bukti/:nomor/dokumen/:id", async (req, res) => {
  res.json(await bukti.lepasBukti(res.locals.pengguna, nomorElemen.parse(req.params.nomor), req.params.id));
});
ruteAdmin.get("/ekspor", async (req, res) => {
  res.json(await ekspor.isiEkspor(res.locals.pengguna, skemaEksporDkps.parse(req.query).ts));
});
ruteAdmin.get("/ekspor/dkps", async (req, res) => {
  const { isi, nama } = await ekspor.eksporDkps(res.locals.pengguna, skemaEksporDkps.parse(req.query).ts);
  res.attachment(nama).type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(isi);
});
ruteAdmin.get("/ekspor/bukti", async (req, res) => {
  await ekspor.alirkanBukti(res.locals.pengguna, skemaEksporZip.parse(req.query), res);
});

ruteAdmin.get("/kriteria", async (_req, res) => {
  res.json(await kuliah.daftarKriteria());
});
ruteAdmin.get("/jenis-dokumen", async (_req, res) => {
  res.json(await kuliah.daftarJenis());
});
ruteAdmin.post("/jenis-dokumen", async (req, res) => {
  await kuliah.simpanJenis(res.locals.pengguna.id, null, skemaJenisDokumen.parse(req.body));
  res.status(201).json(await kuliah.daftarJenis());
});
ruteAdmin.put("/jenis-dokumen/:id", async (req, res) => {
  await kuliah.simpanJenis(res.locals.pengguna.id, req.params.id, skemaJenisDokumen.parse(req.body));
  res.json(await kuliah.daftarJenis());
});

ruteAdmin.get("/dokumen-prodi", async (_req, res) => {
  res.json(await dokumen.dokumenProdi(res.locals.pengguna));
});
ruteAdmin.post("/dokumen-prodi", async (req, res) => {
  const p = res.locals.pengguna;
  const hasil = await denganUpload(req, (isian, file) => dokumen.buatDokumen(p, { modul: "PRODI" }, skemaUploadBaru.parse(isian), file));
  res.status(201).json(hasil);
});
ruteAdmin.get("/perlu-diperiksa", async (_req, res) => {
  res.json(await dokumen.antreanPeriksa(res.locals.pengguna));
});
ruteAdmin.post("/versi/:id/putusan", async (req, res) => {
  res.json(await dokumen.putuskan(res.locals.pengguna, req.params.id, skemaPutusan.parse(req.body)));
});
ruteAdmin.get("/sampah", async (_req, res) => {
  res.json(await dokumen.daftarSampah());
});
ruteAdmin.post("/sampah/:id/pulihkan", async (req, res) => {
  await dokumen.pulihkanDokumen(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.delete("/sampah/:id", async (req, res) => {
  await dokumen.hapusPermanen(res.locals.pengguna, req.params.id);
  res.status(204).end();
});

ruteAdmin.get("/surat", async (req, res) => {
  const { status } = z.object({ status: z.enum(DAFTAR_STATUS_SURAT).optional() }).parse(req.query);
  res.json(await surat.daftarSurat(res.locals.pengguna, { semua: true, ...(status && { status: [status] }) }));
});
ruteAdmin.get("/surat/:id/pratinjau", async (req, res) => {
  const pdf = await surat.pratinjau(res.locals.pengguna, req.params.id);
  res.type("application/pdf").setHeader("Content-Disposition", 'inline; filename="pratinjau.pdf"').send(pdf);
});
ruteAdmin.post("/surat/:id/setujui", async (req, res) => {
  res.json(await surat.setujuiSurat(res.locals.pengguna, req.params.id, skemaSetujuiSurat.parse(req.body).sidik));
});
ruteAdmin.post("/surat/:id/kembalikan", async (req, res) => {
  res.json(await surat.kembalikanSurat(res.locals.pengguna, req.params.id, skemaKembalikanSurat.parse(req.body).catatan));
});
ruteAdmin.post("/surat/:id/buat-file", async (req, res) => {
  res.json(await surat.buatUlangFile(res.locals.pengguna, req.params.id));
});
ruteAdmin.post("/surat/:id/terbitkan", async (req, res) => {
  const p = res.locals.pengguna;
  res.json(await denganUpload(req, (isian, file) => surat.terbitkanSurat(p, req.params.id, skemaTerbitkanSurat.parse(isian), file)));
});
ruteAdmin.post("/surat/:id/batalkan", async (req, res) => {
  res.json(await surat.batalkanSurat(res.locals.pengguna, req.params.id, skemaBatalkanSurat.parse(req.body).alasan));
});

ruteAdmin.get("/jenis-surat", async (_req, res) => {
  res.json(await template.daftarJenisSurat());
});
ruteAdmin.post("/jenis-surat", async (req, res) => {
  res.status(201).json(await template.simpanJenisSurat(res.locals.pengguna.id, null, skemaJenisSurat.parse(req.body)));
});
ruteAdmin.get("/jenis-surat/:id", async (req, res) => {
  res.json(await template.bacaJenisSurat(req.params.id));
});
ruteAdmin.put("/jenis-surat/:id", async (req, res) => {
  res.json(await template.simpanJenisSurat(res.locals.pengguna.id, req.params.id, skemaJenisSurat.parse(req.body)));
});
ruteAdmin.get("/jenis-surat/:id/template", async (req, res, next) => {
  kirimFile(req, res, next, await template.fileTemplate(req.params.id));
});
ruteAdmin.post("/jenis-surat/:id/template", async (req, res) => {
  const { id } = res.locals.pengguna;
  res.json(await denganUpload(req, (_isian, file) => template.gantiTemplate(id, req.params.id, file)));
});
ruteAdmin.put("/jenis-surat/:id/isian", async (req, res) => {
  res.json(await template.aturIsian(res.locals.pengguna.id, req.params.id, skemaDefinisiIsian.parse(req.body)));
});

ruteAdmin.put("/jenis-surat/:id/arsip", async (req, res) => {
  res.json(await template.aturArsip(res.locals.pengguna.id, req.params.id, skemaArsipSurat.parse(req.body)));
});

ruteAdmin.get("/buku-nomor", async (req, res) => {
  res.json(await nomor.bukuNomor(skemaCariNomor.parse(req.query)));
});
ruteAdmin.get("/buku-nomor/ekspor", async (req, res) => {
  const { isi, nama } = await nomor.eksporBuku(res.locals.pengguna.id, skemaCariNomor.parse(req.query));
  res.attachment(nama).type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(isi);
});
ruteAdmin.post("/buku-nomor", async (req, res) => {
  res.status(201).json(await nomor.catatNomor(res.locals.pengguna.id, skemaCatatNomor.parse(req.body)));
});
ruteAdmin.put("/buku-nomor/:id", async (req, res) => {
  res.json(await nomor.ubahNomor(res.locals.pengguna.id, req.params.id, skemaUbahNomor.parse(req.body)));
});
ruteAdmin.post("/buku-nomor/:id/batalkan", async (req, res) => {
  res.json(await nomor.batalkanNomor(res.locals.pengguna.id, req.params.id, skemaBatalkanSurat.parse(req.body).alasan));
});

ruteAdmin.get("/surat-masuk", async (req, res) => {
  res.json(await masuk.daftarSuratMasuk(skemaCariMasuk.parse(req.query)));
});
ruteAdmin.post("/surat-masuk", async (req, res) => {
  const { id } = res.locals.pengguna;
  res.status(201).json(await denganUpload(req, (isian, file) => masuk.catatSuratMasuk(id, skemaSuratMasuk.parse(isian), file)));
});
ruteAdmin.get("/surat-masuk/file/:id", async (req, res, next) => {
  kirimFile(req, res, next, await masuk.bukaFileMasuk(res.locals.pengguna.id, req.params.id));
});
ruteAdmin.get("/surat-masuk/:id", async (req, res) => {
  res.json(await masuk.bacaSuratMasuk(req.params.id));
});
ruteAdmin.put("/surat-masuk/:id", async (req, res) => {
  res.json(await masuk.ubahSuratMasuk(res.locals.pengguna.id, req.params.id, skemaSuratMasuk.parse(req.body)));
});
ruteAdmin.post("/surat-masuk/:id/file", async (req, res) => {
  const { id } = res.locals.pengguna;
  res.json(await denganUpload(req, (_isian, file) => masuk.gantiFileMasuk(id, req.params.id, file)));
});
ruteAdmin.put("/surat-masuk/:id/tindak-lanjut", async (req, res) => {
  res.json(await masuk.tindakLanjuti(res.locals.pengguna.id, req.params.id, skemaTindakLanjut.parse(req.body)));
});
ruteAdmin.delete("/surat-masuk/:id", async (req, res) => {
  await masuk.pindahSampah(res.locals.pengguna.id, req.params.id, true);
  res.status(204).end();
});
ruteAdmin.post("/surat-masuk/:id/pulihkan", async (req, res) => {
  await masuk.pindahSampah(res.locals.pengguna.id, req.params.id, false);
  res.status(204).end();
});

ruteAdmin.get("/nomor-surat", async (_req, res) => {
  res.json(await nomor.bacaPengaturanNomor());
});
ruteAdmin.put("/nomor-surat", async (req, res) => {
  res.json(await nomor.aturFormatNomor(res.locals.pengguna.id, skemaPengaturanNomor.parse(req.body)));
});
ruteAdmin.put("/nomor-surat/terakhir", async (req, res) => {
  res.json(await nomor.aturNomorTerakhir(res.locals.pengguna.id, skemaNomorTerakhir.parse(req.body)));
});

ruteAdmin.post("/berita/:id/putusan", async (req, res) => {
  res.json(await berita.putuskanBerita(res.locals.pengguna, req.params.id, skemaPutusanBerita.parse(req.body)));
});
ruteAdmin.get("/sampah-berita", async (_req, res) => {
  res.json(await berita.sampahBerita());
});
ruteAdmin.post("/sampah-berita/:id/pulihkan", async (req, res) => {
  await berita.pulihkanBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});
ruteAdmin.delete("/sampah-berita/:id", async (req, res) => {
  await berita.hapusBerita(res.locals.pengguna, req.params.id);
  res.status(204).end();
});

ruteAdmin.get("/agenda", async (_req, res) => {
  const [akanDatang, lewat] = await Promise.all([agendaAkanDatang(), agendaLewat()]);
  res.json({ akanDatang, lewat });
});
ruteAdmin.post("/agenda", async (req, res) => {
  await simpanAgenda(res.locals.pengguna.id, null, skemaAgenda.parse(req.body));
  res.status(204).end();
});
ruteAdmin.put("/agenda/:id", async (req, res) => {
  await simpanAgenda(res.locals.pengguna.id, req.params.id, skemaAgenda.parse(req.body));
  res.status(204).end();
});
ruteAdmin.delete("/agenda/:id", async (req, res) => {
  await hapusAgenda(res.locals.pengguna.id, req.params.id);
  res.status(204).end();
});

ruteAdmin.get("/website", async (_req, res) => {
  res.json(await website.bacaWebsite());
});
ruteAdmin.put("/website/pengaturan", async (req, res) => {
  res.json(await website.aturWebsite(res.locals.pengguna.id, skemaPengaturanWebsite.parse(req.body)));
});
ruteAdmin.put("/website/kurikulum", async (req, res) => {
  res.json(await website.aturKurikulum(res.locals.pengguna.id, skemaKurikulumWebsite.parse(req.body)));
});
ruteAdmin.put("/website/dokumen", async (req, res) => {
  res.json(await website.aturDokumenWebsite(res.locals.pengguna.id, skemaTampil.parse(req.body).tampil));
});
ruteAdmin.put("/website/kepuasan", async (req, res) => {
  res.json(await website.aturKepuasanWebsite(res.locals.pengguna.id, skemaTampil.parse(req.body).tampil));
});
ruteAdmin.put("/website/urutan-dosen", async (req, res) => {
  res.json(await website.urutkanDosen(res.locals.pengguna.id, skemaUrutanDosen.parse(req.body).dosenId));
});
ruteAdmin.put("/website/dosen/:id", async (req, res) => {
  res.json(await website.aturDosen(res.locals.pengguna.id, req.params.id, skemaDosenWebsite.parse(req.body)));
});
ruteAdmin.get("/website/halaman/:alamat", async (req, res) => {
  res.json(await website.bacaHalaman(req.params.alamat));
});
ruteAdmin.put("/website/halaman/:alamat", async (req, res) => {
  res.json(await website.simpanHalaman(res.locals.pengguna, req.params.alamat, skemaHalamanWebsite.parse(req.body)));
});
ruteAdmin.post("/website/halaman/:alamat/tarik", async (req, res) => {
  res.json(await website.tarikHalaman(res.locals.pengguna, req.params.alamat));
});
ruteAdmin.delete("/website/halaman/:alamat/draf", async (req, res) => {
  res.json(await website.buangDraf(res.locals.pengguna, req.params.alamat));
});

ruteAdmin.get("/cadangan", async (_req, res) => {
  res.json(await keadaanCadangan());
});
ruteAdmin.get("/riwayat", async (req, res) => {
  const { sebelum } = z.object({ sebelum: z.string().regex(/^\d{1,18}$/).transform(BigInt).optional() }).parse(req.query);
  res.json(await daftarRiwayat(sebelum));
});
