# Website Prodi Pendidikan Kimia

Website publik dan portal administrasi untuk prodi baru (5 dosen, 3 mahasiswa, 1 kaprodi sebagai admin).
Rencana lengkap: `docs/PLANNING.md`. Rencana teknis Tahap 1: `docs/TAHAP-1.md`. Baca bagian yang terkait sebelum mengerjakan sebuah fitur.

## Status

Tahap 1 langkah 1–6 selesai di lokal (login, hak akses, kelola akun, profil, tahun akademik, riwayat, skrip cadangan).
Sisa Tahap 1: pasang di VPS dan jadwalkan cadangan malam. Setelah itu ikuti urutan tahap di planning.
Satu tahap selesai bila memenuhi kolom "Selesai bila". Perbarui bagian ini setiap tahap selesai.

## Teknologi yang direncanakan

- Satu repo TypeScript: `apps/web` (React + Vite), `apps/api` (Express), `packages/shared` (validasi dan tipe bersama)
- Semua data dan aturan bisnis lewat API Express `/api/v1`, supaya bisa dipakai aplikasi mobile nanti. Kode web tidak boleh memuat rahasia
- MariaDB 10.11 di lokal dan VPS, tanpa Docker, dengan Prisma 7 (Prisma 8 belum menyediakan adapter MySQL/MariaDB); setiap perubahan skema lewat migrasi
- Pengembangan dan pengujian di lokal, lalu dipasang di VPS lewat aaPanel. RAM VPS terbatas (total 1,9 GB, tersedia sekitar 600 MB), jadi build tidak dijalankan di VPS

## Perintah

- `npm run dev`: web di http://localhost:5173 dan API di port 4000. MariaDB lokal: `brew services run mariadb@10.11`
- `npm run typecheck`, `npm test` (API), `npm run test:e2e` (browser, memakai Chrome terpasang). Jangan jalankan kedua uji itu bersamaan, database ujinya sama
- `npm run db:migrasi`, `npm run db:contoh`, `npm run admin:buat -- --nama "..." --email ...`
- `npm run cadangkan`, `npm run pulihkan -- <berkas> --database <kosong> --folder <kosong>`

## Pola kode

- Rute khusus admin ditaruh di `apps/api/src/rute/v1/admin.ts`, yang seluruhnya dijaga `wajibPeran("ADMIN")` dan otomatis ikut diuji
- Aturan bisnis dan pencatatan riwayat ada di `apps/api/src/layanan`, dalam transaksi yang sama. Riwayat hanya mencatat nama kolom, bukan isinya
- Skema validasi dan tipe jawaban API ditulis sekali di `packages/shared`

## Aturan yang tidak boleh dilanggar

- Hak akses diperiksa di server pada setiap permintaan. Menyembunyikan menu saja tidak cukup.
- Satu akun bisa punya lebih dari satu peran (kaprodi juga dosen).
- Berkas unggahan disimpan di luar folder publik dan hanya dibuka lewat pemeriksaan akses.
- Nilai, ijazah, dan identitas mahasiswa selalu berstatus rahasia.
- Nomor surat dibuat saat surat disetujui, di dalam transaksi database dengan unique constraint. Nomor surat batal tidak dipakai ulang.
- Unggahan baru membuat versi baru dan tidak menimpa berkas lama. Hapus berarti masuk tempat sampah.
- Satu dokumen diunggah sekali, lalu ditautkan ke modul dan kriteria akreditasi.
- Unggah, ubah, setujui, dan hapus dicatat di riwayat aktivitas.
- Jangan pernah commit `.env`, kata sandi, atau dokumen asli prodi. Pakai data contoh untuk pengembangan.

## Tampilan

- Teks antarmuka berbahasa Indonesia.
- Istilah Inggris yang lazim dipakai sehari-hari tidak diterjemahkan: dashboard, login, logout, password, link, email, upload, download, file. Jangan tulis "dasbor", "sandi", "tautan", "unggah", "unduh", atau "berkas" di antarmuka.
- Nyaman di ponsel dan tablet, mudah bagi pengguna baru maupun lama.
- Tailwind CSS 4. Warna, huruf, dan kelas dasar (`wadah`, `tombol`, `isian`) ada di `apps/web/src/gaya.css`; pakai token itu, jangan warna lepas.
- Identitas Universitas Bandung: biru `#195d9d` dan tinta `#172032` dari logo, judul Marcellus, isi Source Sans 3. Logo di `apps/web/public`, versi PNG tanpa latar di `aset/`.
- Setiap halaman portal memakai komponen `Halaman`, yang membuat bidang judul bermotif lambang.
- Tata letak rapi, interaktif, profesional, dan tidak terlihat seperti buatan AI.

## Belum diputuskan: tanyakan, jangan diasumsikan

Daftar lengkap ada di bagian "Yang perlu diputuskan sebelum mulai" di planning. Yang memengaruhi kode:

- Surat yang dinomori prodi dan yang harus lewat fakultas
- Format nomor dan kop surat (buat bisa diatur, jangan ditulis tetap di kode)
- Bentuk tanda tangan yang diterima kampus
- Domain dan server
