import type { DokumenPublik, ModulDokumen } from "@pkim/shared";
import { ukuranFile } from "@pkim/shared/ukuran";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Download, QrCode } from "lucide-react";
import type { ReactNode } from "react";
import { Link, Navigate, NavLink, useParams } from "react-router";
import { useJudul } from "../../komponen/dasar.tsx";
import { BelumTampil, FotoDosen, HalamanPublik } from "../../komponen/kerangka-publik.tsx";
import { PetaKurikulum } from "../../komponen/peta-kurikulum.tsx";
import { IsiTulisan } from "../../komponen/tulisan.tsx";
import { fileDokumen, gambarPublik, opsiDaftarDosen, opsiDokumenPublik, opsiDosen, opsiHalaman, opsiKurikulum, opsiWebsite } from "../../lib/website.ts";

export function ProfilProdi() {
  const { alamat } = useParams();
  const w = useQuery(opsiWebsite);
  const pertama = w.data?.profil[0]?.alamat;
  const q = useQuery({ ...opsiHalaman(alamat ?? ""), enabled: !!alamat });
  if (!alamat) return pertama ? <Navigate to={`/profil/${pertama}`} replace /> : w.data ? <BelumTampil q={{ ...w, isPending: false, error: null }} /> : <BelumTampil q={w} />;
  if (!q.data) return <BelumTampil q={q} />;
  const daftar = w.data?.profil ?? [];
  return (
    <HalamanPublik judul={q.data.judul}>
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_15rem]">
        <IsiTulisan isi={q.data.isi} gambar={gambarPublik} />
        {daftar.length > 1 && (
          <nav aria-label="Profil prodi" className="self-start border-t border-garis pt-6 lg:border-0 lg:pt-0">
            <ul>
              {daftar.map((h) => (
                <li key={h.alamat}>
                  <NavLink to={`/profil/${h.alamat}`} className={({ isActive }) =>
                    `flex min-h-11 items-center border-l-4 pl-4 ${isActive ? "border-biru font-semibold text-biru" : "border-garis hover:border-biru-langit hover:text-biru"}`}>{h.judul}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </HalamanPublik>
  );
}

export function DaftarDosen() {
  const q = useQuery(opsiDaftarDosen);
  if (!q.data) return <BelumTampil q={q} />;
  return (
    <HalamanPublik judul="Dosen">
      {!q.data.length && <p>Profil dosen belum tersedia.</p>}
      <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-3">
        {q.data.map((d) => (
          <li key={d.alamat} className="group relative">
            <FotoDosen foto={d.foto} nama={d.nama} alamat={gambarPublik} className="w-full" />
            <h2 className="mt-4 text-xl! sm:text-2xl!">
              <Link to={`/dosen/${d.alamat}`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{d.nama}</Link>
            </h2>
            {d.bidang && <p className="mt-1 text-redup">{d.bidang}</p>}
          </li>
        ))}
      </ul>
    </HalamanPublik>
  );
}

export function RinciDosen() {
  const { alamat = "" } = useParams();
  const q = useQuery(opsiDosen(alamat));
  useJudul(q.data?.nama ?? "Dosen");
  if (!q.data) return <BelumTampil q={q} />;
  const d = q.data;
  const link = [["SINTA", d.sinta], ["Google Scholar", d.scholar], ["ORCID", d.orcid]].filter((x): x is [string, string] => !!x[1]);
  return (
    <div className="wadah pt-8 pb-20 sm:pt-10">
      <Link to="/dosen" className="-ml-1 inline-flex min-h-11 items-center gap-1 text-biru hover:underline"><ChevronLeft aria-hidden className="size-5" />Semua dosen</Link>
      <article className="mt-4 grid items-start gap-x-14 gap-y-8 sm:grid-cols-[minmax(12rem,20rem)_1fr]">
        <FotoDosen foto={d.foto} nama={d.nama} alamat={gambarPublik} className="w-full max-sm:max-w-64" />
        <div className="min-w-0">
          <h1 className="sm:text-5xl!">{d.nama}</h1>
          {d.bidang && <p className="mt-3 text-xl text-redup">{d.bidang}</p>}
          {d.riwayat && <p className="tulisan mt-7 whitespace-pre-line">{d.riwayat}</p>}
          {(link.length > 0 || d.email) && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {link.map(([nama, ke]) => <li key={nama}><a href={ke} target="_blank" rel="noreferrer" className="tombol tombol-biasa">{nama}</a></li>)}
              {d.email && <li><a href={`mailto:${d.email}`} className="tombol tombol-biasa">{d.email}</a></li>}
            </ul>
          )}
        </div>
      </article>
    </div>
  );
}

export function Kurikulum() {
  const q = useQuery(opsiKurikulum);
  useJudul("Kurikulum");
  if (!q.data) return <BelumTampil q={q} />;
  const { mataKuliah, pengantar } = q.data;
  return (
    <div className="pt-10 pb-20 sm:pt-14">
      <div className="wadah">
        <h1 className="text-[2.75rem]! sm:text-6xl!">Kurikulum</h1>
        {pengantar && <p className="mt-4 max-w-2xl text-xl">{pengantar}</p>}
        <p className={`mb-12 max-w-2xl ${pengantar ? "mt-3 text-redup" : "mt-4 text-xl"}`}>
          {mataKuliah.length} mata kuliah, {mataKuliah.reduce((n, m) => n + m.sks, 0)} SKS. Makin tinggi kotaknya, makin besar SKS mata kuliahnya.
        </p>
      </div>
      {/* Peta sedikit lebih lebar dari teksnya supaya delapan semester muat berdampingan */}
      <div className="mx-auto max-w-[86rem] px-4 sm:px-8"><PetaKurikulum daftar={mataKuliah} /></div>
    </div>
  );
}

const KELOMPOK: Record<ModulDokumen, string> = { PRODI: "Dokumen prodi", KELAS: "Perkuliahan", PENELITIAN: "Penelitian", PKM: "Pengabdian kepada masyarakat", DOSEN: "Karya dosen" };
export function DokumenProdi() {
  const q = useQuery(opsiDokumenPublik);
  if (!q.data) return <BelumTampil q={q} />;
  const isi = (Object.keys(KELOMPOK) as ModulDokumen[]).map((m) => [KELOMPOK[m], q.data.filter((d) => d.modul === m)] as const).filter(([, d]) => d.length);
  return (
    <HalamanPublik judul="Dokumen" pengantar="Dokumen prodi yang terbuka untuk umum.">
      {!isi.length && <p>Belum ada dokumen yang dibagikan.</p>}
      <div className="max-w-4xl space-y-12">
        {isi.map(([nama, daftar]) => (
          <section key={nama}>
            <h2 className="mb-3">{nama}</h2>
            <ul className="border-t border-garis">{daftar.map((d) => <Baris key={d.id} d={d} />)}</ul>
          </section>
        ))}
      </div>
    </HalamanPublik>
  );
}
const TIPE: Record<string, string> = { "application/pdf": "PDF", "image/jpeg": "JPG", "image/png": "PNG" };
const tipe = (mime: string) => TIPE[mime] ?? (mime.includes("word") ? "Word" : mime.includes("sheet") ? "Excel" : mime.includes("presentation") ? "PowerPoint" : "File");
const Baris = ({ d }: { d: DokumenPublik }) => (
  <li className="relative flex items-center gap-5 border-b border-garis py-4 hover:bg-kabut">
    <Download aria-hidden className="size-6 shrink-0 text-biru" />
    <span className="min-w-0 flex-1">
      <a href={fileDokumen(d.id)} className="font-semibold break-words underline-offset-4 hover:underline after:absolute after:inset-0">{d.judul}</a>
      <span className="block text-redup">{d.judul.startsWith(d.jenis) ? "" : `${d.jenis}, `}{tipe(d.mime)}, {ukuranFile(d.ukuran)}</span>
    </span>
    {d.tautan && <a href={d.tautan} target="_blank" rel="noreferrer" className="tautan relative z-10" aria-label={`Buka link ${d.judul}`}>Buka link</a>}
  </li>
);

export function Kontak() {
  const q = useQuery(opsiWebsite);
  const k = q.data?.kontak;
  if (!q.data) return <BelumTampil q={q} />;
  return (
    <HalamanPublik judul="Kontak">
      {!k ? <p>Kontak prodi belum tersedia.</p> : (
        <dl className="grid max-w-4xl gap-x-14 gap-y-9 sm:grid-cols-2">
          {(k.alamat || k.peta) && (
            <Data label="Alamat">
              {k.alamat && <span className="block whitespace-pre-line">{k.alamat}</span>}
              {k.peta && <a href={k.peta} target="_blank" rel="noreferrer" className="tautan mt-2 inline-block text-lg">Buka di Google Maps</a>}
            </Data>
          )}
          {k.jamLayanan && <Data label="Jam layanan">{k.jamLayanan}</Data>}
          {k.email && <Data label="Email"><a href={`mailto:${k.email}`} className="tautan">{k.email}</a></Data>}
          {k.telepon && <Data label="Telepon"><a href={`tel:${k.telepon.replace(/[\s-]/g, "")}`} className="tautan">{k.telepon}</a></Data>}
          {(k.instagram || k.youtube) && (
            <Data label="Media sosial">
              <span className="flex flex-wrap gap-x-6">
                {k.instagram && <a href={k.instagram} target="_blank" rel="noreferrer" className="tautan">Instagram</a>}
                {k.youtube && <a href={k.youtube} target="_blank" rel="noreferrer" className="tautan">YouTube</a>}
              </span>
            </Data>
          )}
        </dl>
      )}
    </HalamanPublik>
  );
}
const Data = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0"><dt className="text-redup">{label}</dt><dd className="mt-0.5 text-xl break-words">{children}</dd></div>
);

export function CaraCek() {
  return (
    <HalamanPublik judul="Cek keaslian surat" pengantar="Surat resmi dari prodi ini memuat kode QR yang membuka catatan surat aslinya.">
      <div className="grid max-w-4xl items-start gap-x-12 gap-y-6 sm:grid-cols-[auto_1fr]">
        <QrCode aria-hidden strokeWidth={1} className="size-32 text-biru" />
        <ol className="list-decimal space-y-3 pl-6 marker:text-biru">
          <li>Buka kamera ponsel, lalu arahkan ke kode QR di surat.</li>
          <li>Buka link yang muncul. Pastikan alamatnya sama dengan alamat website ini.</li>
          <li>Cocokkan nomor, tanggal, dan inisial nama di layar dengan surat yang Anda pegang.</li>
        </ol>
      </div>
      <p className="mt-10 max-w-2xl">Bila kodenya tidak terbaca atau datanya berbeda, tanyakan langsung ke prodi sebelum memakai surat itu.</p>
    </HalamanPublik>
  );
}
