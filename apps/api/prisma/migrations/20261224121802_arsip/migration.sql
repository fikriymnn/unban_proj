-- CreateTable
CREATE TABLE `MataKuliah` (
    `id` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `sks` INTEGER NOT NULL,
    `semesterKe` INTEGER NOT NULL,

    UNIQUE INDEX `MataKuliah_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Kelas` (
    `id` VARCHAR(191) NOT NULL,
    `mataKuliahId` VARCHAR(191) NOT NULL,
    `semesterId` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `Kelas_mataKuliahId_semesterId_nama_key`(`mataKuliahId`, `semesterId`, `nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PengampuKelas` (
    `kelasId` VARCHAR(191) NOT NULL,
    `dosenId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`kelasId`, `dosenId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `KriteriaAkreditasi` (
    `nomor` INTEGER NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`nomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JenisDokumen` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `urutan` INTEGER NOT NULL DEFAULT 100,
    `daftarPeriksa` BOOLEAN NOT NULL DEFAULT false,
    `aksesBawaan` ENUM('PUBLIK', 'INTERNAL', 'RAHASIA') NOT NULL DEFAULT 'INTERNAL',
    `selaluRahasia` BOOLEAN NOT NULL DEFAULT false,
    `terlihatMahasiswa` BOOLEAN NOT NULL DEFAULT false,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `JenisDokumen_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JenisKriteria` (
    `jenisId` VARCHAR(191) NOT NULL,
    `kriteriaNomor` INTEGER NOT NULL,

    PRIMARY KEY (`jenisId`, `kriteriaNomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Dokumen` (
    `id` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(191) NOT NULL,
    `jenisId` VARCHAR(191) NOT NULL,
    `pemilikId` VARCHAR(191) NOT NULL,
    `akses` ENUM('PUBLIK', 'INTERNAL', 'RAHASIA') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `dihapusPada` DATETIME(3) NULL,
    `dihapusOlehId` VARCHAR(191) NULL,

    INDEX `Dokumen_dihapusPada_updatedAt_idx`(`dihapusPada`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VersiDokumen` (
    `id` VARCHAR(191) NOT NULL,
    `dokumenId` VARCHAR(191) NOT NULL,
    `nomor` INTEGER NOT NULL,
    `penandaTerbaru` BOOLEAN NULL,
    `namaAsli` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `mime` VARCHAR(191) NOT NULL,
    `ukuran` INTEGER NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `status` ENUM('DRAF', 'DIAJUKAN', 'TERVERIFIKASI', 'DIKEMBALIKAN') NOT NULL,
    `catatan` TEXT NULL,
    `penguploadId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `diajukanPada` DATETIME(3) NULL,
    `pemeriksaId` VARCHAR(191) NULL,
    `diperiksaPada` DATETIME(3) NULL,

    UNIQUE INDEX `VersiDokumen_lokasi_key`(`lokasi`),
    INDEX `VersiDokumen_status_penandaTerbaru_idx`(`status`, `penandaTerbaru`),
    INDEX `VersiDokumen_sha256_idx`(`sha256`),
    UNIQUE INDEX `VersiDokumen_dokumenId_nomor_key`(`dokumenId`, `nomor`),
    UNIQUE INDEX `VersiDokumen_dokumenId_penandaTerbaru_key`(`dokumenId`, `penandaTerbaru`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DokumenKelas` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`dokumenId`, `kelasId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DokumenKriteria` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `kriteriaNomor` INTEGER NOT NULL,

    PRIMARY KEY (`dokumenId`, `kriteriaNomor`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Kelas` ADD CONSTRAINT `Kelas_mataKuliahId_fkey` FOREIGN KEY (`mataKuliahId`) REFERENCES `MataKuliah`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Kelas` ADD CONSTRAINT `Kelas_semesterId_fkey` FOREIGN KEY (`semesterId`) REFERENCES `Semester`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PengampuKelas` ADD CONSTRAINT `PengampuKelas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PengampuKelas` ADD CONSTRAINT `PengampuKelas_dosenId_fkey` FOREIGN KEY (`dosenId`) REFERENCES `Dosen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JenisKriteria` ADD CONSTRAINT `JenisKriteria_jenisId_fkey` FOREIGN KEY (`jenisId`) REFERENCES `JenisDokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JenisKriteria` ADD CONSTRAINT `JenisKriteria_kriteriaNomor_fkey` FOREIGN KEY (`kriteriaNomor`) REFERENCES `KriteriaAkreditasi`(`nomor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_jenisId_fkey` FOREIGN KEY (`jenisId`) REFERENCES `JenisDokumen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_pemilikId_fkey` FOREIGN KEY (`pemilikId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_dihapusOlehId_fkey` FOREIGN KEY (`dihapusOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VersiDokumen` ADD CONSTRAINT `VersiDokumen_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VersiDokumen` ADD CONSTRAINT `VersiDokumen_penguploadId_fkey` FOREIGN KEY (`penguploadId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VersiDokumen` ADD CONSTRAINT `VersiDokumen_pemeriksaId_fkey` FOREIGN KEY (`pemeriksaId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKelas` ADD CONSTRAINT `DokumenKelas_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKelas` ADD CONSTRAINT `DokumenKelas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKriteria` ADD CONSTRAINT `DokumenKriteria_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenKriteria` ADD CONSTRAINT `DokumenKriteria_kriteriaNomor_fkey` FOREIGN KEY (`kriteriaNomor`) REFERENCES `KriteriaAkreditasi`(`nomor`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data acuan: kriteria LAMDIK IAPSK 3.0 dan jenis dokumen awal.
-- Presensi memuat identitas mahasiswa, jadi dikunci rahasia seperti nilai dan soal.
INSERT INTO `KriteriaAkreditasi` (`nomor`, `nama`) VALUES
  (1, 'Visi keilmuan'),
  (2, 'Tata pamong'),
  (3, 'Mahasiswa'),
  (4, 'Dosen dan tenaga kependidikan'),
  (5, 'Keuangan dan sarana prasarana'),
  (6, 'Pendidikan'),
  (7, 'Penelitian'),
  (8, 'Pengabdian kepada masyarakat'),
  (9, 'Penjaminan mutu');

INSERT INTO `JenisDokumen` (`id`, `nama`, `urutan`, `daftarPeriksa`, `aksesBawaan`, `selaluRahasia`, `terlihatMahasiswa`) VALUES
  ('jenis-rps', 'RPS', 10, true, 'INTERNAL', false, true),
  ('jenis-kontrak', 'Kontrak kuliah', 20, true, 'INTERNAL', false, false),
  ('jenis-presensi', 'Presensi', 30, true, 'RAHASIA', true, false),
  ('jenis-soal', 'Soal', 40, true, 'RAHASIA', true, false),
  ('jenis-nilai', 'Nilai', 50, true, 'RAHASIA', true, false),
  ('jenis-refleksi', 'Refleksi', 60, true, 'INTERNAL', false, false),
  ('jenis-materi', 'Materi ajar', 70, false, 'INTERNAL', false, false),
  ('jenis-jurnal', 'Jurnal kuliah', 80, false, 'INTERNAL', false, false);

INSERT INTO `JenisKriteria` (`jenisId`, `kriteriaNomor`) SELECT `id`, 6 FROM `JenisDokumen`;
