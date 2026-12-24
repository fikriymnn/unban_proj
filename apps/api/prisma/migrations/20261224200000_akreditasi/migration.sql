-- AlterTable
ALTER TABLE `Dokumen` ADD COLUMN `mediaPublikasi` ENUM('JURNAL_NASIONAL', 'JURNAL_TERAKREDITASI', 'JURNAL_INTERNASIONAL', 'JURNAL_BEREPUTASI', 'SEMINAR_WILAYAH', 'SEMINAR_NASIONAL', 'SEMINAR_INTERNASIONAL', 'MEDIA_WILAYAH', 'MEDIA_NASIONAL', 'MEDIA_INTERNASIONAL') NULL,
    ADD COLUMN `tahunTerbit` INTEGER NULL;

-- AlterTable
ALTER TABLE `JenisDokumen` ADD COLUMN `publikasi` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `ElemenAkreditasi` (
    `nomor` INTEGER NOT NULL,
    `kriteriaNomor` INTEGER NOT NULL,
    `nama` VARCHAR(200) NOT NULL,
    `bukti` TEXT NOT NULL,
    `halaman` INTEGER NOT NULL,
    `penilaian` ENUM('CUKUP', 'BELUM_BERLAKU') NULL,
    `dinilaiDari` JSON NULL,
    `catatan` TEXT NULL,

    PRIMARY KEY (`nomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JenisElemen` (
    `jenisId` VARCHAR(191) NOT NULL,
    `elemenNomor` INTEGER NOT NULL,

    PRIMARY KEY (`jenisId`, `elemenNomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DokumenElemen` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `elemenNomor` INTEGER NOT NULL,

    PRIMARY KEY (`dokumenId`, `elemenNomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PengaturanAkreditasi` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `tanggalPengajuan` DATE NULL,
    `targetBukti` DATE NULL,
    `tsMulai` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ElemenAkreditasi` ADD CONSTRAINT `ElemenAkreditasi_kriteriaNomor_fkey` FOREIGN KEY (`kriteriaNomor`) REFERENCES `KriteriaAkreditasi`(`nomor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JenisElemen` ADD CONSTRAINT `JenisElemen_jenisId_fkey` FOREIGN KEY (`jenisId`) REFERENCES `JenisDokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JenisElemen` ADD CONSTRAINT `JenisElemen_elemenNomor_fkey` FOREIGN KEY (`elemenNomor`) REFERENCES `ElemenAkreditasi`(`nomor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenElemen` ADD CONSTRAINT `DokumenElemen_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenElemen` ADD CONSTRAINT `DokumenElemen_elemenNomor_fkey` FOREIGN KEY (`elemenNomor`) REFERENCES `ElemenAkreditasi`(`nomor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data acuan: 65 elemen Laporan Evaluasi Diri, Buku 3 LAMDIK IAPSK 3.0 program sarjana. Ringkasan buktinya ditulis ulang.
INSERT INTO `ElemenAkreditasi` (`nomor`, `kriteriaNomor`, `halaman`, `nama`, `bukti`) VALUES
  (1, 1, 4, 'Ketepatan rumusan visi keilmuan', 'Rumusan visi keilmuan di kurikulum, peta jalan penelitian, dan rencana kerja tahunan; rumusan visi fakultas dan universitas di renstra dan renop.'),
  (2, 1, 4, 'Sosialisasi dan pemahaman visi keilmuan', 'Dokumen atau notulen sosialisasi; publikasi seperti flyer, media sosial, dan website; hasil survei pemahaman; rencana atau laporan tindak lanjutnya.'),
  (3, 1, 5, 'Peran visi keilmuan dalam tridharma', 'Kurikulum yang dirancang berdasarkan visi keilmuan; RPS yang merujuk ke visi; laporan penelitian dan PkM yang selaras.'),
  (4, 1, 6, 'Evaluasi dan tindak lanjut kriteria visi keilmuan', 'Hasil evaluasi elemen 1 sampai 3 dan tindak lanjut yang sudah diambil.'),
  (5, 2, 6, 'Keberadaan tata pamong', 'Statuta dan SOTK; bagan struktur organisasi; uraian tugas tiap jabatan; pedoman rekrutmen dan penempatan; laporan kinerja berkala; laman resmi yang memuat struktur organisasi.'),
  (6, 2, 7, 'Pelaksanaan tata kelola', 'Statuta dan SOTK; rencana strategis dan operasional; pembagian peran di setiap unit; laporan program kerja dan anggaran; kebijakan pengawasan dan audit; laporan evaluasi kinerja.'),
  (7, 2, 8, 'Kerja sama tridharma', 'MoU, MoA, dan dokumen pelaksanaan kerja sama untuk pendidikan, penelitian, dan PkM, beserta laporan pelaksanaannya.'),
  (8, 2, 9, 'Evaluasi dan tindak lanjut kriteria tata pamong', 'Hasil evaluasi elemen 5 sampai 7 dan tindak lanjut yang sudah diambil.'),
  (9, 3, 9, 'Pelaksanaan penerimaan mahasiswa baru', 'Panduan pendaftaran online; dokumen verifikasi berkas calon mahasiswa; laporan hasil seluruh tahapan seleksi.'),
  (10, 3, 10, 'Kualitas input mahasiswa', 'Laporan seleksi nasional dan mandiri; persyaratan dan kriteria seleksi; bukti prestasi calon mahasiswa; kebijakan daya tampung prodi.'),
  (11, 3, 11, 'Rasio dosen terhadap mahasiswa', 'Data jumlah dosen, mahasiswa, dan rasionya; standar rasio di kampus; evaluasi beban kerja dosen dan jumlah mahasiswa bimbingan.'),
  (12, 3, 11, 'Layanan mahasiswa', 'Kebijakan dan prosedur layanan; buku panduan mahasiswa; standar pelayanan minimum.'),
  (13, 3, 12, 'Perlindungan mahasiswa', 'Kebijakan tentang perundungan, pelecehan seksual, dan intoleransi; rekap sosialisasi dan pelatihannya; bukti adanya sistem pelaporan.'),
  (14, 3, 13, 'Prestasi akademik dan non-akademik mahasiswa', 'Sertifikat atau piagam prestasi; portofolio prestasi; laporan kegiatan dan prestasi mahasiswa.'),
  (15, 3, 14, 'Karya inovatif dan publikasi mahasiswa', 'Buku ber-ISBN atau book chapter, paten, artikel di jurnal terakreditasi minimal Sinta 5, atau karya seni yang dipamerkan.'),
  (16, 3, 15, 'Kepuasan mahasiswa', 'Kuesioner dan laporan hasilnya untuk pengajaran dosen, layanan administrasi, dan fasilitas.'),
  (17, 3, 16, 'Evaluasi dan tindak lanjut kriteria mahasiswa', 'Hasil evaluasi elemen 9 sampai 16 dan tindak lanjut yang sudah diambil.'),
  (18, 4, 16, 'Seleksi dosen dan tenaga kependidikan', 'Analisis kebutuhan SDM; publikasi lowongan; soal, form wawancara, dan rubrik microteaching; pengumuman hasil; prosedur banding; laporan evaluasi rekrutmen.'),
  (19, 4, 17, 'Kualifikasi dan jabatan akademik dosen', 'Ijazah dan transkrip pendidikan tertinggi; SK jabatan akademik.'),
  (20, 4, 18, 'Beban kerja dosen', 'Laporan BKD; jadwal mengajar semester ganjil dan genap; rekap BKD prodi.'),
  (21, 4, 19, 'Pengakuan kepakaran dosen', 'Sertifikat atau surat keterangan sebagai pembicara, dosen tamu, editor, mitra bestari, atau narasumber; penghargaan; daftar kegiatan ilmiah.'),
  (22, 4, 20, 'Pengembangan kompetensi dosen', 'Bukti postdoc; sertifikat pelatihan atau sertifikasi profesional; workshop minimal 32 jam; sertifikat kompetensi BNSP atau internasional.'),
  (23, 4, 20, 'Pengembangan kompetensi tenaga kependidikan', 'Ijazah terakhir; sertifikat kompetensi; sertifikat workshop atau pelatihan minimal 16 jam yang sesuai bidangnya.'),
  (24, 4, 21, 'Evaluasi dan tindak lanjut kriteria dosen dan tenaga kependidikan', 'Hasil evaluasi elemen 18 sampai 23 dan tindak lanjut yang sudah diambil.'),
  (25, 5, 22, 'Perencanaan dan pengelolaan keuangan', 'SK tim perencana anggaran; RAPB; rencana kerja dan anggaran; laporan realisasi anggaran.'),
  (26, 5, 23, 'Penggunaan anggaran', 'Laporan realisasi anggaran satu tahun, termasuk untuk pendidikan, penelitian, dan PkM di prodi.'),
  (27, 5, 23, 'Sarana dan prasarana utama pendidikan', 'Daftar inventaris gedung, ruang kelas, laboratorium, dan perpustakaan; laporan kondisinya; laporan akses dan pemanfaatannya, termasuk bagi penyandang disabilitas.'),
  (28, 5, 24, 'Teknologi informasi', 'Daftar perangkat TI; laporan kondisi dan pemeliharaannya; panduan penggunaan dan keamanan TI.'),
  (29, 5, 25, 'Keamanan, keselamatan, dan kesehatan lingkungan (K3L)', 'Kebijakan dan sistem manajemen K3L; peralatan pendukung; bukti sosialisasi; penilaian dan audit berkala.'),
  (30, 5, 26, 'Evaluasi dan tindak lanjut kriteria keuangan dan sarana', 'Hasil evaluasi elemen 25 sampai 29 dan tindak lanjut yang sudah diambil.'),
  (31, 6, 26, 'Pengembangan kurikulum', 'Kurikulum berbasis OBE; undangan, daftar hadir, dan notulen rapat atau lokakarya pengembangannya.'),
  (32, 6, 27, 'Pelaksanaan pembelajaran', 'RPS yang memuat CPL, CPMK, bahan ajar, metode, dan penilaian; materi ajar seperti modul, buku, handout, atau PPT.'),
  (33, 6, 28, 'Integrasi penelitian dan PkM dalam pembelajaran', 'RPS dengan materi dari hasil penelitian atau PkM; bahan ajar yang memakai datanya; laporan akhir atau bukti hibahnya; publikasi yang terkait dengan mata kuliah.'),
  (34, 6, 29, 'Penilaian pembelajaran', 'RPS dan kisi-kisi; soal dan tugas; kunci jawaban dan rubrik; hasil pekerjaan mahasiswa; umpan balik tertulis; contoh permintaan banding bila ada; kebijakan penilaian.'),
  (35, 6, 30, 'Perkuliahan microteaching', 'Foto dan inventaris ruang microteaching; RPS; lembar observasi; rubrik penilaian.'),
  (36, 6, 31, 'Magang kependidikan', 'Dokumen kerja sama dengan sekolah mitra; panduan magang; bukti unit pelaksananya; laporan pelaksanaan, evaluasi, dan tindak lanjut.'),
  (37, 6, 33, 'Pembimbingan magang kependidikan', 'Catatan komunikasi dan laporan pembimbingan; form umpan balik dosen dan guru pamong; laporan refleksi berkala.'),
  (38, 6, 34, 'Peningkatan suasana akademik', 'Laporan kegiatan seperti kuliah umum, seminar, bedah buku, atau pelatihan: jadwal, narasumber, daftar hadir, foto, dan video.'),
  (39, 6, 35, 'Pembimbingan tugas akhir', 'Panduan tugas akhir; sistem informasi pembimbingan; jumlah pembimbing dan mahasiswanya; kartu atau jadwal bimbingan.'),
  (40, 6, 36, 'IPK rata-rata lulusan', 'SK yudisium; transkrip nilai; laporan akademik tahunan yang memuat sebaran IPK.'),
  (41, 6, 36, 'Masa studi lulusan', 'Transkrip akademik; SK penerimaan dan SK kelulusan; bukti program bimbingan khusus bila ada.'),
  (42, 6, 37, 'Kelulusan tepat waktu', 'Data lulusan tiga tahun terakhir dan persentase yang lulus sesuai masa tempuh kurikulum.'),
  (43, 6, 38, 'Keberhasilan studi mahasiswa', 'Data lulusan tiga tahun terakhir; transkrip akademik; kartu hasil studi.'),
  (44, 6, 38, 'Tracer study', 'Kebijakan, SOP, tim pelaksana, instrumen, dan laporan tracer study; notulen rapat; bukti penyampaian hasil; dokumen tindak lanjut.'),
  (45, 6, 40, 'Kesiapkerjaan, kewirausahaan, dan studi lanjut', 'Laporan tracer study tentang pekerjaan pertama, kewirausahaan, studi lanjut, dan keikutsertaan PPG.'),
  (46, 6, 40, 'Waktu tunggu pekerjaan pertama', 'Hasil tracer study yang memuat tanggal lulus dan tanggal mulai bekerja.'),
  (47, 6, 41, 'Kesesuaian bidang kerja lulusan', 'Hasil tracer study yang memuat lembaga, jabatan, dan uraian pekerjaan pertama lulusan.'),
  (48, 6, 42, 'Kepuasan pengguna lulusan', 'Hasil survei kepuasan pengguna lulusan, misalnya sekolah atau lembaga tempat lulusan bekerja.'),
  (49, 6, 43, 'Asesmen pencapaian CPL', 'Laporan asesmen CPL dari hasil belajar tiap mata kuliah; evaluasi CPL tingkat prodi; bukti tindak lanjutnya.'),
  (50, 6, 44, 'Evaluasi kurikulum', 'Hasil peninjauan kurikulum berkala yang melibatkan pimpinan, dosen, mahasiswa, alumni, dan pengguna lulusan.'),
  (51, 6, 45, 'Evaluasi dan tindak lanjut kriteria pendidikan', 'Hasil evaluasi elemen 31 sampai 50 dan tindak lanjut yang sudah diambil.'),
  (52, 7, 45, 'Peta jalan penelitian', 'Roadmap penelitian dengan visi, topik, dan tahapannya; laporan kegiatan tridharma yang terkait; profil dan rekam jejak dosen; laporan evaluasi roadmap; publikasi atau luarannya.'),
  (53, 7, 46, 'Produktivitas penelitian dosen', 'Rekap penelitian menurut dosen dan sumber dana; kontrak dan laporan penelitian; luaran seperti artikel, buku ajar, atau model pembelajaran.'),
  (54, 7, 47, 'Pelibatan mahasiswa dalam penelitian dosen', 'Laporan penelitian yang sudah disahkan dan memuat nama serta peran mahasiswa.'),
  (55, 7, 48, 'Jumlah publikasi karya ilmiah dosen', 'Rekap tahunan karya di jurnal, seminar, dan media massa; bukti reputasi jurnal, seminar, atau medianya.'),
  (56, 7, 48, 'Jumlah dosen yang melakukan publikasi', 'Rekap publikasi tiga tahun di jurnal minimal Sinta 4 atau jurnal internasional bereputasi; DOI, link jurnal, atau sertifikat publikasi.'),
  (57, 7, 49, 'Artikel dosen yang disitasi', 'Data sitasi dari Scopus, Web of Science, atau Google Scholar.'),
  (58, 7, 50, 'Evaluasi dan tindak lanjut kriteria penelitian', 'Hasil evaluasi elemen 52 sampai 57 dan tindak lanjut yang sudah diambil.'),
  (59, 8, 51, 'Produktivitas PkM dosen', 'Laporan PkM yang sudah disahkan; jumlah dan sumber dana; SK PkM.'),
  (60, 8, 51, 'Pelibatan mahasiswa dalam PkM dosen', 'Laporan PkM yang sudah disahkan dan memuat nama serta peran mahasiswa.'),
  (61, 8, 52, 'Evaluasi dan tindak lanjut kriteria PkM', 'Hasil evaluasi elemen 59 sampai 60 dan tindak lanjut yang sudah diambil.'),
  (62, 9, 52, 'Unsur pelaksana penjaminan mutu', 'SK unit penjaminan mutu beserta struktur dan uraian tugasnya; sertifikat kompetensi penjaminan mutu para pelaksananya.'),
  (63, 9, 53, 'Perangkat penjaminan mutu', 'Kebijakan SPMI; pedoman penerapan siklus PPEPP; standar mutu; tata cara pendokumentasian SPMI.'),
  (64, 9, 54, 'Pelaksanaan SPMI dengan siklus PPEPP', 'Laporan pelaksanaan SPMI, berupa notulen rapat, berita acara, dan foto kegiatan.'),
  (65, 9, 55, 'Evaluasi dan tindak lanjut kriteria penjaminan mutu', 'Hasil evaluasi elemen 62 sampai 64 dan tindak lanjut yang sudah diambil.');

INSERT INTO `JenisDokumen` (`id`, `modul`, `nama`, `urutan`, `aksesBawaan`, `selaluRahasia`, `perSemester`, `terlihatMahasiswa`) VALUES
  ('jenis-prodi-penerimaan', 'PRODI', 'Penerimaan mahasiswa baru', 85, 'RAHASIA', true, false, false),
  ('jenis-prodi-layanan', 'PRODI', 'Layanan dan perlindungan mahasiswa', 95, 'INTERNAL', false, false, true),
  ('jenis-prodi-tendik', 'PRODI', 'Tenaga kependidikan', 105, 'RAHASIA', true, false, false),
  ('jenis-prodi-sarana', 'PRODI', 'Sarana dan teknologi informasi', 125, 'INTERNAL', false, false, false),
  ('jenis-prodi-akademik', 'PRODI', 'Kegiatan akademik di luar kelas', 135, 'INTERNAL', false, true, false),
  ('jenis-prodi-evaluasi', 'PRODI', 'Evaluasi diri dan tindak lanjut', 170, 'INTERNAL', false, false, false);
INSERT INTO `JenisKriteria` (`jenisId`, `kriteriaNomor`) VALUES
  ('jenis-prodi-penerimaan', 3), ('jenis-prodi-layanan', 3), ('jenis-prodi-tendik', 4), ('jenis-prodi-sarana', 5), ('jenis-prodi-akademik', 6);
UPDATE `JenisDokumen` SET `publikasi` = true WHERE `id` IN ('jenis-penelitian-publikasi', 'jenis-pkm-publikasi');

-- Jenis "evaluasi diri" sengaja tidak dipetakan: elemennya sembilan, dan satu dokumen tidak boleh membuat semuanya terlihat terisi.
-- Lewat SELECT, supaya jenis yang sudah tidak ada dilewati.
INSERT INTO `JenisElemen` (`jenisId`, `elemenNomor`)
  SELECT j.`id`, e.`nomor` FROM `JenisDokumen` j JOIN `ElemenAkreditasi` e ON
(j.`id` = 'jenis-rps' AND e.`nomor` IN (32, 34))
    OR (j.`id` = 'jenis-kontrak' AND e.`nomor` IN (32))
    OR (j.`id` = 'jenis-presensi' AND e.`nomor` IN (32))
    OR (j.`id` = 'jenis-materi' AND e.`nomor` IN (32))
    OR (j.`id` = 'jenis-jurnal' AND e.`nomor` IN (32))
    OR (j.`id` = 'jenis-refleksi' AND e.`nomor` IN (32))
    OR (j.`id` = 'jenis-soal' AND e.`nomor` IN (34))
    OR (j.`id` = 'jenis-nilai' AND e.`nomor` IN (34))
    OR (j.`id` = 'jenis-penelitian-proposal' AND e.`nomor` IN (53))
    OR (j.`id` = 'jenis-penelitian-kontrak' AND e.`nomor` IN (53))
    OR (j.`id` = 'jenis-penelitian-laporan' AND e.`nomor` IN (53))
    OR (j.`id` = 'jenis-penelitian-publikasi' AND e.`nomor` IN (53, 55))
    OR (j.`id` = 'jenis-penelitian-mahasiswa' AND e.`nomor` IN (54))
    OR (j.`id` = 'jenis-pkm-sk' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-proposal' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-kontrak' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-laporan' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-foto' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-hadir' AND e.`nomor` IN (59))
    OR (j.`id` = 'jenis-pkm-publikasi' AND e.`nomor` IN (55, 59))
    OR (j.`id` = 'jenis-pkm-mahasiswa' AND e.`nomor` IN (60))
    OR (j.`id` = 'jenis-dosen-ijazah' AND e.`nomor` IN (19))
    OR (j.`id` = 'jenis-dosen-jabatan' AND e.`nomor` IN (19))
    OR (j.`id` = 'jenis-dosen-serdos' AND e.`nomor` IN (19))
    OR (j.`id` = 'jenis-dosen-bkd' AND e.`nomor` IN (20))
    OR (j.`id` = 'jenis-dosen-pelatihan' AND e.`nomor` IN (22))
    OR (j.`id` = 'jenis-dosen-rekognisi' AND e.`nomor` IN (21))
    OR (j.`id` = 'jenis-prodi-visi' AND e.`nomor` IN (1))
    OR (j.`id` = 'jenis-prodi-renstra' AND e.`nomor` IN (1, 6))
    OR (j.`id` = 'jenis-prodi-sosialisasi' AND e.`nomor` IN (2))
    OR (j.`id` = 'jenis-prodi-struktur' AND e.`nomor` IN (5, 6))
    OR (j.`id` = 'jenis-prodi-notulen' AND e.`nomor` IN (6))
    OR (j.`id` = 'jenis-prodi-kinerja' AND e.`nomor` IN (5, 6))
    OR (j.`id` = 'jenis-prodi-kerjasama' AND e.`nomor` IN (7))
    OR (j.`id` = 'jenis-prodi-mahasiswa' AND e.`nomor` IN (11))
    OR (j.`id` = 'jenis-prodi-prestasi' AND e.`nomor` IN (14, 15))
    OR (j.`id` = 'jenis-prodi-anggaran' AND e.`nomor` IN (25, 26))
    OR (j.`id` = 'jenis-prodi-lab' AND e.`nomor` IN (27, 29))
    OR (j.`id` = 'jenis-prodi-kurikulum' AND e.`nomor` IN (1, 31))
    OR (j.`id` = 'jenis-prodi-roadmap' AND e.`nomor` IN (52))
    OR (j.`id` = 'jenis-prodi-mutu' AND e.`nomor` IN (63))
    OR (j.`id` = 'jenis-prodi-audit' AND e.`nomor` IN (64))
    OR (j.`id` = 'jenis-prodi-penerimaan' AND e.`nomor` IN (9, 10))
    OR (j.`id` = 'jenis-prodi-layanan' AND e.`nomor` IN (12, 13))
    OR (j.`id` = 'jenis-prodi-tendik' AND e.`nomor` IN (23))
    OR (j.`id` = 'jenis-prodi-sarana' AND e.`nomor` IN (27, 28))
    OR (j.`id` = 'jenis-prodi-akademik' AND e.`nomor` IN (38));

-- Tenggat dan target dari docs/PLANNING.md, bisa diubah kaprodi.
INSERT INTO `PengaturanAkreditasi` (`id`, `tanggalPengajuan`, `targetBukti`) VALUES (1, '2028-04-19', '2028-02-29');
