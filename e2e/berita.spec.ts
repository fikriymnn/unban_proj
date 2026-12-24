import { expect, type Page, test } from "@playwright/test";
import { foto, masuk, menu, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();
const dialog = (page: Page) => page.getByRole("dialog");
const EXPRESS = "http://localhost:4100"; // yang nanti dipanggil Nginx untuk halaman publik

test("berita dosen ditulis, dikembalikan, diperbaiki, lalu terbit dengan foto", async ({ page, browser }, info) => {
  const judul = `Percobaan warna untuk layar ${info.project.name}`;
  const alamat = `/berita/percobaan-warna-untuk-layar-${info.project.name}`;
  const isi = "Isi berita <img src=x onerror=alert(1)>";
  const [kaprodi, tamu] = [await orangLain(browser), await orangLain(browser)];
  tamu.on("dialog", () => { throw new Error("Kode di dalam tulisan ikut berjalan"); });

  await masuk(page, "laila@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await menu(page);
  await page.getByRole("link", { name: "Berita", exact: true }).filter({ visible: true }).click();
  await page.getByRole("link", { name: "Tulis berita" }).click();
  await page.getByLabel("Judul", { exact: true }).fill(judul);
  // Enter di judul tidak ikut mengajukan
  await page.getByLabel("Judul", { exact: true }).press("Enter");
  await page.getByRole("button", { name: "Ajukan ke kaprodi" }).click();
  await expect(page.getByText("Tulis ringkasan satu atau dua kalimat")).toBeVisible();
  await expect(page.getByText("Isi beritanya masih kosong")).toBeVisible();
  await expect(page).toHaveURL(/\/baru$/);

  await page.getByLabel("Ringkasan").fill("Siswa mencampur warna dari bahan yang ada di dapur.");
  await page.getByRole("button", { name: "Pilih foto" }).click();
  await page.getByLabel("File", { exact: true }).setInputFiles(foto);
  await dialog(page).getByRole("button", { name: "Pakai foto ini" }).click();
  await expect(page.getByAltText("Foto utama yang dipilih")).toBeVisible();
  await page.getByLabel("Apa yang terlihat di foto utama?").fill("Kotak abu-abu");
  const editor = page.getByRole("textbox", { name: "Isi berita" });
  await editor.click();
  await page.keyboard.type(isi);
  await tidakMeluber(page);
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText("Draf tersimpan")).toBeVisible();
  await expect(page).not.toHaveURL(/\/baru$/);
  await expect(editor).toContainText(isi); // tulisan tidak hilang setelah alamatnya berganti

  // Keluar sebelum menyimpan ditahan, dan bisa disimpan dari situ
  await page.getByLabel("Judul", { exact: true }).fill(`${judul}!`);
  await page.getByRole("link", { name: "Berita", exact: true }).filter({ visible: true }).last().click();
  await dialog(page).getByRole("button", { name: "Simpan", exact: true }).click();
  await page.getByRole("link", { name: `${judul}!` }).click();
  await expect(page.getByLabel("Judul", { exact: true })).toHaveValue(`${judul}!`);
  await page.getByRole("button", { name: "Ajukan ke kaprodi" }).click();
  await expect(page.getByText("Kaprodi sedang memeriksa berita ini")).toBeVisible();
  await tamu.goto(alamat);
  await expect(tamu.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();

  await masuk(kaprodi, "kaprodi@contoh.test");
  await expect(kaprodi).toHaveURL("/portal/admin");
  await kaprodi.goto("/portal/admin/periksa");
  await kaprodi.getByRole("link", { name: judul }).click();
  await expect(kaprodi.getByText(isi)).toBeVisible();
  await kaprodi.getByRole("button", { name: "Kembalikan" }).click();
  await kaprodi.getByLabel("Apa yang perlu diperbaiki?").fill("Hapus tanda serunya.");
  await dialog(kaprodi).getByRole("button", { name: "Kembalikan" }).click();
  await expect(kaprodi.getByText("Berita dikembalikan ke penulis")).toBeVisible();

  await page.goto("/portal/dosen");
  await page.getByRole("link", { name: judul }).click();
  await expect(page.getByText("Hapus tanda serunya.")).toBeVisible();
  await page.getByLabel("Judul", { exact: true }).fill(judul);
  await page.getByRole("button", { name: "Ajukan ke kaprodi" }).click();
  await expect(page.getByText("Kaprodi sedang memeriksa berita ini")).toBeVisible();

  await kaprodi.goto("/portal/admin/periksa");
  await kaprodi.getByRole("link", { name: judul }).click();
  await tidakMeluber(kaprodi);
  await kaprodi.getByRole("button", { name: "Terbitkan" }).click();
  await expect(kaprodi.getByText("Berita terbit di website")).toBeVisible();

  await tamu.goto("/");
  await tamu.getByRole("link", { name: judul }).click();
  await expect(tamu).toHaveURL(alamat);
  await expect(tamu.getByText(isi)).toBeVisible();
  await expect(tamu.getByAltText("Kotak abu-abu")).toBeVisible();
  await expect(tamu.getByRole("article").getByRole("link", { name: "Laila Kusuma, M.Pd." })).toBeVisible();
  await tidakMeluber(tamu);

  await kaprodi.getByRole("button", { name: "Hapus", exact: true }).click();
  await dialog(kaprodi).getByRole("button", { name: "Hapus" }).click();
  await expect(kaprodi).toHaveURL("/portal/admin/website/berita");
  await tamu.reload();
  await expect(tamu.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  await kaprodi.goto("/portal/admin/pengaturan/sampah");
  await kaprodi.getByRole("button", { name: `Hapus permanen ${judul}` }).click();
  await dialog(kaprodi).getByRole("button", { name: "Hapus permanen" }).click();
  await expect(kaprodi.getByText("Berita dihapus permanen")).toBeVisible();
});

test("halaman dari Express langsung berisi, tanpa permintaan kedua dan tanpa galat", async ({ page }) => {
  const [galat, api]: [string[], string[]] = [[], []];
  page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
  page.on("pageerror", (e) => galat.push(e.message));
  page.on("request", (r) => { if (r.url().includes("/publik/") && !r.url().includes("/gambar/")) api.push(r.url()); });
  await page.goto(`${EXPRESS}/berita`);
  await page.getByRole("link", { name: "Guru SMA berlatih praktikum" }).click();
  await expect(page.getByRole("heading", { name: "Kubis ungu sebagai indikator" })).toBeVisible();
  await expect(page).toHaveTitle(/^Guru SMA berlatih/);
  api.length = 0;
  const res = await page.reload();
  expect(res!.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Kubis ungu sebagai indikator" })).toBeVisible();
  const gambar = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await page.request.get(gambar!)).headers()["content-type"]).toBe("image/jpeg");
  expect(api).toEqual([]);
  expect(galat).toEqual([]);
  expect((await page.goto(`${EXPRESS}/berita/tidak-ada`))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("agenda ditambah, tampil di beranda, lalu dihapus", async ({ page, browser }, info) => {
  const judul = `Lokakarya ${info.project.name}`;
  const tamu = await orangLain(browser);
  const besok = new Date(Date.now() + 31 * 3_600_000).toISOString().slice(0, 10);
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/website/agenda");
  await page.getByRole("button", { name: "Tambah agenda" }).click();
  await page.getByLabel("Nama kegiatan").fill(judul);
  await dialog(page).getByRole("button", { name: "Simpan" }).click();
  await expect(dialog(page).getByText("Pilih tanggal")).toBeVisible();
  await page.getByLabel("Tanggal", { exact: true }).fill(besok);
  await page.getByLabel("Jam mulai (opsional)").fill("08:30");
  await dialog(page).getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Agenda tersimpan dan tampil di website")).toBeVisible();
  await tamu.goto("/");
  await expect(tamu.getByRole("region", { name: "Agenda terdekat" })).toContainText(`${judul}pukul 08.30 WIB`);
  await tamu.getByRole("link", { name: "Semua agenda" }).click();
  await expect(tamu.getByRole("heading", { name: judul })).toBeVisible();
  await tidakMeluber(tamu);
  await page.getByRole("button", { name: `Hapus ${judul}` }).click();
  await dialog(page).getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByText("Agenda dihapus")).toBeVisible();
});
