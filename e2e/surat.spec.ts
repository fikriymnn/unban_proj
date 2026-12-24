import { type Browser, expect, type Page, test } from "@playwright/test";
import { contohDocx, p } from "../apps/api/prisma/contoh-docx.ts";
import { contohPdf } from "../apps/api/prisma/contoh-pdf.ts";
import { masuk, menu, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

const dialog = (page: Page) => page.getByRole("dialog");
const sebagai = async (browser: Browser, email: string) => {
  const page = await orangLain(browser);
  await masuk(page, `${email}@contoh.test`);
  await expect(page).toHaveURL(/\/portal\/(admin|dosen|mahasiswa)$/);
  return page;
};

test("surat keterangan: diajukan mahasiswa, dikembalikan, disetujui, terbit, lalu dibatalkan", async ({ page, browser }, info) => {
  test.setTimeout(90_000);
  const n = info.project.name;
  await masuk(page, "yoga@contoh.test");
  await expect(page).toHaveURL("/portal/mahasiswa");
  await page.getByRole("link", { name: "Ajukan surat" }).click();
  await tidakMeluber(page);
  await expect(page.getByRole("link", { name: "Surat tugas dosen" })).toHaveCount(0);
  await page.getByRole("link", { name: "Surat keterangan aktif kuliah" }).click();
  await page.getByRole("button", { name: "Ajukan surat" }).click();
  await expect(page.getByText("Wajib diisi")).toBeVisible();
  await page.getByLabel("Untuk keperluan").fill(`Beasiswa ${n}`);
  await tidakMeluber(page);
  await page.getByRole("button", { name: "Ajukan surat" }).click();
  await expect(page.getByText("Diperiksa kaprodi")).toBeVisible();
  await tidakMeluber(page);
  const alamat = new URL(page.url()).pathname;
  const id = alamat.split("/").at(-1)!;

  const kaprodi = await sebagai(browser, "kaprodi");
  await menu(kaprodi);
  await kaprodi.getByRole("link", { name: /Perlu diperiksa \(\d+\)/ }).first().click();
  await kaprodi.getByRole("main").locator(`a[href$="${id}"]`).click();
  await expect(kaprodi.getByText(`Beasiswa ${n}`)).toBeVisible();
  await kaprodi.getByRole("button", { name: "Kembalikan" }).click();
  await kaprodi.getByLabel("Apa yang perlu diperbaiki?").fill("Tulis nama beasiswanya dengan lengkap");
  await dialog(kaprodi).getByRole("button", { name: "Kembalikan ke pemohon" }).click();
  await expect(kaprodi.getByText("Menunggu diperbaiki pemohon")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Tulis nama beasiswanya dengan lengkap")).toBeVisible();
  await page.getByRole("link", { name: "Perbaiki surat" }).click();
  await expect(page.getByLabel("Untuk keperluan")).toHaveValue(`Beasiswa ${n}`);
  await page.getByLabel("Untuk keperluan").fill(`Beasiswa Unggulan ${n}`);
  await page.getByRole("button", { name: "Ajukan lagi" }).click();
  await expect(page.getByText("Diperiksa kaprodi")).toBeVisible();

  await kaprodi.reload();
  await tidakMeluber(kaprodi);
  await kaprodi.getByRole("button", { name: "Setujui" }).click();
  await expect(kaprodi.getByText(/^Nomor \d{3}\/SKA\/PKIM\//)).toBeVisible({ timeout: 30_000 });
  const [surat] = await Promise.all([kaprodi.waitForEvent("download"), kaprodi.getByRole("link", { name: "Download untuk di-print" }).click()]);
  expect(surat.suggestedFilename()).toMatch(/^Surat keterangan aktif kuliah \d{3}-SKA-PKIM-/);
  await page.reload();
  await expect(page.getByText("sedang ditandatangani")).toBeVisible();

  await kaprodi.getByRole("button", { name: "Upload yang bertanda tangan" }).click();
  await kaprodi.getByLabel("File", { exact: true }).setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: contohPdf(`Scan ${n}`) });
  await dialog(kaprodi).getByRole("button", { name: "Terbitkan surat" }).click();
  await expect(kaprodi.getByText("sudah bisa membuka surat ini")).toBeVisible();
  await tidakMeluber(kaprodi);
  await page.reload();
  const file = await page.getByRole("link", { name: "Buka surat" }).getAttribute("href");
  expect((await page.request.get(file!)).status()).toBe(200);

  // Orang lain, dengan alamat yang sama persis
  const lain = await sebagai(browser, "salsa");
  await lain.goto(alamat);
  await expect(lain.getByRole("heading", { name: "Surat tidak bisa dibuka" })).toBeVisible();
  expect((await lain.request.get(file!)).status()).toBe(404);

  // Penerima surat memindai QR tanpa login
  const cek = new URL((await kaprodi.getByRole("link", { name: "Halaman cek keaslian" }).getAttribute("href"))!).pathname;
  const penerima = await orangLain(browser);
  await penerima.goto(cek);
  await expect(penerima.getByRole("heading", { name: "Surat ini asli dan berlaku" })).toBeVisible();
  await expect(penerima.getByText("Y. P.")).toBeVisible();
  await expect(penerima.getByText(/Yoga|CONTOH-003|Beasiswa/)).toHaveCount(0);
  await tidakMeluber(penerima);

  await kaprodi.getByRole("button", { name: "Batalkan surat" }).click();
  await kaprodi.getByLabel("Alasan pembatalan").fill("Diganti surat baru");
  await dialog(kaprodi).getByRole("button", { name: "Batalkan surat" }).click();
  await expect(kaprodi.getByText("tidak dipakai lagi")).toBeVisible();
  await penerima.reload();
  await expect(penerima.getByRole("heading", { name: "Surat ini sudah dibatalkan" })).toBeVisible();
  await penerima.goto("/cek/tidakada");
  await expect(penerima.getByRole("heading", { name: "Surat tidak ditemukan" })).toBeVisible();
});

test("kaprodi menyiapkan jenis surat baru, lalu dosen mengajukannya", async ({ page, browser }, info) => {
  const n = info.project.name;
  const nama = `Surat rekomendasi ${n}`;
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/pengaturan/jenis-surat");
  await page.getByRole("button", { name: "Tambah jenis" }).click();
  await page.getByLabel("Nama surat").fill(nama);
  await page.getByLabel("Kode", { exact: true }).fill(n === "ponsel" ? "SRP" : "SRD");
  await page.getByRole("checkbox", { name: "Dosen" }).check();
  await dialog(page).getByRole("button", { name: "Tambah jenis" }).click();
  await expect(page.getByRole("heading", { name: nama, level: 1 })).toBeVisible();

  const unggah = async (isi: string) => {
    await page.getByRole("button", { name: /^(Upload|Ganti) template$/ }).first().click();
    await page.getByLabel("File", { exact: true }).setInputFiles({
      name: "rekomendasi.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: await contohDocx(p(isi)),
    });
    await dialog(page).getByRole("button", { name: "Upload template" }).click();
  };
  await unggah("Nomor {nomor} untuk {nama");
  await expect(dialog(page).getByText(/kurung kurawal yang tidak berpasangan/).first()).toBeVisible();
  await dialog(page).getByRole("button", { name: "Batal" }).click();
  await unggah("Nomor {nomor} untuk {nama}, tingkat {tingkat}, {alasan}");
  await expect(page.getByText("belum memuat {tanggal}, {qr}")).toBeVisible();
  await tidakMeluber(page);
  await page.getByLabel("Bentuk isian").first().selectOption({ label: "Pilihan" });
  await page.getByRole("button", { name: "Simpan isian" }).click();
  await expect(page.getByText("Tulis minimal dua pilihan yang berbeda, satu per baris")).toBeVisible();
  await page.getByLabel("Pilihannya, satu per baris").fill("Nasional\nInternasional");
  await page.getByRole("button", { name: "Simpan isian" }).click();
  await expect(page.getByText("Isian tersimpan")).toBeVisible();

  const dosen = await sebagai(browser, "hendra");
  await dosen.goto("/portal/dosen/surat/baru");
  await dosen.getByRole("link", { name: nama }).click();
  await dosen.getByLabel("Tingkat").selectOption("Internasional");
  await dosen.getByLabel("Alasan").fill("Mengikuti program pertukaran");
  await dosen.getByRole("button", { name: "Ajukan surat" }).click();
  await expect(dosen.getByText("Internasional")).toBeVisible();
  await dosen.getByRole("button", { name: "Tarik pengajuan" }).click();
  await dialog(dosen).getByRole("button", { name: "Tarik pengajuan" }).click();
  await expect(dosen.getByText("sudah ditarik dan tidak diproses")).toBeVisible();
});

test("format nomor bisa dilihat hasilnya sebelum disimpan", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/pengaturan/nomor-surat");
  await expect(page.getByText(/^007\/ST\/PKIM\//)).toBeVisible();
  await page.getByLabel("Format").fill("{urut}/{jenis}");
  await expect(page.getByText("007/ST", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Simpan format" }).click();
  await expect(page.getByText("Tambahkan {tahun}, karena nomor urutnya kembali ke 1")).toBeVisible();
  await tidakMeluber(page);
});
