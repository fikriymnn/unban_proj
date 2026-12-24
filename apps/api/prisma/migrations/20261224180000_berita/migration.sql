-- AlterTable
ALTER TABLE `Gambar` ADD COLUMN `lokasiPratinjau` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `Berita` (
    `id` VARCHAR(191) NOT NULL,
    `alamat` VARCHAR(120) NULL,
    `judul` VARCHAR(160) NOT NULL,
    `ringkasan` VARCHAR(300) NULL,
    `isi` JSON NOT NULL,
    `sampulId` VARCHAR(191) NULL,
    `sampulAlt` VARCHAR(250) NULL,
    `atasNamaProdi` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAF', 'DIAJUKAN', 'DIKEMBALIKAN', 'TERBIT') NOT NULL DEFAULT 'DRAF',
    `catatan` TEXT NULL,
    `revisi` INTEGER NOT NULL DEFAULT 1,
    `penulisId` VARCHAR(191) NOT NULL,
    `diajukanPada` DATETIME(3) NULL,
    `terbitPada` DATETIME(3) NULL,
    `dihapusPada` DATETIME(3) NULL,
    `dihapusOlehId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Berita_alamat_key`(`alamat`),
    INDEX `Berita_status_terbitPada_idx`(`status`, `terbitPada`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GambarBerita` (
    `beritaId` VARCHAR(191) NOT NULL,
    `gambarId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`beritaId`, `gambarId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Agenda` (
    `id` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(160) NOT NULL,
    `tanggal` DATE NOT NULL,
    `sampai` DATE NULL,
    `jamMulai` VARCHAR(5) NULL,
    `jamSelesai` VARCHAR(5) NULL,
    `tempat` VARCHAR(160) NULL,
    `keterangan` VARCHAR(1000) NULL,
    `tautan` VARCHAR(500) NULL,

    INDEX `Agenda_tanggal_idx`(`tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Gambar_lokasiPratinjau_key` ON `Gambar`(`lokasiPratinjau`);

-- AddForeignKey
ALTER TABLE `Berita` ADD CONSTRAINT `Berita_penulisId_fkey` FOREIGN KEY (`penulisId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Berita` ADD CONSTRAINT `Berita_dihapusOlehId_fkey` FOREIGN KEY (`dihapusOlehId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Berita` ADD CONSTRAINT `Berita_sampulId_fkey` FOREIGN KEY (`sampulId`) REFERENCES `Gambar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GambarBerita` ADD CONSTRAINT `GambarBerita_beritaId_fkey` FOREIGN KEY (`beritaId`) REFERENCES `Berita`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GambarBerita` ADD CONSTRAINT `GambarBerita_gambarId_fkey` FOREIGN KEY (`gambarId`) REFERENCES `Gambar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
