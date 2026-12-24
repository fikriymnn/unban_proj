import { hariIni } from "@pkim/shared";
import { db } from "../src/db.ts";
import type { Pelaku } from "../src/layanan/akses-dokumen.ts";
import { aturPeserta, bukaKuesioner, kirimJawaban, kuesionerSaya } from "../src/layanan/kuesioner.ts";

/** Kuesioner semester berjalan yang sudah diisi dua dari tiga mahasiswa contoh. */
export async function isiKuesioner(admin: Pelaku) {
  const semester = await db.semester.findUnique({ where: { penandaAktif: true }, include: { kelas: true } });
  if (!semester?.kelas.length) return console.log("Belum ada kelas di semester aktif, kuesioner dilewati.");
  const mahasiswa = await db.mahasiswa.findMany({ orderBy: { nim: "asc" } });
  for (const k of semester.kelas) await aturPeserta(admin.id, k.id, mahasiswa.map((m) => m.id));
  const { id } = await bukaKuesioner(admin.id, { semesterId: semester.id, tutup: new Date(Date.parse(hariIni()) + 21 * 86_400_000).toISOString().slice(0, 10) });
  for (const [i, m] of mahasiswa.slice(0, 2).entries()) {
    const p: Pelaku = { id: m.userId, peran: ["MAHASISWA"] };
    const [k] = await kuesionerSaya(p);
    for (const [n, f] of k!.formulir.entries())
      await kirimJawaban(p, id, {
        kunci: f.kunci, komentar: f.bagian === "FASILITAS" && i === 0 ? "Timbangan analitik di lab perlu ditambah." : null,
        nilai: Object.fromEntries(k!.pertanyaan.filter((t) => t.bagian === f.bagian).map((t, u) => [t.kode, 4 - ((i + n + u) % 3)])),
      });
  }
  console.log("Kuesioner contoh dibuka, sudah diisi dua dari tiga mahasiswa.");
}
