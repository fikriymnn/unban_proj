-- AlterTable
ALTER TABLE `Kelas` ADD COLUMN `nilaiDiumumkanPada` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `PengaturanWebsite` ADD COLUMN `tampilKepuasan` BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE `PesertaKelas` (
    `kelasId` VARCHAR(191) NOT NULL,
    `mahasiswaId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`kelasId`, `mahasiswaId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PertanyaanKuesioner` (
    `id` VARCHAR(191) NOT NULL,
    `bagian` ENUM('DOSEN', 'LAYANAN', 'FASILITAS') NOT NULL,
    `aspek` ENUM('KEANDALAN', 'DAYA_TANGGAP', 'KEPASTIAN', 'EMPATI', 'SARANA') NOT NULL,
    `teks` VARCHAR(250) NOT NULL,
    `urutan` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PeriodeKuesioner` (
    `id` VARCHAR(191) NOT NULL,
    `semesterId` VARCHAR(191) NOT NULL,
    `tutup` DATE NOT NULL,
    `ditutupPada` DATETIME(3) NULL,
    `hasilPada` DATETIME(3) NULL,
    `pertanyaan` JSON NOT NULL,

    UNIQUE INDEX `PeriodeKuesioner_semesterId_key`(`semesterId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PengisianKuesioner` (
    `periodeId` VARCHAR(191) NOT NULL,
    `mahasiswaId` VARCHAR(191) NOT NULL,
    `kunci` VARCHAR(100) NOT NULL,

    PRIMARY KEY (`periodeId`, `mahasiswaId`, `kunci`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JawabanKuesioner` (
    `id` CHAR(36) NOT NULL,
    `periodeId` VARCHAR(191) NOT NULL,
    `bagian` ENUM('DOSEN', 'LAYANAN', 'FASILITAS') NOT NULL,
    `kelasId` VARCHAR(191) NULL,
    `dosenId` VARCHAR(191) NULL,
    `nilai` JSON NOT NULL,
    `komentar` VARCHAR(1000) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TindakLanjutKepuasan` (
    `periodeId` VARCHAR(191) NOT NULL,
    `aspek` ENUM('KEANDALAN', 'DAYA_TANGGAP', 'KEPASTIAN', 'EMPATI', 'SARANA') NOT NULL,
    `rencana` VARCHAR(600) NOT NULL,
    `penanggungJawab` VARCHAR(150) NULL,
    `status` ENUM('DIRENCANAKAN', 'BERJALAN', 'SELESAI') NOT NULL DEFAULT 'DIRENCANAKAN',
    `pelaksanaan` VARCHAR(1000) NULL,

    PRIMARY KEY (`periodeId`, `aspek`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PesertaKelas` ADD CONSTRAINT `PesertaKelas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PesertaKelas` ADD CONSTRAINT `PesertaKelas_mahasiswaId_fkey` FOREIGN KEY (`mahasiswaId`) REFERENCES `Mahasiswa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PeriodeKuesioner` ADD CONSTRAINT `PeriodeKuesioner_semesterId_fkey` FOREIGN KEY (`semesterId`) REFERENCES `Semester`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PengisianKuesioner` ADD CONSTRAINT `PengisianKuesioner_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `PeriodeKuesioner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PengisianKuesioner` ADD CONSTRAINT `PengisianKuesioner_mahasiswaId_fkey` FOREIGN KEY (`mahasiswaId`) REFERENCES `Mahasiswa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanKuesioner` ADD CONSTRAINT `JawabanKuesioner_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `PeriodeKuesioner`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanKuesioner` ADD CONSTRAINT `JawabanKuesioner_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanKuesioner` ADD CONSTRAINT `JawabanKuesioner_dosenId_fkey` FOREIGN KEY (`dosenId`) REFERENCES `Dosen`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TindakLanjutKepuasan` ADD CONSTRAINT `TindakLanjutKepuasan_periodeId_fkey` FOREIGN KEY (`periodeId`) REFERENCES `PeriodeKuesioner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Rancangan awal pertanyaan, bisa diubah kaprodi di portal
INSERT INTO `PertanyaanKuesioner` (`id`, `bagian`, `aspek`, `teks`, `urutan`) VALUES
  ('tanya-01', 'DOSEN', 'KEANDALAN', 'Dosen mengajar sesuai jadwal dan rencana perkuliahan', 1),
  ('tanya-02', 'DOSEN', 'KEANDALAN', 'Dosen menjelaskan materi dengan jelas dan runtut', 2),
  ('tanya-03', 'DOSEN', 'KEANDALAN', 'Metode dan media yang dipakai membantu saya memahami materi', 3),
  ('tanya-04', 'DOSEN', 'DAYA_TANGGAP', 'Dosen menanggapi pertanyaan dengan baik', 4),
  ('tanya-05', 'DOSEN', 'DAYA_TANGGAP', 'Tugas dan ujian mendapat umpan balik dalam waktu wajar', 5),
  ('tanya-06', 'DOSEN', 'KEPASTIAN', 'Dosen menguasai materi yang diajarkan', 6),
  ('tanya-07', 'DOSEN', 'KEPASTIAN', 'Cara penilaian dijelaskan sejak awal dan diterapkan dengan adil', 7),
  ('tanya-08', 'DOSEN', 'EMPATI', 'Dosen menghargai pendapat mahasiswa', 8),
  ('tanya-09', 'DOSEN', 'EMPATI', 'Dosen bersedia membantu mahasiswa yang mengalami kesulitan', 9),
  ('tanya-10', 'LAYANAN', 'KEANDALAN', 'Layanan administrasi selesai sesuai waktu yang dijanjikan', 10),
  ('tanya-11', 'LAYANAN', 'DAYA_TANGGAP', 'Petugas cepat menanggapi pertanyaan dan permintaan', 11),
  ('tanya-12', 'LAYANAN', 'KEPASTIAN', 'Syarat dan prosedur layanan jelas', 12),
  ('tanya-13', 'LAYANAN', 'KEPASTIAN', 'Informasi akademik yang saya terima benar dan tepat waktu', 13),
  ('tanya-14', 'LAYANAN', 'EMPATI', 'Petugas melayani dengan ramah dan penuh perhatian', 14),
  ('tanya-15', 'FASILITAS', 'SARANA', 'Ruang kuliah nyaman dan peralatannya berfungsi', 15),
  ('tanya-16', 'FASILITAS', 'SARANA', 'Alat dan bahan laboratorium cukup untuk praktikum', 16),
  ('tanya-17', 'FASILITAS', 'SARANA', 'Perlengkapan keselamatan laboratorium tersedia dan mudah dijangkau', 17),
  ('tanya-18', 'FASILITAS', 'SARANA', 'Buku dan jurnal yang saya perlukan mudah didapat', 18),
  ('tanya-19', 'FASILITAS', 'SARANA', 'Internet dan sistem informasi kampus mudah dipakai', 19);
