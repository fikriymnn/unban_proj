import { expect, type Page, test } from "@playwright/test";
import { foto, masuk, menu, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

const dialog = (page: Page) => page.getByRole("dialog");

test("pengunjung menjelajahi website tanpa ikut men-download editor", async ({ page }) => {
  const js: string[] = [];
  page.on("response", (r) => { if (r.url().endsWith(".js")) js.push(new URL(r.url()).pathname); });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Program Studi Pendidikan Kimia", level: 1 })).toBeVisible();
  for (const [label, judul] of [["Profil", "Visi keilmuan"], ["Dosen", "Dosen"], ["Kurikulum", "Kurikulum"], ["Dokumen", "Dokumen"], ["Kontak", "Kontak"]] as const) {
    await menu(page);
    await page.getByRole("banner").getByRole("link", { name: label, exact: true }).click();
    await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
    await tidakMeluber(page);
  }
  expect(js.filter((x) => /portal|editor/.test(x))).toEqual([]);
  await page.goto("/dokumen");
  const [unduhan] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "RPS Kimia Dasar I (A)" }).click()]);
  expect(unduhan.suggestedFilename()).toBe("RPS Kimia Dasar I (A).pdf");
  await page.goto("/cek");
  await expect(page.getByRole("heading", { name: "Cek keaslian surat" })).toBeVisible();
  for (const jalur of ["/profil/sejarah", "/dosen/nurul-aini", "/tidak-ada"]) {
    await page.goto(jalur);
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  }
});

test("halaman ditulis sebagai draf, lalu terbit dengan foto", async ({ page, browser }, info) => {
  // Tiap ukuran layar memakai halamannya sendiri
  const [alamat, judul] = info.project.name === "ponsel" ? ["sejarah", "Sejarah"] : ["akreditasi", "Akreditasi"];
  const isi = `Isi ${judul} <img src=x onerror=alert(1)>`;
  const tamu = await orangLain(browser);
  tamu.on("dialog", () => { throw new Error("Kode di dalam tulisan ikut berjalan"); });
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/website");
  await page.getByRole("link", { name: `Ubah halaman ${judul}` }).click();
  const editor = page.getByRole("textbox", { name: `Isi halaman ${judul}` });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(isi);
  await page.keyboard.press("Enter");

  // Pindah halaman sebelum menyimpan ditahan
  await page.getByRole("link", { name: "Website", exact: true }).last().click();
  await expect(dialog(page).getByText("Simpan dulu sebagai draf")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Lanjut menulis" }).click();

  await page.getByRole("button", { name: "Sisipkan foto" }).click();
  await page.getByLabel("File", { exact: true }).setInputFiles(foto);
  await dialog(page).getByRole("button", { name: "Sisipkan" }).click();
  await expect(dialog(page).getByText("Tulis apa yang terlihat di foto")).toBeVisible();
  await page.getByLabel("Apa yang terlihat di foto").fill("Kotak abu-abu");
  await dialog(page).getByRole("button", { name: "Sisipkan" }).click();
  await expect(editor.getByAltText("Kotak abu-abu")).toBeVisible();
  await tidakMeluber(page);

  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText("Draf tersimpan")).toBeVisible();
  await tamu.goto(`/profil/${alamat}`);
  await expect(tamu.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  const src = await editor.getByAltText("Kotak abu-abu").getAttribute("src");
  expect((await tamu.request.get(src!)).status()).toBe(401);
  expect((await tamu.request.get(src!.replace("/v1/", "/v1/publik/"))).status()).toBe(404);

  // Draf masih ada setelah dimuat ulang
  await page.reload();
  await expect(editor).toContainText(isi);
  await page.getByRole("button", { name: "Terbitkan" }).click();
  await expect(page.getByText("Halaman terbit di website")).toBeVisible();
  await tamu.reload();
  await expect(tamu.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
  await expect(tamu.getByText(isi)).toBeVisible();
  const gambar = tamu.getByAltText("Kotak abu-abu");
  await expect(gambar).toBeVisible();
  expect(await gambar.evaluate((el: HTMLImageElement) => el.complete ? el.naturalWidth : el.decode().then(() => el.naturalWidth))).toBe(40);
  await tidakMeluber(tamu);

  await page.getByRole("button", { name: "Tarik dari website" }).click();
  await dialog(page).getByRole("button", { name: "Tarik", exact: true }).click();
  await expect(page.getByText("Halaman ditarik dari website")).toBeVisible();
  await tamu.reload();
  await expect(tamu.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("editor membuat subjudul, daftar, dan link", async ({ page }, info) => {
  test.skip(info.project.name === "ponsel", "Memakai keyboard");
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/website/halaman/akreditasi");
  const editor = page.getByRole("textbox", { name: "Isi halaman Akreditasi" });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  const alat = page.getByRole("toolbar");
  await alat.getByRole("button", { name: "Subjudul", exact: true }).click();
  await page.keyboard.type("Status");
  await page.keyboard.press("Enter");
  await alat.getByRole("button", { name: "Daftar", exact: true }).click();
  await page.keyboard.type("lihat dosen");
  for (let i = 0; i < "lihat dosen".length; i++) await page.keyboard.press("Shift+ArrowLeft"); // Home berbeda di Mac dan Linux
  await alat.getByRole("button", { name: "Link" }).click();
  await page.getByLabel("Alamat").fill("javascript:alert(1)");
  await dialog(page).getByRole("button", { name: "Simpan link" }).click();
  await expect(dialog(page).getByText("Tulis alamat lengkap")).toBeVisible();
  await page.getByLabel("Alamat").fill("/dosen");
  await dialog(page).getByRole("button", { name: "Simpan link" }).click();
  await expect(editor.getByRole("heading", { name: "Status", level: 2 })).toBeVisible();
  await expect(editor.locator('li a[href="/dosen"]')).toHaveText("lihat dosen");
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText("Draf tersimpan")).toBeVisible();
});

test("dosen menyalakan profilnya sendiri", async ({ page, browser }, info) => {
  test.skip(info.project.name === "ponsel", "Data contohnya hanya untuk satu kali uji");
  const tamu = await orangLain(browser);
  await masuk(page, "nurul@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await page.goto("/portal/dosen/profil");
  await expect(page.getByLabel("Tampilkan profil saya di website prodi")).not.toBeChecked();
  await page.getByRole("button", { name: "Pilih foto" }).click();
  await page.getByLabel("File", { exact: true }).setInputFiles(foto);
  await dialog(page).getByRole("button", { name: "Pakai foto ini" }).click();
  await expect(page.getByAltText("Foto profil Anda")).toBeVisible();
  await page.getByLabel("Bidang keahlian").fill("Praktikum untuk sekolah");
  await page.getByLabel("Tampilkan profil saya di website prodi").check();
  await page.getByRole("button", { name: "Simpan profil website" }).click();
  await expect(page.getByText("Profil tersimpan dan tampil di website")).toBeVisible();
  await tamu.goto("/dosen");
  await tamu.getByRole("link", { name: "Nurul Aini, M.Pd." }).click();
  await expect(tamu.getByText("Praktikum untuk sekolah")).toBeVisible();
  await expect(tamu.getByAltText("Foto Nurul Aini, M.Pd.")).toBeVisible();
  await expect(tamu.getByText("nurul@contoh.test")).toHaveCount(0);

  const kaprodi = await orangLain(browser);
  await masuk(kaprodi, "kaprodi@contoh.test");
  await expect(kaprodi).toHaveURL("/portal/admin");
  await kaprodi.goto("/portal/admin/website/dosen");
  await kaprodi.getByRole("button", { name: "Sembunyikan Nurul Aini, M.Pd." }).click();
  await expect(kaprodi.getByText("Disembunyikan admin")).toBeVisible();
  await tamu.reload();
  await expect(tamu.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("dokumen baru bisa publik setelah kaprodi memastikan isinya", async ({ page }, info) => {
  test.skip(info.project.name === "ponsel", "Data contohnya hanya untuk satu kali uji");
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/arsip?q=Notulen");
  await page.getByRole("link", { name: "Notulen rapat awal semester" }).click();
  await page.getByRole("button", { name: "Ubah info" }).click();
  await dialog(page).getByRole("radio", { name: /^Publik/ }).check();
  await dialog(page).getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(dialog(page).getByText("Centang dulu pernyataan")).toBeVisible();
  await dialog(page).getByLabel("Dokumen ini boleh dibaca siapa saja").check();
  await dialog(page).getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Perubahan tersimpan")).toBeVisible();
  await page.goto("/dokumen");
  await expect(page.getByRole("link", { name: "Notulen rapat awal semester" })).toBeVisible();
});
