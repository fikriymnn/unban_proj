import { type CatatanRiwayat, LABEL_PERAN } from "@pkim/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { waktu } from "../../../lib/format.ts";
import { PENGATURAN } from "../../../lib/menu.ts";

const KALIMAT: Record<string, (objek: string) => string> = {
  "pengguna.dibuat": (o) => `menambahkan akun ${o}`,
  "pengguna.diubah": (o) => `mengubah akun ${o}`,
  "pengguna.diaktifkan": (o) => `mengaktifkan akun ${o}`,
  "pengguna.dinonaktifkan": (o) => `menonaktifkan akun ${o}`,
  "pengguna.tautan_sandi": (o) => `membuat link password untuk ${o}`,
  "pengguna.sandi_dibuat": () => "membuat password lewat link",
  "pengguna.sandi_diganti": () => "mengganti password",
  "profil.diubah": () => "mengubah profilnya",
  "tahun_akademik.dibuat": (o) => `menambahkan tahun akademik ${o}`,
  "semester.diubah": (o) => `mengubah tanggal semester ${o}`,
  "semester.diaktifkan": (o) => `mengaktifkan semester ${o}`,
  "mata_kuliah.dibuat": (o) => `menambahkan mata kuliah ${o}`,
  "mata_kuliah.diubah": (o) => `mengubah mata kuliah ${o}`,
  "mata_kuliah.dihapus": (o) => `menghapus mata kuliah ${o}`,
  "kelas.dibuat": (o) => `menambahkan kelas ${o}`,
  "kelas.diubah": (o) => `mengubah kelas ${o}`,
  "kelas.dihapus": (o) => `menghapus kelas ${o}`,
  "kelas.peserta_diubah": (o) => `mengubah peserta kelas ${o}`,
  "kelas.nilai_ditandai": (o) => `menandai nilai ${o} sudah diumumkan`,
  "kelas.nilai_batal_ditandai": (o) => `membatalkan tanda nilai ${o}`,
  "elemen.cukup": (o) => `menandai bukti elemen ${o} sudah cukup`,
  "elemen.belum_berlaku": (o) => `menandai elemen ${o} belum berlaku`,
  "elemen.dibuka_lagi": (o) => `membatalkan tanda di elemen ${o}`,
  "elemen.bukti_ditambah": (o) => `menambahkan bukti akreditasi ${o}`,
  "elemen.bukti_dilepas": (o) => `melepas bukti akreditasi ${o}`,
  "akreditasi.diatur": () => "mengubah tenggat akreditasi",
  "ekspor.bukti": (o) => `men-download ZIP bukti akreditasi (${o})`,
  "ekspor.dkps": (o) => `men-download ${o}`,
  "kuesioner.dibuka": (o) => `membuka kuesioner ${o}`,
  "kuesioner.tanggal_diubah": (o) => `mengubah tanggal tutup kuesioner ${o}`,
  "kuesioner.ditutup": (o) => `menutup kuesioner ${o}`,
  "kuesioner.dibatalkan": (o) => `membatalkan kuesioner ${o}`,
  "kuesioner.diterbitkan": (o) => `menerbitkan hasil kuesioner ${o}`,
  "kuesioner.tindak_lanjut": (o) => `menulis tindak lanjut kuesioner ${o}`,
  "kuesioner.pertanyaan_diubah": () => "mengubah pertanyaan kuesioner",
  "kegiatan.dibuat": (o) => `mencatat kegiatan “${o}”`,
  "kegiatan.diubah": (o) => `mengubah kegiatan “${o}”`,
  "kegiatan.dihapus": (o) => `menghapus kegiatan “${o}”`,
  "jenis_dokumen.dibuat": (o) => `menambahkan jenis dokumen ${o}`,
  "jenis_dokumen.diubah": (o) => `mengubah jenis dokumen ${o}`,
  "dokumen.diupload": (o) => `meng-upload “${o}”`,
  "dokumen.versi_baru": (o) => `meng-upload versi baru “${o}”`,
  "dokumen.diajukan": (o) => `mengajukan “${o}” untuk diperiksa`,
  "dokumen.diverifikasi": (o) => `memverifikasi “${o}”`,
  "dokumen.dikembalikan": (o) => `mengembalikan “${o}” untuk diperbaiki`,
  "dokumen.diubah": (o) => `mengubah info “${o}”`,
  "dokumen.dikaitkan": (o) => `memakai “${o}” di tempat lain`,
  "dokumen.dilepas": (o) => `melepas “${o}” dari salah satu tempatnya`,
  "dokumen.dibuka": (o) => `membuka file rahasia “${o}”`,
  "dokumen.dibuang": (o) => `memindahkan “${o}” ke tempat sampah`,
  "dokumen.dipulihkan": (o) => `memulihkan “${o}” dari tempat sampah`,
  "dokumen.dihapus_permanen": (o) => `menghapus “${o}” secara permanen`,
  "surat.diajukan": (o) => `mengajukan “${o}”`,
  "surat.diajukan_lagi": (o) => `memperbaiki lalu mengajukan lagi “${o}”`,
  "surat.ditarik": (o) => `menarik pengajuan “${o}”`,
  "surat.dikembalikan": (o) => `mengembalikan “${o}” untuk diperbaiki`,
  "surat.disetujui": (o) => `menyetujui “${o}”`,
  "surat.terbit": (o) => `menerbitkan “${o}”`,
  "surat.file_diganti": (o) => `mengganti file bertanda tangan “${o}”`,
  "surat.file_dibuat_ulang": (o) => `membuat lagi file “${o}”`,
  "surat.dibatalkan": (o) => `membatalkan “${o}”`,
  "surat.dibuka": (o) => `membuka file “${o}”`,
  "jenis_surat.dibuat": (o) => `menambahkan jenis surat “${o}”`,
  "jenis_surat.diubah": (o) => `mengubah jenis surat “${o}”`,
  "jenis_surat.template": (o) => `meng-upload template “${o}”`,
  "jenis_surat.isian": (o) => `mengubah isian “${o}”`,
  "jenis_surat.arsip": (o) => `mengubah tujuan arsip “${o}”`,
  "dokumen.dari_surat": (o) => `menyimpan “${o}” ke arsip`,
  "buku_nomor.dicatat": (o) => `mencatat nomor ${o} di buku nomor`,
  "buku_nomor.diubah": (o) => `mengubah catatan nomor ${o}`,
  "buku_nomor.dibatalkan": (o) => `membatalkan nomor ${o}`,
  "buku_nomor.diekspor": () => "men-download buku nomor surat",
  "surat_masuk.dicatat": (o) => `mencatat surat masuk dari ${o}`,
  "surat_masuk.diubah": (o) => `mengubah info surat masuk dari ${o}`,
  "surat_masuk.file_diganti": (o) => `mengganti file surat masuk dari ${o}`,
  "surat_masuk.ditindaklanjuti": (o) => `mengubah catatan tindak lanjut surat dari ${o}`,
  "surat_masuk.diselesaikan": (o) => `menyelesaikan surat masuk dari ${o}`,
  "surat_masuk.dibuka_lagi": (o) => `membuka lagi tindak lanjut surat dari ${o}`,
  "surat_masuk.dibuka": (o) => `membuka file surat masuk dari ${o}`,
  "surat_masuk.dibuang": (o) => `memindahkan surat masuk dari ${o} ke tempat sampah`,
  "surat_masuk.dipulihkan": (o) => `memulihkan surat masuk dari ${o}`,
  "gambar.diupload": () => "meng-upload foto untuk website",
  "halaman.diterbitkan": (o) => `menerbitkan halaman ${o} di website`,
  "halaman.draf_disimpan": (o) => `menyimpan draf halaman ${o}`,
  "halaman.draf_dibuang": (o) => `membuang draf halaman ${o}`,
  "halaman.ditarik": (o) => `menarik halaman ${o} dari website`,
  "berita.ditulis": (o) => `menulis draf berita “${o}”`,
  "berita.diubah": (o) => `mengubah berita “${o}”`,
  "berita.diajukan": (o) => `mengajukan berita “${o}”`,
  "berita.batal_diajukan": (o) => `menarik pengajuan berita “${o}”`,
  "berita.dikembalikan": (o) => `mengembalikan berita “${o}” untuk diperbaiki`,
  "berita.diterbitkan": (o) => `menerbitkan berita “${o}”`,
  "berita.ditarik": (o) => `menarik berita “${o}” dari website`,
  "berita.dibuang": (o) => `memindahkan berita “${o}” ke tempat sampah`,
  "berita.dipulihkan": (o) => `memulihkan berita “${o}”`,
  "berita.dihapus_permanen": (o) => `menghapus permanen berita “${o}”`,
  "agenda.dibuat": (o) => `menambahkan agenda “${o}”`,
  "agenda.diubah": (o) => `mengubah agenda “${o}”`,
  "agenda.dihapus": (o) => `menghapus agenda “${o}”`,
  "website.diatur": () => "mengubah pengaturan website",
  "website.kurikulum_diatur": () => "memilih mata kuliah yang tampil di website",
  "website.dosen_diurutkan": () => "mengatur urutan dosen di website",
  "profil_publik.diubah": () => "mengubah profilnya di website",
  "profil_publik.ditampilkan": () => "menampilkan profilnya di website",
  "profil_publik.dimatikan": () => "mematikan profilnya di website",
  "profil_publik.disembunyikan": (o) => `menyembunyikan profil ${o} dari website`,
  "profil_publik.dibuka": (o) => `mengizinkan profil ${o} tampil di website`,
  "nomor_surat.diatur": () => "mengatur format nomor surat",
  "nomor_surat.disambung": (o) => `mengubah nomor terakhir untuk ${o}`,
};
const LABEL_KOLOM: Record<string, string> = {
  gelarDepan: "gelar depan", gelarBelakang: "gelar belakang", nip: "NIP", nidn: "NIDN", nuptk: "NUPTK", nim: "NIM", akses: "tingkat akses", pengampu: "dosen pengampu",
  tautan: "link", semesterId: "semester", tahunMulai: "tahun akademik", sumberDana: "sumber dana", namaPendana: "nama lembaga", dana: "jumlah dana", dosen: "tim dosen",
  tanggalTerima: "tanggal diterima", tanggalSurat: "tanggal surat", asal: "asal surat", nomor: "nomor surat",
  pengantar: "kalimat pembuka", jamLayanan: "jam layanan", peta: "link peta", instagram: "link Instagram", youtube: "link YouTube",
  tampilKurikulum: "halaman kurikulum", pengantarKurikulum: "pengantar kurikulum", tampilDokumen: "halaman dokumen", tampilKepuasan: "halaman kepuasan mahasiswa",
  sampulId: "foto utama", atasNamaProdi: "nama penulis",
  fotoId: "foto", bidang: "bidang keahlian", riwayat: "riwayat singkat", emailTampil: "tampilan email", sinta: "link SINTA", scholar: "link Google Scholar", orcid: "ORCID",
  untukMahasiswa: "terbuka untuk mahasiswa", untukDosen: "terbuka untuk dosen", kodeProdi: "kode prodi", ulang: "pengulangan nomor", perJenis: "urutan per jenis", digit: "jumlah digit",
};

function rincian(r: CatatanRiwayat["rincian"]) {
  return [
    r?.kolom?.length && `Yang berubah: ${r.kolom.map((k) => LABEL_KOLOM[k] ?? k).join(", ")}`,
    r?.peran && `Peran: ${r.peran.map((p) => LABEL_PERAN[p]).join(", ")}`,
  ].filter(Boolean).join(". ");
}

export function BarisRiwayat({ c }: { c: CatatanRiwayat }) {
  return (
    <li className="grid gap-x-6 border-b border-garis py-3 sm:grid-cols-[12rem_1fr]">
      <time dateTime={c.waktu} className="text-redup">{waktu(c.waktu)}</time>
      <div>
        <p><strong>{c.pelaku ?? "Sistem"}</strong> {KALIMAT[c.aksi]?.(c.namaObjek ?? c.rincian?.nama ?? "") ?? c.aksi}</p>
        {rincian(c.rincian) && <p className="text-redup">{rincian(c.rincian)}</p>}
      </div>
    </li>
  );
}

export function Riwayat() {
  const q = useInfiniteQuery({
    queryKey: ["riwayat"],
    queryFn: ({ pageParam }) =>
      api<{ catatan: CatatanRiwayat[]; berikutnya: string | null }>(`/admin/riwayat${pageParam ? `?sebelum=${pageParam}` : ""}`),
    initialPageParam: null as string | null,
    getNextPageParam: (h) => h.berikutnya,
    staleTime: 0,
  });
  return (
    <Halaman judul="Riwayat aktivitas" kembali={PENGATURAN}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <>
          <ul className="border-t border-garis">
            {q.data.pages.flatMap((h) => h.catatan).map((c) => (
              <BarisRiwayat key={c.id} c={c} />
            ))}
          </ul>
          {q.hasNextPage && (
            <button className="tombol tombol-biasa mt-5" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>Tampilkan yang lebih lama</button>
          )}
        </>
      )}
    </Halaman>
  );
}
