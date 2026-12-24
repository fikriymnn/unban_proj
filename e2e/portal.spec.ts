import { expect, test } from "@playwright/test";
import { masuk, menu, orangLain, pasangAlamat, SANDI, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

test("mahasiswa hanya melihat ruangnya", async ({ page }) => {
  await masuk(page, "dimas@contoh.test");
  await expect(page).toHaveURL("/portal/mahasiswa");
  await tidakMeluber(page);
  await menu(page);
  await expect(page.getByRole("link", { name: "Profil saya" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Anggota" })).toHaveCount(0);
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

  const lain = await orangLain(browser);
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
    ["", "Dashboard"], ["/pengguna", "Anggota"], ["/pengguna/baru", "Tambah akun"],
    ["/periksa", "Perlu diperiksa"], ["/arsip", "Arsip prodi"], ["/arsip/prodi", "Arsip prodi"],
    ["/kegiatan", "Penelitian dan PkM"], ["/kegiatan/pkm", "Penelitian dan PkM"], ["/kegiatan/pkm/baru", "Tambah PkM"],
    ["/pengaturan/jenis-dokumen/prodi", "Jenis dokumen"], ["/perkuliahan", "Perkuliahan"], ["/perkuliahan/mata-kuliah", "Perkuliahan"],
    ["/pengaturan", "Pengaturan"], ["/pengaturan/tahun-akademik", "Tahun akademik"], ["/pengaturan/jenis-dokumen", "Jenis dokumen"],
    ["/surat", "Persuratan"], ["/surat/baru", "Surat apa yang diperlukan?"], ["/surat/buku-nomor", "Persuratan"], ["/surat/masuk", "Persuratan"], ["/pengaturan/jenis-surat", "Jenis surat"], ["/pengaturan/nomor-surat", "Nomor surat"],
    ["/website", "Website"], ["/website/berita", "Website"], ["/website/berita/baru", "Tulis berita"], ["/website/agenda", "Website"], ["/website/dosen", "Website"], ["/website/kurikulum", "Website"], ["/website/dokumen", "Website"], ["/website/kontak", "Website"], ["/website/halaman/sejarah", "Sejarah"],
    ["/akreditasi/kuesioner", "Akreditasi"], ["/akreditasi/pertanyaan", "Akreditasi"], ["/akreditasi", "Akreditasi"], ["/akreditasi/bukti/32", "32. Pelaksanaan pembelajaran"], ["/akreditasi/ekspor", "Akreditasi"],
    ["/pengaturan/sampah", "Tempat sampah"], ["/pengaturan/riwayat", "Riwayat aktivitas"],
  ]) {
    await page.goto(`/portal/admin${jalur}`);
    await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
    await tidakMeluber(page);
  }
});

test("pengunjung tidak ikut men-download kode portal", async ({ page }) => {
  const js: string[] = [];
  page.on("response", (r) => { if (r.url().endsWith(".js")) js.push(new URL(r.url()).pathname); });
  await page.goto("/cek/tidakada");
  await expect(page.getByRole("heading", { name: "Surat tidak ditemukan" })).toBeVisible();
  expect(js.length).toBeGreaterThan(0);
  expect(js.filter((x) => x.includes("portal"))).toEqual([]);
  // Halaman portal yang dibuka langsung tetap mengenali tamu
  await page.goto("/portal/admin/arsip");
  await expect(page).toHaveURL(/\/login/);
  expect(js.filter((x) => x.includes("portal"))).not.toEqual([]);
});
