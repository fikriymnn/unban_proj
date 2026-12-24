import type { Agenda as DataAgenda, BeritaPublikRingkas } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Clock, ExternalLink, MapPin } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { useJudul } from "../../komponen/dasar.tsx";
import { BelumTampil, HalamanPublik } from "../../komponen/kerangka-publik.tsx";
import { IsiTulisan } from "../../komponen/tulisan.tsx";
import { hariAgenda, jamAgenda, tanggal } from "../../lib/format.ts";
import { gambarPublik, opsiAgenda, opsiBeritaPublik, opsiDaftarBerita } from "../../lib/website.ts";

/** Tingkat judul mengikuti halamannya, supaya urutannya runtut bagi pembaca layar. */
type Judul = "h2" | "h3";
type Foto = NonNullable<BeritaPublikRingkas["sampul"]>;
const Sampul = ({ foto, sizes, className }: { foto: Foto; sizes: string; className: string }) => (
  <img src={gambarPublik(foto.id)} srcSet={foto.lebar > 800 ? `${gambarPublik(foto.id, true)} 800w, ${gambarPublik(foto.id)} ${foto.lebar}w` : undefined} sizes={sizes}
    alt={foto.alt} width={foto.lebar} height={foto.tinggi} className={`w-full rounded-kotak object-cover ${className}`} />
);

const BeritaUtama = ({ b, J = "h3" }: { b: BeritaPublikRingkas; J?: Judul }) => (
  <article className="group relative">
    {b.sampul && <Sampul foto={b.sampul} sizes="(min-width: 64rem) 41rem, 100vw" className="mb-5 aspect-[16/10]" />}
    <p className="text-redup">{tanggal(b.terbitPada)}</p>
    <J className="mt-1 max-w-2xl font-judul text-3xl leading-tight text-balance break-words sm:text-4xl sm:leading-tight">
      <Link to={`/berita/${b.alamat}`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{b.judul}</Link>
    </J>
    <p className="mt-3 max-w-2xl break-words">{b.ringkasan}</p>
  </article>
);
const BeritaRingkas = ({ b, J = "h3" }: { b: BeritaPublikRingkas; J?: Judul }) => (
  <article className="group relative">
    <p className="text-redup">{tanggal(b.terbitPada)}</p>
    <J className="mt-1 font-judul text-2xl leading-snug text-balance break-words">
      <Link to={`/berita/${b.alamat}`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{b.judul}</Link>
    </J>
    <p className="mt-2 break-words">{b.ringkasan}</p>
  </article>
);
const Deret = ({ daftar, J }: { daftar: BeritaPublikRingkas[]; J?: Judul }) => (
  <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2">{daftar.map((b) => <li key={b.alamat}><BeritaRingkas b={b} J={J} /></li>)}</ul>
);
/** Satu berita besar dengan beberapa berita di sampingnya. */
export function SusunanBerita({ daftar, J }: { daftar: BeritaPublikRingkas[]; J?: Judul }) {
  const [utama, ...lain] = daftar;
  return (
    <div className={`grid gap-x-12 gap-y-10 ${lain.length ? "lg:grid-cols-[1.7fr_1fr]" : "max-w-3xl"}`}>
      {utama && <BeritaUtama b={utama} J={J} />}
      {lain.length > 0 && <ul className="space-y-8">{lain.map((b) => <li key={b.alamat}><BeritaRingkas b={b} J={J} /></li>)}</ul>}
    </div>
  );
}

export function DaftarBerita() {
  const halaman = Math.max(1, Math.trunc(Number(useSearchParams()[0].get("halaman"))) || 1);
  const q = useQuery(opsiDaftarBerita(halaman));
  if (!q.data) return <BelumTampil q={q} />;
  const { berita, adaLagi } = q.data;
  return (
    <HalamanPublik judul="Berita">
      {!berita.length ? <p>{halaman > 1 ? "Tidak ada berita lagi." : "Belum ada berita yang terbit."}</p> : halaman > 1 ? <Deret daftar={berita} J="h2" /> : (
        <>
          <SusunanBerita daftar={berita.slice(0, 4)} J="h2" />
          {berita.length > 4 && <div className="mt-14 border-t border-garis pt-12"><Deret daftar={berita.slice(4)} J="h2" /></div>}
        </>
      )}
      {(adaLagi || halaman > 1) && (
        <nav aria-label="Halaman berita" className="mt-14 flex flex-wrap gap-3">
          {halaman > 1 && <Link to={halaman === 2 ? "/berita" : `/berita?halaman=${halaman - 1}`} className="tombol tombol-biasa">Berita lebih baru</Link>}
          {adaLagi && <Link to={`/berita?halaman=${halaman + 1}`} className="tombol tombol-biasa">Berita lebih lama</Link>}
        </nav>
      )}
    </HalamanPublik>
  );
}

export function RinciBerita() {
  const { alamat = "" } = useParams();
  const q = useQuery(opsiBeritaPublik(alamat));
  useJudul(q.data?.judul ?? "Berita");
  if (!q.data) return <BelumTampil q={q} />;
  const b = q.data;
  return (
    <>
      <article className="wadah pt-10 pb-16 sm:pt-14">
        <header className="max-w-4xl">
          <h1 className="text-4xl! leading-[1.12]! break-words sm:text-[3.5rem]!">{b.judul}</h1>
          <p className="mt-5 text-redup">
            <time dateTime={b.terbitPada}>{tanggal(b.terbitPada)}</time>, oleh {b.penulis ? <Link to={`/dosen/${b.penulis.alamat}`} className="tautan">{b.penulis.nama}</Link> : "Program Studi Pendidikan Kimia"}
          </p>
        </header>
        {b.sampul && <Sampul foto={b.sampul} sizes="(min-width: 72rem) 68rem, 100vw" className="mt-9 aspect-[16/9]" />}
        <div className="mt-10 lg:ml-[16.666%]">
          <p className="mb-5 max-w-[40rem] text-xl break-words">{b.ringkasan}</p>
          <IsiTulisan isi={b.isi} gambar={gambarPublik} />
        </div>
      </article>
      {b.lain.length > 0 && (
        <aside aria-labelledby="lain" className="bg-kabut">
          <div className="wadah py-14">
            <h2 id="lain" className="mb-6 text-3xl!">Berita lain</h2>
            <Deret daftar={b.lain} />
          </div>
        </aside>
      )}
    </>
  );
}

export function Agenda() {
  const q = useQuery(opsiAgenda);
  if (!q.data) return <BelumTampil q={q} />;
  const { akanDatang, lewat } = q.data;
  return (
    <HalamanPublik judul="Agenda">
      {akanDatang.length ? <ul className="space-y-10">{akanDatang.map((a) => <Kegiatan key={a.id} a={a} />)}</ul> : <p className="text-xl">Belum ada kegiatan yang dijadwalkan.</p>}
      {lewat.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-3xl!">Sudah lewat</h2>
          <ul>
            {lewat.map((a) => (
              <li key={a.id} className="grid gap-x-10 py-2.5 sm:grid-cols-[17rem_1fr]">
                <span className="text-redup">{hariAgenda(a)}</span><span className="break-words">{a.judul}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </HalamanPublik>
  );
}
function Kegiatan({ a }: { a: DataAgenda }) {
  const jam = jamAgenda(a);
  return (
    <li className="grid gap-x-10 gap-y-2 sm:grid-cols-[17rem_1fr]">
      <p className="font-judul text-2xl leading-snug text-biru">{hariAgenda(a)}</p>
      <div className="min-w-0 max-w-2xl">
        <h2 className="break-words">{a.judul}</h2>
        {(jam || a.tempat) && (
          <p className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-redup">
            {jam && <span className="flex gap-2"><Clock aria-hidden className="mt-1 size-4.5 shrink-0" /><span className="first-letter:uppercase">{jam}</span></span>}
            {a.tempat && <span className="flex min-w-0 gap-2"><MapPin aria-hidden className="mt-1 size-4.5 shrink-0" /><span className="min-w-0 break-words">{a.tempat}</span></span>}
          </p>
        )}
        {a.keterangan && <p className="mt-3 break-words whitespace-pre-line">{a.keterangan}</p>}
        {a.tautan && <a href={a.tautan} target="_blank" rel="noreferrer" className="tautan mt-3 inline-flex min-h-11 items-center gap-2">Buka link kegiatan<ExternalLink aria-hidden className="size-4.5" /></a>}
      </div>
    </li>
  );
}
