import { type DataAwal, teksTulisan } from "@pkim/shared";
import express, { type RequestHandler, Router } from "express";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { GalatAplikasi, tidakDitemukan } from "../galat.ts";
import { konfigurasi } from "../konfigurasi.ts";
import { NAMA_PRODI } from "../layanan/berita.ts";
import * as website from "../layanan/website-publik.ts";

/*
 * Mengirim index.html hasil build dengan judul, ringkasan, dan gambar pratinjau yang sesuai, karena
 * WhatsApp dan sejenisnya tidak menjalankan JavaScript. Tampilannya tetap disusun React di browser.
 */

interface Kepala { judul?: string; ringkasan?: string; gambar?: string; jenis?: "article"; terbit?: string; data?: DataAwal; /** Tidak untuk mesin pencari. */ tertutup?: boolean }

const SITUS = "Pendidikan Kimia, Universitas Bandung";
const RINGKASAN = `${NAMA_PRODI}, Universitas Bandung.`;
const pendek = (s: string, maks = 200) => (s.length <= maks ? s : `${s.slice(0, maks).replace(/\s+\S*$/, "")}…`);
const pratinjau = (g?: { id: string } | null) => (g ? `/api/v1/publik/gambar/${g.id}?ukuran=pratinjau` : undefined);

const TETAP: Record<string, () => Promise<Kepala>> = {
  "/": async () => {
    const [w, berita] = await Promise.all([website.kerangkaWebsite(), website.daftarBeritaPublik()]);
    return { ringkasan: w.pengantar ?? undefined, data: [{ kunci: ["berita", "1"], isi: berita }] };
  },
  "/berita": async () => ({ judul: "Berita", ringkasan: "Kabar terbaru dari prodi.", data: [{ kunci: ["berita", "1"], isi: await website.daftarBeritaPublik() }] }),
  "/agenda": async () => ({ judul: "Agenda", ringkasan: "Kegiatan prodi yang akan datang.", data: [{ kunci: ["agenda"], isi: await website.agendaPublik() }] }),
  "/dosen": async () => ({ judul: "Dosen", data: [{ kunci: ["dosen"], isi: await website.daftarDosenPublik() }] }),
  "/kurikulum": async () => {
    const isi = await website.kurikulumPublik();
    return { judul: "Kurikulum", ringkasan: isi.pengantar ?? `${isi.mataKuliah.length} mata kuliah, ${isi.mataKuliah.reduce((n, m) => n + m.sks, 0)} SKS.`, data: [{ kunci: ["kurikulum"], isi }] };
  },
  "/dokumen": async () => ({ judul: "Dokumen", ringkasan: "Dokumen prodi yang terbuka untuk umum.", data: [{ kunci: ["dokumen"], isi: await website.dokumenWebsite() }] }),
  "/kepuasan-mahasiswa": async () => ({
    judul: "Kepuasan mahasiswa", ringkasan: "Hasil kuesioner akhir semester dan rencana tindak lanjutnya.", data: [{ kunci: ["kepuasan"], isi: await website.kepuasanPublik() }],
  }),
  "/kontak": async () => ({ judul: "Kontak" }),
  "/profil": async () => ({ judul: "Profil" }),
  "/cek": async () => ({ judul: "Cek keaslian surat", ringkasan: "Cara memastikan surat dari prodi ini asli." }),
};

async function kepalaUntuk(jalur: string): Promise<Kepala> {
  // Isinya hanya untuk yang login, atau untuk satu orang yang memegang linknya
  if (/^\/(portal(\/.*)?|login|atur-password|cek\/[^/]+)$/.test(jalur)) return { judul: jalur.startsWith("/cek") ? "Cek keaslian surat" : "Portal", tertutup: true };
  if (Object.hasOwn(TETAP, jalur)) return TETAP[jalur]!();
  const [, bagian, alamat] = /^\/(berita|profil|dosen)\/([^/]+)$/.exec(jalur) ?? [];
  if (bagian === "berita") {
    const b = await website.beritaPublik(alamat!);
    return { judul: b.judul, ringkasan: b.ringkasan, gambar: pratinjau(b.sampul), jenis: "article", terbit: b.terbitPada, data: [{ kunci: ["berita", "rinci", alamat!], isi: b }] };
  }
  if (bagian === "profil") {
    const h = await website.halamanPublik(alamat!);
    return { judul: h.judul, ringkasan: pendek(teksTulisan(h.isi)), data: [{ kunci: ["halaman", alamat!], isi: h }] };
  }
  if (bagian === "dosen") {
    const d = await website.dosenPublik(alamat!);
    return { judul: d.nama, ringkasan: d.bidang ?? undefined, gambar: pratinjau(d.foto), data: [{ kunci: ["dosen", alamat!], isi: d }] };
  }
  throw tidakDitemukan("Halaman");
}

const aman = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lengkap = (jalur: string) => konfigurasi.APP_URL + jalur;

export function susunHtml(kerangka: string, jalur: string, k: Kepala) {
  const judul = k.judul ? `${k.judul} | ${SITUS}` : SITUS;
  const meta = (nama: string, isi?: string) => (isi ? `<meta ${nama.startsWith("og:") || nama.startsWith("article:") ? "property" : "name"}="${nama}" content="${aman(isi)}" />` : "");
  const ringkasan = k.ringkasan || RINGKASAN;
  const kepala = [
    `<title>${aman(judul)}</title>`,
    meta("description", ringkasan),
    ...(k.tertutup ? [meta("robots", "noindex")] : [
      `<link rel="canonical" href="${aman(lengkap(jalur))}" />`,
      meta("og:site_name", SITUS), meta("og:locale", "id_ID"), meta("og:type", k.jenis ?? "website"), meta("og:title", k.judul ?? SITUS), meta("og:description", ringkasan),
      meta("og:url", lengkap(jalur)), meta("og:image", lengkap(k.gambar ?? "/pratinjau.jpg")), meta("og:image:width", "1200"), meta("og:image:height", "630"),
      meta("article:published_time", k.terbit), meta("twitter:card", "summary_large_image"),
    ]),
    // Tanda "<" disandikan supaya isi tulisan tidak bisa menutup elemen ini lebih awal
    k.data ? `<script type="application/json" id="data-awal">${JSON.stringify(k.data).replace(/</g, "\\u003c")}</script>` : "",
  ].filter(Boolean).join("\n    ");
  // Penggantinya fungsi, karena "$&" di dalam teks punya arti khusus untuk replace
  return kerangka.replace(/\s*<meta name="description"[^>]*>/, "").replace(/<title>[^<]*<\/title>/, () => kepala);
}

export function buatRuteHalaman(folder: string) {
  const rute = Router();
  rute.get("/robots.txt", (_req, res) => {
    // Yang tidak boleh masuk Google ditandai noindex. Kalau dilarang di sini, tandanya justru tidak terbaca
    res.type("text/plain").send(["User-agent: *", "Allow: /api/v1/publik/", "Disallow: /api/", ...(konfigurasi.TAMPIL_DI_GOOGLE === "ya" ? ["", `Sitemap: ${lengkap("/sitemap.xml")}`] : [])].join("\n") + "\n");
  });
  rute.get("/sitemap.xml", async (_req, res) => {
    if (konfigurasi.TAMPIL_DI_GOOGLE !== "ya") throw tidakDitemukan("Peta situs");
    const isi = (await website.petaSitus()).map(({ jalur, diubah }) => `<url><loc>${aman(lengkap(jalur))}</loc>${diubah ? `<lastmod>${diubah.toISOString()}</lastmod>` : ""}</url>`);
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${isi.join("")}</urlset>\n`);
  });
  // Di VPS bagian ini dikerjakan Nginx, permintaannya tidak sampai ke sini
  rute.use(express.static(folder, {
    index: false,
    redirect: false,
    setHeaders: (res, file) => res.setHeader("Cache-Control", file.startsWith(join(folder, "assets")) ? "public, max-age=31536000, immutable" : "public, max-age=3600"),
  }));

  const kirim: RequestHandler = async (req, res) => {
    const jalur = req.path.replace(/(.)\/+$/, "$1");
    if (/\.[a-z0-9]{2,5}$/i.test(jalur)) throw tidakDitemukan("File"); // file lama setelah pembaruan, bukan halaman
    // Dibaca setiap kali, supaya build web yang baru langsung dipakai tanpa menyalakan ulang API
    const kerangka = await readFile(join(folder, "index.html"), "utf8");
    let status = 200;
    let kepala: Kepala;
    try {
      kepala = await kepalaUntuk(jalur);
    } catch (e) {
      status = e instanceof GalatAplikasi ? e.status : 503;
      if (status === 503) console.error(`GET ${jalur}`, e);
      kepala = { judul: status === 404 ? "Halaman tidak ditemukan" : undefined, tertutup: true };
    }
    if (status !== 503 && (!kepala.tertutup || status === 404))
      kepala.data = [{ kunci: ["kerangka"], isi: await website.kerangkaWebsite() }, ...(kepala.data ?? [])];
    res.status(status).setHeader("Cache-Control", "no-cache");
    res.type("html").send(susunHtml(kerangka, jalur, kepala));
  };
  rute.get("/{*jalur}", kirim);
  return rute;
}
