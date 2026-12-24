import JSZip from "jszip";

/*
 * Pembuat template Word kecil untuk data contoh dan pengujian. Template resmi disiapkan kaprodi di Word,
 * lalu di-upload lewat Pengaturan.
 */

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const aman = (t: string) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

interface Gaya { rata?: "center" | "right" | "both"; tebal?: boolean; ukuran?: number; sebelum?: number; sesudah?: number; masuk?: number; garis?: boolean }
const huruf = (g: Gaya) => `<w:rPr>${g.tebal ? "<w:b/>" : ""}${g.ukuran ? `<w:sz w:val="${g.ukuran * 2}"/>` : ""}</w:rPr>`;
export const p = (teks: string, g: Gaya = {}) =>
  `<w:p><w:pPr>${g.garis ? '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="000000"/></w:pBdr>' : ""}` +
  `<w:spacing w:before="${(g.sebelum ?? 0) * 20}" w:after="${(g.sesudah ?? 6) * 20}"/><w:ind w:left="${g.masuk ?? 0}"/>` +
  `${g.rata ? `<w:jc w:val="${g.rata}"/>` : ""}</w:pPr><w:r>${huruf(g)}<w:t xml:space="preserve">${aman(teks)}</w:t></w:r></w:p>`;

const sel = (lebar: number, isi: string) => `<w:tc><w:tcPr><w:tcW w:w="${lebar}" w:type="dxa"/></w:tcPr>${isi}</w:tc>`;
const tabel = (lebar: number[], baris: string[][], garis: boolean) =>
  `<w:tbl><w:tblPr><w:tblW w:w="${lebar.reduce((a, b) => a + b)}" w:type="dxa"/>${garis
    ? `<w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4" w:color="000000"/>`).join("")}</w:tblBorders>`
    : ""}<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${lebar.map((l) => `<w:gridCol w:w="${l}"/>`).join("")}</w:tblGrid>` +
  `${baris.map((b) => `<w:tr>${b.map((isi, i) => sel(lebar[i]!, isi)).join("")}</w:tr>`).join("")}</w:tbl>`;
/** Baris "Nama : ..." tanpa garis. */
export const data = (isi: [label: string, nilai: string][]) =>
  tabel([2600, 300, 6126], isi.map(([l, n]) => [p(l, { sesudah: 2 }), p(":", { sesudah: 2 }), p(n, { sesudah: 2 })]), false) + p("", { sesudah: 2 });
/** Satu baris tabel diulang untuk setiap orang dalam daftar. */
export const daftar = (kode: string, kolom: [judul: string, isi: string, lebar: number][]) =>
  tabel(
    kolom.map((k) => k[2]),
    [
      kolom.map(([judul]) => p(judul, { tebal: true, sesudah: 2 })),
      kolom.map(([, isi], i) => p(`${i === 0 ? `{#${kode}}` : ""}${isi}${i === kolom.length - 1 ? `{/${kode}}` : ""}`, { sesudah: 2 })),
    ],
    true,
  ) + p("", { sesudah: 4 });
/** QR di kiri, tempat tanda tangan di kanan. */
export const pengesahan = () =>
  p("", { sesudah: 6 }) +
  tabel([4513, 4513], [[
    p("{qr}", { sesudah: 2 }) + p("Pindai untuk mengecek keaslian surat", { ukuran: 8 }),
    p("Bandung, {tanggal}", { sesudah: 2 }) + p("Ketua Program Studi,", { sesudah: 54 }) + p("{kaprodi}", { tebal: true, sesudah: 0 }) + p("NIDN {nidn_kaprodi}"),
  ]], false) + p("");
export const judulSurat = (judul: string) => p(judul.toUpperCase(), { rata: "center", tebal: true, ukuran: 14, sebelum: 10, sesudah: 0 }) + p("Nomor: {nomor}", { rata: "center", sesudah: 16 });

const KOP =
  p("UNIVERSITAS BANDUNG", { rata: "center", tebal: true, ukuran: 14, sesudah: 0 }) +
  p("PROGRAM STUDI PENDIDIKAN KIMIA", { rata: "center", tebal: true, ukuran: 13, sesudah: 0 }) +
  p("Contoh kop, ganti dengan kop resmi kampus", { rata: "center", ukuran: 9, sesudah: 10, garis: true });

const TIPE = "http://schemas.openxmlformats.org";
const kaitan = (isi: string) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${TIPE}/package/2006/relationships">${isi}</Relationships>`;

/** `rusak` menambah entri mentah, dipakai uji untuk membuat template yang harus ditolak. */
export async function contohDocx(isi: string, rusak: Record<string, string> = {}, kaitanTambahan = "") {
  const zip = new JSZip();
  zip.file("[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${TIPE}/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    ["document", "header", "styles"].map((n) =>
      `<Override PartName="/word/${n === "header" ? "header1" : n}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${n === "document" ? "document.main" : n}+xml"/>`).join("") +
    "</Types>");
  zip.file("_rels/.rels", kaitan(`<Relationship Id="rId1" Type="${TIPE}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>`));
  zip.file("word/_rels/document.xml.rels", kaitan(
    `<Relationship Id="rId1" Type="${TIPE}/officeDocument/2006/relationships/header" Target="header1.xml"/>` +
    `<Relationship Id="rId2" Type="${TIPE}/officeDocument/2006/relationships/styles" Target="styles.xml"/>${kaitanTambahan}`));
  zip.file("word/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`);
  zip.file("word/header1.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${W}>${KOP}</w:hdr>`);
  zip.file("word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${isi}<w:sectPr><w:headerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1134" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  for (const [nama, teks] of Object.entries(rusak)) zip.file(nama, teks);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

/** Lima surat pertama. Kode dan kalimatnya contoh, menunggu naskah resmi dari kampus. */
export const TEMPLATE_CONTOH = {
  aktif: () => contohDocx(
    judulSurat("Surat Keterangan Aktif Kuliah") +
    p("Ketua Program Studi Pendidikan Kimia menerangkan bahwa:", { rata: "both" }) +
    data([["Nama", "{nama}"], ["NIM", "{nim}"], ["Angkatan", "{angkatan}"]]) +
    p("adalah benar mahasiswa aktif pada semester {semester}.", { rata: "both" }) +
    p("Surat ini dibuat untuk keperluan {keperluan}.", { rata: "both" }) + pengesahan()),
  izin: () => contohDocx(
    judulSurat("Permohonan Izin Penelitian") +
    p("Yth. {tujuan_surat}", { sesudah: 10 }) +
    p("Dengan hormat, kami memohon izin bagi mahasiswa berikut:", { rata: "both" }) +
    data([["Nama", "{nama}"], ["NIM", "{nim}"], ["Judul", "{judul_penelitian}"], ["Tempat", "{tempat_penelitian}"], ["Waktu", "{tanggal_mulai} sampai {tanggal_selesai}"]]) +
    p("untuk melaksanakan {bentuk_kegiatan}. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.", { rata: "both" }) + pengesahan()),
  pengantar: () => contohDocx(
    judulSurat("Surat Pengantar PLP atau Magang") +
    p("Yth. {tujuan_surat}", { sesudah: 10 }) +
    p("Kami mengantarkan mahasiswa berikut untuk melaksanakan {bentuk_kegiatan} mulai {tanggal_mulai} sampai {tanggal_selesai}:", { rata: "both" }) +
    daftar("mahasiswa_peserta", [["Nama", "{nama}", 6026], ["NIM", "{nim}", 3000]]) +
    p("Atas kesediaan menerima mahasiswa kami, kami ucapkan terima kasih.", { rata: "both" }) + pengesahan()),
  tugas: () => contohDocx(
    judulSurat("Surat Tugas") +
    p("Ketua Program Studi Pendidikan Kimia menugaskan:", { rata: "both" }) +
    daftar("dosen_ditugaskan", [["Nama", "{nama}", 6026], ["NIDN", "{nidn}", 3000]]) +
    p("untuk {uraian_tugas}", { rata: "both" }) +
    data([["Tempat", "{tempat}"], ["Tanggal", "{tanggal_kegiatan}"]]) +
    p("Tugas ini dilaksanakan dengan penuh tanggung jawab, dan hasilnya dilaporkan kepada Ketua Program Studi.", { rata: "both" }) + pengesahan()),
  tugasPkm: () => contohDocx(
    judulSurat("Surat Tugas") +
    p("Ketua Program Studi Pendidikan Kimia menugaskan:", { rata: "both" }) +
    daftar("dosen_ditugaskan", [["Nama", "{nama}", 6026], ["NIDN", "{nidn}", 3000]]) +
    p("untuk melaksanakan pengabdian kepada masyarakat berjudul “{judul_pkm}”.", { rata: "both" }) +
    data([["Tempat", "{tempat}"], ["Tanggal", "{tanggal_kegiatan}"]]) + pengesahan()),
  undangan: () => contohDocx(
    judulSurat("Undangan Rapat") +
    p("Yth. {yang_diundang}", { sesudah: 10 }) +
    p("Kami mengundang Bapak/Ibu untuk menghadiri rapat pada:", { rata: "both" }) +
    data([["Tanggal", "{tanggal_rapat}"], ["Pukul", "{pukul}"], ["Tempat", "{tempat}"], ["Agenda", "{agenda}"]]) +
    p("Atas kehadirannya, kami ucapkan terima kasih.", { rata: "both" }) + pengesahan()),
};
