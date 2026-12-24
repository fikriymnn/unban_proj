import { type Browser, expect, type Page, test } from "@playwright/test";
import { contohPdf } from "../apps/api/prisma/contoh-pdf.ts";
import { masuk, menu, orangLain, pasangAlamat, tidakMeluber } from "./bantuan.ts";

pasangAlamat();

const pdf = (isi: string, name = "contoh.pdf") => ({ name, mimeType: "application/pdf", buffer: contohPdf(isi) });
const dialog = (page: Page) => page.getByRole("dialog");
const sebagai = async (browser: Browser, email: string) => {
  const page = await orangLain(browser);
  await masuk(page, `${email}@contoh.test`);
  await expect(page).toHaveURL(/\/portal\/(admin|dosen|mahasiswa)$/);
  return page;
};
const keKelas = async (page: Page, nama: string, ruang = "dosen/pengajaran") => {
  await page.goto(`/portal/${ruang}`);
  await page.getByRole("link", { name: nama }).click();
  await expect(page.getByRole("heading", { name: nama, level: 1 })).toBeVisible();
};

test("RPS dari upload sampai terlihat mahasiswa", async ({ page: dosen, browser }, info) => {
  const judul = `RPS uji ${info.project.name}`;
  await masuk(dosen, "nurul@contoh.test");
  await expect(dosen).toHaveURL("/portal/dosen");
  await keKelas(dosen, "Pengantar Pendidikan (A)");
  await dosen.getByRole("button", { name: "Upload RPS" }).click();
  await dialog(dosen).getByRole("button", { name: "Upload dan ajukan" }).click();
  await expect(dialog(dosen).getByText("Pilih file yang akan di-upload").first()).toBeVisible();
  await dosen.getByLabel("File", { exact: true }).setInputFiles(pdf(`${judul} versi satu`));
  await expect(dosen.getByLabel("Judul")).toHaveValue("RPS Pengantar Pendidikan (A)");
  await dosen.getByLabel("Judul").fill(judul);
  await tidakMeluber(dosen);
  await dialog(dosen).getByRole("button", { name: "Upload dan ajukan" }).click();
  await expect(dosen.getByText("Dokumen diajukan untuk diperiksa")).toBeVisible();
  await expect(dosen.getByRole("link", { name: judul })).toBeVisible();

  const kaprodi = await sebagai(browser, "kaprodi");
  const mhs = await sebagai(browser, "dimas");
  const buka = async () => {
    await kaprodi.goto("/portal/admin/periksa");
    await kaprodi.getByRole("link", { name: judul }).click();
  };
  await buka();
  await kaprodi.getByRole("button", { name: "Kembalikan" }).click();
  await dialog(kaprodi).getByRole("button", { name: "Kembalikan" }).click();
  await expect(kaprodi.getByText("Tulis apa yang perlu diperbaiki")).toBeVisible();
  await kaprodi.getByLabel("Yang perlu diperbaiki").fill("Lengkapi CPMK pertemuan 5.");
  await dialog(kaprodi).getByRole("button", { name: "Kembalikan" }).click();
  await expect(kaprodi).toHaveURL("/portal/admin/periksa");

  await dosen.goto("/portal/dosen");
  await dosen.getByRole("link", { name: judul }).click();
  await expect(dosen.getByText("Lengkapi CPMK pertemuan 5.")).toBeVisible();
  await dosen.getByRole("button", { name: "Upload versi baru" }).click();
  await dosen.getByLabel("File", { exact: true }).setInputFiles(pdf(`${judul} versi dua`));
  await dialog(dosen).getByRole("button", { name: "Upload dan ajukan" }).click();
  await expect(dosen.getByRole("heading", { name: "Menunggu diperiksa" })).toBeVisible();
  await expect(dosen.getByRole("heading", { name: "Semua versi" })).toBeVisible();

  await mhs.goto("/portal/mahasiswa/arsip");
  await expect(mhs.getByRole("heading", { name: "Dokumen kuliah" })).toBeVisible();
  await expect(mhs.getByRole("status").first()).toBeVisible();
  await expect(mhs.getByRole("link", { name: judul })).toHaveCount(0);

  await buka();
  await kaprodi.getByRole("button", { name: "Verifikasi" }).click();
  await expect(kaprodi).toHaveURL("/portal/admin/periksa");
  await expect(kaprodi.getByRole("link", { name: judul })).toHaveCount(0);

  await mhs.goto("/portal/mahasiswa/arsip");
  await mhs.getByRole("link", { name: judul }).click();
  await expect(mhs.getByRole("button", { name: /Upload|Ubah|Hapus/ })).toHaveCount(0);
  const unduhan = mhs.waitForEvent("download");
  await mhs.getByRole("link", { name: "Download versi 2" }).click();
  expect((await unduhan).suggestedFilename()).toBe("contoh.pdf");
});

test("file yang tidak sesuai ditolak dengan alasan", async ({ page }) => {
  await masuk(page, "laila@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  await keKelas(page, "Matematika Kimia (A)");
  await page.getByRole("button", { name: "Upload Nilai" }).click();
  const kirim = async (file: Parameters<ReturnType<Page["getByLabel"]>["setInputFiles"]>[0]) => {
    await page.getByLabel("File", { exact: true }).setInputFiles(file);
    await dialog(page).getByRole("button", { name: "Upload dan ajukan" }).click();
  };
  await kirim({ name: "nilai.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
  await expect(dialog(page).getByText("File harus berupa PDF").first()).toBeVisible();
  await kirim({ name: "nilai.pdf", mimeType: "application/pdf", buffer: Buffer.from("bukan pdf") });
  await expect(dialog(page).getByText("Isi file tidak sesuai dengan akhiran .pdf").first()).toBeVisible();
});

test("kaprodi mengatur kelas, memakai ulang dokumen, lalu membuang dan memulihkannya", async ({ page }, info) => {
  const n = info.project.name;
  const mk = `Kimia Uji ${n}`;
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/perkuliahan/mata-kuliah");
  await page.getByRole("button", { name: "Tambah mata kuliah" }).click();
  await page.getByLabel("Nama", { exact: true }).fill(mk);
  await page.getByLabel("Kode").fill("KIM101");
  await page.getByLabel("SKS").fill("2");
  await page.getByLabel("Semester ke").fill("3");
  await dialog(page).getByRole("button", { name: "Tambah mata kuliah" }).click();
  await expect(dialog(page).getByText("Kode mata kuliah ini sudah dipakai").first()).toBeVisible();
  await page.getByLabel("Kode").fill(`UJI-${n}`);
  await dialog(page).getByRole("button", { name: "Tambah mata kuliah" }).click();
  await expect(page.getByText("Mata kuliah ditambahkan")).toBeVisible();

  await page.getByRole("link", { name: "Kelas", exact: true }).click();
  for (const kelas of ["A", "B"]) {
    await page.getByRole("button", { name: "Tambah kelas" }).click();
    await page.getByLabel("Mata kuliah").selectOption({ label: `${mk} (UJI-${n.toUpperCase()})` });
    await page.getByLabel("Nama kelas").fill(kelas);
    if (kelas === "A") {
      await dialog(page).getByRole("button", { name: "Tambah kelas" }).click();
      await expect(dialog(page).getByText("Pilih minimal satu dosen")).toBeVisible();
    }
    await dialog(page).getByRole("checkbox", { name: "Hendra Saputra" }).check();
    await dialog(page).getByRole("button", { name: "Tambah kelas" }).click();
    await expect(dialog(page)).toHaveCount(0);
  }

  const file = pdf(`Kontrak ${n}`);
  const uploadKontrak = async (kelas: string) => {
    await keKelas(page, `${mk} (${kelas})`, "admin/perkuliahan");
    await page.getByRole("button", { name: "Upload Kontrak kuliah" }).click();
    await page.getByLabel("File", { exact: true }).setInputFiles(file);
    await dialog(page).getByRole("button", { name: "Simpan sebagai draf" }).click();
  };
  await uploadKontrak("A");
  await expect(page.getByText("Dokumen tersimpan sebagai draf")).toBeVisible();
  await uploadKontrak("B");
  await expect(dialog(page).getByText("File yang sama persis sudah ada")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Pakai dokumen itu" }).click();
  await page.getByRole("link", { name: `Kontrak kuliah ${mk} (A)` }).click();
  await expect(page.getByRole("heading", { name: "Dipakai di 2 kelas" })).toBeVisible();
  await tidakMeluber(page);

  await page.getByRole("button", { name: "Hapus dokumen" }).click();
  await dialog(page).getByRole("button", { name: "Hapus dokumen" }).click();
  await expect(page.getByText("Dokumen dipindahkan ke tempat sampah")).toBeVisible();
  await menu(page);
  await page.getByRole("link", { name: "Pengaturan" }).click();
  await page.getByRole("link", { name: "Tempat sampah" }).click();
  await page.getByRole("button", { name: `Pulihkan Kontrak kuliah ${mk} (A)` }).click();
  await expect(page.getByText("Dokumen dipulihkan")).toBeVisible();
  await expect(page.getByRole("button", { name: `Pulihkan Kontrak kuliah ${mk} (A)` })).toHaveCount(0);

  await page.goto("/portal/admin/arsip");
  await page.getByRole("searchbox").fill(mk);
  await expect(page.getByText("1 dokumen", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: `Kontrak kuliah ${mk} (A)` }).click();
  await page.getByRole("main").getByRole("link", { name: "Arsip prodi", exact: true }).click();
  await expect(page.getByRole("searchbox")).toHaveValue(mk); // saringan tetap ada setelah kembali
  await menu(page);
  await page.getByRole("navigation").getByRole("link", { name: "Arsip prodi", exact: true }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
});

test("halaman dosen dan mahasiswa muat di layar", async ({ page, browser }) => {
  await masuk(page, "bagus@contoh.test");
  await expect(page).toHaveURL("/portal/dosen");
  for (const [jalur, judul] of [["", "Halo"], ["/pengajaran", "Pengajaran"], ["/arsip", "Arsip dokumen"]] as const) {
    await page.goto(`/portal/dosen${jalur}`);
    await expect(page.getByRole("heading", { name: judul, level: 1 })).toBeVisible();
    await expect(page.getByText("Kimia Dasar I (A)").first()).toBeVisible();
    await tidakMeluber(page);
  }
  await keKelas(page, "Kimia Dasar I (A)");
  await tidakMeluber(page);
  await page.getByRole("link", { name: "Presensi Kimia Dasar I (A)" }).click();
  await expect(page.getByText("Rahasia", { exact: true })).toBeVisible();
  await tidakMeluber(page);
  const alamat = new URL(page.url()).pathname.replace("dosen", "mahasiswa");
  const mhs = await sebagai(browser, "salsa");
  await mhs.goto(alamat);
  await expect(mhs.getByRole("heading", { name: "Dokumen tidak bisa dibuka" })).toBeVisible();
});
