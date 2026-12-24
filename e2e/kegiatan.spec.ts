import { type Browser, expect, type Page, test } from "@playwright/test";
import { contohPdf } from "../apps/api/prisma/contoh-pdf.ts";
import { masuk, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

const pdf = (isi: string, name = "contoh.pdf") => ({ name, mimeType: "application/pdf", buffer: contohPdf(isi) });
const dialog = (page: Page) => page.getByRole("dialog");
const sebagai = async (browser: Browser, email: string) => {
  const page = await orangLain(browser);
  await masuk(page, `${email}@contoh.test`);
  await expect(page).toHaveURL(/\/portal\/(admin|dosen|mahasiswa)$/);
  return page;
};

test("penelitian: dicatat dosen, dilengkapi dokumennya, dan tertutup bagi yang di luar tim", async ({ page, browser }, info) => {
  const n = info.project.name;
  const judul = `Sel volta dari kulit buah ${n}`;
  await masuk(page, "laila@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await page.goto("/portal/dosen/penelitian");
  await page.getByRole("link", { name: "Tambah penelitian" }).click();
  await page.getByRole("button", { name: "Tambah penelitian" }).click();
  await expect(page.getByText("Judul minimal 5 huruf")).toBeVisible();
  await expect(page.getByText("Pilih sumber dana", { exact: true }).last()).toBeVisible();
  await expect(page.getByText("Tulis jumlah dana dalam rupiah")).toBeVisible();

  await page.getByLabel("Judul").fill(judul);
  await expect(page.getByLabel("Ketua")).toHaveValue(/.+/); // dosen yang mencatat langsung menjadi ketua
  await page.getByLabel("Sumber dana").selectOption({ label: "Lembaga dalam negeri" });
  await page.getByLabel("Jumlah dana (Rp)").fill("15000000");
  await page.getByLabel("Nama lembaga pemberi dana").fill("Yayasan Contoh");
  await expect(page.getByLabel("Jumlah dana (Rp)")).toHaveValue("15.000.000");
  await page.getByRole("checkbox", { name: "Hendra Saputra" }).check();
  await page.getByLabel("Pilih mahasiswa").selectOption({ label: "Yoga Pranata (CONTOH-003)" });
  await page.getByRole("button", { name: "Tambahkan" }).click();
  await page.getByLabel("Kegiatan Yoga Pranata").fill("Pengukuran tegangan");
  await tidakMeluber(page);
  await page.getByRole("button", { name: "Tambah penelitian" }).click();
  await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
  await expect(page.getByText("Rp 15.000.000")).toBeVisible();
  await expect(page.getByText("Pengukuran tegangan")).toBeVisible();
  await tidakMeluber(page);

  await page.getByRole("button", { name: "Upload Publikasi" }).click();
  await page.getByLabel("File", { exact: true }).setInputFiles(pdf(`Artikel ${n}`));
  await page.getByLabel("Judul").fill(`Artikel ${n}`);
  await page.getByLabel("Link atau DOI (opsional)").fill("bukan link");
  await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  await expect(dialog(page).getByText("Tulis link lengkap yang diawali https://")).toBeVisible();
  await page.getByLabel("Link atau DOI (opsional)").fill("10.1000/uji.1");
  await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  await page.getByRole("link", { name: `Artikel ${n}` }).click();
  await expect(page.getByRole("link", { name: "doi.org/10.1000/uji.1" })).toHaveAttribute("href", "https://doi.org/10.1000/uji.1");
  await tidakMeluber(page);
  await page.getByRole("main").getByRole("link", { name: judul }).first().click();
  const alamat = new URL(page.url()).pathname;

  const anggota = await sebagai(browser, "hendra");
  await anggota.goto("/portal/dosen/penelitian");
  await anggota.getByRole("link", { name: judul }).click();
  await expect(anggota.getByRole("button", { name: "Hapus penelitian" })).toHaveCount(0);
  const luar = await sebagai(browser, "nurul");
  await luar.goto(alamat);
  await expect(luar.getByRole("heading", { name: "Tidak bisa dibuka" })).toBeVisible();

  await page.getByRole("link", { name: "Ubah info" }).click();
  await page.getByLabel("Status").selectOption({ label: "Selesai" });
  await page.getByRole("button", { name: "Hapus Yoga Pranata dari tim" }).click();
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Penelitian 2026/2027, selesai")).toBeVisible();
  await expect(page.getByText("Belum ada mahasiswa yang dicatat.")).toBeVisible();
});

test("BKD dosen dan dokumen prodi", async ({ page, browser }, info) => {
  const n = info.project.name;
  await masuk(page, "hendra@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await page.goto("/portal/dosen/dokumen");
  await page.getByRole("button", { name: "Upload BKD" }).click();
  await page.getByLabel("File", { exact: true }).setInputFiles(pdf(`BKD ${n}`));
  await expect(page.getByLabel("Judul")).toHaveValue("BKD Hendra Saputra, M.Sc.");
  await page.getByLabel("Judul").fill(`BKD uji ${n}`);
  await expect(page.getByLabel("Semester")).toHaveValue(/.+/); // semester aktif sudah terpilih
  await tidakMeluber(page);
  await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  await page.getByRole("link", { name: `BKD uji ${n}` }).click();
  await expect(page.getByText("Hanya admin prodi dan pemilik.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pakai di/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Ubah info" }).click();
  await page.getByLabel("Semester").selectOption({ label: "Genap 2026/2027" });
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("BKD, Genap 2026/2027")).toBeVisible();

  const kaprodi = await sebagai(browser, "kaprodi");
  await kaprodi.goto("/portal/admin/arsip/prodi");
  await kaprodi.getByRole("button", { name: "Upload Kerja sama (MoU, MoA, IA)" }).click();
  await kaprodi.getByLabel("File", { exact: true }).setInputFiles(pdf(`MoU ${n}`));
  await kaprodi.getByLabel("Judul").fill(`MoU sekolah mitra ${n}`);
  await dialog(kaprodi).getByRole("button", { name: "Upload dan ajukan" }).click();
  await kaprodi.getByRole("link", { name: `MoU sekolah mitra ${n}` }).click();
  await kaprodi.getByRole("button", { name: "Verifikasi", exact: true }).click();
  await expect(kaprodi.getByRole("heading", { name: "Terverifikasi" })).toBeVisible();
  await kaprodi.goto("/portal/admin/arsip");
  await kaprodi.getByLabel("Semua jenis").selectOption({ label: "Semua dokumen dosen" });
  await expect(kaprodi.getByRole("link", { name: `BKD uji ${n}` })).toBeVisible();
  await expect(kaprodi.getByRole("link", { name: `MoU sekolah mitra ${n}` })).toHaveCount(0);

  await page.goto("/portal/dosen/arsip");
  await expect(page.getByRole("link", { name: `MoU sekolah mitra ${n}` })).toBeVisible();
});

test("kaprodi: satu dokumen untuk dua penelitian, hapus yang kosong, dan jenis dokumen per semester", async ({ page }, info) => {
  const n = info.project.name;
  const file = pdf(`Laporan gabungan ${n}`);
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  const catat = async (judul: string) => {
    await page.goto("/portal/admin/kegiatan/penelitian/baru");
    await page.getByLabel("Judul").fill(judul);
    await page.getByLabel("Sumber dana").selectOption({ label: "Perguruan tinggi" });
    await page.getByLabel("Jumlah dana (Rp)").fill("0");
    await page.getByLabel("Ketua").selectOption({ label: "Nurul Aini, M.Pd." });
    await page.getByRole("button", { name: "Tambah penelitian" }).click();
    await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
    return page.url();
  };
  const [satu, dua, tiga] = [await catat(`Penelitian satu ${n}`), await catat(`Penelitian dua ${n}`), await catat(`Penelitian tiga ${n}`)];
  const uploadLaporan = async () => {
    await page.getByRole("button", { name: "Upload Laporan" }).click();
    await page.getByLabel("File", { exact: true }).setInputFiles(file);
    await page.getByLabel("Judul").fill(`Laporan gabungan ${n}`);
    await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  };
  await page.goto(satu);
  await uploadLaporan();
  await expect(page.getByRole("link", { name: `Laporan gabungan ${n}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus penelitian" })).toHaveCount(0); // sudah berisi dokumen

  // File yang sama di penelitian lain cukup dipakai ulang
  await page.goto(dua);
  await uploadLaporan();
  await dialog(page).getByRole("button", { name: "Pakai dokumen itu" }).click();
  await expect(page.getByText("Dokumen dipakai di penelitian ini")).toBeVisible();
  await page.getByRole("link", { name: `Laporan gabungan ${n}` }).click();
  await expect(page.getByText("Dipakai di 2 penelitian")).toBeVisible();
  await page.getByRole("button", { name: "Pakai di penelitian lain" }).click();
  await dialog(page).getByLabel("Penelitian").selectOption({ label: `Penelitian tiga ${n} (2026/2027)` });
  await dialog(page).getByRole("button", { name: "Pakai di penelitian ini" }).click();
  await expect(page.getByText("Dipakai di 3 penelitian")).toBeVisible();
  await page.getByRole("button", { name: `Lepas dari Penelitian tiga ${n}` }).click();
  await expect(page.getByText("Dipakai di 2 penelitian")).toBeVisible();

  await page.goto(tiga);
  await page.getByRole("button", { name: "Hapus penelitian" }).click();
  await dialog(page).getByRole("button", { name: "Hapus penelitian" }).click();
  await expect(page).toHaveURL("/portal/admin/kegiatan/penelitian");
  await expect(page.getByRole("link", { name: `Penelitian dua ${n}` })).toBeVisible();
  await expect(page.getByRole("link", { name: `Penelitian tiga ${n}` })).toHaveCount(0);

  await page.goto("/portal/admin/pengaturan/jenis-dokumen/dosen");
  await page.getByRole("button", { name: "Tambah jenis" }).click();
  await expect(dialog(page).getByRole("checkbox", { name: "Wajib ada di setiap kelas" })).toHaveCount(0);
  await page.getByLabel("Nama").fill(`Laporan kinerja ${n}`);
  await dialog(page).getByRole("checkbox", { name: "Dibuat per semester" }).check();
  await dialog(page).getByRole("button", { name: /^(Tambah|Simpan)/ }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.goto("/portal/dosen/dokumen");
  await page.getByRole("button", { name: `Upload Laporan kinerja ${n}` }).click();
  await expect(page.getByLabel("Semester")).toBeVisible();
});
