import type { DosenWebsite, PengaturanWebsite, WebsiteAdmin } from "@pkim/shared";
import { LABEL_MODUL, ukuranFile } from "@pkim/shared";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Bungkus, Centang, Formulir, Isian, useKabar } from "../../../../komponen/dasar.tsx";
import { useAkun } from "../../../../lib/data.ts";
import { aturWebsite, KerangkaWebsite } from "./kerangka.tsx";

/** Mengirim satu perubahan langsung saat diklik, sambil menahan klik berikutnya. */
function useAtur() {
  const kabar = useKabar();
  const [sibuk, setSibuk] = useState(false);
  return {
    sibuk,
    atur: async (jalur: string, isi: unknown, pesan: string) => {
      setSibuk(true);
      try {
        await aturWebsite(jalur, isi);
        kabar(pesan);
      } catch (e) {
        kabar((e as Error).message);
      } finally {
        setSibuk(false);
      }
    },
  };
}

export const DosenDiWebsite = () => <KerangkaWebsite>{(w) => <Dosen daftar={w.dosen} />}</KerangkaWebsite>;
function Dosen({ daftar }: { daftar: DosenWebsite[] }) {
  const { sibuk, atur } = useAtur();
  const sayaDosen = useAkun().peran.includes("DOSEN");
  const geser = (i: number, arah: 1 | -1) => {
    const id = daftar.map((d) => d.dosenId);
    [id[i], id[i + arah]] = [id[i + arah]!, id[i]!];
    void atur("urutan-dosen", { dosenId: id }, "Urutan tersimpan");
  };
  return (
    <>
      <p className="mb-5 max-w-2xl text-redup">
        Setiap dosen menyalakan dan mengisi profilnya sendiri di menu Profil saya. Dari sini Anda bisa mengatur urutannya atau menyembunyikannya.
        {sayaDosen && <> Profil Anda ada di <Link to="/portal/dosen/profil" className="tautan">ruang dosen</Link>.</>}
      </p>
      <ol className="border-t border-garis">
        {daftar.map((d, i) => (
          <li key={d.dosenId} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-garis py-3">
            <span className="flex">
              <button className="flex size-11 items-center justify-center rounded-kotak hover:bg-kabut hover:text-biru disabled:cursor-default disabled:opacity-30" disabled={sibuk || i === 0} aria-label={`Naikkan ${d.nama}`} onClick={() => geser(i, -1)}><ArrowUp aria-hidden className="size-5" /></button>
              <button className="flex size-11 items-center justify-center rounded-kotak hover:bg-kabut hover:text-biru disabled:cursor-default disabled:opacity-30" disabled={sibuk || i === daftar.length - 1} aria-label={`Turunkan ${d.nama}`} onClick={() => geser(i, 1)}><ArrowDown aria-hidden className="size-5" /></button>
            </span>
            <span className="min-w-0 flex-1 basis-56">
              <span className="block font-semibold">{d.nama}</span>
              <span className="block text-redup">{d.disembunyikan ? "Disembunyikan admin" : d.tampil ? `Tampil${d.bidang ? `, ${d.bidang}` : ""}` : "Belum menyalakan profilnya"}</span>
            </span>
            {d.tampil && !d.disembunyikan && <a href={`/dosen/${d.alamat}`} target="_blank" rel="noreferrer" className="tautan" aria-label={`Lihat ${d.nama} di website`}>Lihat</a>}
            <button className="tombol tombol-biasa" disabled={sibuk} aria-label={`${d.disembunyikan ? "Izinkan" : "Sembunyikan"} ${d.nama}`}
              onClick={() => void atur(`dosen/${d.dosenId}`, { disembunyikan: !d.disembunyikan }, d.disembunyikan ? "Profil boleh tampil lagi" : "Profil disembunyikan")}>{d.disembunyikan ? "Izinkan" : "Sembunyikan"}</button>
          </li>
        ))}
      </ol>
      {!daftar.length && <p className="py-4 text-redup">Belum ada akun dosen yang aktif.</p>}
    </>
  );
}

export const KurikulumDiWebsite = () => <KerangkaWebsite>{(w) => <Kurikulum k={w.kurikulum} dokumenTampil={w.dokumen.tampil} />}</KerangkaWebsite>;
function Kurikulum({ k, dokumenTampil }: { k: WebsiteAdmin["kurikulum"]; dokumenTampil: boolean }) {
  const kabar = useKabar();
  const [pengantar, setPengantar] = useState(k.pengantar ?? "");
  const semester = [...new Set(k.mataKuliah.map((m) => m.semesterKe))];
  if (!k.mataKuliah.length)
    return <p>Belum ada mata kuliah. Tambahkan dulu di <Link to="/portal/admin/perkuliahan/mata-kuliah" className="tautan">Perkuliahan</Link>, lalu pilih yang tampil di sini.</p>;
  return (
    <Formulir tombol="Simpan" className="max-w-3xl" kirim={async (f) => {
      const tampil = new Set(f.getAll("mk"));
      await aturWebsite("kurikulum", { tampil: f.get("tampil") === "ya", pengantar, disembunyikan: k.mataKuliah.filter((m) => !tampil.has(m.id)).map((m) => m.id) });
      kabar("Kurikulum tersimpan");
    }}>
      <Centang name="tampil" value="ya" defaultChecked={k.tampil} label={<strong>Tampilkan halaman Kurikulum</strong>} ket="Nyalakan setelah mata kuliah dan SKS-nya sama dengan SK kurikulum" />
      <Bungkus label="Pengantar (opsional)" name="pengantar" petunjuk={`${pengantar.length} dari 500 karakter, tampil di atas peta kurikulum`}>
        {(p) => <textarea {...p} rows={3} className="isian" maxLength={500} value={pengantar} onChange={(e) => setPengantar(e.target.value)} />}
      </Bungkus>
      <p className="text-redup">
        Mata kuliah diambil dari menu Perkuliahan. Lepas centang yang tidak perlu dilihat pengunjung.
        {" "}{dokumenTampil ? "RPS yang akses dokumennya publik bisa dibuka dari petanya." : "RPS baru bisa dibuka dari petanya setelah halaman Dokumen dinyalakan."}
      </p>
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {semester.map((s) => (
          <fieldset key={s}>
            <legend className="mb-1 w-full border-b border-garis pb-1.5 font-judul text-xl">Semester {s}</legend>
            {k.mataKuliah.filter((m) => m.semesterKe === s).map((m) => (
              <Centang key={m.id} name="mk" value={m.id} defaultChecked={!m.disembunyikan} label={m.nama} ket={`${m.kode}, ${m.sks} SKS`} />
            ))}
          </fieldset>
        ))}
      </div>
    </Formulir>
  );
}

export const DokumenDiWebsite = () => <KerangkaWebsite>{(w) => <Dokumen d={w.dokumen} />}</KerangkaWebsite>;
function Dokumen({ d }: { d: WebsiteAdmin["dokumen"] }) {
  const { sibuk, atur } = useAtur();
  return (
    <>
      <div className={`mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-6 ${d.tampil ? "bg-biru-tua text-white" : "bg-kabut"}`}>
        <div className="max-w-xl">
          <p className="font-judul text-2xl">{d.tampil ? "Halaman Dokumen tampil" : "Halaman Dokumen belum tampil"}</p>
          <p className={d.tampil ? "text-biru-langit" : "text-redup"}>{d.tampil ? "Siapa saja bisa men-download dokumen di bawah." : "Periksa daftar di bawah. Setelah dinyalakan, siapa saja bisa men-download-nya."}</p>
        </div>
        <button className={`tombol ${d.tampil ? "tombol-terang" : "tombol-utama"}`} disabled={sibuk}
          onClick={() => void atur("dokumen", { tampil: !d.tampil }, d.tampil ? "Halaman Dokumen dimatikan" : "Halaman Dokumen tampil")}>{d.tampil ? "Matikan" : "Tampilkan"}</button>
      </div>
      <h2 className="mb-1">Dokumen yang ikut tampil</h2>
      <p className="mb-4 max-w-2xl text-redup">Semua dokumen terverifikasi yang tingkat aksesnya publik. Untuk menambah atau mengeluarkan dokumen, ubah tingkat aksesnya di arsip.</p>
      <ul className="border-t border-garis">
        {d.daftar.map((x) => (
          <li key={x.id} className="border-b border-garis py-3">
            <Link to={`/portal/admin/arsip/${x.id}`} className="tautan">{x.judul}</Link>
            <p className="text-redup">{x.jenis}, {LABEL_MODUL[x.modul]}, {ukuranFile(x.ukuran)}</p>
          </li>
        ))}
      </ul>
      {!d.daftar.length && <p className="py-4 text-redup">Belum ada dokumen publik.</p>}
    </>
  );
}

export const KontakDiWebsite = () => <KerangkaWebsite>{(w) => <Kontak a={w.pengaturan} />}</KerangkaWebsite>;
function Kontak({ a }: { a: PengaturanWebsite }) {
  const kabar = useKabar();
  const isian = (name: keyof PengaturanWebsite) => ({ name, defaultValue: a[name] ?? "" });
  return (
    <Formulir tombol="Simpan" className="max-w-2xl" kirim={async (f) => {
      await aturWebsite("pengaturan", Object.fromEntries(f));
      kabar("Tersimpan dan tampil di website");
    }}>
      <Bungkus label="Kalimat pembuka di beranda" name="pengantar" petunjuk="Satu atau dua kalimat, paling panjang 250 karakter">
        {(p) => <textarea {...p} {...isian("pengantar")} rows={3} maxLength={250} className="isian" />}
      </Bungkus>
      <h2 className="pt-4">Kontak</h2>
      <p className="-mt-3 text-redup">Yang dikosongkan tidak ditampilkan. Pakai kontak kantor prodi, bukan kontak pribadi.</p>
      <Bungkus label="Alamat" name="alamat">{(p) => <textarea {...p} {...isian("alamat")} rows={2} maxLength={300} className="isian" />}</Bungkus>
      <div className="grid gap-5 sm:grid-cols-2">
        <Isian label="Email prodi" type="email" maxLength={190} {...isian("email")} />
        <Isian label="Telepon" type="tel" maxLength={20} {...isian("telepon")} />
      </div>
      <Isian label="Jam layanan" maxLength={150} petunjuk="Misalnya Senin sampai Jumat, 08.00–15.00" {...isian("jamLayanan")} />
      <Isian label="Link Google Maps" inputMode="url" maxLength={500} {...isian("peta")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Isian label="Link Instagram" inputMode="url" maxLength={500} {...isian("instagram")} />
        <Isian label="Link YouTube" inputMode="url" maxLength={500} {...isian("youtube")} />
      </div>
    </Formulir>
  );
}
