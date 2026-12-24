import { crc32, deflateSync } from "node:zlib";
import { type Browser, expect, type Page, test } from "@playwright/test";

// Tiap uji memakai alamat sendiri, supaya tidak terkena pembatas percobaan masuk
let ip = 0;
const alamatBaru = () => {
  const { project, workerIndex } = test.info();
  return { "X-Forwarded-For": `10.${project.name === "ponsel" ? 2 : 1}.${workerIndex}.${++ip}` };
};
export const pasangAlamat = () => test.beforeEach(({ context }) => context.setExtraHTTPHeaders(alamatBaru()));
/** Jendela terpisah untuk orang lain dalam uji yang sama. */
export const orangLain = async (browser: Browser) => (await browser.newContext({ extraHTTPHeaders: alamatBaru() })).newPage();

export const SANDI = process.env.CONTOH_SANDI!;
export async function masuk(page: Page, email: string, sandi = SANDI) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(sandi);
  await page.getByRole("button", { name: "Login" }).click();
}
export const menu = async (page: Page) => {
  const tombol = page.getByRole("button", { name: "Menu" });
  if (await tombol.isVisible()) await tombol.click();
};
export const tidakMeluber = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

/** PNG polos yang sah, dibuat langsung supaya tidak perlu menyimpan file gambar di repo. */
function png(sisi = 40) {
  const potong = (tipe: string, isi: Buffer) => {
    const badan = Buffer.concat([Buffer.from(tipe), isi]);
    const p = Buffer.alloc(4), c = Buffer.alloc(4);
    p.writeUInt32BE(isi.length);
    c.writeUInt32BE(crc32(badan));
    return Buffer.concat([p, badan, c]);
  };
  const kepala = Buffer.alloc(13);
  kepala.writeUInt32BE(sisi, 0);
  kepala.writeUInt32BE(sisi, 4);
  kepala.set([8, 2], 8);
  const baris = Buffer.concat([Buffer.from([0]), Buffer.alloc(sisi * 3, 0x90)]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), potong("IHDR", kepala),
    potong("IDAT", deflateSync(Buffer.concat(Array.from({ length: sisi }, () => baris)))), potong("IEND", Buffer.alloc(0)),
  ]);
}
export const foto = { name: "foto.png", mimeType: "image/png", buffer: png() };
