-- AlterTable
ALTER TABLE `MataKuliah` ADD COLUMN `disembunyikan` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `HalamanWebsite` (
    `alamat` VARCHAR(60) NOT NULL,
    `judul` VARCHAR(100) NOT NULL,
    `petunjuk` VARCHAR(250) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `isi` JSON NULL,
    `draf` JSON NULL,
    `terbitPada` DATETIME(3) NULL,
    `diubahPada` DATETIME(3) NULL,

    PRIMARY KEY (`alamat`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Gambar` (
    `id` VARCHAR(191) NOT NULL,
    `lokasi` VARCHAR(191) NOT NULL,
    `lokasiKecil` VARCHAR(191) NOT NULL,
    `lebar` INTEGER NOT NULL,
    `tinggi` INTEGER NOT NULL,
    `penguploadId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Gambar_lokasi_key`(`lokasi`),
    UNIQUE INDEX `Gambar_lokasiKecil_key`(`lokasiKecil`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GambarHalaman` (
    `halamanAlamat` VARCHAR(60) NOT NULL,
    `gambarId` VARCHAR(191) NOT NULL,
    `terbit` BOOLEAN NOT NULL,

    PRIMARY KEY (`halamanAlamat`, `gambarId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProfilPublik` (
    `dosenId` VARCHAR(191) NOT NULL,
    `alamat` VARCHAR(120) NOT NULL,
    `tampil` BOOLEAN NOT NULL DEFAULT false,
    `disembunyikan` BOOLEAN NOT NULL DEFAULT false,
    `urutan` INTEGER NOT NULL DEFAULT 100,
    `bidang` VARCHAR(200) NULL,
    `riwayat` TEXT NULL,
    `sinta` VARCHAR(500) NULL,
    `scholar` VARCHAR(500) NULL,
    `orcid` VARCHAR(60) NULL,
    `emailTampil` BOOLEAN NOT NULL DEFAULT false,
    `fotoId` VARCHAR(191) NULL,

    UNIQUE INDEX `ProfilPublik_alamat_key`(`alamat`),
    PRIMARY KEY (`dosenId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PengaturanWebsite` (
    `id` INTEGER NOT NULL,
    `pengantar` VARCHAR(250) NULL,
    `alamat` VARCHAR(300) NULL,
    `email` VARCHAR(190) NULL,
    `telepon` VARCHAR(20) NULL,
    `jamLayanan` VARCHAR(150) NULL,
    `peta` VARCHAR(500) NULL,
    `instagram` VARCHAR(500) NULL,
    `youtube` VARCHAR(500) NULL,
    `tampilKurikulum` BOOLEAN NOT NULL DEFAULT false,
    `pengantarKurikulum` VARCHAR(500) NULL,
    `tampilDokumen` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Gambar` ADD CONSTRAINT `Gambar_penguploadId_fkey` FOREIGN KEY (`penguploadId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GambarHalaman` ADD CONSTRAINT `GambarHalaman_halamanAlamat_fkey` FOREIGN KEY (`halamanAlamat`) REFERENCES `HalamanWebsite`(`alamat`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `GambarHalaman` ADD CONSTRAINT `GambarHalaman_gambarId_fkey` FOREIGN KEY (`gambarId`) REFERENCES `Gambar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfilPublik` ADD CONSTRAINT `ProfilPublik_dosenId_fkey` FOREIGN KEY (`dosenId`) REFERENCES `Dosen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProfilPublik` ADD CONSTRAINT `ProfilPublik_fotoId_fkey` FOREIGN KEY (`fotoId`) REFERENCES `Gambar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data awal
INSERT INTO `PengaturanWebsite` (`id`) VALUES (1);
INSERT INTO `HalamanWebsite` (`alamat`, `judul`, `petunjuk`, `urutan`) VALUES
  ('visi-keilmuan', 'Visi keilmuan', 'Visi, misi, dan tujuan prodi, sesuai dokumen yang disahkan', 10),
  ('sejarah', 'Sejarah', 'Kapan dan mengapa prodi didirikan', 20),
  ('struktur', 'Struktur organisasi', 'Kaprodi dan pengelola lain, bisa disertai bagan sebagai foto', 30),
  ('akreditasi', 'Akreditasi', 'Status akreditasi dan nomor SK. Pastikan tanggal berlakunya sama dengan SK', 40);
