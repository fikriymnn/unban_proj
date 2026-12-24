# Rencana pemasangan di VPS

Versi 25 Desember 2026. **Disetujui pada hari yang sama.** **Terpasang 25 Desember 2026** di `https://selmi.fztama.my.id`, dengan deploy otomatis dari GitHub cadangan otomatis di VPS, dan salinannya di Backblaze B2. Database dan file upload berhasil dipulihkan di Mac dari B2 pada hari yang sama, jadi dokumen asli sudah boleh di-upload. PDF dibuat dalam 4 detik di VPS, dan API memakai 206 MB setelah upload 10 MB. Setelah VPS dinyalakan ulang pada 25 Desember 2026, portal, jadwal cadangan, dan RMS kembali sendiri; LKI perlu dinyalakan manual dari aaPanel. Yang belum: membandingkan template surat resmi dengan aslinya di Word, dan mengukur ZIP besar.

Dokumen ini menggabungkan catatan VPS dari `TAHAP-1.md` sampai `TAHAP-5.md`. Bila isinya berbeda, yang berlaku dokumen ini.

## Hasil akhirnya

- Website dan portal terbuka lewat HTTPS dan bisa dipakai semua anggota prodi.
- Cadangan terenkripsi dibuat otomatis, disalin ke luar VPS, dan sudah pernah dipulihkan.
- Website lain di VPS yang sama tidak terganggu.
- Setelah ketiganya terbukti, barulah dokumen asli di-upload.

Target: selesai sebelum 15 Januari 2027, supaya kuesioner semester ganjil bisa diisi di portal. Bila terlambat, pakai versi kertas sesuai `TAHAP-5.md`.

## Yang sudah dicoba

Susunan rilisnya dicoba di Mac pada 25 Desember 2026, dalam mode produksi dengan database kosong:

- Paket terpasang tanpa alat pengembangan. Ukurannya sekitar 540 MB.
- Migrasi berjalan dari nol. Jenis dokumen, 65 elemen akreditasi, dan pertanyaan kuesioner langsung terisi.
- Halaman depan, berita, halaman 404, dan `robots.txt` menjawab dengan benar, dan semuanya bertanda "jangan masuk Google".
- Nama tabel di semua query yang ditulis langsung cocok huruf besar dan kecilnya. Di Mac perbedaan itu tidak terasa, tetapi di Linux membuat query gagal.

Yang belum bisa dicoba dari Mac: LibreOffice di Linux, Nginx milik aaPanel, dan pemakaian RAM di VPS.

## Pilihan teknis

| Hal | Pilihan | Alasan |
| --- | --- | --- |
| Menjalankan API | Layanan systemd, bukan pengelola Node.js aaPanel | Bisa membatasi RAM API dan LibreOffice sekaligus (awalnya 700 MB), dan menyala lagi sendiri bila mati |
| aaPanel | Tetap dipakai untuk website, sertifikat HTTPS, dan database | Sudah dipakai website lain di sana |
| Pengguna sistem | `pkim`, tanpa login dan tanpa akses root | Bila API dibobol, website lain tidak ikut terbuka |
| Database | Satu database dan satu pengguna baru, hanya dari dalam VPS | Terpisah dari aplikasi lain |
| Build | Di GitHub Actions, lalu diambil VPS | VPS tidak terbebani, dan semua uji ikut berjalan di Linux |
| Rilis | Satu folder per rilis. Yang aktif ditunjuk satu link | Kembali ke versi lama cukup memindahkan link |
| Cadangan | restic, menggantikan skrip `cadangkan` | Hanya menyimpan bagian yang berubah. Skrip lama menyalin semua file setiap malam: arsip 3 GB memerlukan sekitar 42 GB |

```
/www/pkim/
  rilis/20261228-100000/  kode dan hasil build, milik root
  kini -> rilis/...       rilis yang aktif
  data/                   file upload, izin 700
  rahasia/                pengaturan dan kunci, hanya terbaca root
  cadangan/               cadangan di VPS, tidak terbaca oleh API
  status/                 waktu cadangan terakhir, untuk dashboard
```

## Alur rilis lewat GitHub

Sama dengan RMS dan LKI, yang memakai VPS yang sama (`38.103.170.99`): push ke `main` → GitHub Actions → SSH ke VPS → skrip deploy.

1. GitHub Actions (`.github/workflows/rilis.yml`) menjalankan semua uji di Linux dengan MariaDB 10.11, membuat build, lalu menaruh hasilnya di cabang `rilis`. Bila ada uji yang gagal, VPS tidak disentuh.
2. Actions masuk ke VPS lewat SSH. Kuncinya hanya bisa menjalankan `pkim perbarui`, tidak bisa membuka terminal.
3. VPS mengambil cabang `rilis` dengan deploy key yang hanya bisa membaca repo ini, mencadangkan data, menyesuaikan database, lalu menyalakan rilis baru.

Bedanya dengan LKI dan RMS: build dilakukan di GitHub, bukan di VPS, dan API berjalan lewat systemd, bukan pengelola Node.js aaPanel atau Docker. Alasannya ada di "Pilihan teknis". Jangan menyentuh apa pun milik RMS (`/opt/rms`) dan LKI (`/www/wwwroot/lki_*`), dan jangan mengedit kode langsung di VPS.

| Perintah di VPS | Gunanya |
| --- | --- |
| `pkim siapkan` | Menyiapkan pengguna, folder, program, dan pengaturan. Aman diulang |
| `pkim perbarui` | Mencadangkan, memasang rilis terbaru, lalu memeriksa kesehatannya. Bila gagal, kembali sendiri ke rilis lama |
| `pkim mundur` | Kembali ke rilis sebelumnya. Database tidak ikut mundur, jadi migrasi harus tetap cocok dengan rilis sebelumnya |
| `pkim admin --nama "..." --email ...` | Membuat admin atau link password baru |
| `pkim cadangkan` | Mencadangkan sekarang |
| `pkim status` | Rilis, layanan, cadangan, dan RAM |

Yang sudah selesai dan diuji di Mac: cadangan dan pemulihan dengan restic, peringatan cadangan di dashboard, konfigurasi systemd dan Nginx, serta skrip `pkim` dengan server tiruan. Konfigurasi systemd dan Nginx baru bisa diuji sungguhan di VPS.

## Langkah di VPS

Password dan kunci dibuat di VPS dan tidak perlu dikirim ke chat.

### Urutan perintahnya

1. Di VPS, buat deploy key, lalu tambahkan hasilnya di GitHub (Settings → Deploy keys, tanpa izin tulis):
   `mkdir -p /www/pkim/rahasia && chmod 700 /www/pkim/rahasia && ssh-keygen -q -t ed25519 -N "" -C pkim-vps -f /www/pkim/rahasia/github && cat /www/pkim/rahasia/github.pub`
2. Di aaPanel, tambahkan website `selmi.fztama.my.id` (PHP: Static) beserta database MySQL-nya, lalu pasang SSL Let's Encrypt.
3. Di VPS, ambil skripnya, lalu siapkan:
   `GIT_SSH_COMMAND="ssh -i /www/pkim/rahasia/github -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new" git clone --depth 1 -b rilis git@github.com:fikriymnn/unban_proj.git /root/pkim-awal`
   `bash /root/pkim-awal/pasang/pkim.sh siapkan`
4. `pkim perbarui`, lalu `pkim status`.
5. Di aaPanel, Website → Config, sisipkan `include /www/pkim/kini/pasang/nginx.conf;` di dalam blok `server`, sebelum `location` pertama.
6. `pkim admin --nama "..." --email ... --dosen` untuk akun kaprodi.
7. Di GitHub, Settings → Secrets and variables → Actions: `VPS_HOST` dan `VPS_SSH_KEY` (isi `/www/pkim/rahasia/actions`). Sejak itu setiap push ke `main` terpasang sendiri.

Bagian di bawah menjelaskan alasan dan pemeriksaan setiap langkah.

### 1. Periksa keadaan VPS

Perintah ini hanya membaca, dan bisa dijalankan sekarang:

```bash
. /etc/os-release; echo "$PRETTY_NAME"; uname -m; ldd --version | head -1; systemctl --version | head -1; timedatectl | grep "Time zone"; grep -c sse4_2 /proc/cpuinfo; ls /www/server/nodejs 2>/dev/null; nginx -v; free -h; df -h /
```

Yang diperlukan: Linux x86_64 dengan glibc 2.28 atau lebih baru untuk Node 24, dan systemd. Bila sistemnya terlalu lama, pemasangan berhenti di sini dan kita bahas pilihannya.

### 2. Amankan yang sudah berjalan

- Buat snapshot VPS dari penyedianya, dan cadangan database website lain lewat aaPanel.
- Catat RAM dan daftar website yang berjalan sebagai pembanding.

### 3. Siapkan tempatnya

- Buat pengguna sistem, folder, dan database.
- Pasang Node 24, LibreOffice Writer tanpa tampilan, huruf untuk surat, dan restic.
- Times New Roman tidak tersedia bawaan di Linux. Liberation Serif punya lebar huruf yang sama, jadi susunan barisnya tetap. Template resmi tetap dibandingkan dengan aslinya di Word.
- Buat `.env`. Simpan salinan kunci cadangan di luar VPS, karena tanpa kunci itu cadangan tidak bisa dibuka.

### 4. Pasang rilis pertama

- Jalankan migrasi dan nyalakan layanan. **Jangan** menjalankan `db:contoh` di VPS.
- API hanya mendengarkan dari dalam VPS. Portnya tidak dibuka di firewall.

### 5. Sambungkan domain

- Arahkan `selmi.fztama.my.id` ke VPS dan pasang sertifikat HTTPS lewat aaPanel.
- Atur Nginx:
  - File hasil build disajikan Nginx. Alamat lain diteruskan ke API, supaya judul, pratinjau link, dan halaman 404-nya benar.
  - Upload sampai 26 MB, tanpa ditulis dua kali ke disk.
  - Download ZIP tidak ditampung di disk, dan batas waktunya dilonggarkan.
  - Pengiriman kuesioner tidak dicatat di log akses.
- `TAMPIL_DI_GOOGLE` tetap `tidak`.

### 6. Nyalakan cadangan, lalu coba pulihkan

- Jadwal: setiap malam pukul 01.30, dan setiap jam pada pukul 07.00–18.00. Cadangan per jam penting untuk buku nomor surat: nomor yang hilang bisa terpakai dua kali.
- Masa simpan: 24 cadangan terakhir, lalu 14 harian, 8 mingguan, dan 12 bulanan.
- Latihan pemulihan: `npm run coba-pulih` di Mac, dengan kunci di `../unban_proj_data/cadangan-vps.env` (di luar repo). Ulangi setiap tiga bulan.
- Pemulihan dicoba **di Mac Anda dari salinan luar**, bukan di VPS, karena itulah keadaan bila VPS rusak.

### 7. Ukur dan periksa

| Yang diperiksa | Batas |
| --- | --- |
| RAM API saat upload 25 MB, foto 25 MB, surat PDF, dan ZIP 1 GB | Di bawah 700 MB, dan sisa RAM VPS minimal 1 GB |
| Kenaikan RAM saat ZIP 1 GB | 50 MB. Di Mac 49 MB, jadi tipis |
| Swap | Tidak terus dipakai saat `vmstat 1` |
| Website lain | Semua tetap terbuka |
| Login salah berulang kali | Dibatasi menurut alamat asli pengunjung, bukan alamat Nginx |
| VPS dinyalakan ulang | Portal menyala sendiri |

VPS dinyalakan ulang pada jam sepi, karena website lain ikut mati sebentar.

### 8. Serahkan ke pengguna

1. Buat akun kaprodi. Kaprodi mengisi tahun akademik, mata kuliah, dan kelas.
2. Satu dosen dan satu mahasiswa mencoba dari ponselnya selama beberapa hari.
3. Semua dosen dan mahasiswa mendapat link aktivasi. Mulai titik ini dokumen asli boleh di-upload.

Akun dan isi contoh di Mac tidak dipindahkan.

## Yang tetap menunggu

- **Surat resmi** menunggu domain tetap, karena alamatnya tercetak permanen di QR, serta jawaban kampus di `TAHAP-3.md`.
- **Tampil di Google** menunggu domain tetap dan isi asli.
- **Pratinjau link di WhatsApp** bisa dicoba setelah langkah 5.

## Risiko

| Risiko | Penanganan |
| --- | --- |
| Website lain di VPS dibobol, lalu dokumen prodi ikut terbaca | Pengguna sistem terpisah, izin folder tertutup, `.env` hanya bisa dibaca API. Tidak menolong bila yang dibobol akses root atau aaPanel |
| Orang yang menguasai VPS menghapus salinan luar | Salinan kedua di hard disk eksternal, sebulan sekali |
| RAM habis | Batas 700 MB menghentikan API lebih dulu, bukan website lain, lalu API menyala lagi |
| Pembaruan membuat portal rusak | Kembali ke rilis lama. Cadangan dibuat sebelum setiap migrasi |
| Dokumen yang dihapus permanen masih ada di cadangan | Ikut hilang paling lama setelah 12 bulan. Pengguna perlu tahu |

## Catatan tentang kuesioner

Cadangan per jam memperjelas kapan sebuah jawaban masuk. Orang yang memegang kunci cadangan bisa membandingkan dua cadangan dan menebak jawaban siapa itu, apalagi mahasiswanya baru tiga. Batas ini sudah disebut di `TAHAP-5.md`, tetapi kunci cadangan sebaiknya dipegang orang yang tidak dinilai di kuesioner.

## Selesai bila

- Ketiga peran bisa login dari ponsel lewat domain dengan HTTPS.
- Satu surat contoh menjadi PDF di VPS dengan tata letak yang sama seperti di Word.
- Cadangan otomatis berhasil tiga malam berturut-turut dan ada di luar VPS.
- Cadangan dari luar VPS berhasil dipulihkan di Mac, dan isinya cocok.
- Cadangan yang sengaja digagalkan memunculkan peringatan di dashboard.
- Kembali ke rilis lama pernah dicoba.
- Semua batas di langkah 7 terpenuhi.

## Perlu keputusan pemilik proyek

Kolom usulan dipakai bila tidak ada perubahan.

| Hal | Usulan |
| --- | --- |
| Alamat website | **Diputuskan 25 Desember 2026: `selmi.fztama.my.id`.** Diperlakukan sebagai alamat sementara sampai pemilik proyek menyatakan tetap. Pindah domain nanti cukup mengubah pengaturan, asal belum ada surat resmi |
| Tempat salinan luar | **Diputuskan 25 Desember 2026: Backblaze B2.** 10 GB pertama gratis, selebihnya $6,95 per TB per bulan |
| Pemilik akun penyimpanan | Akun atas nama prodi, bukan pribadi |
| Yang menjalankan perintah di VPS | Anda, atau Claude lewat akses SSH yang Anda buatkan |
| Jadwal cadangan | Setiap malam dan setiap jam kerja |

Google Drive juga bisa dipakai dan mungkin gratis, tetapi izin aksesnya bisa habis setiap 7 hari bila aplikasinya di Google masih berstatus percobaan. Cadangan lalu berhenti sampai seseorang login lagi.

Semua salinan sudah terenkripsi sebelum keluar dari VPS. Tetap tanyakan ke kampus apakah data mahasiswa boleh disimpan di layanan luar.

## Sumber

- [Node.js: perubahan dari versi 22 ke 24](https://nodejs.org/id/blog/migrations/v22-to-v24)
- [restic: menghapus cadangan lama](https://restic.readthedocs.io/en/stable/060_forget.html)
- [Forum rclone: izin Google Drive habis setiap 7 hari](https://forum.rclone.org/t/7-day-reconnect-of-google-drive-oauth/50148)
