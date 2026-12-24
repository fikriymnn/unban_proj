# Rencana teknis Tahap 3: layanan surat

Disetujui 24 Desember 2026. **Bagian A dan B selesai di lokal pada hari yang sama.** Surat bernomor resmi menunggu VPS dan jawaban kampus.

Dikerjakan di lokal dengan kop, nomor, dan nama contoh. Surat resmi baru boleh terbit setelah semua syarat di bagian "Sebelum surat resmi pertama" terpenuhi.

## Jawaban kampus tidak menahan pengerjaan

Tiga hal belum diputuskan kampus. Ketiganya dibuat sebagai pengaturan, jadi pengerjaan bisa dimulai dan jawabannya diisi belakangan.

| Belum diketahui | Cara rencana ini menampungnya |
| --- | --- |
| Surat mana yang lewat fakultas | Setiap jenis surat punya pilihan jalur: **prodi** atau **fakultas** |
| Format nomor dan kop | Format nomor diisi di Pengaturan. Kop berada di dalam template Word |
| Bentuk tanda tangan | Kaprodi meng-upload file yang sudah ditandatangani. Cara ini berlaku untuk tanda tangan basah maupun elektronik tersertifikasi |

Tanda tangan berupa gambar yang ditempel otomatis hanya dibuat bila kampus menyatakan menerimanya.

## Cakupan

**Bagian A, dari pengajuan sampai surat terbit (didahulukan)**

- Jenis surat, template Word, dan isian yang diatur kaprodi
- Pengajuan oleh mahasiswa dan dosen, serta surat yang dibuat kaprodi sendiri
- Pratinjau, pengembalian dengan catatan, persetujuan, dan penomoran
- PDF dengan kode QR, upload file bertanda tangan, dan pembatalan
- Halaman publik "Cek keaslian surat"

**Bagian B, buku surat**

- Buku nomor surat: cari, filter, dan ekspor Excel
- Pencatatan surat yang dibuat di luar sistem
- Surat masuk beserta tindak lanjutnya
- Surat tugas yang terbit otomatis masuk ke arsip PkM atau dokumen dosen

Pemberitahuan lewat email dan WhatsApp tidak termasuk. Pemohon melihat status suratnya di beranda portal.

## Alur surat

| Status | Artinya | Langkah berikutnya |
| --- | --- | --- |
| Diajukan | Pemohon sudah mengirim formulir | Kaprodi melihat pratinjau, lalu menyetujui atau mengembalikan |
| Dikembalikan | Ada yang perlu diperbaiki, disertai catatan | Pemohon memperbaiki dan mengajukan lagi |
| Disetujui | Nomor sudah diberikan dan PDF sudah dibuat | Kaprodi menandatangani, lalu meng-upload hasilnya |
| Terbit | File bertanda tangan tersedia | Pemohon men-download |
| Batal | Nomornya tetap tercatat dan tidak dipakai lagi | Selesai; alasan pembatalan wajib diisi |

- Pemohon bisa menarik pengajuan selama belum disetujui. Pengajuan yang ditarik tidak memakai nomor.
- Surat yang sudah bernomor tidak bisa diubah. Bila ada yang salah, surat dibatalkan dan dibuat baru.
- **Jalur fakultas:** kaprodi menyetujui tanpa nomor prodi, men-download surat, dan mengirimkannya ke fakultas. Setelah selesai, surat jadi dan nomor dari fakultas dicatat di pengajuan yang sama.

## Penomoran

- Format ditulis dengan kode, misalnya `{urut}/{jenis}/{prodi}/{bulan}/{tahun}` menjadi `012/ST/PKIM/III/2027`. Contoh nomor berikutnya langsung terlihat saat format diubah.
- Nomor urut bisa kembali ke 1 tiap tahun, tiap bulan, atau tidak pernah. Urutannya bisa satu untuk semua surat atau terpisah per jenis. Bawaannya satu urutan yang kembali ke 1 tiap tahun.
- Format yang bisa menghasilkan nomor kembar ditolak, misalnya urutan yang kembali ke 1 tiap tahun tanpa `{tahun}` di dalamnya.
- Nomor terakhir yang sudah dipakai di buku manual diisi sekali di awal, supaya urutannya bersambung.
- Baris penghitung dikunci selama transaksi. Pengambilan nomor, pencatatan di buku surat, perubahan status, dan riwayat berhasil bersama atau batal bersama. Database juga menolak nomor kembar.
- Tanggal surat dan pergantian tahun memakai waktu Indonesia Barat, bukan waktu server.
- PDF dibuat setelah nomor tersimpan. Bila pembuatannya gagal, nomornya tetap dan PDF bisa dibuat ulang.

## Template Word dan PDF

1. Kaprodi menyiapkan surat di Word, lengkap dengan kopnya, lalu menulis kode seperti `{nama}`, `{nim}`, atau `{tempat_penelitian}` di bagian yang berubah.
2. Saat template di-upload, sistem membaca semua kode. Data diri, nomor, tanggal, penanda tangan, dan QR terisi otomatis. Untuk kode lain, kaprodi menentukan label dan tipe isiannya.
3. Isian yang tersedia: teks pendek, teks panjang, tanggal, angka, pilihan, beberapa dosen, beberapa mahasiswa, serta penelitian atau PkM milik pemohon.
4. Template baru menjadi versi baru. Surat yang sudah terbit tidak berubah, dan versi template yang dipakainya tercatat.

| Kebutuhan | Pilihan | Alasan |
| --- | --- | --- |
| Mengisi template | `easy-template-x` | Bisa mengisi teks, daftar, dan gambar QR. `docxtemplater` menjual fitur gambar terpisah, dan `docx-templates` menjalankan JavaScript dari dalam template |
| Word ke PDF | LibreOffice tanpa tampilan | Tata letak Word dipertahankan, dan isi surat tidak dikirim ke layanan luar |
| Kode QR | `qrcode` | Dibuat di server sendiri |
| Ekspor Excel | Ditulis sendiri di `layanan/excel.ts` dengan `jszip` | Yang diperlukan hanya satu lembar sederhana, dan `jszip` sudah terpasang. Rencana awalnya `write-excel-file`, dibatalkan supaya tidak menambah paket |

### Pemakaian RAM di VPS

LibreOffice memakan banyak RAM. Setelah upgrade, RAM VPS yang tersedia 2,1 GB, jadi risikonya jauh berkurang, tetapi pemakaiannya tetap dibatasi karena VPS dipakai bersama website lain:

- Hasil ukur di Mac, 24 Desember 2026: 0,5–0,9 detik per surat, puncak RAM sekitar 245 MB selama konversi, lalu kembali nol karena LibreOffice tidak dibiarkan menyala. Ukur ulang di VPS.
- Konversi berjalan satu per satu dengan batas waktu 60 detik (`layanan/konversi.ts`). Batas memorinya dipasang di VPS, lihat "Catatan untuk pemasangan di VPS".
- Bila ternyata terlalu berat, kosongkan `SOFFICE_BIN`. Portal tetap berjalan tanpa LibreOffice: kaprodi men-download Word yang sudah terisi dan bernomor, lalu meng-upload PDF bertanda tangan. Yang hilang hanya pratinjau PDF di portal.

## Skema yang ditambahkan

| Tabel | Isi penting |
| --- | --- |
| `JenisSurat` | nama, kode (unik), jalur, untuk mahasiswa atau dosen, aktif |
| `ArsipSurat` | jenis dokumen tujuan arsip otomatis, paling banyak satu untuk PkM, penelitian, dan dokumen dosen |
| `TemplateSurat` | jenis surat, nomor versi, lokasi file, daftar isian, pengupload |
| `Surat` | jenis, pemohon, isian, status, catatan, versi template, seluruh isi cetakan saat disetujui, penyetuju, kode QR, waktu tiap perubahan |
| `SuratUntuk` | dosen dan mahasiswa yang namanya tercantum, misalnya anggota tim di surat tugas |
| `FileSurat` | PDF yang dibuat sistem dan file bertanda tangan; upload ulang menjadi versi baru |
| `UrutanNomor` | penghitung per periode, dan per jenis bila urutannya dipisah |
| `NomorSurat` | buku nomor: urut, nomor lengkap (unik), tanggal, perihal, tujuan, alasan batal. Kaitan ke `Surat` kosong bila dicatat manual |
| `SuratMasuk`, `FileSuratMasuk` | tanggal terima, nomor dan tanggal surat, asal, perihal, tindak lanjut, selesai atau belum; ganti file menjadi versi baru |
| `Dokumen.suratId`, `DokumenDosen` | salinan surat di arsip, dan dosen lain yang tercantum di dokumen yang sama |
| `PengaturanNomor` | format nomor, kode prodi, kapan nomor kembali ke 1, jumlah digit |

## Hak akses

| Hal | Yang bisa membuka |
| --- | --- |
| Pengajuan dan suratnya | Pemohon dan kaprodi |
| Surat yang sudah terbit | Ditambah dosen dan mahasiswa yang namanya tercantum |
| Buku nomor, surat masuk, template, format nomor | Kaprodi |
| Cek keaslian surat | Siapa saja yang memegang kode QR-nya |

- Semua aturan ini ditulis di satu file, `layanan/akses-surat.ts`, mengikuti pola akses dokumen.
- Dosen yang tidak terkait tidak melihat surat maupun judulnya.
- Riwayat mencatat pengajuan, persetujuan, upload, pembatalan, dan download, tanpa isi suratnya.
- Halaman cek keaslian menampilkan nomor, tanggal, jenis surat, status, dan **inisial** nama. Nama lengkap, NIM, dan perihal tidak ditampilkan, karena perihal bisa memuat nama. Inisial membantu mengenali QR yang disalin ke surat orang lain.
- Kode QR berisi kode acak yang tidak bisa ditebak dari nomor surat, dan percobaannya dibatasi.
- Template yang memuat makro atau mengambil gambar dari internet ditolak.

## Halaman

| Ruang | Halaman |
| --- | --- |
| Mahasiswa, dosen | Surat: ajukan, pantau status, dan download |
| Kaprodi | Perlu diperiksa memuat surat dan dokumen; Persuratan berisi semua surat, buku nomor, dan surat masuk |
| Kaprodi, Pengaturan | Jenis surat dan template; Format nomor |
| Publik | Cek keaslian surat |

Dashboard dan beranda menampilkan surat yang menunggu tindakan. Karena menu kaprodi bertambah satu, layar selebar 1024–1279 piksel memakai tombol Menu seperti di ponsel.

## Urutan kerja

**Bagian A (selesai di lokal)**

1. Pasang LibreOffice di Mac, coba konversi tiga contoh surat, lalu ukur RAM dan waktunya
2. Skema, migrasi, pengaturan nomor, dan data contoh
3. Penomoran beserta uji persetujuan bersamaan
4. Jenis surat, template, dan isian
5. Pengajuan, pratinjau, pengembalian, dan persetujuan
6. PDF, QR, upload file bertanda tangan, pembatalan, dan cek keaslian

**Bagian B (selesai di lokal)**

7. Buku nomor, pencatatan manual, dan ekspor Excel
8. Surat masuk
9. Surat tugas masuk ke arsip otomatis

## Selesai bila

- Dua puluh persetujuan bersamaan menghasilkan dua puluh nomor berurutan, tanpa kembar dan tanpa lompatan.
- Menekan tombol setujui dua kali tetap menghasilkan satu nomor.
- Nomor surat batal tidak pernah dipakai lagi.
- Orang yang tidak terkait ditolak saat membuka surat lewat link langsung.
- Mahasiswa bisa mengajukan surat dan men-download hasilnya dari ponsel.
- Kaprodi bisa mengganti template dan format nomor tanpa bantuan pengembang.
- Setelah VPS siap: satu surat mahasiswa dan satu surat dosen terbit dengan nomor resmi.

Semua poin di atas kecuali yang terakhir sudah diuji otomatis di lokal (`surat.test.ts` dan `buku-surat.test.ts` di `apps/api/tests`, `surat.spec.ts` dan `buku-surat.spec.ts` di `e2e`).

## Keputusan saat mengerjakan Bagian A

- Surat belum bisa disetujui sebelum kaprodi menyimpan format nomor sekali, supaya format contoh tidak terpakai di surat resmi.
- Persetujuan membawa sidik isi surat. Bila isian, profil, atau template berubah setelah kaprodi membuka surat, persetujuannya ditolak dan isinya harus diperiksa lagi.
- Isi cetakan disimpan saat disetujui, jadi file yang dibuat ulang selalu sama walaupun profil atau template sudah berubah.
- Nomor berikutnya diambil dari yang lebih besar antara penghitung dan buku nomor. Mengubah pengaturan di tengah tahun tidak mengulang nomor lama.
- Setiap template dicoba cetak saat di-upload. Template yang tidak bisa menjadi PDF ditolak saat itu juga.
- Kaprodi bisa menyetujui suratnya sendiri, dan itu tercatat di riwayat. Siapa yang seharusnya menandatangani menunggu jawaban pertanyaan nomor 4.
- Lima jenis surat dan kalimatnya adalah data contoh dari `npm run db:contoh`. Di VPS daftar jenis surat mulai kosong.

## Keputusan saat mengerjakan Bagian B

**Buku nomor**

- Surat di luar portal bisa mengambil nomor berikutnya dari urutan yang sama, atau menyalin nomor yang sudah ada di buku lama.
- Menyalin nomor lama tidak pernah memajukan urutan. Nomor urut yang melebihi nomor terakhir ditolak, supaya salah ketik tidak melompati nomor. Naikkan dulu nomor terakhir di Pengaturan bila memang perlu.
- Untuk tahun yang sudah lewat, yang dijaga unik hanya nomor lengkapnya, karena aturan urut di buku lama belum tentu sama.
- Nomor surat dari portal hanya bisa dibatalkan lewat suratnya. Tidak ada nomor yang bisa dihapus dari buku.
- Isian template dengan kode `{tujuan_surat}` ikut tercatat sebagai tujuan di buku nomor.

**Surat masuk**

- File scan wajib ada, dan file yang sama persis ditolak supaya satu surat tidak tercatat dua kali.
- Surat yang dihapus masuk tempat sampah dan bisa dipulihkan. Hapus permanen belum disediakan.
- Riwayat hanya mencatat asal surat. Perihal tidak dicatat karena bisa memuat nama orang.

**Surat tugas ke arsip**

- Tujuannya diatur per jenis surat. Surat yang menyebut PkM atau penelitian masuk ke sana; sisanya masuk ke dokumen dosen yang tercantum. Satu surat tetap satu dokumen, walaupun dosennya beberapa.
- Untuk masuk ke PkM atau penelitian, template perlu satu isian berbentuk "Penelitian atau PkM pemohon".
- Salinannya langsung terverifikasi dan berstatus rahasia: hanya terbuka bagi kaprodi, dosen yang tercantum, dan tim kegiatannya. Kaprodi bisa mengubah tingkat aksesnya.
- Isi salinan mengikuti surat. Ganti file dilakukan di halaman surat, dan surat yang dibatalkan ikut keluar dari arsip.
- Bila tujuannya tidak ditemukan, surat tetap terbit. Alasannya terlihat di halaman surat sebelum disetujui.
- Surat yang sudah terbit sebelum tujuannya diatur tidak ikut dimasukkan.

## Catatan untuk pemasangan di VPS

- Pasang LibreOffice Writer versi tanpa tampilan dari paket distro, lalu isi `SOFFICE_BIN` di `.env`.
- Batasi memori layanan API beserta proses LibreOffice-nya, misalnya dengan `MemoryMax` di systemd. Mulai dari 700 MB, lalu sesuaikan dengan hasil ukur.
- Huruf yang dipakai template harus terpasang di VPS. Bila tidak ada, LibreOffice menggantinya dan tata letak surat bisa bergeser. Bandingkan pratinjau dengan aslinya di Word untuk setiap template resmi.
- `APP_URL` harus sudah memakai domain tetap, karena alamat itu yang tercetak di QR.
- Halaman cek keaslian dibuka orang luar dari ponsel, tetapi masih memuat seluruh kode portal. Pisahkan saat website publik dikerjakan di Tahap 4.

## Sebelum surat resmi pertama

- [ ] Jawaban kampus atas tiga pertanyaan di bawah
- [ ] Domain sudah tetap, karena alamatnya tercetak permanen di dalam QR
- [ ] VPS dan cadangan malam berjalan. Kehilangan buku nomor berarti nomor bisa terpakai dua kali
- [ ] Nomor terakhir dari buku manual sudah diisi

## Pertanyaan untuk kampus

Bisa langsung dikirim ke fakultas atau bagian administrasi:

1. Dari surat berikut, mana yang boleh ditandatangani dan dinomori kaprodi, dan mana yang harus lewat fakultas: keterangan aktif kuliah, izin penelitian, pengantar PLP atau magang, surat tugas dosen, undangan rapat?
2. Bagaimana format nomor surat prodi, dan kapan nomor urutnya kembali ke 1? Mohon contoh kop dan satu surat jadi dalam format Word.
3. Apakah surat harus bertanda tangan basah dan berstempel, atau boleh memakai tanda tangan elektronik? Bila boleh, apakah harus tersertifikasi?
4. Bila yang ditugaskan adalah kaprodi sendiri, siapa yang menandatangani surat tugasnya?

## Perlu keputusan pemilik proyek

Kolom usulan dipakai bila tidak ada perubahan.

| Hal | Usulan |
| --- | --- |
| Lima surat pertama | Keterangan aktif kuliah, izin observasi atau penelitian, pengantar PLP atau magang, surat tugas dosen, undangan rapat |
| Isi halaman cek keaslian | Inisial nama, tanpa nama lengkap dan NIM |
| Pemberitahuan | Hanya di portal; email menyusul bila server email tersedia |
| LibreOffice di Mac | Dipasang lewat Homebrew, download sekitar 301 MB |
