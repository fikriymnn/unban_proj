# Planning website Prodi Pendidikan Kimia

Versi 24 Desember 2026 · Fikri Zaki Aditama

Website ini punya dua sisi: halaman publik untuk profil dan berita, serta portal login tempat semua administrasi prodi diisi sekali, diarsipkan, dan dipakai ulang untuk akreditasi. Arsip dan layanan surat dibangun lebih dulu karena langsung berguna bagi 5 dosen dan 3 mahasiswa, dan karena akreditasi berikutnya perlu diajukan paling lambat April 2028.

## Pengguna dan hak akses

Ada empat jenis pengguna. Dosen mengisi arsipnya sendiri, dan kaprodi memeriksa serta melihat semuanya.

| Fitur | Pengunjung | Mahasiswa (3) | Dosen (5) | Admin kaprodi |
| --- | --- | --- | --- | --- |
| Profil prodi dan berita | Lihat | Lihat | Lihat, usulkan berita | Tulis dan terbitkan |
| Profil pribadi | – | Ubah milik sendiri | Ubah milik sendiri | Lihat dan ubah semua |
| Pengajuan surat | – | Ajukan, pantau, unduh | Ajukan, pantau, unduh | Periksa, setujui, beri nomor |
| Arsip mengajar, penelitian, PkM | – | – | Isi milik sendiri | Lihat semua, verifikasi |
| Arsip kurikulum | – | Lihat RPS yang terbit | Isi mata kuliah yang diampu | Kelola semua |
| Akreditasi, evaluasi, data mahasiswa | – | Isi kuesioner | Lihat hasil evaluasi sendiri | Kelola semua |
| Akun, template surat, format nomor | – | – | – | Kelola |

- **Mahasiswa sebaiknya punya akun juga.** Dengan akun, identitas pemohon surat pasti benar dan statusnya bisa dipantau. Untuk 3 orang, admin cukup membuatkan akunnya.
- **Kaprodi juga seorang dosen.** Satu akun bisa memegang dua peran, sehingga arsip mengajar kaprodi tidak perlu akun terpisah.
- **Jabatan bisa berganti.** Hak admin melekat pada peran. Saat kaprodi berganti, arsip tetap utuh dan perannya tinggal dipindahkan.

## Struktur menu

Menu yang tampil mengikuti peran, sehingga mahasiswa dan dosen hanya melihat yang mereka perlukan.

| Bagian | Menu |
| --- | --- |
| Halaman publik | Beranda · Profil (visi keilmuan, sejarah, struktur, akreditasi) · Dosen · Kurikulum · Berita dan agenda · Dokumen publik · Cek keaslian surat · Kontak |
| Portal mahasiswa | Beranda · Profil saya · Ajukan surat · RPS mata kuliah · Kuesioner |
| Portal dosen | Beranda (tugas yang belum lengkap) · Profil saya · Pengajaran · Penelitian · PkM · Penunjang · Ajukan surat · Hasil evaluasi |
| Admin kaprodi | Dashboard · Arsip prodi · Persuratan · Akreditasi · Evaluasi · Dosen dan mahasiswa · Berita dan halaman · Pengaturan |

Dashboard kaprodi menjawab tiga hal begitu dibuka: surat yang menunggu persetujuan, dokumen dosen yang belum masuk semester ini, dan kriteria akreditasi yang buktinya masih kosong.

## Modul arsip dan kaitannya dengan akreditasi

Sembilan modul di bawah mengikuti sembilan kriteria [instrumen LAMDIK IAPSK 3.0 untuk program sarjana](https://lamdik.or.id/wp-content/uploads/2026/02/Buku-3-PT-S1-3.0.pdf), sehingga arsip harian langsung menjadi bukti akreditasi.

| Modul | Yang diarsipkan | Pengisi | Kriteria LAMDIK |
| --- | --- | --- | --- |
| Dokumen dasar prodi | SK izin prodi, visi keilmuan, renstra, renop, bukti sosialisasi dan survei pemahaman visi | Kaprodi | 1. Visi keilmuan |
| Tata kelola dan kerja sama | Struktur organisasi, uraian tugas, notulen rapat, laporan kinerja, MoU, MoA, IA | Kaprodi | 2. Tata pamong |
| Mahasiswa | Data per angkatan, seleksi, bimbingan akademik, prestasi, karya, kuesioner kepuasan | Kaprodi | 3. Mahasiswa |
| Dosen | Ijazah, jabatan fungsional, sertifikat, BKD per semester, pengembangan kompetensi | Dosen | 4. Dosen dan tendik |
| Keuangan dan sarana | RKA, realisasi anggaran, inventaris alat dan bahan lab, dokumen K3L | Kaprodi | 5. Keuangan dan sarpras |
| Kurikulum dan pembelajaran | Kurikulum OBE, peta CPL–CPMK, RPS, materi ajar, jurnal kuliah, presensi, soal, nilai | Dosen, kaprodi | 6. Pendidikan |
| Penelitian | Roadmap, proposal, kontrak, laporan, publikasi dan DOI, mahasiswa yang terlibat | Dosen | 7. Penelitian |
| Pengabdian (PkM) | SK, proposal, sumber dana, laporan, foto, daftar hadir, peran mahasiswa | Dosen | 8. PkM |
| Mutu dan evaluasi | Dokumen SPMI, evaluasi dosen oleh mahasiswa, monev RPS, audit internal, tindak lanjut | Kaprodi | 9. Penjaminan mutu |

**Tenggat pengajuan: 19 April 2028.** SK LAMDIK yang ditetapkan 17 November 2026 memberi status terakreditasi pertama dari 13 Oktober 2026 sampai 19 Oktober 2028. [Peraturan LAMDIK Nomor 27 Tahun 2023](https://lamdik.or.id/wp-content/uploads/2024/12/Peraturan-LAMDIK-Nomor-27-Tahun-2023-Tentang-Mekanisme-Akreditasi-Program-Studi-Pada-Lingkup-Kependidikan-LAMDIK.pdf) mewajibkan prodi baru mengajukan akreditasi paling lambat 6 bulan sebelum masa berlaku berakhir. Targetkan semua bukti lengkap pada 29 Februari 2028, supaya ada waktu menyusun LED dan DKPS.

**Catat angka sejak semester pertama.** Sebagian besar tabel penelitian dan PkM di instrumen meminta data tiga tahun terakhir (TS-2 sampai TS). Karena itu, setiap arsip penelitian dan PkM perlu kolom tahun, sumber dana, jumlah dana, dan mahasiswa yang terlibat.

## Aturan pengarsipan

Satu dokumen diunggah sekali, lalu ditautkan ke semua tempat yang membutuhkannya. RPS Kimia Dasar, misalnya, muncul di arsip dosen, arsip kurikulum, dan bukti kriteria 6 tanpa diunggah tiga kali.

- **Keterangan wajib setiap dokumen:** judul, jenis, tahun akademik dan semester, pemilik, kriteria akreditasi, status, serta tingkat akses (publik, internal, atau rahasia).
- **Status:** draf → diajukan → terverifikasi, atau dikembalikan dengan catatan. Hanya dokumen terverifikasi yang dihitung sebagai bukti.
- **Versi:** unggahan baru tidak menimpa yang lama. Versi terdahulu tetap bisa dibuka.
- **Hapus:** dokumen masuk ke tempat sampah dulu, dan hanya admin yang bisa menghapus permanen.
- **Riwayat:** sistem mencatat siapa mengunggah, mengubah, dan menyetujui, beserta waktunya.
- **Daftar periksa per semester:** setiap mata kuliah otomatis punya daftar dokumen (RPS, kontrak kuliah, presensi, soal, nilai, refleksi). Dosen cukup melengkapi yang masih kosong.
- **Ekspor:** satu tombol mengunduh ZIP bukti per kriteria dan rekap Excel per tahun.

Website ini melengkapi SISTER dan PDDikti, yang tetap menjadi tempat pelaporan resmi. Arsip BKD di sini berfungsi sebagai gudang bukti yang siap diunggah ke SISTER.

## Layanan surat

Pemohon mengisi formulir pendek, dan sistem yang menyusun surat, memberi nomor, serta mengarsipkannya.

```mermaid
flowchart LR
  A["1. Ajukan<br/>Pilih jenis surat dan isi formulir; data diri otomatis"] --> B["2. Periksa<br/>Kaprodi melihat pratinjau surat jadi"]
  B -->|dikembalikan bila perlu revisi| A
  B --> C["3. Setujui dan nomori<br/>Sistem mengambil nomor berikutnya"]
  C --> D["4. Terbitkan PDF<br/>Dari template, dengan kode QR pengecekan"]
  D --> E["5. Unduh<br/>Pemohon mendapat pemberitahuan"]
  E --> F["6. Terarsip<br/>Tercatat otomatis di buku nomor surat"]
```

### Jenis surat awal

| Pemohon | Surat |
| --- | --- |
| Mahasiswa | Keterangan aktif kuliah · izin observasi atau penelitian · pengantar PLP/magang · rekomendasi · izin peminjaman lab |
| Dosen | Surat tugas mengajar, penelitian, PkM, atau seminar · permohonan narasumber · undangan rapat · keterangan melaksanakan kegiatan |

Mulai dengan 4–5 surat yang paling sering diminta. Jenis lain ditambahkan lewat menu admin: unggah template Word, lalu tentukan kolom isian dan kode suratnya.

### Penomoran

Contoh format: **012/ST/PKIM/III/2027**, yaitu nomor urut / kode jenis / kode prodi / bulan / tahun. Format akhir mengikuti tata naskah dinas kampus dan bisa diatur di menu admin.

- Nomor urut diberikan otomatis saat disetujui, jadi dua surat tidak mungkin bernomor sama.
- Surat yang dibatalkan tetap memegang nomornya dengan status “batal”. Nomor itu tidak dipakai lagi.
- Surat yang dibuat di luar sistem bisa dicatat manual, supaya urutan nomor tetap lengkap.
- Surat masuk juga dicatat: tanggal terima, asal, perihal, pindaian, dan tindak lanjut.
- Buku nomor surat bisa dicari dan diekspor ke Excel.

Kode QR membuka halaman “Cek keaslian surat” yang menampilkan nomor, tanggal, perihal, dan status. QR ini membuktikan surat tercatat di prodi, tetapi bukan tanda tangan elektronik tersertifikasi.

## Data dan teknologi

Website memakai React (Vite) untuk tampilan dan Express untuk API, dengan basis data MariaDB (kompatibel MySQL). API dipisah supaya bisa dipakai aplikasi mobile nanti. Pengembangan dan pengujian dilakukan di lokal, lalu dipasang di VPS lewat aaPanel. Basis data relasional dipilih karena dokumen, dosen, mata kuliah, dan nomor surat saling terkait.

| Kebutuhan | Pilihan | Alasan |
| --- | --- | --- |
| Tampilan | React + Vite + TypeScript | Hasil build berupa berkas statis, sehingga ringan di VPS. Judul dan pratinjau berita disisipkan oleh Express di Tahap 4 |
| API | Express + TypeScript | Satu API untuk web dan aplikasi mobile nanti |
| Basis data | MariaDB 10.11 + Prisma | Nomor surat bisa dijamin unik; perubahan skema tercatat |
| Login | Email dan password; login Google kampus bila tersedia | Peran diperiksa di server pada setiap permintaan |
| Berkas | Folder di luar web publik, dibuka lewat pemeriksaan akses | Tautan dokumen rahasia tidak bisa dibuka orang luar |
| Surat | Template Word (.docx) berisi kolom isian, dikonversi ke PDF | Template bisa diubah kaprodi tanpa menyentuh kode |
| Cadangan | Otomatis tiap malam, disalin ke luar VPS | Arsip tetap aman bila server rusak |

**Tabel utama:** pengguna, peran, dosen, mahasiswa, tahun akademik, mata kuliah, kelas, dokumen, versi dokumen, kriteria akreditasi, tautan dokumen–kriteria, penelitian, PkM, jenis surat, pengajuan surat, buku nomor surat, kuesioner, berita, riwayat aktivitas.

**Data pribadi:** nilai, ijazah, dan identitas mahasiswa selalu berstatus rahasia. Hasil kuesioner ditampilkan sebagai rekap. Dengan 3 mahasiswa, jawaban per orang mudah ditebak, jadi tahan rekap sampai semester berakhir dan nilai sudah keluar.

## Tahapan pengerjaan

Empat bulan cukup bila dikerjakan satu pengembang secara paruh waktu, mulai 4 Januari 2027. Lama tiap tahap adalah perkiraan awal, dengan jeda satu minggu di sekitar Lebaran.

| Tahap | Jadwal | Selesai bila |
| --- | --- | --- |
| 1. Fondasi dan login | 4–15 Januari 2027 | Kaprodi, dosen, dan mahasiswa bisa masuk dan hanya melihat menu perannya; cadangan otomatis berjalan |
| 2. Arsip inti | 18 Januari – 12 Februari 2027 | Semua dosen sudah mengunggah RPS dan dokumen semester ini; pencarian, versi, dan verifikasi berfungsi |
| 3. Layanan surat | 15 Februari – 5 Maret 2027 | Satu surat mahasiswa dan satu surat dosen terbit dengan nomor resmi dan tercatat di buku surat |
| 4. Profil dan berita | 15–26 Maret 2027 | Halaman publik terisi, nyaman di ponsel, dan memuat minimal 3 berita |
| 5. Akreditasi, evaluasi | 29 Maret – 23 April 2027 | Dashboard menunjukkan bukti yang kosong per kriteria; kuesioner semester bisa diisi; ekspor ZIP berjalan |
| 6. Uji coba penuh | 26 April – 7 Mei 2027 | Semua dosen memakai sistem dua minggu; pemulihan dari cadangan pernah dicoba dan berhasil |
| Rilis resmi | 10 Mei 2027 | – |

Setiap tahap langsung dipakai begitu selesai, sehingga masukan dosen masuk sebelum tahap berikutnya dibangun. Bila waktu menyempit, tunda kuesioner daring dan ekspor ZIP. Arsip dan surat jangan ditunda.

Dengan rilis pada Mei 2027, sistem punya waktu sekitar 11 bulan untuk mengumpulkan bukti sebelum tenggat pengajuan akreditasi. Dokumen sejak awal prodi berjalan tetap perlu diunggah menyusul pada tahap 2.

**Bisa ditambahkan nanti:** skripsi dan bimbingan, tracer study alumni, pengingat WhatsApp, inventaris lab lengkap, tanda tangan elektronik tersertifikasi.

## Yang perlu diputuskan sebelum mulai

- [ ] Tanggal akhir di SK LAMDIK (13 atau 19 Oktober 2028), dan konfirmasi ke LAMDIK bahwa batas 6 bulan masih berlaku pada IAPSK 3.0
- [ ] Surat mana yang boleh ditandatangani dan dinomori prodi, dan mana yang harus lewat fakultas
- [ ] Format nomor dan kop surat menurut tata naskah dinas kampus
- [ ] Bentuk tanda tangan yang diterima kampus: basah, pindaian, atau elektronik tersertifikasi
- [ ] Alamat website: subdomain kampus atau domain sendiri
- [ ] Server: milik kampus atau VPS sendiri, dan siapa yang menanggung biayanya
- [ ] Contoh Word untuk 4–5 surat yang paling sering dipakai

## Sumber

- [LAMDIK, Buku 3 Panduan LED dan DKPS Program Sarjana, IAPSK 3.0](https://lamdik.or.id/wp-content/uploads/2026/02/Buku-3-PT-S1-3.0.pdf)
- [Peraturan LAMDIK Nomor 27 Tahun 2023 tentang mekanisme akreditasi program studi](https://lamdik.or.id/wp-content/uploads/2024/12/Peraturan-LAMDIK-Nomor-27-Tahun-2023-Tentang-Mekanisme-Akreditasi-Program-Studi-Pada-Lingkup-Kependidikan-LAMDIK.pdf)
