import { expect, type Page, test } from "@playwright/test";

// Tiap uji memakai alamat sendiri, supaya tidak terkena pembatas percobaan masuk
let ip = 0;
test.beforeEach(({ context }, info) =>
  context.setExtraHTTPHeaders({ "X-Forwarded-For": `10.${info.project.name === "ponsel" ? 2 : 1}.${info.workerIndex}.${++ip}` }));

const SANDI = process.env.CONTOH_SANDI!;
async function masuk(page: Page, email: string, sandi = SANDI) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(sandi);
  await page.getByRole("button", { name: "Login" }).click();
}
const menu = async (page: Page) => {
  const tombol = page.getByRole("button", { name: "Menu" });
  if (await tombol.isVisible()) await tombol.click();
};
const tidakMeluber = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test("mahasiswa hanya melihat ruangnya", async ({ page }) => {
  await masuk(page, "dimas@contoh.test");
  await expect(page).toHaveURL("/portal/mahasiswa");
  await tidakMeluber(page);
  await menu(page);
  await expect(page.getByRole("link", { name: "Profil saya" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dosen dan mahasiswa" })).toHaveCount(0);
  await page.goto("/portal/admin/pengguna");
  await expect(page.getByRole("heading", { name: "Bagian ini bukan untuk akun Anda" })).toBeVisible();
  expect((await page.request.get("/api/v1/admin/pengguna")).status()).toBe(403);
});

test("dosen melengkapi profil", async ({ page }) => {
  await masuk(page, "bagus@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await page.goto("/portal/dosen/profil");
  await page.getByLabel("NIDN").fill("12");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("NIDN terdiri dari 10 angka")).toBeVisible();
  await page.getByLabel("NIDN").fill("0000000002");
  await page.getByLabel("Telepon").fill("081200000000");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Perubahan tersimpan")).toBeVisible();
  await tidakMeluber(page);
});

test("kaprodi berpindah ruang tanpa masuk ulang", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await menu(page);
  await page.getByRole("link", { name: "Dosen", exact: true }).click();
  await expect(page).toHaveURL("/portal/dosen");
  await expect(page.getByRole("heading", { name: "Halo, Dr. Ratna Wulandari, M.Pd." })).toBeVisible();
});

test("tamu diarahkan masuk, lalu kembali ke halaman tujuan", async ({ page }) => {
  await page.goto("/portal/mahasiswa/profil");
  await expect(page).toHaveURL("/login");
  await page.getByLabel("Email").fill("salsa@contoh.test");
  await page.getByLabel("Password", { exact: true }).fill("sandi-yang-salah");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByText("Email atau password tidak cocok")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(SANDI);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL("/portal/mahasiswa/profil");
});

test("akun baru: dibuat admin, aktivasi, lalu dinonaktifkan", async ({ page, browser }, info) => {
  const email = `baru-${info.project.name}@contoh.test`;
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/pengguna/baru");
  await page.getByLabel("Nama tanpa gelar").fill(`Akun ${info.project.name}`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("checkbox", { name: "Dosen" }).uncheck();
  await page.getByRole("checkbox", { name: "Mahasiswa" }).check();
  await page.getByLabel("NIM").fill(`UJI-${info.project.name}`);
  await page.getByRole("button", { name: "Tambah akun" }).click();
  const tautan = await page.getByLabel("Link password").inputValue();

  const lain = await (await browser.newContext()).newPage();
  await lain.goto(tautan);
  await lain.getByLabel("Password baru", { exact: true }).fill("sandi-akun-baru");
  await lain.getByLabel("Ulangi password baru").fill("sandi-akun-baru");
  await lain.getByRole("button", { name: "Simpan password" }).click();
  await expect(lain.getByRole("heading", { name: "Password tersimpan" })).toBeVisible();
  await masuk(lain, email, "sandi-akun-baru");
  await expect(lain).toHaveURL("/portal/mahasiswa");

  await page.getByRole("button", { name: "Tutup" }).click();
  await page.getByRole("link", { name: `Akun ${info.project.name}` }).click();
  await page.getByRole("button", { name: "Nonaktifkan akun" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Nonaktifkan akun" }).click();
  await expect(page.getByText("Akun dinonaktifkan")).toBeVisible();
  await lain.reload();
  await expect(lain).toHaveURL("/login");
});

test("semua halaman admin muat di layar", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  for (const [jalur, judul] of [
    ["", "Dashboard"], ["/pengguna", "Dosen dan mahasiswa"], ["/pengguna/baru", "Tambah akun"],
    ["/tahun-akademik", "Tahun akademik"], ["/riwayat", "Riwayat aktivitas"],
  ]) {
    await page.goto(`/portal/admin${jalur}`);
    await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
    await tidakMeluber(page);
  }
});
