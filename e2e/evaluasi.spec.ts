import { expect, type Page, test } from "@playwright/test";
import { masuk, menu, orangLain, pasangAlamat, SANDI, tidakMeluber } from "./bantuan.ts";

pasangAlamat();
const dialog = (page: Page) => page.getByRole("dialog");
/** Memanggil API sebagai pengguna yang sedang login di halaman itu. */
const panggil = <T>(page: Page, jalur: string, cara = "GET", isi?: unknown): Promise<T> =>
  page.evaluate(async ([j, c, i]) => {
    const res = await fetch(`/api/v1${j}`, { method: c as string, headers: { "Content-Type": "application/json" }, body: i === undefined ? undefined : JSON.stringify(i) });
    if (!res.ok) throw new Error(`${c} ${j}: ${res.status} ${await res.text()}`);
    return res.status === 204 ? null : await res.json();
  }, [jalur, cara, isi] as const) as Promise<T>;
type Terbuka = { id: string; semester: { tahunMulai: number }; formulir: { kunci: string; bagian: string }[]; pertanyaan: { kode: string; bagian: string }[] };

// Semester yang sudah lewat dan berbeda untuk tiap ukuran layar, supaya hasilnya bisa terbit tanpa mengganggu uji lain
test("kuesioner dari peserta kelas sampai hasilnya tampil di website", async ({ page, browser }, info) => {
  test.setTimeout(120_000);
  const tahun = info.project.name === "ponsel" ? 2022 : 2023;
  const semester = `Ganjil ${tahun}/${tahun + 1}`;
  const mk = `Kimia uji ${info.project.name}`;
  const [mahasiswa, laila, hendra, tamu] = await Promise.all([1, 2, 3, 4].map(() => orangLain(browser)));

  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await panggil(page, "/admin/tahun-akademik", "POST", {
    tahunMulai: tahun, ganjil: { tanggalMulai: `${tahun}-09-01`, tanggalSelesai: `${tahun + 1}-01-15` }, genap: { tanggalMulai: `${tahun + 1}-02-01`, tanggalSelesai: `${tahun + 1}-06-30` },
  });
  const ta = await panggil<{ tahunMulai: number; semester: { id: string; jenis: string }[] }[]>(page, "/admin/tahun-akademik");
  const semesterId = ta.find((t) => t.tahunMulai === tahun)!.semester.find((s) => s.jenis === "GANJIL")!.id;
  await panggil(page, "/admin/mata-kuliah", "POST", { kode: `UJI${tahun}`, nama: mk, sks: 2, semesterKe: 1 });
  const mataKuliahId = (await panggil<{ id: string; nama: string }[]>(page, "/admin/mata-kuliah")).find((m) => m.nama === mk)!.id;
  const pengampu = (await panggil<{ dosenId: string; nama: string }[]>(page, "/admin/dosen")).find((d) => d.nama.includes("Laila"))!.dosenId;
  await panggil(page, "/admin/kelas", "POST", { mataKuliahId, semesterId, nama: "A", pengampu: [pengampu] });

  // Peserta diisi dari halaman kelas, yang dibuka dari pengingat di halaman kuesioner
  await page.goto("/portal/admin/akreditasi/kuesioner");
  const siapkan = page.locator("section").filter({ has: page.getByRole("heading", { name: `${semester} belum punya kuesioner` }) });
  await expect(siapkan.getByRole("button", { name: "Buka kuesioner" })).toBeHidden();
  await tidakMeluber(page);
  await siapkan.getByRole("link", { name: mk }).click();
  await page.getByRole("button", { name: "Atur peserta" }).click();
  await dialog(page).getByRole("checkbox", { name: "Pilih semua" }).check();
  await dialog(page).getByRole("button", { name: "Simpan peserta" }).click();
  await expect(page.getByText("Peserta tersimpan")).toBeVisible();

  await page.goto("/portal/admin/akreditasi/kuesioner");
  await siapkan.getByRole("button", { name: "Buka kuesioner" }).click();
  await dialog(page).getByLabel("Bisa diisi sampai").fill(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  await dialog(page).getByRole("button", { name: "Buka kuesioner" }).click();
  await expect(page.getByRole("heading", { name: `Kuesioner ${semester}` })).toBeVisible();
  await expect(page.getByText("0 dari 3").first()).toBeVisible();

  // Mahasiswa mengisi semuanya dari layarnya, satu formulir ke formulir berikutnya
  await masuk(mahasiswa!, "yoga@contoh.test");
  await expect(mahasiswa!.getByRole("heading", { name: "Kuesioner akhir semester" }).first()).toBeVisible();
  await mahasiswa!.getByRole("link", { name: "Isi kuesioner" }).first().click();
  await expect(mahasiswa!.getByText("Siapa yang melihat jawaban Anda?").first()).toBeVisible();
  await tidakMeluber(mahasiswa!);
  await mahasiswa!.locator("section").filter({ has: mahasiswa!.getByRole("heading", { name: semester }) }).getByRole("link", { name: /^Isi kuesioner/ }).first().click();
  await expect(mahasiswa!.getByText("Formulir 1 dari 3")).toBeVisible();
  await tidakMeluber(mahasiswa!);
  await mahasiswa!.getByRole("button", { name: "Kirim dan lanjut" }).click();
  await expect(mahasiswa!.getByText("Pilih salah satu").first()).toBeVisible();
  for (const ke of [1, 2, 3]) {
    await expect(mahasiswa!.getByText(`Formulir ${ke} dari 3`)).toBeVisible();
    for (const p of await mahasiswa!.getByRole("group").all()) await p.getByText("Baik", { exact: true }).click();
    if (ke === 3) await mahasiswa!.getByLabel("Saran atau keluhan (opsional)").fill("Kursi di lab banyak yang rusak.");
    await mahasiswa!.getByRole("button", { name: ke < 3 ? "Kirim dan lanjut" : "Kirim", exact: true }).click();
  }
  await expect(mahasiswa!.getByText("Semua sudah diisi, terima kasih").first()).toBeVisible();

  // Dua mahasiswa lain mengisi lewat API
  for (const nama of ["dimas", "salsa"]) {
    const m = await orangLain(browser);
    await masuk(m, `${nama}@contoh.test`);
    await expect(m).toHaveURL("/portal/mahasiswa");
    const k = (await panggil<Terbuka[]>(m, "/kuesioner")).find((x) => x.semester.tahunMulai === tahun)!;
    for (const f of k.formulir)
      await panggil(m, `/kuesioner/${k.id}/jawaban`, "POST", { kunci: f.kunci, komentar: "", nilai: Object.fromEntries(k.pertanyaan.filter((p) => p.bagian === f.bagian).map((p) => [p.kode, 4])) });
    await m.context().close();
  }

  // Dosen belum bisa melihat apa pun
  await masuk(laila!, "laila@contoh.test", SANDI);
  await expect(laila!).toHaveURL("/portal/dosen");
  await menu(laila!);
  await laila!.getByRole("link", { name: "Hasil evaluasi" }).filter({ visible: true }).click();
  await expect(laila!.getByRole("heading", { name: "Hasil evaluasi" })).toBeVisible();
  await expect(laila!.getByText(mk)).toBeHidden();

  await page.reload();
  await expect(page.getByText("Selesai", { exact: true })).toHaveCount(3);
  await expect(page.getByText("banyak yang rusak")).toBeHidden();
  await expect(page.getByRole("button", { name: "Terbitkan hasil" })).toBeHidden();
  await page.getByRole("button", { name: "Tutup sekarang" }).click();
  await dialog(page).getByRole("button", { name: "Tutup kuesioner" }).click();
  await page.getByRole("button", { name: `Tandai nilai sudah diumumkan ${mk}` }).click();
  await page.getByRole("button", { name: "Terbitkan hasil" }).click();
  await dialog(page).getByRole("button", { name: "Terbitkan hasil" }).click();
  await expect(page.getByRole("heading", { name: "Tingkat kepuasan" })).toBeVisible();
  await expect(page.getByText("Kursi di lab banyak yang rusak.")).toBeVisible();
  await tidakMeluber(page);

  await page.getByRole("button", { name: "Tulis tindak lanjut Sarana dan prasarana" }).click();
  await dialog(page).getByLabel("Rencana").fill("Memperbaiki kursi laboratorium.");
  await dialog(page).getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Tindak lanjut tersimpan")).toBeVisible();

  await laila!.reload();
  await expect(laila!.getByRole("heading", { name: new RegExp(mk) })).toBeVisible();
  await expect(laila!.getByText("banyak yang rusak")).toBeHidden();
  await tidakMeluber(laila!);
  await masuk(hendra!, "hendra@contoh.test");
  await expect(hendra!).toHaveURL("/portal/dosen");
  await hendra!.goto("/portal/dosen/evaluasi");
  await expect(hendra!.getByRole("heading", { name: `Tingkat prodi, ${semester}` })).toBeVisible();
  await expect(hendra!.getByRole("heading", { name: new RegExp(mk) })).toBeHidden();

  // Website: tidak ada sampai dinyalakan
  await panggil(page, "/admin/website/kepuasan", "PUT", { tampil: false });
  await tamu!.goto("/kepuasan-mahasiswa");
  await expect(tamu!.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  await page.goto("/portal/admin/akreditasi/kuesioner");
  await page.getByRole("button", { name: "Tampilkan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hasil tampil di website" })).toBeVisible();
  await tamu!.goto("/kepuasan-mahasiswa");
  await expect(tamu!.getByRole("heading", { name: semester })).toBeVisible();
  await expect(tamu!.getByText("Memperbaiki kursi laboratorium.").first()).toBeVisible();
  await expect(tamu!.getByText("banyak yang rusak")).toBeHidden();
  await tidakMeluber(tamu!);
  const mentah = await (await tamu!.request.get("http://localhost:4100/kepuasan-mahasiswa")).text();
  expect(mentah).toContain("<title>Kepuasan mahasiswa");
});

test("kaprodi mengubah pertanyaan dan mencetak versi kertas", async ({ page }) => {
  await masuk(page, "kaprodi@contoh.test");
  await expect(page).toHaveURL("/portal/admin");
  await page.goto("/portal/admin/akreditasi/pertanyaan");
  await page.getByRole("button", { name: "Tambah pertanyaan Fasilitas" }).click();
  await page.getByRole("button", { name: "Simpan pertanyaan" }).click();
  await expect(page.getByRole("button", { name: "Hapus pertanyaan kosong" })).toBeVisible();
  await expect(page.getByText("Pertanyaan tersimpan")).toBeHidden();
  await page.getByRole("button", { name: "Hapus pertanyaan kosong" }).click();
  await page.getByRole("button", { name: "Simpan pertanyaan" }).click();
  await expect(page.getByText("Pertanyaan tersimpan")).toBeVisible();
  await tidakMeluber(page);

  const semester = (await panggil<{ semester: { id: string }[] }[]>(page, "/admin/tahun-akademik")).flatMap((t) => t.semester)[0]!.id;
  await page.goto(`/portal/admin/akreditasi/kuesioner/cetak/${semester}`);
  await expect(page.getByRole("heading", { name: "Fasilitas" })).toBeVisible();
  await tidakMeluber(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Cetak" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Fasilitas" })).toBeVisible();
});
