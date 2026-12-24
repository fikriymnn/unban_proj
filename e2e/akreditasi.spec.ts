import { expect, type Page, test } from "@playwright/test";
import { contohPdf } from "../apps/api/prisma/contoh-pdf.ts";
import { masuk, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();
const dialog = (page: Page) => page.getByRole("dialog");
const BUKTI = "/portal/admin/akreditasi/bukti";
/** Tiap ukuran layar memakai elemennya sendiri, karena databasenya dipakai bersama. */
const pilih = <T>(proyek: string, desktop: T, ponsel: T) => (proyek === "ponsel" ? ponsel : desktop);
const pdf = (teks: string) => ({ name: "bukti.pdf", mimeType: "application/pdf", buffer: contohPdf(teks) });

test("elemen kosong di dashboard berkurang setelah buktinya diverifikasi", async ({ page }, info) => {
  const e = pilih(info.project.name, { nomor: 52, nama: "Peta jalan penelitian", kriteria: "7. Penelitian" }, { nomor: 63, nama: "Perangkat penjaminan mutu", kriteria: "9. Penjaminan mutu" });
  await masuk(page, "kaprodi@contoh.test");
  const baris = page.getByRole("link", { name: new RegExp(`^${e.kriteria}`) });
  const kosong = async () => Number(/(\d+) dari \d+ kosong/.exec(await baris.innerText())![1]);
  await expect(baris).toBeVisible();
  const awal = await kosong();
  await baris.click();

  await page.getByRole("link", { name: `${e.nomor} ${e.nama} Kosong` }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${e.nomor}. ${e.nama}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tandai cukup" })).toBeHidden();
  await page.getByRole("button", { name: "Upload dokumen" }).click();
  await dialog(page).locator('input[type="file"]').setInputFiles(pdf(`Bukti ${info.project.name}`));
  const judul = `Bukti uji ${info.project.name}`;
  await dialog(page).getByLabel("Judul").fill(judul);
  await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  await expect(page.getByRole("link", { name: judul })).toBeVisible();
  // Belum terverifikasi, jadi belum dihitung
  await expect(page.getByText("Ada 1 dokumen, tetapi belum ada yang terverifikasi.")).toBeVisible();
  await page.getByRole("link", { name: judul }).click();
  await page.getByRole("button", { name: "Verifikasi", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Terverifikasi" })).toBeVisible();
  await tidakMeluber(page);
  await page.getByRole("link", { name: `${e.nomor}. ${e.nama}` }).click();
  await expect(page.getByRole("heading", { name: "Ada bukti" })).toBeVisible();
  await page.goto("/portal/admin");
  await expect(baris).toBeVisible();
  await expect.poll(kosong).toBe(awal - 1);

  await page.goto(`${BUKTI}/${e.nomor}`);
  await page.getByRole("button", { name: "Tandai cukup" }).click();
  await dialog(page).getByLabel("Catatan (opsional)").fill("Sudah lengkap");
  await dialog(page).getByRole("button", { name: "Tandai cukup" }).click();
  await expect(page.getByText("Catatan: Sudah lengkap")).toBeVisible();
  await page.goto(`${BUKTI}?status=CUKUP`);
  await expect(page.getByRole("link", { name: `${e.nomor} ${e.nama} Cukup` })).toBeVisible();
  await tidakMeluber(page);
});

test("elemen lulusan bisa ditandai belum berlaku, dengan alasan", async ({ page }, info) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto(`${BUKTI}/${pilih(info.project.name, 42, 43)}`);
  await page.getByRole("button", { name: "Belum berlaku" }).click();
  await dialog(page).getByRole("button", { name: "Tandai belum berlaku" }).click();
  await expect(dialog(page).getByText("Tulis alasannya, misalnya belum ada lulusan")).toBeVisible();
  await dialog(page).getByLabel("Alasan").fill("Belum ada lulusan");
  await dialog(page).getByRole("button", { name: "Tandai belum berlaku" }).click();
  await expect(page.getByText("Alasan: Belum ada lulusan")).toBeVisible();
  await page.getByRole("button", { name: "Berlakukan lagi" }).click();
  await expect(page.getByRole("heading", { name: "Kosong" })).toBeVisible();
});

test("dokumen dari arsip dipakai untuk elemen lain, lalu dilepas", async ({ page }, info) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto(`${BUKTI}/${pilih(info.project.name, 4, 8)}`);
  await page.getByRole("button", { name: "Ambil dari arsip" }).click();
  await dialog(page).getByRole("button", { name: "Jadikan bukti" }).click();
  await expect(dialog(page).getByText("Pilih dulu dokumennya.")).toBeVisible();
  await dialog(page).getByRole("searchbox").fill("rumusan visi");
  await dialog(page).getByRole("radio", { name: /Rumusan visi keilmuan prodi/ }).check();
  await tidakMeluber(page);
  await dialog(page).getByRole("button", { name: "Jadikan bukti" }).click();
  await expect(page.getByRole("heading", { name: "Ada bukti" })).toBeVisible();
  await page.getByRole("button", { name: "Lepas Rumusan visi keilmuan prodi dari elemen ini" }).click();
  await expect(page.getByRole("heading", { name: "Kosong" })).toBeVisible();
});

test("ZIP dan Excel bisa di-download, dan dokumen rahasia perlu dikonfirmasi", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/akreditasi/ekspor");
  const tunggu = async (klik: () => Promise<void>) => {
    const [d] = await Promise.all([page.waitForEvent("download"), klik()]);
    expect(await d.failure()).toBeNull();
    return d.suggestedFilename();
  };
  expect(await tunggu(() => page.getByRole("button", { name: "Download semua" }).click())).toMatch(/^Bukti akreditasi \d{4}-\d\d-\d\d\.zip$/);
  expect(await tunggu(() => page.getByRole("button", { name: "Download kriteria 6" }).click())).toContain("kriteria 6");
  expect(await tunggu(() => page.getByRole("link", { name: "Download Excel" }).click())).toBe("Rekap DKPS TS 2026-2027.xlsx");

  await page.getByRole("checkbox", { name: /Sertakan \d+ dokumen rahasia/ }).click();
  await dialog(page).getByRole("button", { name: "Sertakan" }).click();
  await expect(dialog(page).getByText("Centang dulu pernyataannya.")).toBeVisible();
  await dialog(page).getByRole("checkbox").check();
  await dialog(page).getByRole("button", { name: "Sertakan" }).click();
  await expect(page.getByRole("checkbox", { name: /Sertakan \d+ dokumen rahasia/ })).toBeChecked();
  await tunggu(() => page.getByRole("button", { name: "Download semua" }).click());
  await page.goto("/portal/admin/pengaturan/riwayat");
  await expect(page.getByText(/men-download ZIP bukti akreditasi \(semua kriteria, \d+ file, termasuk \d+ rahasia\)/).first()).toBeVisible();
});

test("jenis media publikasi diisi saat upload dan bisa diubah", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/arsip?cari=pewarna");
  await page.getByRole("link", { name: /Artikel: pewarna alam/ }).click();
  await page.getByRole("button", { name: "Ubah info" }).click();
  await dialog(page).getByLabel("Jenis media (opsional)").selectOption({ label: "Seminar nasional" });
  await dialog(page).getByLabel("Terbit di tahun akademik").selectOption("2026");
  await dialog(page).getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Seminar nasional, 2026/2027")).toBeVisible();
});

test("dosen tidak bisa membuka halaman akreditasi maupun ekspornya", async ({ page }) => {
  await masuk(page, "laila@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  for (const jalur of ["bukti", "bukti/32", "ekspor", "ekspor/bukti", "ekspor/dkps"]) expect((await page.request.get(`/api/v1/admin/${jalur}`)).status(), jalur).toBe(403);
});
