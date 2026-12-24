-- AlterTable
ALTER TABLE `Dokumen` ADD COLUMN `suratId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `NomorSurat` ADD COLUMN `tujuan` VARCHAR(250) NULL;

-- CreateTable
CREATE TABLE `DokumenDosen` (
    `dokumenId` VARCHAR(191) NOT NULL,
    `dosenId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`dokumenId`, `dosenId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ArsipSurat` (
    `jenisSuratId` VARCHAR(191) NOT NULL,
    `jenisDokumenId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`jenisSuratId`, `jenisDokumenId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SuratMasuk` (
    `id` VARCHAR(191) NOT NULL,
    `tanggalTerima` DATE NOT NULL,
    `asal` VARCHAR(200) NOT NULL,
    `nomor` VARCHAR(120) NULL,
    `tanggalSurat` DATE NULL,
    `perihal` VARCHAR(300) NOT NULL,
    `tindakLanjut` TEXT NULL,
    `selesaiPada` DATETIME(3) NULL,
    `pencatatId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dihapusPada` DATETIME(3) NULL,
    `dihapusOlehId` VARCHAR(191) NULL,

    INDEX `SuratMasuk_dihapusPada_tanggalTerima_idx`(`dihapusPada`, `tanggalTerima`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FileSuratMasuk` (
    `id` VARCHAR(191) NOT NULL,
    `suratMasukId` VARCHAR(191) NOT NULL,
    `versi` INTEGER NOT NULL,
    `namaAsli` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `mime` VARCHAR(191) NOT NULL,
    `ukuran` INTEGER NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `penguploadId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `FileSuratMasuk_lokasi_key`(`lokasi`),
    INDEX `FileSuratMasuk_sha256_idx`(`sha256`),
    UNIQUE INDEX `FileSuratMasuk_suratMasukId_versi_key`(`suratMasukId`, `versi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Dokumen_suratId_key` ON `Dokumen`(`suratId`);

-- AddForeignKey
ALTER TABLE `Dokumen` ADD CONSTRAINT `Dokumen_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenDosen` ADD CONSTRAINT `DokumenDosen_dokumenId_fkey` FOREIGN KEY (`dokumenId`) REFERENCES `Dokumen`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DokumenDosen` ADD CONSTRAINT `DokumenDosen_dosenId_fkey` FOREIGN KEY (`dosenId`) REFERENCES `Dosen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArsipSurat` ADD CONSTRAINT `ArsipSurat_jenisSuratId_fkey` FOREIGN KEY (`jenisSuratId`) REFERENCES `JenisSurat`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArsipSurat` ADD CONSTRAINT `ArsipSurat_jenisDokumenId_fkey` FOREIGN KEY (`jenisDokumenId`) REFERENCES `JenisDokumen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SuratMasuk` ADD CONSTRAINT `SuratMasuk_pencatatId_fkey` FOREIGN KEY (`pencatatId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SuratMasuk` ADD CONSTRAINT `SuratMasuk_dihapusOlehId_fkey` FOREIGN KEY (`dihapusOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileSuratMasuk` ADD CONSTRAINT `FileSuratMasuk_suratMasukId_fkey` FOREIGN KEY (`suratMasukId`) REFERENCES `SuratMasuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileSuratMasuk` ADD CONSTRAINT `FileSuratMasuk_penguploadId_fkey` FOREIGN KEY (`penguploadId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- Tempat surat tugas yang tidak terkait penelitian atau PkM
INSERT INTO `JenisDokumen` (`id`, `modul`, `nama`, `urutan`, `aksesBawaan`, `selaluRahasia`, `perSemester`) VALUES
  ('jenis-dosen-tugas', 'DOSEN', 'Surat tugas', 65, 'RAHASIA', false, false);
INSERT INTO `JenisKriteria` (`jenisId`, `kriteriaNomor`) VALUES ('jenis-dosen-tugas', 4);
