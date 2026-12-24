# Rencana teknis Tahap 4: website publik

Versi 24 Desember 2026. **Disetujui pada hari yang sama.** Desain beranda, kurikulum, dan berita disetujui 24 Desember 2026. **Bagian A dan B selesai di lokal.** Yang tersisa menunggu VPS dan isi asli, lihat "Selesai bila".

Dikerjakan di lokal dengan isi contoh. Isi asli dimasukkan langsung di VPS, karena database lokal tidak ikut dipindahkan. Sambil menunggu, bahannya bisa dikumpulkan dulu, lihat "Bahan yang perlu disiapkan".

## Cakupan

**Bagian A, website dan isinya (didahulukan)**

- Kerangka website publik: menu, footer, dan beranda
- Profil prodi, dosen, kurikulum, dokumen publik, dan kontak
- Halaman "Website" di portal untuk mengisi semuanya
- Kode website publik dipisah dari kode portal

**Bagian B, berita dan agenda**

- Berita dengan foto, ditulis kaprodi atau diusulkan dosen
- Agenda kegiatan
- Judul dan gambar pratinjau saat link dibagikan di WhatsApp, serta peta situs untuk Google

Tidak termasuk: versi bahasa Inggris, komentar, formulir kontak, dan statistik pengunjung. Formulir kontak perlu server email dan mengundang spam, jadi halaman kontak cukup memuat email, telepon, alamat, dan link peta.

## Halaman publik

| Menu | Alamat | Isi | Sumbernya |
| --- | --- | --- | --- |
| Beranda | `/` | Pengantar prodi, berita terbaru, agenda terdekat, dosen | Gabungan halaman lain |
| Profil | `/profil/...` | Visi keilmuan, sejarah, struktur, akreditasi | Ditulis kaprodi |
| Dosen | `/dosen`, `/dosen/nama` | Nama, foto, bidang keahlian, link SINTA, Google Scholar, dan ORCID | Profil dosen di portal |
| Kurikulum | `/kurikulum` | Pengantar, lalu mata kuliah per semester beserta SKS | Mata kuliah di portal |
| Berita dan agenda | `/berita`, `/berita/judul`, `/agenda` | Bagian B | Ditulis kaprodi dan dosen |
| Dokumen | `/dokumen` | Dokumen berstatus publik yang sudah terverifikasi | Arsip prodi |
| Kontak | `/kontak` | Alamat, email, telepon, jam layanan, link peta | Diisi kaprodi |

- Mata kuliah dan dokumen tidak diketik ulang. Kurikulum dan halaman Dokumen langsung mengikuti data portal.
- Menu yang isinya masih kosong tidak ditampilkan, jadi website bisa dibuka sebelum semuanya lengkap.
- Cek keaslian surat ada di footer, bersama login portal. Halaman `/cek` menjelaskan cara memindai QR. Kodenya tidak tercetak di surat, jadi tidak ada kolom untuk mengetiknya.

## Siapa mengerjakan apa

| Hal | Kaprodi | Dosen |
| --- | --- | --- |
| Profil prodi, kontak, agenda | Tulis dan terbitkan | – |
| Berita | Tulis, terbitkan, tarik, hapus | Usulkan, lalu perbaiki bila dikembalikan |
| Profil dosen di website | Mengatur urutan, bisa menyembunyikan | Mengisi, dan memilih tampil atau tidak |
| Mata kuliah di website | Pilih yang tidak ditampilkan | – |
| Dokumen publik | Pilih tingkat akses, seperti sekarang | – |

**Alur berita:** draf → diajukan → terbit, atau dikembalikan dengan catatan. Usulan dosen muncul di "Perlu diperiksa" bersama dokumen dan surat. Berita kaprodi bisa langsung terbit.

- Berita yang sudah terbit hanya bisa diubah kaprodi.
- Berita yang dihapus masuk tempat sampah, seperti dokumen.
- Halaman profil punya draf terpisah. Isi yang sedang tampil tidak berubah sampai kaprodi menekan Terbitkan.
- Alamat berita ditetapkan saat pertama terbit dan tidak berubah walaupun judulnya diperbaiki, supaya link yang sudah dibagikan tetap berfungsi.

## Data pribadi

Sampai Tahap 3, halaman tanpa login hanya cek keaslian surat. Mulai tahap ini nama dan foto dosen tampil di internet, jadi batasnya perlu jelas.

- **Profil dosen tampil hanya bila dosennya sendiri menyalakannya.** Awalnya mati untuk semua dosen.
- Yang bisa tampil: nama dan gelar, foto, bidang keahlian, riwayat singkat, dan link akademik. Email hanya bila dipilih. NIP, NIDN, NUPTK, dan nomor telepon tidak pernah dikirim ke halaman publik.
- Data mahasiswa tidak tampil sama sekali. Untuk berita yang menyebut atau memperlihatkan mahasiswa, formulirnya mengingatkan penulis agar meminta izin mereka dulu.
- Lokasi dan data kamera di dalam foto dihapus saat upload.
- Aturan "jangan menambah nama lengkap" di `CLAUDE.md` tetap berlaku untuk cek keaslian surat, dan akan diperjelas supaya tidak bertentangan dengan halaman dosen.

**Dokumen publik terbuka ke internet begitu tahap ini dipasang.** Sekarang pilihan "Publik" belum punya halaman, jadi dampaknya belum terasa. Karena itu:

- halaman Website di portal menampilkan daftar dokumen yang akan terlihat, dan halaman Dokumen baru muncul setelah kaprodi menyalakannya;
- konfirmasi muncul setiap kali kaprodi mengubah dokumen menjadi publik;
- jenis yang dikunci rahasia dan salinan surat tidak pernah masuk, apa pun tingkat aksesnya;
- yang tampil hanya judul, jenis, dan versi terverifikasi terakhir, tanpa nama pengupload.

## Pilihan teknis

| Kebutuhan | Pilihan | Alasan |
| --- | --- | --- |
| Tampilan publik | React yang sudah ada, dipecah per bagian | Sebelumnya pengunjung yang memindai QR ikut men-download seluruh portal, 192 KB setelah dikompresi. Sekarang 126 KB dengan semua halaman publik |
| Judul dan pratinjau link | Express menyisipkan judul, ringkasan, dan gambar ke halaman | WhatsApp dan Facebook tidak menjalankan JavaScript. Data halaman ikut disisipkan supaya tampil lebih cepat |
| Menulis berita dan halaman | Tiptap 3 (MIT) | Kaprodi dan dosen menulis seperti di Word. Hanya dimuat saat formulirnya dibuka |
| Menyimpan tulisan | Struktur JSON yang diperiksa server, bukan HTML | Kode berbahaya yang ikut tertempel tidak pernah sampai ke pengunjung |
| Mengolah foto | `sharp` di server | Mengecilkan foto dan menghapus data lokasinya. Diproses satu per satu supaya hemat RAM |

- Yang bisa dipakai di tulisan: subjudul, tebal, miring, daftar, kutipan, link, dan foto dengan keterangan. Huruf dan warna mengikuti website supaya semua halaman seragam.
- Setiap foto wajib punya keterangan singkat untuk pengguna pembaca layar. Hasilnya WebP untuk halaman dan JPG untuk pratinjau link.
- Foto disimpan di `STORAGE_DIR`, jadi ikut dicadangkan. Foto di draf hanya bisa dibuka penulis dan kaprodi.
- Halaman yang tidak ada menjawab dengan kode 404, bukan halaman kosong berkode 200.

## Skema yang ditambahkan

| Tabel | Isi penting |
| --- | --- |
| `HalamanWebsite` | alamat (unik), judul, isi terbit, isi draf, waktu terbit, urutan |
| `Berita` | alamat (unik), judul, ringkasan, isi, foto sampul, penulis, status, catatan, waktu terbit, waktu dan pelaku penghapusan |
| `Agenda` | judul, waktu mulai dan selesai, tempat, keterangan, link |
| `Gambar` | lokasi file, ukuran, keterangan, pengupload |
| `ProfilPublik` | dosen, tampil atau tidak, foto, bidang keahlian, riwayat singkat, link akademik, email tampil atau tidak, urutan |
| `PengaturanWebsite` | kontak, media sosial, serta kurikulum dan dokumen tampil atau tidak |
| `MataKuliah.disembunyikan` | mata kuliah yang tidak ditampilkan di kurikulum |

Aturan akses tetap satu tempat per hal: dokumen publik ditambahkan ke `layanan/akses-dokumen.ts`, sedangkan berita dan foto memakai file baru `layanan/akses-website.ts`. Semua rute tanpa login tetap di `rute/v1/publik.ts`. Terbit, tarik, kembalikan, dan hapus dicatat di riwayat.

## Tampilan

- Identitas tetap: biru dan tinta dari logo, Marcellus untuk judul, Source Sans 3 untuk isi.
- **Lambang universitas menjadi satu-satunya unsur besar**, tampil di beranda dan mengecil di halaman lain. Selebihnya tenang, supaya foto dan tulisan prodi yang menonjol.
- Kurikulum menjadi halaman paling khas: delapan semester disusun sebagai satu peta yang bisa ditelusuri, bukan delapan tabel terpisah.
- Dosen tampil dengan foto besar dan bidang keahliannya. Dengan lima orang, tidak perlu kotak-kotak kecil atau pencarian.
- Tanpa angka besar seperti "5 dosen, 3 mahasiswa", tanpa slider, dan tanpa foto stok. Bila foto belum ada, halaman tetap utuh tanpa gambar pengganti.
- Desain beranda, kurikulum, dan satu berita saya tunjukkan lebih dulu sebelum halaman lain dikerjakan.

Di portal, menu kaprodi bertambah "Website". Supaya tetap muat satu baris, "Dosen dan mahasiswa" dipendekkan menjadi "Anggota".

## Urutan kerja

**Bagian A**

1. Pisahkan kode publik dan portal, lalu ukur hasilnya (selesai: 192 KB menjadi 117 KB)
2. Desain beranda, kurikulum, dan berita (selesai dan disetujui)
3. Skema, migrasi, dan data contoh (selesai)
4. Editor tulisan dan upload foto (selesai)
5. Halaman Website di portal: profil, kontak, kurikulum, dokumen (selesai)
6. Profil dosen dan halaman publiknya (selesai)
7. Kurikulum, dokumen publik, dan kontak (selesai)

**Bagian B**

8. Berita: tulis, usulkan, periksa, terbitkan (selesai)
9. Agenda dan beranda lengkap (selesai)
10. Pratinjau link, peta situs, dan kode 404 (selesai)

### Keputusan selama Bagian A

- Halaman profil tetap empat: visi keilmuan, sejarah, struktur organisasi, dan akreditasi. Barisnya dibuat migrasi, jadi kaprodi tinggal mengisi.
- Kaprodi bisa menyembunyikan dan mengurutkan profil dosen, tetapi tidak bisa menyalakannya.
- Salinan surat tidak bisa dibuat publik, dan server menolaknya juga.
- RPS bisa dibuka dari peta kurikulum bila dokumennya publik dan halaman Dokumen menyala.
- Pita biru di beranda berisi agenda terdekat. Bila tidak ada agenda, isinya alamat dan email prodi.
- Foto yang di-upload tetapi tidak jadi dipakai belum dibersihkan otomatis. Tidak bisa dibuka pengunjung, hanya memakai sedikit tempat.

### Keputusan selama Bagian B

- Nama dosen sebagai penulis hanya tampil bila profil website-nya menyala. Selain itu tertulis "Program Studi Pendidikan Kimia". Penulis juga bisa memilih atas nama prodi.
- Kaprodi bisa melihat draf dosen, tetapi baru bisa mengubah atau menerbitkannya setelah diajukan.
- Berita punya nomor revisi. Kaprodi tidak bisa menerbitkan isi yang berubah setelah ia membukanya, dan dua jendela yang terbuka tidak saling menimpa.
- Berita yang sudah terbit tidak punya draf terpisah. Perubahan kaprodi langsung tampil. Untuk perubahan besar, tarik dulu beritanya.
- Berita yang dipulihkan dari tempat sampah kembali sebagai draf. Hapus permanen ikut menghapus foto yang tidak dipakai di tempat lain.
- Agenda menyimpan tanggal dan jam apa adanya (WIB). Kegiatan beberapa hari tampil sampai hari terakhirnya. Agenda yang dihapus tidak masuk tempat sampah.
- Agenda ada di footer dan pita beranda, bukan di menu atas, dan hanya muncul bila ada kegiatan yang akan datang.
- Foto yang di-upload sebelum Bagian B belum punya versi JPG, jadi pratinjau link-nya memakai WebP sampai fotonya di-upload ulang.

## Selesai bila

- Kaprodi bisa mengubah profil prodi dan menerbitkan berita berfoto dari ponsel, tanpa bantuan pengembang.
- Tamu ditolak saat membuka draf, foto draf, berita yang ditarik, dan dokumen yang tidak publik lewat link langsung.
- Dosen yang tidak menyalakan profilnya tidak muncul di halaman, jawaban API, maupun peta situs.
- Tulisan yang memuat kode berbahaya ditolak atau tampil sebagai teks biasa.
- Foto yang di-upload dengan data lokasi tersaji tanpa data itu.
- Membuka beranda atau cek keaslian men-download JavaScript paling banyak 150 KB setelah dikompresi, turun dari 192 KB. React dan pustaka dasarnya saja sudah 112 KB, jadi batas ini sengaja tidak dibuat lebih rendah.
- Semua halaman publik nyaman di ponsel, bisa dipakai dengan keyboard, dan lolos pemeriksaan kontras.
- Setelah VPS siap: halaman terisi, minimal tiga berita terbit, dan pratinjau link muncul di WhatsApp.

## Catatan untuk pemasangan di VPS

- Nginx tetap menyajikan file statis. Alamat halaman, `robots.txt`, dan `sitemap.xml` diteruskan ke Express supaya judul, pratinjau, dan kode 404-nya benar. Isi `WEB_DIST` di `.env` dengan folder hasil build web, lalu di Nginx pakai `location / { try_files $uri @api; }` dengan `@api` menuju Express. Jangan memakai `try_files ... /index.html`, karena semua alamat akan menjawab 200 dengan judul yang sama.
- `sharp` dipasang lewat `npm ci` di VPS, karena filenya berbeda antara Mac dan Linux. Ukur RAM saat mengolah foto 25 MB.
- Sebelum domain tetap, website tidak boleh masuk Google. Pengaturannya `TAMPIL_DI_GOOGLE` di `.env` dan awalnya `tidak`: setiap jawaban Express bertanda `noindex` dan peta situs tertutup. Ubah menjadi `ya` setelah domain tetap dan isi contoh diganti.

## Bahan yang perlu disiapkan

Bisa dikumpulkan sekarang dalam Word dan folder foto:

- [ ] Visi keilmuan, sejarah singkat, dan struktur organisasi
- [ ] SK akreditasi. Tanggal akhirnya masih perlu dipastikan (13 atau 19 Oktober 2028), jadi jangan ditampilkan sebelum jelas
- [ ] Foto kelima dosen, bidang keahlian, dan link akademiknya
- [ ] Alamat, email, telepon, dan jam layanan prodi
- [ ] Tiga berita pertama beserta fotonya
- [ ] Beberapa foto asli kegiatan atau lab, dengan izin orang yang terlihat

## Perlu keputusan pemilik proyek

Kolom usulan dipakai bila tidak ada perubahan.

| Hal | Usulan |
| --- | --- |
| Profil dosen di website | Tampil hanya bila dosennya menyalakan sendiri |
| Berita dari dosen | Selalu diperiksa kaprodi sebelum terbit |
| Halaman Dokumen | Awalnya mati, dinyalakan kaprodi setelah daftarnya diperiksa |
| Nama menu "Dosen dan mahasiswa" di portal | Menjadi "Anggota" |
| Bahasa | Indonesia saja |
