# Rencana teknis Tahap 1: fondasi dan login

Versi 24 Desember 2026. Langkah 1–6 selesai di lokal dengan data contoh. Langkah 7 (VPS) belum dikerjakan.

## Menjalankan di lokal

1. `brew services run mariadb@10.11`
2. Bila mulai dari awal: buat database `pkim_dev`, `pkim_test`, dan `pkim_shadow`, salin `apps/api/.env.example` menjadi `apps/api/.env` lalu isi, kemudian `npm install`, `npm run db:migrasi`, dan `npm run db:contoh`.
3. `npm run dev`, lalu buka http://localhost:5173.

Akun contoh: `kaprodi@contoh.test`, `bagus@contoh.test` (dosen), dan `dimas@contoh.test` (mahasiswa). Sandinya ada di `CONTOH_SANDI` pada `apps/api/.env`.

## Keputusan teknis

| Hal | Pilihan | Alasan |
| --- | --- | --- |
| Tampilan | React + Vite + TypeScript, Tailwind | Hasil build statis, tidak perlu proses Node.js di VPS |
| API | Express + TypeScript, alamat `/api/v1` | Bisa dipakai web dan aplikasi mobile nanti |
| Database | MariaDB 10.11 + Prisma 7 | Sama dengan versi di VPS; Prisma 8 belum menyediakan adapter MySQL/MariaDB |
| Login | Better Auth, sesi di database | Sesi bisa dicabut seketika; login Google dan token mobile bisa ditambahkan |
| Akun | Hanya dibuat admin | Pendaftaran mandiri dimatikan |
| Pengujian | Vitest dan Playwright | Hak akses diuji di API dan lewat browser |

## Struktur folder

```text
apps/
  web/                         React + Vite
    src/
      halaman/
        publik/                beranda sementara, diisi di Tahap 4
        auth/                  masuk, atur sandi
        portal/admin/          dasbor, pengguna, tahun akademik
        portal/dosen/          beranda, profil
        portal/mahasiswa/      beranda, profil
        portal/akun/           ganti sandi
      komponen/
      lib/                     pemanggil API, menu per peran
  api/                         Express
    prisma/                    schema.prisma, migrations/, seed.ts
    src/
      app.ts                   susunan aplikasi, tanpa membuka port
      server.ts                menjalankan aplikasi
      auth.ts
      middleware/              wajibMasuk, wajibPeran, penangan error
      rute/v1/                 pengguna, profil, tahun akademik
      layanan/                 aturan bisnis, hak akses, riwayat
    tests/
packages/
  shared/                      skema validasi Zod dan tipe
scripts/                       buat admin, cadangkan, pulihkan
e2e/                           uji lewat browser
```

- Hak akses diperiksa di Express pada setiap permintaan. Pengalihan halaman di React hanya untuk kenyamanan.
- Saat pengembangan, Vite meneruskan `/api` ke Express. Di VPS, Nginx yang melakukannya. Web dan API selalu memakai satu domain supaya cookie login berfungsi sama.
- Folder unggahan (`STORAGE_DIR`) berada di luar proyek dan folder publik. Folder ini baru dipakai di Tahap 2.

## Skema Prisma awal

```prisma
enum Peran {
  ADMIN
  DOSEN
  MAHASISWA
}

enum JenisSemester {
  GANJIL
  GENAP
}

enum StatusMahasiswa {
  AKTIF
  CUTI
  LULUS
  KELUAR
}


model User {
  id            String   @id
  name          String   // nama tanpa gelar
  email         String   @unique
  emailVerified Boolean  @default(false)
  image         String?
  aktif         Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  peran     PeranPengguna[]
  dosen     Dosen?
  mahasiswa Mahasiswa?
  sessions  Session[]
  accounts  Account[]
  aktivitas RiwayatAktivitas[]
}

model PeranPengguna {
  userId    String
  peran     Peran
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@id([userId, peran])
}

model Dosen {
  id            String  @id @default(cuid())
  userId        String  @unique
  nip           String? @unique
  nidn          String? @unique
  nuptk         String? @unique
  gelarDepan    String?
  gelarBelakang String?
  telepon       String?
  user          User    @relation(fields: [userId], references: [id], onDelete: Restrict)
}

model Mahasiswa {
  id       String          @id @default(cuid())
  userId   String          @unique
  nim      String          @unique
  angkatan Int
  status   StatusMahasiswa @default(AKTIF)
  telepon  String?
  user     User            @relation(fields: [userId], references: [id], onDelete: Restrict)
}

model TahunAkademik {
  id         String     @id @default(cuid())
  tahunMulai Int        @unique // 2026 tampil sebagai "2026/2027"
  semester   Semester[]
}

model Semester {
  id              String        @id @default(cuid())
  tahunAkademikId String
  jenis           JenisSemester
  tanggalMulai    DateTime      @db.Date
  tanggalSelesai  DateTime      @db.Date
  penandaAktif    Boolean?      @unique // hanya true atau null
  tahunAkademik   TahunAkademik @relation(fields: [tahunAkademikId], references: [id], onDelete: Restrict)

  @@unique([tahunAkademikId, jenis])
}

model RiwayatAktivitas {
  id        BigInt   @id @default(autoincrement())
  pelakuId  String?  // kosong bila dilakukan sistem
  aksi      String   // contoh: "pengguna.dibuat"
  objek     String
  objekId   String?
  rincian   Json?    // tanpa sandi, token, atau data rahasia
  createdAt DateTime @default(now())
  pelaku    User?    @relation(fields: [pelakuId], references: [id], onDelete: Restrict)

  @@index([objek, objekId])
  @@index([createdAt])
}
```

`Session`, `Account`, dan `Verification` mengikuti skema bawaan Better Auth.

- Kaprodi punya peran `ADMIN` dan `DOSEN`. Saat jabatan berganti, cukup peran `ADMIN` yang dipindahkan.
- Peran dan data profil dibuat dalam satu transaksi.
- Kolom unik `penandaAktif` menjamin hanya ada satu semester aktif.
- Akun dinonaktifkan, tidak dihapus, supaya arsip dan riwayat tetap utuh.

## Alur login

1. Admin membuat akun dan memilih peran.
2. Admin mengirim tautan aktivasi sekali pakai yang berlaku 24 jam.
3. Pengguna membuat sandinya sendiri, lalu masuk dengan email dan sandi.
4. Pengguna diarahkan sesuai peran: admin, dosen, atau mahasiswa. Kaprodi masuk ke ruang admin dan bisa beralih ke ruang dosen tanpa login ulang.

Aturannya:

- Pada setiap permintaan, API membaca sesi, status aktif, dan peran terbaru dari database. Tanpa sesi, jawabannya 401. Jika peran tidak sesuai, jawabannya 403.
- Login gagal menampilkan pesan umum, dan jumlah percobaan dibatasi.
- Sandi yang lupa diatur ulang lewat tautan baru dari admin. Server email belum diperlukan.
- Menonaktifkan akun atau mengatur ulang sandi mencabut semua sesinya.
- Admin terakhir tidak bisa dinonaktifkan atau dicabut perannya.

## Pemasangan di VPS

Layanan surat memerlukan LibreOffice dan beberapa pengaturan tambahan, lihat catatan pemasangan di `docs/TAHAP-3.md`.

Kondisi setelah upgrade, dicek 24 Desember 2026: 4 core, RAM 3,9 GB (tersedia 2,1 GB), swap 3 GB (terpakai 776 MB), disk 97 GB (sisa 74 GB).

Sebelum upgrade: 2 vCPU, RAM 1,9 GB (tersedia 598 MB), swap 3 GB (terpakai 835 MB), sisa disk 16 GB, klien MariaDB 10.11.10.

- Web di-build di laptop atau CI. Hasilnya disajikan langsung oleh Nginx.
- Express dijalankan lewat pengelola Node.js di aaPanel, tanpa Docker, dengan batas memori.
- Pakai MariaDB yang sudah ada di VPS, dengan database dan pengguna terpisah dari aplikasi lain.
- Swap yang ada sudah cukup sebagai pengaman lonjakan. Sebelum dan sesudah pemasangan, periksa `vmstat 1` supaya server tidak terus-menerus memakai swap.
- Konversi Word ke PDF di Tahap 3 diuji pemakaian memorinya dulu dan dijalankan satu per satu.

- Prisma CLI 7 membawa dua paket dengan peringatan `npm audit` (`mysql2`, `effect`). API tidak memakainya saat berjalan. Pantau rilis Prisma 7 berikutnya.
- `CADANGAN_KUNCI` disimpan juga di luar VPS. Tanpa kunci itu cadangan tidak bisa dibuka.
- Rencana pemasangan yang berlaku sekarang ada di `VPS.md`.

## Urutan kerja

1. Siapkan repo, Git, `.gitignore`, `.env.example`, dan MariaDB 10.11 lokal lewat Homebrew.
2. Buat skema, migrasi pertama, dan data contoh. Pastikan kolom `Json` tidak memicu migrasi berulang di MariaDB.
3. Bangun login, aktivasi, pemeriksaan akses, dan riwayat aktivitas di API.
4. Bangun kerangka portal yang nyaman di ponsel, tablet, dan desktop.
5. Bangun halaman kelola pengguna, profil, dan tahun akademik.
6. Buat skrip cadangan terenkripsi, lalu coba pulihkan di lokal.
7. Pasang di VPS dan jadwalkan cadangan tiap malam.

## Selesai bila

- Ketiga peran bisa masuk dan hanya melihat menunya.
- Mahasiswa yang memanggil API admin secara langsung tetap ditolak.
- Kaprodi bisa memakai ruang admin dan dosen dengan satu akun.
- Akun yang dinonaktifkan langsung kehilangan akses.
- Cadangan malam berjalan di VPS, tersalin ke luar VPS, dan berhasil dipulihkan.

## Perlu dikonfirmasi

- [x] Tautan aktivasi dan lupa sandi dikirim manual oleh admin
- [ ] Semester antara (sekarang belum dimasukkan)
- [ ] Domain dan tujuan salinan cadangan (sebelum langkah 7)
