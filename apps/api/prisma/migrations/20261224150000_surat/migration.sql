-- CreateTable
CREATE TABLE `JenisSurat` (
    `id` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kode` VARCHAR(20) NOT NULL,
    `jalur` ENUM('PRODI', 'FAKULTAS') NOT NULL,
    `untukMahasiswa` BOOLEAN NOT NULL,
    `untukDosen` BOOLEAN NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `JenisSurat_nama_key`(`nama`),
    UNIQUE INDEX `JenisSurat_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TemplateSurat` (
    `id` VARCHAR(191) NOT NULL,
    `jenisId` VARCHAR(191) NOT NULL,
    `nomor` INTEGER NOT NULL,
    `namaAsli` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `isian` JSON NOT NULL,
    `otomatis` JSON NOT NULL,
    `penguploadId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `TemplateSurat_lokasi_key`(`lokasi`),
    UNIQUE INDEX `TemplateSurat_jenisId_nomor_key`(`jenisId`, `nomor`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Surat` (
    `id` VARCHAR(191) NOT NULL,
    `jenisId` VARCHAR(191) NOT NULL,
    `pemohonId` VARCHAR(191) NOT NULL,
    `status` ENUM('DIAJUKAN', 'DIKEMBALIKAN', 'DISETUJUI', 'TERBIT', 'BATAL', 'DITARIK') NOT NULL DEFAULT 'DIAJUKAN',
    `isian` JSON NOT NULL,
    `catatan` TEXT NULL,
    `diajukanPada` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `berubahPada` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `templateId` VARCHAR(191) NULL,
    `cetakan` JSON NULL,
    `kodeCek` CHAR(20) NULL,
    `penyetujuId` VARCHAR(191) NULL,
    `disetujuiPada` DATETIME(3) NULL,
    `terbitPada` DATETIME(3) NULL,
    `nomorFakultas` VARCHAR(100) NULL,

    UNIQUE INDEX `Surat_kodeCek_key`(`kodeCek`),
    INDEX `Surat_status_berubahPada_idx`(`status`, `berubahPada`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SuratUntuk` (
    `suratId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`suratId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FileSurat` (
    `id` VARCHAR(191) NOT NULL,
    `suratId` VARCHAR(191) NOT NULL,
    `sumber` ENUM('SISTEM', 'BERTANDA_TANGAN') NOT NULL,
    `versi` INTEGER NOT NULL,
    `namaAsli` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `mime` VARCHAR(191) NOT NULL,
    `ukuran` INTEGER NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `penguploadId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `FileSurat_lokasi_key`(`lokasi`),
    UNIQUE INDEX `FileSurat_suratId_sumber_versi_key`(`suratId`, `sumber`, `versi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NomorSurat` (
    `id` VARCHAR(191) NOT NULL,
    `urutan` VARCHAR(60) NOT NULL,
    `urut` INTEGER NOT NULL,
    `nomor` VARCHAR(120) NOT NULL,
    `kodeJenis` VARCHAR(20) NOT NULL,
    `tanggal` DATE NOT NULL,
    `perihal` VARCHAR(300) NOT NULL,
    `batalPada` DATETIME(3) NULL,
    `alasanBatal` VARCHAR(500) NULL,
    `suratId` VARCHAR(191) NULL,

    UNIQUE INDEX `NomorSurat_nomor_key`(`nomor`),
    UNIQUE INDEX `NomorSurat_suratId_key`(`suratId`),
    INDEX `NomorSurat_tanggal_idx`(`tanggal`),
    UNIQUE INDEX `NomorSurat_urutan_urut_key`(`urutan`, `urut`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UrutanNomor` (
    `kunci` VARCHAR(60) NOT NULL,
    `terakhir` INTEGER NOT NULL,

    PRIMARY KEY (`kunci`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PengaturanNomor` (
    `id` INTEGER NOT NULL,
    `format` VARCHAR(80) NOT NULL,
    `kodeProdi` VARCHAR(20) NOT NULL,
    `ulang` ENUM('TAHUN', 'BULAN', 'TIDAK') NOT NULL,
    `perJenis` BOOLEAN NOT NULL,
    `digit` INTEGER NOT NULL,
    `diaturPada` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TemplateSurat` ADD CONSTRAINT `TemplateSurat_jenisId_fkey` FOREIGN KEY (`jenisId`) REFERENCES `JenisSurat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TemplateSurat` ADD CONSTRAINT `TemplateSurat_penguploadId_fkey` FOREIGN KEY (`penguploadId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_jenisId_fkey` FOREIGN KEY (`jenisId`) REFERENCES `JenisSurat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_pemohonId_fkey` FOREIGN KEY (`pemohonId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_penyetujuId_fkey` FOREIGN KEY (`penyetujuId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Surat` ADD CONSTRAINT `Surat_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `TemplateSurat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SuratUntuk` ADD CONSTRAINT `SuratUntuk_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SuratUntuk` ADD CONSTRAINT `SuratUntuk_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileSurat` ADD CONSTRAINT `FileSurat_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FileSurat` ADD CONSTRAINT `FileSurat_penguploadId_fkey` FOREIGN KEY (`penguploadId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NomorSurat` ADD CONSTRAINT `NomorSurat_suratId_fkey` FOREIGN KEY (`suratId`) REFERENCES `Surat`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- Format contoh. Surat baru bisa disetujui setelah kaprodi menyimpan pengaturannya sendiri (diaturPada terisi).
INSERT INTO `PengaturanNomor` (`id`, `format`, `kodeProdi`, `ulang`, `perJenis`, `digit`) VALUES
  (1, '{urut}/{jenis}/{prodi}/{bulan}/{tahun}', 'PKIM', 'TAHUN', false, 3);
