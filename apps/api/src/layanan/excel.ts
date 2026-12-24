import JSZip from "jszip";

export type Sel = string | number | Date | null;
const teksXml = (v: string) =>
  v.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const kolomHuruf = (i: number): string => (i < 26 ? "" : kolomHuruf(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

/** Isi teks selalu ditulis sebagai teks, jadi perihal yang diawali "=" tidak pernah dijalankan sebagai rumus. */
function sel(v: Sel, alamat: string, gaya = 3) {
  if (v === null || v === "") return "";
  if (typeof v === "number") return `<c r="${alamat}" s="${gaya === 3 ? 0 : gaya}"><v>${v}</v></c>`;
  if (v instanceof Date) return `<c r="${alamat}" s="2"><v>${v.getTime() / 86_400_000 + 25_569}</v></c>`; // hari sejak 30 Desember 1899
  return `<c r="${alamat}" s="${gaya}" t="inlineStr"><is><t xml:space="preserve">${teksXml(v)}</t></is></c>`;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ISI = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const DOK = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PAKET = "http://schemas.openxmlformats.org/package/2006";
const JENIS = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const huruf = (tebal: string) => `<font>${tebal}<sz val="11"/><name val="Calibri"/></font>`;
const gaya = (n: number, isi = "") => `<xf numFmtId="${n}" fontId="0" fillId="0" borderId="0" xfId="0"${n ? ' applyNumberFormat="1"' : ""} applyAlignment="1"><alignment vertical="top"${isi}/></xf>`;

export interface Lembar {
  /** Paling panjang 31 huruf dan tanpa : \\ / ? * [ ] */
  nama: string;
  /** Keterangan di atas tabel. Tanpa ini, judul kolomnya bisa disaring. */
  pembuka?: string[];
  /** `lengkapi` memberi warna pada kolom yang harus diisi sendiri. */
  kolom: [judul: string, lebar: number, lengkapi?: boolean][];
  baris: Sel[][];
  /** Baris terakhir adalah jumlahnya. */
  jumlah?: boolean;
}

function isiLembar({ pembuka = [], kolom, baris, jumlah }: Lembar) {
  const kepala = pembuka.length ? pembuka.length + 2 : 1; // satu baris kosong di antara keterangan dan tabel
  const akhir = `${kolomHuruf(kolom.length - 1)}${kepala + baris.length}`;
  const isi = [
    ...pembuka.map((teks, i) => `<row r="${i + 1}">${sel(teks, `A${i + 1}`, i ? 5 : 1)}</row>`),
    `<row r="${kepala}">${kolom.map(([judul, , lengkapi], i) => sel(judul, `${kolomHuruf(i)}${kepala}`, lengkapi ? 4 : pembuka.length ? 6 : 1)).join("")}</row>`,
    ...baris.map((b, n) => {
      const r = kepala + n + 1;
      return `<row r="${r}">${b.map((v, i) => sel(v, `${kolomHuruf(i)}${r}`, jumlah && n === baris.length - 1 ? 1 : 3)).join("")}</row>`;
    }),
  ].join("");
  return `${XML}<worksheet xmlns="${ISI}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${kepala}" topLeftCell="A${kepala + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${kolom.map(([, lebar], i) => `<col min="${i + 1}" max="${i + 1}" width="${lebar}" customWidth="1"/>`).join("")}</cols><sheetData>${isi}</sheetData>${pembuka.length ? "" : `<autoFilter ref="A1:${akhir}"/>`}</worksheet>`;
}

const isian = (warna: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${warna}"/><bgColor indexed="64"/></patternFill></fill>`;
const kepalaBerwarna = (fill: number) =>
  `<xf numFmtId="0" fontId="1" fillId="${fill}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;

/** Nomor gaya: 0 angka, 1 tebal, 2 tanggal, 3 teks, 4 kepala yang perlu dilengkapi, 5 keterangan, 6 kepala biasa. */
export async function buatBukuExcel(lembar: Lembar[]): Promise<Buffer> {
  const zip = new JSZip();
  const tiap = (f: (l: Lembar, nomor: number) => string) => lembar.map((l, i) => f(l, i + 1)).join("");
  zip.file("[Content_Types].xml", `${XML}<Types xmlns="${PAKET}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${JENIS}.sheet.main+xml"/>${tiap((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${JENIS}.worksheet+xml"/>`)}<Override PartName="/xl/styles.xml" ContentType="${JENIS}.styles+xml"/></Types>`);
  zip.file("_rels/.rels", `${XML}<Relationships xmlns="${PAKET}/relationships"><Relationship Id="rId1" Type="${DOK}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PAKET}/relationships">${tiap((_, n) => `<Relationship Id="rId${n}" Type="${DOK}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${lembar.length + 1}" Type="${DOK}/styles" Target="styles.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `${XML}<workbook xmlns="${ISI}" xmlns:r="${DOK}"><sheets>${tiap((l, n) => `<sheet name="${teksXml(l.nama)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`);
  zip.file("xl/styles.xml", `${XML}<styleSheet xmlns="${ISI}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2">${huruf("")}${huruf("<b/>")}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${isian("FFFFF2CC")}${isian("FFDCE8F4")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${gaya(0)}<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>${gaya(164)}${gaya(0, ' wrapText="1"')}${kepalaBerwarna(2)}${gaya(0)}${kepalaBerwarna(3)}</cellXfs></styleSheet>`);
  lembar.forEach((l, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, isiLembar(l)));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

/** Satu lembar dengan judul kolom yang tetap terlihat dan bisa disaring. */
export const buatExcel = (nama: string, kolom: [judul: string, lebar: number][], baris: Sel[][]) => buatBukuExcel([{ nama, kolom, baris }]);
