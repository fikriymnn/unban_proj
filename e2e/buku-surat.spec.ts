import { type Browser, expect, type Page, test } from "@playwright/test";
import { contohPdf } from "../apps/api/prisma/contoh-pdf.ts";
import { masuk, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

const dialog = (page: Page) => page.getByRole("dialog");
const pilihFile = (page: Page, isi: string) =>
  page.getByLabel("File", { exact: true }).setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: contohPdf(isi) });
const sebagai = async (browser: Browser, email: string) => {
  const page = await orangLain(browser);
  await masuk(page, `${email}@contoh.test`);
  await expect(page).toHaveURL(/\/portal\/(admin|dosen|mahasiswa)$/);
  return page;
};

test("nomor untuk surat di luar portal: diambil, dicari, diekspor, lalu dibatalkan", async ({ page }, info) => {
  const perihal = `Undangan uji ${info.project.name}`;
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/surat");
  await page.getByRole("link", { name: "Buku nomor" }).click();
  await page.getByRole("button", { name: "Catat surat" }).click();
  await page.getByLabel("Jenis surat").selectOption({ label: "Jenis lain" });
  await page.getByLabel("Kode surat").fill("UJI");
  await dialog(page).getByRole("button", { name: "Ambil nomor" }).click();
  await expect(dialog(page).getByText("Tulis perihal surat")).toBeVisible();
  await page.getByLabel("Perihal", { exact: true }).fill(perihal);
  await dialog(page).getByRole("button", { name: "Ambil nomor" }).click();
  await expect(dialog(page).getByText(/^\d{3}\/UJI\/PKIM\//)).toBeVisible();
  await dialog(page).getByRole("button", { name: "Selesai" }).click();

  // Nomor urut terisi sendiri dari nomor lengkapnya
  await page.getByRole("button", { name: "Catat surat" }).click();
  await page.getByRole("radio", { name: /Sudah punya nomor/ }).check();
  await page.getByLabel("Nomor lengkap").fill("007/LAMA/2024");
  await expect(page.getByLabel("Nomor urut")).toHaveValue("7");
  await dialog(page).getByRole("button", { name: "Batal" }).click();

  await page.getByLabel("Cari nomor, perihal, atau tujuan").fill(perihal);
  await expect(page.getByText("1 nomor", { exact: true })).toBeVisible();
  await tidakMeluber(page);
  const [excel] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download Excel" }).click()]);
  expect(excel.suggestedFilename()).toBe("Buku nomor surat.xlsx");
  await page.getByRole("button", { name: /^Batalkan / }).click();
  await page.getByLabel("Alasan pembatalan").fill("Rapat ditunda");
  await dialog(page).getByRole("button", { name: "Batalkan nomor" }).click();
  await expect(page.getByText("Batal: Rapat ditunda")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Batalkan / })).toHaveCount(0);
});

test("surat masuk: dicatat, ditindaklanjuti, dibuang, lalu dipulihkan", async ({ page }, info) => {
  const perihal = `Permohonan uji ${info.project.name}`;
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await expect(page.getByText(/surat masuk belum ditindaklanjuti/)).toBeVisible();
  await page.goto("/portal/admin/surat/masuk");
  await page.getByRole("button", { name: "Catat surat masuk" }).click();
  await page.getByLabel("Asal surat").fill("Lembaga Uji");
  await page.getByLabel("Perihal", { exact: true }).fill(perihal);
  await pilihFile(page, perihal);
  await tidakMeluber(page);
  await dialog(page).getByRole("button", { name: "Catat surat" }).click();
  await expect(page.getByRole("heading", { name: perihal, level: 1 })).toBeVisible();
  await expect(page.getByText("Perlu ditindaklanjuti")).toBeVisible();
  await tidakMeluber(page);
  await page.getByLabel("Catatan").fill("Dibalas lewat email");
  await page.getByRole("button", { name: "Simpan catatan saja" }).click();
  await expect(page.getByText("Catatan tersimpan")).toBeVisible();
  await page.getByRole("button", { name: "Tandai selesai" }).click();
  await expect(page.getByRole("button", { name: "Buka lagi" })).toBeVisible();
  await expect(page.getByLabel("Catatan")).toHaveValue("Dibalas lewat email");

  await page.getByRole("button", { name: "Hapus surat" }).click();
  await dialog(page).getByRole("button", { name: "Hapus surat" }).click();
  await expect(page).toHaveURL(/\/surat\/masuk$/);
  await expect(page.getByRole("link", { name: perihal })).toHaveCount(0);
  await page.getByLabel("Semua surat masuk").selectOption({ label: "Tempat sampah" });
  await page.getByRole("link", { name: perihal }).click();
  await page.getByRole("button", { name: "Pulihkan surat" }).click();
  await expect(page.getByRole("button", { name: "Buka lagi" })).toBeVisible();
});

test("surat tugas yang terbit masuk ke dokumen dosen yang tercantum", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await masuk(page, "hendra@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await page.goto("/portal/dosen/surat/baru");
  await page.getByRole("link", { name: "Surat tugas dosen" }).click();
  await page.getByLabel("Pilih dosen").selectOption({ label: "Laila Kusuma, M.Pd." });
  await page.getByRole("button", { name: "Tambahkan" }).click();
  await page.getByLabel("Tugasnya").fill("menjadi juri lomba karya ilmiah");
  await page.getByLabel("Tempat").fill("Bandung");
  await page.getByLabel("Tanggal kegiatan").fill("2027-02-20");
  await page.getByRole("button", { name: "Ajukan surat" }).click();
  await expect(page.getByText("Diperiksa kaprodi")).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").at(-1)!;

  const kaprodi = await sebagai(browser, "kaprodi");
  await kaprodi.goto(`/portal/admin/surat/${id}`);
  await expect(kaprodi.getByText("Setelah terbit, masuk ke Dokumen dosen, bagian Surat tugas.")).toBeVisible();
  await kaprodi.getByRole("button", { name: "Setujui" }).click();
  await expect(kaprodi.getByText(/^Nomor \d{3}\/ST\/PKIM\//)).toBeVisible({ timeout: 30_000 });
  await kaprodi.getByRole("button", { name: "Upload yang bertanda tangan" }).click();
  await pilihFile(kaprodi, `Scan ${id}`);
  await dialog(kaprodi).getByRole("button", { name: "Terbitkan surat" }).click();
  await kaprodi.getByRole("link", { name: "Dokumen dosen, bagian Surat tugas" }).click();
  await expect(kaprodi.getByText("Bila file suratnya diganti, salinan ini ikut diperbarui.")).toBeVisible();
  await expect(kaprodi.getByRole("button", { name: "Upload versi baru" })).toHaveCount(0);
  await tidakMeluber(kaprodi);
  const judul = (await kaprodi.getByRole("heading", { level: 1 }).textContent())!;

  const laila = await sebagai(browser, "laila");
  await laila.goto("/portal/dosen/dokumen");
  await laila.getByRole("link", { name: judul }).click();
  await expect(laila.getByText("Hendra Saputra, M.Sc.").first()).toBeVisible();
  const file = await laila.getByRole("link", { name: "Buka file versi 1" }).getAttribute("href");
  expect((await laila.request.get(file!)).status()).toBe(200);
  await tidakMeluber(laila);
  const nurul = await sebagai(browser, "nurul"); // tidak tercantum
  expect((await nurul.request.get(file!)).status()).toBe(404);

  await kaprodi.goto(`/portal/admin/surat/${id}`);
  await kaprodi.getByRole("button", { name: "Batalkan surat" }).click();
  await kaprodi.getByLabel("Alasan pembatalan").fill("Lomba dibatalkan panitia");
  await dialog(kaprodi).getByRole("button", { name: "Batalkan surat" }).click();
  await expect(kaprodi.getByText("Salinannya di arsip ada di tempat sampah.")).toBeVisible();
  await laila.reload();
  await expect(laila.getByRole("heading", { name: "Dokumen tidak bisa dibuka" })).toBeVisible();
});
