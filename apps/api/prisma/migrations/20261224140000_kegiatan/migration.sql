-- DropIndex
DROP INDEX `JenisDokumen_nama_key` ON `JenisDokumen`;

-- AlterTable
ALTER TABLE `Dokumen` ADD COLUMN `semesterId` VARCHAR(191) NULL,
    ADD COLUMN `tautan` VARCHAR(500) NULL;

-- AlterTable
ALTER TABLE `JenisDokumen` ADD COLUMN `modul` ENUM('KELAS', 'PENELITIAN', 'PKM', 'DOSEN', 'PRODI') NOT NULL DEFAULT 'KELAS',
    ADD COLUMN `perSemester` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `Kegiatan` (
    `id` VARCHAR(191) NOT NULL,
    `jenis` ENUM('PENELITIAN', 'PKM') NOT NULL,
    `judul` VARCHAR(300) NOT NULL,
    `tahunMulai` INTEGER NOT NULL,
    `sumberDana` ENUM('PERGURUAN_TINGGI', 'MANDIRI', 'DALAM_NEGERI', 'LUAR_NEGERI') NOT NULL,
    `namaPendana` VARCHAR(191) NULL,
    `dana` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('DIUSULKAN', 'BERJALAN', 'SELESAI') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Kegiatan_jenis_tahunMulai_idx`(`jenis`, `tahunMulai`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AnggotaDosen` (
    `kegiatanId` VARCHAR(191) NOT NULL,
    `dosenId` VARCHAR(191) NOT NULL,
    `penandaKetua` BOOLEAN NULL,

    UNIQUE INDEX `AnggotaDosen_kegiatanId_penandaKetua_key`(`kegiatanId`, `penandaKetua`),
    PRIMARY KEY (`kegiatanId`, `dosenId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AnggotaMahasiswa` (
    `kegiatanId` VARCHAR(191) NOT NULL,
    `mahasiswaId` VARCHAR(191) NOT NULL,
    `peran` VARCHAR(300) NULL,

    PRIMARY KEY (`kegiatanId`, `mahasiswaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DokumenKegiatan` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `kegiatanId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`dokumenId`, `kegiatanId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `JenisDokumen_modul_nama_key` ON `JenisDokumen`(`modul`, `nama`);

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_semesterId_fkey` FOREIGN KEY (`semesterId`) REFERENCES `Semester`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AnggotaDosen` ADD CONSTRAINT `AnggotaDosen_kegiatanId_fkey` FOREIGN KEY (`kegiatanId`) REFERENCES `Kegiatan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AnggotaDosen` ADD CONSTRAINT `AnggotaDosen_dosenId_fkey` FOREIGN KEY (`dosenId`) REFERENCES `Dosen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AnggotaMahasiswa` ADD CONSTRAINT `AnggotaMahasiswa_kegiatanId_fkey` FOREIGN KEY (`kegiatanId`) REFERENCES `Kegiatan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AnggotaMahasiswa` ADD CONSTRAINT `AnggotaMahasiswa_mahasiswaId_fkey` FOREIGN KEY (`mahasiswaId`) REFERENCES `Mahasiswa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKegiatan` ADD CONSTRAINT `DokumenKegiatan_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKegiatan` ADD CONSTRAINT `DokumenKegiatan_kegiatanId_fkey` FOREIGN KEY (`kegiatanId`) REFERENCES `Kegiatan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Jenis dokumen bawaan. Kaprodi bisa mengubah atau menambahnya lewat Pengaturan
INSERT INTO `JenisDokumen` (`id`, `modul`, `nama`, `urutan`, `aksesBawaan`, `selaluRahasia`, `perSemester`) VALUES
  ('jenis-penelitian-proposal', 'PENELITIAN', 'Proposal', 10, 'INTERNAL', false, false),
  ('jenis-penelitian-kontrak', 'PENELITIAN', 'Kontrak', 20, 'RAHASIA', false, false),
  ('jenis-penelitian-laporan', 'PENELITIAN', 'Laporan', 30, 'INTERNAL', false, false),
  ('jenis-penelitian-publikasi', 'PENELITIAN', 'Publikasi', 40, 'INTERNAL', false, false),
  ('jenis-penelitian-mahasiswa', 'PENELITIAN', 'Bukti keterlibatan mahasiswa', 50, 'RAHASIA', true, false),
  ('jenis-pkm-sk', 'PKM', 'SK atau surat tugas', 10, 'INTERNAL', false, false),
  ('jenis-pkm-proposal', 'PKM', 'Proposal', 20, 'INTERNAL', false, false),
  ('jenis-pkm-kontrak', 'PKM', 'Kontrak', 30, 'RAHASIA', false, false),
  ('jenis-pkm-laporan', 'PKM', 'Laporan', 40, 'INTERNAL', false, false),
  ('jenis-pkm-foto', 'PKM', 'Foto kegiatan', 50, 'INTERNAL', false, false),
  ('jenis-pkm-hadir', 'PKM', 'Daftar hadir', 60, 'RAHASIA', true, false),
  ('jenis-pkm-publikasi', 'PKM', 'Publikasi', 70, 'INTERNAL', false, false),
  ('jenis-pkm-mahasiswa', 'PKM', 'Bukti keterlibatan mahasiswa', 80, 'RAHASIA', true, false),
  ('jenis-dosen-ijazah', 'DOSEN', 'Ijazah dan transkrip nilai', 10, 'RAHASIA', true, false),
  ('jenis-dosen-jabatan', 'DOSEN', 'SK jabatan fungsional', 20, 'RAHASIA', false, false),
  ('jenis-dosen-serdos', 'DOSEN', 'Sertifikat pendidik', 30, 'RAHASIA', false, false),
  ('jenis-dosen-bkd', 'DOSEN', 'BKD', 40, 'RAHASIA', false, true),
  ('jenis-dosen-pelatihan', 'DOSEN', 'Sertifikat pelatihan', 50, 'INTERNAL', false, false),
  ('jenis-dosen-rekognisi', 'DOSEN', 'Rekognisi dan penghargaan', 60, 'INTERNAL', false, false),
  ('jenis-dosen-penunjang', 'DOSEN', 'Kegiatan penunjang', 70, 'INTERNAL', false, false),
  ('jenis-prodi-izin', 'PRODI', 'SK izin prodi', 10, 'INTERNAL', false, false),
  ('jenis-prodi-visi', 'PRODI', 'Visi keilmuan', 20, 'INTERNAL', false, false),
  ('jenis-prodi-renstra', 'PRODI', 'Renstra dan renop', 30, 'INTERNAL', false, false),
  ('jenis-prodi-sosialisasi', 'PRODI', 'Bukti sosialisasi visi', 40, 'INTERNAL', false, false),
  ('jenis-prodi-struktur', 'PRODI', 'Struktur organisasi dan uraian tugas', 50, 'INTERNAL', false, false),
  ('jenis-prodi-notulen', 'PRODI', 'Notulen rapat', 60, 'INTERNAL', false, true),
  ('jenis-prodi-kinerja', 'PRODI', 'Laporan kinerja', 70, 'INTERNAL', false, false),
  ('jenis-prodi-kerjasama', 'PRODI', 'Kerja sama (MoU, MoA, IA)', 80, 'INTERNAL', false, false),
  ('jenis-prodi-mahasiswa', 'PRODI', 'Data mahasiswa', 90, 'RAHASIA', true, false),
  ('jenis-prodi-prestasi', 'PRODI', 'Prestasi dan karya mahasiswa', 100, 'RAHASIA', true, false),
  ('jenis-prodi-anggaran', 'PRODI', 'Anggaran dan realisasi', 110, 'RAHASIA', false, false),
  ('jenis-prodi-lab', 'PRODI', 'Inventaris dan K3L laboratorium', 120, 'INTERNAL', false, false),
  ('jenis-prodi-kurikulum', 'PRODI', 'Kurikulum', 130, 'INTERNAL', false, false),
  ('jenis-prodi-roadmap', 'PRODI', 'Roadmap penelitian dan PkM', 140, 'INTERNAL', false, false),
  ('jenis-prodi-mutu', 'PRODI', 'Dokumen SPMI', 150, 'INTERNAL', false, false),
  ('jenis-prodi-audit', 'PRODI', 'Laporan monev dan audit', 160, 'INTERNAL', false, true);

INSERT INTO `JenisKriteria` (`jenisId`, `kriteriaNomor`)
  SELECT `id`, CASE `modul` WHEN 'PENELITIAN' THEN 7 WHEN 'PKM' THEN 8 ELSE 4 END
  FROM `JenisDokumen` WHERE `modul` IN ('PENELITIAN', 'PKM', 'DOSEN');
INSERT INTO `JenisKriteria` (`jenisId`, `kriteriaNomor`) VALUES
  ('jenis-prodi-izin', 1), ('jenis-prodi-visi', 1), ('jenis-prodi-renstra', 1), ('jenis-prodi-sosialisasi', 1),
  ('jenis-prodi-struktur', 2), ('jenis-prodi-notulen', 2), ('jenis-prodi-kinerja', 2), ('jenis-prodi-kerjasama', 2),
  ('jenis-prodi-mahasiswa', 3), ('jenis-prodi-prestasi', 3),
  ('jenis-prodi-anggaran', 5), ('jenis-prodi-lab', 5),
  ('jenis-prodi-kurikulum', 6),
  ('jenis-prodi-roadmap', 7), ('jenis-prodi-roadmap', 8),
  ('jenis-prodi-mutu', 9), ('jenis-prodi-audit', 9);
