import type { Blok, SimpulTeks, Tulisan } from "@pkim/shared";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { AlamatGambar } from "../lib/website.ts";

/**
 * Menyusun isi tulisan menjadi elemen React. Tidak ada HTML dari database yang dipasang mentah,
 * jadi kode di dalam tulisan hanya tampil sebagai teks.
 */
export function IsiTulisan({ isi, gambar, className = "" }: { isi: Tulisan; gambar: AlamatGambar; className?: string }) {
  return <div className={`tulisan ${className}`}>{isi.content.map((b, i) => <Bagian key={i} b={b} gambar={gambar} />)}</div>;
}

function Bagian({ b, gambar }: { b: Blok; gambar: AlamatGambar }): ReactNode {
  switch (b.type) {
    case "paragraph": return b.content?.length ? <p><Baris isi={b.content} /></p> : null;
    case "heading": return b.attrs.level === 2 ? <h2><Baris isi={b.content} /></h2> : <h3><Baris isi={b.content} /></h3>;
    case "blockquote": return <blockquote>{b.content.map((p, i) => <Bagian key={i} b={p} gambar={gambar} />)}</blockquote>;
    case "gambar": {
      const { id, alt, keterangan, lebar, tinggi } = b.attrs;
      return (
        <figure>
          <img src={gambar(id)} srcSet={lebar > 800 ? `${gambar(id, true)} 800w, ${gambar(id)} ${lebar}w` : undefined} sizes="(min-width: 44rem) 40rem, 100vw"
            alt={alt} width={lebar} height={tinggi} loading="lazy" />
          {keterangan && <figcaption>{keterangan}</figcaption>}
        </figure>
      );
    }
    case "bulletList": case "orderedList": {
      const Daftar = b.type === "bulletList" ? "ul" : "ol";
      return <Daftar>{b.content.map((butir, i) => <li key={i}>{butir.content.map((x, j) => <Bagian key={j} b={x} gambar={gambar} />)}</li>)}</Daftar>;
    }
  }
}

const Baris = ({ isi = [] }: { isi?: SimpulTeks[] }) => isi.map((s, i) => <Teks key={i} s={s} />);
function Teks({ s }: { s: SimpulTeks }): ReactNode {
  if (s.type === "hardBreak") return <br />;
  return (s.marks ?? []).reduce<ReactNode>((isi, m) => {
    if (m.type === "bold") return <strong>{isi}</strong>;
    if (m.type === "italic") return <em>{isi}</em>;
    const { href } = m.attrs;
    return href.startsWith("/") ? <Link to={href}>{isi}</Link> : <a href={href} rel="noreferrer">{isi}</a>;
  }, s.text);
}
