# Rencana teknis Tahap 2: arsip inti

Disetujui 24 Desember 2026. **Bagian A dan B selesai di lokal pada hari yang sama.** Yang tersisa: pemasangan di VPS, lalu pengisian dokumen asli.

Dikerjakan di lokal dengan dokumen contoh. Dokumen asli baru boleh diupload setelah VPS dan cadangan malam berjalan.

## Cakupan

**Bagian A, arsip perkuliahan (didahulukan)**

- Mata kuliah, kelas per semester, dan dosen pengampu
- Upload dokumen, versi, verifikasi, dan tempat sampah
- Daftar periksa dokumen per kelas
- Pencarian dan filter
- Dokumen dikaitkan ke sembilan kriteria LAMDIK

**Bagian B, arsip lainnya**

- Penelitian dan PkM, lengkap dengan tahun, sumber dana, jumlah dana, dan mahasiswa yang terlibat
- Dokumen dosen (ijazah, sertifikat, BKD) dan dokumen prodi (SK, notulen, MoU, dan lainnya)

Ekspor ZIP, rekap Excel, dan dashboard bukti per kriteria tetap di Tahap 5.

## Alur dokumen

1. Dosen membuka daftar periksa kelasnya, lalu meng-upload file ke baris yang masih kosong. Judul, semester, pemilik, tingkat akses, dan kriterianya terisi otomatis.
2. Dosen menyimpannya sebagai draf atau langsung mengajukan.
3. Kaprodi memverifikasi, atau mengembalikan dengan catatan.
4. Bila dikembalikan, dosen meng-upload versi baru dan mengajukannya lagi.

**Status melekat pada versi, bukan pada dokumen.** Bila RPS yang sudah terverifikasi diganti dengan versi baru, versi lama tetap menjadi bukti yang sah sampai versi baru selesai diverifikasi.

## Skema yang ditambahkan

| Tabel | Isi penting |
| --- | --- |
| `MataKuliah` | kode (unik), nama, SKS, semester ke- |
| `Kelas` | mata kuliah, semester, nama kelas; kombinasinya unik |
| `PengampuKelas` | kelas dan dosen; satu kelas bisa punya lebih dari satu dosen |
| `JenisDokumen` | nama, modul (perkuliahan, penelitian, PkM, dosen, prodi), masuk daftar periksa atau tidak, per semester atau tidak, akses bawaan, selalu rahasia atau tidak, kriteria bawaan |
| `Dokumen` | judul, jenis, pemilik, tingkat akses, link atau DOI, semester (untuk jenis per semester di luar kelas), waktu dan pelaku penghapusan |
| `DokumenKelas` | kaitan dokumen ke kelas; satu dokumen bisa dipakai beberapa kelas tanpa di-upload ulang |
| `VersiDokumen` | nomor versi (unik per dokumen), nama file asli, lokasi simpan, tipe, ukuran, SHA-256, status, catatan, pemeriksa |
| `KriteriaAkreditasi` | nomor 1–9 dan nama |
| `DokumenKriteria` | kaitan dokumen ke kriteria, bisa lebih dari satu |
| `Kegiatan` | penelitian dan PkM dalam satu tabel: jenis, judul, tahun akademik, sumber dana, nama lembaga pemberi dana, jumlah dana, status |
| `AnggotaDosen`, `AnggotaMahasiswa` | tim kegiatan; paling banyak satu ketua, dan peran tiap mahasiswa |
| `DokumenKegiatan` | kaitan dokumen ke kegiatan; satu dokumen bisa dipakai beberapa kegiatan sejenis |

`JenisDokumen` berupa tabel supaya kaprodi bisa menambah jenis tanpa mengubah kode. Enam jenis awal untuk daftar periksa: RPS, kontrak kuliah, presensi, soal, nilai, dan refleksi. Materi ajar dan jurnal kuliah tersedia sebagai pelengkap. Presensi ikut dikunci rahasia karena memuat identitas mahasiswa.

Bagian B menambah 36 jenis untuk penelitian, PkM, dokumen dosen, dan dokumen prodi, lengkap dengan kriterianya. Yang dikunci rahasia: ijazah, bukti keterlibatan mahasiswa, daftar hadir PkM, data mahasiswa, dan prestasi mahasiswa. Pilihan sumber dana mengikuti tabel LAMDIK: perguruan tinggi, mandiri, lembaga dalam negeri, dan lembaga luar negeri.

## Hak akses dokumen

| Tingkat | Yang bisa membuka |
| --- | --- |
| Publik | Semua orang, hanya versi terverifikasi |
| Internal | Kaprodi dan semua dosen; di luar pengelolanya hanya versi terverifikasi |
| Rahasia | Kaprodi, pemilik, dan dosen pengampu kelas atau tim kegiatan yang sama |

- Nilai, ijazah, dan identitas mahasiswa selalu rahasia. Pilihan aksesnya dikunci di API, bukan hanya di layar.
- Mahasiswa bisa membuka RPS yang sudah terverifikasi, dan tidak bisa membuka dokumen internal lain.
- Draf hanya terlihat oleh pemilik, dosen pengampu kelas atau tim kegiatan yang sama, dan kaprodi.
- Data kegiatan (dana, tim, mahasiswa) hanya terlihat oleh timnya dan kaprodi. Dosen lain tetap bisa membuka dokumen internalnya yang sudah terverifikasi.
- SK jabatan, sertifikat pendidik, dan BKD awalnya rahasia, tetapi bisa diubah menjadi internal.
- Dokumen prodi dikelola oleh siapa pun yang sedang menjadi admin. Mantan kaprodi kehilangan hak pengelolanya walaupun dulu ia yang meng-upload.
- Jenis yang sudah dikunci rahasia tidak bisa dibuka lagi lewat portal. Hanya kaprodi yang bisa membuat dokumen menjadi publik.
- Satu fungsi pemeriksa dipakai untuk daftar, pencarian, dan download, supaya dokumen rahasia tidak bocor lewat hasil pencarian.

## Penyimpanan file

- Disimpan di `STORAGE_DIR` dengan nama acak. Nama asli hanya ada di database.
- Tipe yang diterima: PDF, DOCX, XLSX, PPTX, JPG, dan PNG, maksimal 25 MB. Isi file ikut diperiksa, bukan hanya akhiran namanya.
- File dialirkan langsung ke disk supaya hemat RAM.
- Download selalu lewat API yang memeriksa akses. Download dokumen rahasia dicatat di riwayat.
- File yang sama persis memunculkan peringatan dan tawaran memakai dokumen yang sudah ada.
- Hapus berarti masuk tempat sampah. Hanya kaprodi yang bisa menghapus permanen, setelah konfirmasi.
- Sisa disk VPS 74 GB. Setiap cadangan masih menyalin semua file dan disimpan 14 hari, jadi arsip 3 GB memerlukan sekitar 42 GB. Cadangan sebaiknya menjadi inkremental sebelum arsip mencapai ukuran itu.

## Catatan untuk pemasangan di VPS

- Nginx pada `/api`: `client_max_body_size 26m;` (bawaannya hanya 1 MB) dan `proxy_request_buffering off;` supaya file tidak ditulis ke disk dua kali.
- `STORAGE_DIR` dibuat di luar folder website, milik pengguna yang menjalankan API, dengan izin 700.
- Jalankan API lewat `npm start`, yang membatasi heap Node. Di lokal pemakaian RAM berhenti di sekitar 260 MB, dibanding 380 MB tanpa batas. Ukur ulang di VPS.
- Setelah migrasi `arsip` dan `kegiatan`, jenis dokumen dan sembilan kriteria langsung terisi.

## Halaman

| Ruang | Halaman |
| --- | --- |
| Dosen | Beranda berisi dokumen yang belum lengkap, Pengajaran (kelas dan daftar periksa), Penelitian, PkM, Dokumen saya |
| Kaprodi | Perlu diperiksa, Arsip prodi (cari dan filter, dokumen prodi per kriteria), Mata kuliah dan kelas, Penelitian dan PkM, Jenis dokumen, Tempat sampah |
| Mahasiswa | RPS mata kuliah |

## Urutan kerja

1. Skema, migrasi, dan data contoh
2. Mata kuliah, kelas, dan pengampu
3. Upload, versi, download, dan pemeriksaan akses, beserta ujinya
4. Daftar periksa dosen
5. Verifikasi kaprodi
6. Pencarian, filter, dan tempat sampah
7. Penelitian, PkM, dokumen dosen, dan dokumen prodi

## Selesai bila

- Dosen bisa melengkapi daftar periksa satu kelas dari ponsel.
- Versi lama tetap bisa dibuka, dan versi baru tidak menggugurkan bukti yang sudah terverifikasi.
- Dosen lain dan mahasiswa ditolak saat membuka dokumen rahasia lewat link langsung, dan judulnya tidak muncul di pencarian mereka.
- File berbahaya atau yang akhirannya dipalsukan ditolak.
- Setelah VPS siap: semua dosen sudah meng-upload RPS dan dokumen semester ini.

## Catatan untuk Tahap 5

- Tabel publikasi LAMDIK (29–30) menghitung publikasi menurut kategori media per tahun. Kategori itu belum dicatat; sekarang publikasi baru berupa dokumen dengan link atau DOI.
- Rekap penelitian dan PkM memakai rentang TS-2 sampai TS, yang bisa dihitung dari tahun akademik kegiatan.

## Keputusan

Disetujui 24 Desember 2026:

- [x] Kaprodi boleh memverifikasi dokumennya sendiri, dan itu tercatat di riwayat
- [x] Dosen boleh melihat dokumen internal dosen lain
- [x] Daftar periksa berisi enam jenis di atas. Soal dianggap rahasia
- [x] Batas 25 MB per file; video disimpan sebagai link
