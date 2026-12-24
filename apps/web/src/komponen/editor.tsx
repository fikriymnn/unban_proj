import { type GambarRinci, LINK_AMAN, type Tulisan } from "@pkim/shared";
import { type Editor, EditorContent, mergeAttributes, Node, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, type LucideIcon, Pencil, Quote, Redo2, Undo2,
} from "lucide-react";
import { useState } from "react";
import { GalatPermintaan } from "../lib/api.ts";
import { gambarPortal } from "../lib/website.ts";
import { Dialog, Formulir, Isian } from "./dasar.tsx";
import { DialogKirimFile } from "./upload.tsx";

/** Foto di dalam tulisan. Yang disimpan nomor fotonya, bukan alamat atau isi filenya. */
const Gambar = Node.create({
  name: "gambar",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    const dari = (nama: string, bawaan: unknown) => ({ default: bawaan, parseHTML: (el: HTMLElement) => el.dataset[nama] ?? bawaan, rendered: false });
    const angka = (nama: string) => ({ default: 1, parseHTML: (el: HTMLElement) => Number(el.dataset[nama]) || 1, rendered: false });
    return { id: dari("gambar", null), alt: dari("alt", ""), keterangan: dari("keterangan", null), lebar: angka("lebar"), tinggi: angka("tinggi") };
  },
  parseHTML: () => [{ tag: "figure[data-gambar]" }],
  renderHTML({ node, HTMLAttributes }) {
    const { id, alt, keterangan, lebar, tinggi } = node.attrs as Record<string, string>;
    return ["figure", mergeAttributes(HTMLAttributes, { "data-gambar": id, "data-alt": alt, "data-lebar": lebar, "data-tinggi": tinggi, ...(keterangan && { "data-keterangan": keterangan }) }),
      ["img", { src: gambarPortal(id!), alt, width: lebar, height: tinggi }], ...(keterangan ? [["figcaption", {}, keterangan] as const] : [])];
  },
});

/** Hanya bentuk yang juga diterima server. Selain itu dilepas saat orang menempel dari Word atau web lain. */
const Dasar = StarterKit.extend({
  addExtensions() {
    const isi: Record<string, string> = { blockquote: "paragraph+", listItem: "paragraph (paragraph | bulletList | orderedList)*" };
    return this.parent!().map((e) => (e.name in isi ? (e as Node).extend({ content: isi[e.name] }) : e));
  },
}).configure({
  code: false, codeBlock: false, horizontalRule: false, strike: false, underline: false,
  heading: { levels: [2, 3] },
  link: { openOnClick: false, defaultProtocol: "https", isAllowedUri: (url) => LINK_AMAN.test(url), HTMLAttributes: { target: null, rel: null } },
});

export function EditorTulisan({ awal, ubah, label }: { awal: Tulisan | null; ubah: (t: Tulisan) => void; label: string }) {
  const editor = useEditor({
    extensions: [Dasar, Gambar],
    content: awal ?? undefined,
    injectCSS: false,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: "tulisan editor-isi", role: "textbox", "aria-multiline": "true", "aria-label": label } },
    onUpdate: ({ editor: e }) => ubah(e.getJSON() as Tulisan),
  });
  return (
    <div className="rounded-kotak border border-[#7f8ca3] has-[.editor-isi:focus]:border-biru">
      <Alat editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Alat({ editor }: { editor: Editor }) {
  const [dialog, setDialog] = useState<"link" | "foto" | "ubah-foto" | null>(null);
  const a = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      sub: e.isActive("heading", { level: 2 }), subsub: e.isActive("heading", { level: 3 }), tebal: e.isActive("bold"), miring: e.isActive("italic"),
      butir: e.isActive("bulletList"), nomor: e.isActive("orderedList"), kutipan: e.isActive("blockquote"), link: e.isActive("link"), foto: e.isActive("gambar"),
      urung: e.can().undo(), ulang: e.can().redo(), kosong: e.state.selection.empty,
    }),
  });
  const lakukan = () => editor.chain().focus();
  const T = (label: string, Ikon: LucideIcon, aktif: boolean | null, klik: () => void, mati = false) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={aktif ?? undefined} disabled={mati} onClick={klik}
      className={`flex size-11 items-center justify-center rounded-kotak disabled:cursor-default disabled:opacity-35 ${aktif ? "bg-biru text-white" : "hover:bg-white hover:text-biru"}`}>
      <Ikon aria-hidden className="size-5" />
    </button>
  );
  const jeda = <span aria-hidden className="mx-1 h-6 w-px bg-garis max-sm:hidden" />;
  return (
    <>
      {/* Fokus tetap di tulisan saat tombol diklik, supaya yang langsung diketik tidak hilang */}
      <div role="toolbar" aria-label="Format tulisan" onMouseDown={(e) => e.preventDefault()} className="sticky top-0 z-10 flex flex-wrap items-center rounded-t-kotak border-b border-garis bg-kabut p-1">
        {T("Subjudul", Heading2, a.sub, () => lakukan().toggleHeading({ level: 2 }).run())}
        {T("Subjudul kecil", Heading3, a.subsub, () => lakukan().toggleHeading({ level: 3 }).run())}
        {jeda}
        {T("Tebal", Bold, a.tebal, () => lakukan().toggleBold().run())}
        {T("Miring", Italic, a.miring, () => lakukan().toggleItalic().run())}
        {T("Link", Link2, a.link, () => setDialog("link"), a.kosong && !a.link)}
        {jeda}
        {T("Daftar", List, a.butir, () => lakukan().toggleBulletList().run())}
        {T("Daftar bernomor", ListOrdered, a.nomor, () => lakukan().toggleOrderedList().run())}
        {T("Kutipan", Quote, a.kutipan, () => lakukan().toggleBlockquote().run())}
        {T("Sisipkan foto", ImagePlus, null, () => setDialog("foto"))}
        {a.foto && T("Ubah keterangan foto", Pencil, null, () => setDialog("ubah-foto"))}
        {jeda}
        {T("Urungkan", Undo2, null, () => lakukan().undo().run(), !a.urung)}
        {T("Ulangi", Redo2, null, () => lakukan().redo().run(), !a.ulang)}
      </div>
      {dialog === "link" && <DialogLink editor={editor} tutup={() => setDialog(null)} />}
      {dialog === "foto" && (
        <DialogKirimFile<GambarRinci> judul="Sisipkan foto" jalur="/gambar" tipe={["jpg", "jpeg", "png"]} petunjuk="JPG atau PNG. Ukurannya dikecilkan otomatis"
          tombol="Sisipkan" tutup={() => setDialog(null)} sebelum={bacaKeterangan}
          selesai={async (g, isi) => { lakukan().insertContent({ type: "gambar", attrs: { ...g, ...bacaKeterangan(isi) } }).run(); }}>
          <IsianFoto />
        </DialogKirimFile>
      )}
      {dialog === "ubah-foto" && (
        <Dialog judul="Keterangan foto" tutup={() => setDialog(null)}>
          <Formulir tombol="Simpan" batal={<button type="button" className="tombol tombol-biasa" onClick={() => setDialog(null)}>Batal</button>}
            kirim={async (f) => { lakukan().updateAttributes("gambar", bacaKeterangan(f)).run(); setDialog(null); }}>
            <IsianFoto {...(editor.getAttributes("gambar") as { alt: string; keterangan: string | null })} />
          </Formulir>
        </Dialog>
      )}
    </>
  );
}

function bacaKeterangan(f: FormData) {
  const alt = String(f.get("alt")).trim();
  if (alt.length < 3) throw new GalatPermintaan(422, "ISIAN", "Isi keterangan fotonya dulu.", { alt: "Tulis apa yang terlihat di foto" });
  return { alt, keterangan: String(f.get("keterangan")).trim() || null };
}
const IsianFoto = ({ alt = "", keterangan = "" }: { alt?: string; keterangan?: string | null }) => (
  <>
    <Isian label="Apa yang terlihat di foto" name="alt" defaultValue={alt} maxLength={250} petunjuk="Dibacakan untuk pengunjung yang tidak bisa melihat fotonya" />
    <Isian label="Keterangan di bawah foto (opsional)" name="keterangan" defaultValue={keterangan ?? ""} maxLength={250} />
  </>
);

function DialogLink({ editor, tutup }: { editor: Editor; tutup: () => void }) {
  const kini = (editor.getAttributes("link").href as string | undefined) ?? "";
  const pilih = () => editor.chain().focus().extendMarkRange("link");
  return (
    <Dialog judul="Link" tutup={tutup}>
      <Formulir tombol="Simpan link"
        batal={<>
          {kini && <button type="button" className="tombol tombol-biasa" onClick={() => { pilih().unsetLink().run(); tutup(); }}>Lepas link</button>}
          <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>
        </>}
        kirim={async (f) => {
          let href = String(f.get("href")).trim();
          if (/^[^\s/@:]+@[^\s/@:]+$/.test(href)) href = `mailto:${href}`;
          else if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(href)) href = `https://${href}`;
          if (!LINK_AMAN.test(href)) throw new GalatPermintaan(422, "LINK", "Periksa lagi linknya.", { href: "Tulis alamat lengkap, misalnya https://contoh.ac.id" });
          pilih().setLink({ href }).run();
          tutup();
        }}>
        <Isian label="Alamat" name="href" defaultValue={kini} inputMode="url" maxLength={1000} petunjuk="Alamat web, email, atau halaman di website ini seperti /dosen" />
      </Formulir>
    </Dialog>
  );
}
