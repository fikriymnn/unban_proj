/** PDF satu halaman untuk data contoh dan pengujian. Hanya menerima huruf Latin dasar. */
export function contohPdf(judul: string, baris: string[] = []) {
  const aman = (t: string) => t.replace(/[^\x20-\x7e]/g, "-").replace(/[\\()]/g, "\\$&");
  const isi = [
    "BT /F2 20 Tf 64 760 Td", `(${aman(judul)}) Tj`, "/F1 12 Tf 0 -34 Td 18 TL",
    ...baris.map((b) => `(${aman(b)}) Tj T*`), "ET",
  ].join("\n");
  const font = (nama: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${nama} >>`;
  const objek = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${isi.length} >>\nstream\n${isi}\nendstream`,
    font("Helvetica"),
    font("Helvetica-Bold"),
  ];
  let pdf = "%PDF-1.4\n";
  const letak = objek.map((o, i) => {
    const awal = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return awal;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`;
  pdf += letak.map((l) => `${String(l).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
