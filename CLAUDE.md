# Website Prodi Pendidikan Kimia

Website publik dan portal administrasi untuk prodi baru (5 dosen, 3 mahasiswa, 1 kaprodi sebagai admin).
Rencana lengkap: `docs/PLANNING.md`. Rencana teknis Tahap 1: `docs/TAHAP-1.md`. Baca bagian yang terkait sebelum mengerjakan sebuah fitur.

## Status

Tahap 1 langkah 1–6 selesai di lokal (login, hak akses, kelola akun, profil, tahun akademik, riwayat, skrip cadangan).
Pemasangan di VPS, cadangan malam, dan salinannya di luar VPS wajib selesai sebelum ada dokumen asli yang diupload. Rencananya di `docs/VPS.md`, disetujui 25 Desember 2026. Terpasang di `https://selmi.fztama.my.id` sejak 25 Desember 2026. Cadangan tersalin ke Backblaze B2, dan database beserta filenya sudah berhasil dipulihkan di Mac. Portal menyala sendiri setelah VPS dinyalakan ulang. Yang belum: template surat resmi, dan pengukuran ZIP besar.
Tahap 2 selesai di lokal: arsip perkuliahan, penelitian, PkM, dokumen dosen, dan dokumen prodi. Rincian dan keputusannya di `docs/TAHAP-2.md`.
Tahap 3 (layanan surat) disetujui 24 Desember 2026, rencana dan keputusannya di `docs/TAHAP-3.md`. Bagian A dan B selesai di lokal: pengajuan sampai surat terbit, cek keaslian, buku nomor, surat masuk, dan surat tugas ke arsip. Surat bernomor resmi menunggu VPS dan jawaban kampus. Rencana Tahap 4 (website publik) disetujui 24 Desember 2026, ada di `docs/TAHAP-4.md`. Bagian A dan B selesai di lokal: website, profil dosen, kurikulum, dokumen publik, berita, agenda, pratinjau link, dan peta situs. Isi asli dan pratinjau di WhatsApp menunggu VPS.
Tahap 5 (akreditasi dan evaluasi) disetujui 24 Desember 2026, rencana dan keputusannya di `docs/TAHAP-5.md`. Bagian A dan B selesai di lokal: peserta kelas, kuesioner, rekap, tindak lanjut, halaman kepuasan di website, peta bukti 65 elemen, ZIP, dan Excel DKPS. Rekap Excel belum dicoba di Excel dan Google Sheets, dan kuesioner sungguhan menunggu VPS.
Satu tahap selesai bila memenuhi kolom "Selesai bila". Perbarui bagian ini setiap tahap selesai.

## Teknologi yang direncanakan

- Satu repo TypeScript: `apps/web` (React + Vite), `apps/api` (Express), `packages/shared` (validasi dan tipe bersama)
- Semua data dan aturan bisnis lewat API Express `/api/v1`, supaya bisa dipakai aplikasi mobile nanti. Kode web tidak boleh memuat rahasia
- MariaDB 10.11 di lokal dan VPS, tanpa Docker, dengan Prisma 7 (Prisma 8 belum menyediakan adapter MySQL/MariaDB); setiap perubahan skema lewat migrasi
- Pengembangan dan pengujian di lokal, lalu dipasang di VPS lewat aaPanel. VPS: 4 core, RAM 3,9 GB (tersedia 2,1 GB), sisa disk 74 GB, dicek 24 Desember 2026 setelah upgrade. VPS dipakai bersama website lain, jadi build tetap tidak dijalankan di sana

## Perintah

- `npm run dev`: web di http://localhost:5173 dan API di port 4000. MariaDB lokal: `brew services run mariadb@10.11`
- `npm run typecheck`, `npm test` (API), `npm run test:e2e` (browser, memakai Chrome terpasang). Jangan jalankan kedua uji itu bersamaan, database ujinya sama
- `npm run db:migrasi`, `npm run db:contoh`, `npm run admin:buat -- --nama "..." --email ...`
- PDF surat dibuat LibreOffice lewat `SOFFICE_BIN` di `apps/api/.env`. Bila kosong, surat hanya tersedia dalam Word dan uji PDF dilewati
- `npm run cadangkan`, `npm run pulihkan -- --database <kosong> --folder <kosong> [--dari luar]` (memakai restic)
- `npm run coba-pulih`: latihan memulihkan cadangan VPS dari Backblaze B2 di Mac, lalu menghapusnya lagi
- Deploy: push ke `main` → GitHub Actions menguji dan menaruh build di cabang `rilis` → SSH ke VPS → `pkim perbarui`. Skrip dan konfigurasi server ada di `pasang/`. VPS dipakai bersama RMS dan LKI, jangan sentuh milik mereka

## Pola kode

- Rute khusus admin ditaruh di `apps/api/src/rute/v1/admin.ts`, yang seluruhnya dijaga `wajibPeran("ADMIN")` dan otomatis ikut diuji
- Aturan bisnis dan pencatatan riwayat ada di `apps/api/src/layanan`, dalam transaksi yang sama. Riwayat hanya mencatat nama kolom, bukan isinya
- Aturan siapa boleh melihat atau mengubah dokumen hanya ada di `apps/api/src/layanan/akses-dokumen.ts`. Setiap query dokumen, versi, kelas, dan kegiatan wajib memakai saringannya
- Upload lewat `denganUpload` (`middleware/upload.ts`), file disimpan lewat `layanan/penyimpanan.ts`. Status verifikasi melekat pada `VersiDokumen`, dan perubahannya mengunci baris `Dokumen` lebih dulu
- `JenisDokumen.modul` menentukan tempat dokumen: KELAS, PENELITIAN, PKM, DOSEN, atau PRODI. Penelitian dan PkM memakai satu tabel `Kegiatan`. Dokumen hanya bisa dikaitkan ke tempat yang modulnya sama
- Aturan siapa boleh melihat surat hanya ada di `layanan/akses-surat.ts`. Nomor surat hanya dibuat `ambilNomor` (`layanan/nomor-surat.ts`) di dalam transaksi persetujuan, dan penghitungnya wajib dibaca dengan `FOR UPDATE`
- Dokumen ber-`suratId` adalah salinan surat yang dibuat `layanan/arsip-surat.ts` saat surat terbit. File dan statusnya hanya boleh berubah lewat suratnya
- Buku nomor dan surat masuk khusus admin. Baris buku nomor tidak pernah dihapus
- Semua halaman portal didaftarkan di `apps/web/src/portal.tsx`, yang dimuat terpisah. `main.tsx`, halaman publik, dan komponen yang dipakainya hanya boleh mengambil tipe dari `@pkim/shared`, bukan nilainya (kecuali `@pkim/shared/ukuran`)
- Daftar bersaringan di web memakai `komponen/saringan.tsx`
- Di dalam `$transaction`, semua query memakai `tx`. Memanggil `db` di sana meminta koneksi kedua dan bisa macet, karena pool hanya 5 koneksi
- Rute tanpa login ada di `rute/v1/publik.ts`. Cek keaslian surat tidak boleh memuat nama lengkap, NIM, atau perihal. Data pribadi lain yang boleh keluar hanya profil dosen yang dinyalakan pemiliknya, tanpa NIP, NIDN, NUPTK, dan telepon. Pilih kolomnya satu per satu, jangan mengirim baris database utuh
- Aturan siapa boleh melihat foto dan profil di website hanya ada di `layanan/akses-website.ts`; dokumen publik memakai `dokumenPublik` di `akses-dokumen.ts`
- Tulisan disimpan sebagai JSON yang diperiksa `skemaTulisan` (`packages/shared/src/website.ts`) dan ditampilkan `komponen/tulisan.tsx`. Jangan pernah memasang HTML mentah. Bentuk baru harus ditambahkan di skema, editor, dan penampilnya sekaligus
- Berita diubah lewat `layanan/berita.ts`, yang mengunci barisnya dan memeriksa `revisi`. Siapa boleh melakukan apa hanya ada di fungsi `hak` di sana. Yang dilihat pengunjung memakai `beritaTerbit` di `akses-website.ts`
- Halaman publik dikirim Express lewat `rute/halaman.ts` (aktif bila `WEB_DIST` diisi), yang mengisi judul, pratinjau link, kode 404, dan data awal. Halaman publik baru didaftarkan di sana dan di `petaSitus`, selain di `main.tsx`. Kunci `DataAwal` harus sama dengan kunci di `apps/web/src/lib/website.ts`
- Foto website disimpan lewat `layanan/gambar.ts`, yang mengecilkannya dan membuang metadatanya
- Jawaban kuesioner tidak boleh bisa dikaitkan dengan mahasiswanya. Jangan menambah waktu, ID mahasiswa, atau ID berurutan ke `JawabanKuesioner`, jangan menambah waktu ke `PengisianKuesioner`, dan jangan mencatat pengisian di riwayat atau log
- Hasil kuesioner hanya dibaca `layanan/hasil-kuesioner.ts` dengan saringan `hasilTerbit` (`akses-evaluasi.ts`), dan yang keluar hanya rekap. Rekap dari kurang dari `MIN_PENGISI` orang ditahan
- Status elemen akreditasi dihitung `layanan/bukti.ts` dari dokumennya; yang disimpan hanya penilaian kaprodi. Kaitan jenis dokumen ke elemen ada di `JenisElemen`, kaitan tambahan di `DokumenElemen`
- Tabel DKPS disusun `layanan/dkps.ts`. ZIP bukti dialirkan `layanan/ekspor.ts`, satu pada satu waktu dan tanpa dikompresi; jangan menampung isinya di RAM. Dokumen rahasia hanya ikut bila diminta
- Jenis dokumen dengan `publikasi` punya isian media dan tahun terbit, yang dipakai Tabel 29
- Query di web yang isinya bergantung pada dokumen memakai awalan kunci `"arsip"`, supaya ikut segar lewat `segarkanArsip`
- Kunci baris (`FOR UPDATE` atau `LOCK IN SHARE MODE`) dijalankan sebagai query pertama di transaksinya, atau datanya dibaca oleh query berkunci itu sendiri. Setelah query lain, bacaan biasa memakai potret data lama
- Migrasi harus tetap bisa dipakai rilis sebelumnya, karena `pkim mundur` tidak memundurkan database. Menghapus atau mengganti nama kolom dilakukan di rilis berikutnya
- Nama tabel di SQL mentah ditulis persis seperti di skema. Linux membedakan huruf besar dan kecil, Mac tidak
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
