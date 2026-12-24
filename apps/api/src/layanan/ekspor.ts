import { createReadStream, type ReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { akhiranFile, hariIni, type IsiEkspor, type JumlahFile, LABEL_STATUS_ELEMEN, namaLengkap, type skemaEksporZip } from "@pkim/shared";
import type { Response } from "express";
import { ZipFile } from "yazl";
import type { z } from "zod";
import { db } from "../db.ts";
import { GalatAplikasi } from "../galat.ts";
import { dokumenTerlihat, type Pelaku } from "./akses-dokumen.ts";
import { bacaPengaturan, buktiUntuk, petaBukti } from "./bukti.ts";
import { linkDokumen, susunDkps } from "./dkps.ts";
import { buatBukuExcel, type Sel } from "./excel.ts";
import { jalurTetap } from "./penyimpanan.ts";
import { catat } from "./riwayat.ts";
import { namaSemester } from "./semester.ts";

/* Ekspor untuk akreditasi. Semuanya memuat data pribadi, jadi khusus kaprodi dan setiap download dicatat. */

const catatEkspor = (p: Pelaku, aksi: string, nama: string) =>
  catat(db, { pelakuId: p.id, aksi, objek: "akreditasi", objekId: "ekspor", rincian: { nama } });

/** Dokumen terverifikasi yang punya kriteria atau elemen, beserta versi sahnya yang terakhir. */
async function bacaBerkas(p: Pelaku) {
  const daftar = await db.dokumen.findMany({
    where: { AND: [dokumenTerlihat(p), { versi: { some: { status: "TERVERIFIKASI" } } }, { OR: [{ kriteria: { some: {} } }, buktiUntuk({})] }] },
    include: {
      jenis: { include: { elemen: { include: { elemen: true } } } }, elemen: { include: { elemen: true } }, kriteria: { orderBy: { kriteriaNomor: "asc" } },
      pemilik: { select: { name: true, dosen: { select: { gelarDepan: true, gelarBelakang: true } } } },
      semester: { include: { tahunAkademik: true } },
      kelas: { select: { kelas: { select: { semester: { include: { tahunAkademik: true } } } } } },
      versi: { where: { status: "TERVERIFIKASI" }, orderBy: { nomor: "desc" }, take: 1 },
    },
    orderBy: [{ jenis: { urutan: "asc" } }, { judul: "asc" }, { id: "asc" }],
  });
  return daftar.map((d) => {
    const elemen = [...new Map([...d.jenis.elemen, ...d.elemen].map((e) => [e.elemenNomor, e.elemen])).values()].sort((a, b) => a.nomor - b.nomor);
    const milik = d.kriteria.map((k) => k.kriteriaNomor);
    return {
      id: d.id, judul: d.judul, jenis: d.jenis.nama, tautan: d.tautan, rahasia: d.akses === "RAHASIA", pemilik: namaLengkap(d.pemilik.name, d.pemilik.dosen),
      semester: [...new Set([d.semester, ...d.kelas.map((k) => k.kelas.semester)].flatMap((s) => (s ? [namaSemester(s)] : [])))].join(", "),
      elemen, kriteria: [...new Set([...milik, ...elemen.map((e) => e.kriteriaNomor)])], // yang pertama menjadi foldernya
      versi: d.versi[0]!,
    };
  });
}
type Berkas = Awaited<ReturnType<typeof bacaBerkas>>[number];

function hitungFile(isi: Berkas[]): JumlahFile {
  const ukuran = (b: Berkas[]) => b.reduce((n, x) => n + x.versi.ukuran, 0);
  const [rahasia, biasa] = [isi.filter((b) => b.rahasia), isi.filter((b) => !b.rahasia)];
  return { jumlah: biasa.length, ukuran: ukuran(biasa), rahasia: rahasia.length, ukuranRahasia: ukuran(rahasia) };
}

/** Hanya satu ZIP pada satu waktu, supaya disk dan jaringan server tetap longgar untuk pengguna lain. */
let sedangDibuat = false;

export async function isiEkspor(p: Pelaku, pilihan?: number): Promise<IsiEkspor> {
  const ts = pilihan ?? (await bacaPengaturan()).ts;
  const [tabel, berkas, kriteria, publikasiTanpaMedia] = await Promise.all([
    susunDkps(p, ts), bacaBerkas(p), db.kriteriaAkreditasi.findMany({ orderBy: { nomor: "asc" } }),
    db.dokumen.findMany({
      where: { AND: [dokumenTerlihat(p), { jenis: { publikasi: true }, mediaPublikasi: null, versi: { some: { status: "TERVERIFIKASI" } } }] },
      select: { id: true, judul: true }, orderBy: { judul: "asc" },
    }),
  ]);
  return {
    ts, tabel: tabel.map(({ lembar: _l, ...t }) => t), publikasiTanpaMedia,
    zip: { semua: hitungFile(berkas), kriteria: kriteria.map((k) => ({ ...k, ...hitungFile(berkas.filter((b) => b.kriteria.includes(k.nomor))) })), sedangDibuat },
  };
}

export async function eksporDkps(p: Pelaku, pilihan?: number) {
  const ts = pilihan ?? (await bacaPengaturan()).ts;
  const isi = await buatBukuExcel((await susunDkps(p, ts)).map((t) => t.lembar));
  const nama = `Rekap DKPS TS ${ts}-${ts + 1}`;
  await catatEkspor(p, "ekspor.dkps", nama);
  return { isi, nama: `${nama}.xlsx` };
}

/** Nama yang aman di Windows, macOS, dan Linux. */
const namaAman = (nama: string) => nama.normalize("NFC").replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 110).replace(/[. ]+$/, "") || "Dokumen";
/** Lama tanpa kemajuan sebelum download dianggap ditinggalkan. */
const BATAS_DIAM = 10 * 60_000;

export async function alirkanBukti(p: Pelaku, pilihan: z.output<typeof skemaEksporZip>, res: Response) {
  if (sedangDibuat) throw new GalatAplikasi(409, "SEDANG_DIBUAT", "ZIP lain masih di-download. Tunggu sampai selesai, lalu coba lagi.");
  sedangDibuat = true;
  let terbuka: ReadStream | undefined;
  try {
    const [semua, peta] = await Promise.all([bacaBerkas(p), petaBukti(p)]);
    const kriteria = peta.kriteria.filter((k) => !pilihan.kriteria || k.nomor === pilihan.kriteria);
    const berkas = semua.filter((b) => !pilihan.kriteria || b.kriteria.includes(pilihan.kriteria));
    if (!berkas.length) throw new GalatAplikasi(409, "BELUM_ADA_BUKTI", "Belum ada dokumen terverifikasi untuk di-download.");

    const zip = new ZipFile();
    const terpakai = new Set<string>();
    const baris: Sel[][] = [];
    const file: { nama: string; jalur: string; ukuran: number; waktu: Date }[] = [];
    let rahasia = 0;
    for (const b of berkas) {
      const k = peta.kriteria.find((x) => x.nomor === (pilihan.kriteria ?? b.kriteria[0]))!;
      const jalur = jalurTetap(b.versi.lokasi);
      let letak = "Tidak disertakan karena rahasia";
      if (!b.rahasia || pilihan.rahasia) {
        const ukuran = await stat(jalur).then((s) => s.size, () => null);
        letak = "File tidak ditemukan di server";
        if (ukuran !== null) {
          const badan = `${k.nomor} ${namaAman(k.nama)}/${namaAman(b.judul)}`;
          const nama = (n: number) => `${badan}${n > 1 ? ` (${n})` : ""}.${akhiranFile(b.versi.namaAsli)}`;
          let n = 1;
          while (terpakai.has(nama(n).toLowerCase())) n++;
          letak = nama(n);
          terpakai.add(letak.toLowerCase());
          file.push({ nama: letak, jalur, ukuran, waktu: b.versi.diperiksaPada ?? b.versi.createdAt });
          if (b.rahasia) rahasia++;
        }
      }
      baris.push([
        b.kriteria.join(", "), b.elemen.map((e) => `${e.nomor}. ${e.nama}`).join("\n"), b.judul, b.jenis, b.semester, b.pemilik, letak, linkDokumen(b.id), b.tautan,
      ]);
    }
    const daftar = await buatBukuExcel([
      {
        nama: "Daftar bukti", baris,
        kolom: [["Kriteria", 9], ["Elemen", 48], ["Judul", 48], ["Jenis", 26], ["Semester", 20], ["Pemilik", 32], ["Letak di ZIP", 52], ["Link portal", 48], ["Link lain", 40]],
      },
      {
        nama: "Status elemen", kolom: [["Kriteria", 9], ["No.", 6], ["Elemen", 56], ["Status", 16], ["Bukti terverifikasi", 12], ["Catatan", 56]],
        baris: kriteria.flatMap((k) => k.elemen.map((e) => [k.nomor, e.nomor, e.nama, LABEL_STATUS_ELEMEN[e.status], e.terverifikasi, e.catatan])),
      },
    ]);

    // Tanpa kompresi, jadi ukuran akhirnya diketahui di awal dan browser bisa menampilkan kemajuannya
    zip.addBuffer(daftar, "Daftar bukti.xlsx", { compress: false });
    for (const f of file)
      zip.addReadStreamLazy(f.nama, { compress: false, size: f.ukuran, mtime: f.waktu }, (siap) => {
        terbuka = createReadStream(f.jalur);
        siap(null, terbuka);
      });
    zip.on("error", (galat: Error) => (zip.outputStream as ReadStream).destroy(galat));
    const ukuran = await new Promise<number>((ok, gagal) => {
      zip.once("error", gagal);
      zip.end({ comment: "", forceZip64Format: false }, ok as () => void); // tipenya belum mencantumkan ukuran yang dikirim
    });

    await catatEkspor(p, "ekspor.bukti", `${pilihan.kriteria ? `kriteria ${pilihan.kriteria}` : "semua kriteria"}, ${file.length} file${rahasia ? `, termasuk ${rahasia} rahasia` : ""}`);
    res.attachment(`Bukti akreditasi${pilihan.kriteria ? ` kriteria ${pilihan.kriteria}` : ""} ${hariIni()}.zip`).type("application/zip");
    if (ukuran > 0) res.setHeader("Content-Length", ukuran);
    res.setTimeout(BATAS_DIAM, () => res.destroy());
    await pipeline(zip.outputStream, res);
  } catch (galat) {
    if (!res.headersSent && !res.destroyed) throw galat;
    // Header sudah terkirim: sambungannya diputus, sehingga browser tahu filenya tidak utuh
    if ((galat as NodeJS.ErrnoException).code !== "ERR_STREAM_PREMATURE_CLOSE") console.error("ZIP bukti gagal:", galat);
  } finally {
    terbuka?.destroy();
    res.socket?.setTimeout(0);
    sedangDibuat = false;
  }
}
