import { LABEL_SEMESTER, namaTahunAkademik, type SemesterRingkas, type TahunAkademikRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { segarkanArsip } from "../../../lib/arsip.ts";
import { klienData } from "../../../lib/data.ts";
import { tanggal } from "../../../lib/format.ts";
import { namaSemester } from "../../../lib/semester.ts";
import { PENGATURAN } from "../../../lib/menu.ts";

export function TahunAkademik() {
  const kabar = useKabar();
  const [dialog, setDialog] = useState<{ jenis: "baru" } | { jenis: "tanggal" | "aktifkan"; s: SemesterRingkas } | null>(null);
  const q = useQuery({ queryKey: ["tahun-akademik"], queryFn: () => api<TahunAkademikRinci[]>("/admin/tahun-akademik") });
  const tutup = () => setDialog(null);
  const simpan = async (jalur: string, metode: string, isi: unknown, pesan: string) => {
    klienData.setQueryData(["tahun-akademik"], await api<TahunAkademikRinci[]>(jalur, metode, isi));
    await Promise.all([klienData.invalidateQueries({ queryKey: ["saya"] }), segarkanArsip()]);
    tutup();
    kabar(pesan);
  };
  const batal = <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>;
  const tahunBaru = (q.data?.[0]?.tahunMulai ?? new Date().getFullYear() - 1) + 1;

  return (
    <Halaman judul="Tahun akademik" kembali={PENGATURAN} aksi={<button className="tombol tombol-terang" onClick={() => setDialog({ jenis: "baru" })}>Tambah tahun</button>}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada tahun akademik. Tambahkan tahun yang sedang berjalan, lalu aktifkan semesternya.</p>
      ) : q.data.map((t) => (
        <section key={t.id} className="mb-10">
          <h2 className="mb-2">{namaTahunAkademik(t.tahunMulai)}</h2>
          <ul className="border-t border-garis">
            {t.semester.map((s) => (
              <li key={s.id} className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-3 ${s.aktif ? "border-l-4 border-l-biru pl-4" : "pl-5"}`}>
                <div>
                  <p className="font-semibold">{LABEL_SEMESTER[s.jenis]}{s.aktif && <span className="text-biru"> (sedang aktif)</span>}</p>
                  <p className="text-redup">{tanggal(s.tanggalMulai)} sampai {tanggal(s.tanggalSelesai)}</p>
                </div>
                <div className="flex gap-2">
                  <button className="tombol tombol-biasa" aria-label={`Ubah tanggal semester ${namaSemester(s)}`} onClick={() => setDialog({ jenis: "tanggal", s })}>Ubah tanggal</button>
                  {!s.aktif && <button className="tombol tombol-biasa" aria-label={`Aktifkan semester ${namaSemester(s)}`} onClick={() => setDialog({ jenis: "aktifkan", s })}>Aktifkan</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {dialog?.jenis === "baru" && (
        <Dialog judul="Tambah tahun akademik" tutup={tutup}>
          <Formulir tombol="Tambah tahun" batal={batal} kirim={(f) => {
            const r = (s: string) => ({ tanggalMulai: f.get(`${s}.tanggalMulai`), tanggalSelesai: f.get(`${s}.tanggalSelesai`) });
            return simpan("/admin/tahun-akademik", "POST", { tahunMulai: f.get("tahunMulai"), ganjil: r("ganjil"), genap: r("genap") }, "Tahun akademik ditambahkan");
          }}>
            <Isian label="Tahun mulai" name="tahunMulai" inputMode="numeric" defaultValue={tahunBaru} petunjuk="Tulis 2026 untuk tahun akademik 2026/2027" />
            {(["ganjil", "genap"] as const).map((s) => (
              <fieldset key={s} className="grid gap-4 sm:grid-cols-2">
                <legend className="sr-only">Semester {s}</legend>
                <Isian label={`Semester ${s} mulai`} name={`${s}.tanggalMulai`} type="date" />
                <Isian label={`Semester ${s} selesai`} name={`${s}.tanggalSelesai`} type="date" />
              </fieldset>
            ))}
          </Formulir>
        </Dialog>
      )}
      {dialog?.jenis === "tanggal" && (
        <Dialog judul={`Ubah tanggal ${namaSemester(dialog.s)}`} tutup={tutup}>
          <Formulir tombol="Simpan tanggal" batal={batal} kirim={(f) =>
            simpan(`/admin/semester/${dialog.s.id}`, "PUT", Object.fromEntries(f), "Tanggal tersimpan")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="Mulai" name="tanggalMulai" type="date" defaultValue={dialog.s.tanggalMulai} />
              <Isian label="Selesai" name="tanggalSelesai" type="date" defaultValue={dialog.s.tanggalSelesai} />
            </div>
          </Formulir>
        </Dialog>
      )}
      {dialog?.jenis === "aktifkan" && (
        <Dialog judul={`Aktifkan semester ${namaSemester(dialog.s)}?`} tutup={tutup}>
          <Formulir tombol="Aktifkan" batal={batal} kirim={() =>
            simpan(`/admin/semester/${dialog.s.id}/aktifkan`, "POST", undefined, `Semester ${namaSemester(dialog.s)} aktif`)}>
            <p>Semua pengguna akan melihat semester ini sebagai semester berjalan. Semester yang aktif sekarang otomatis berhenti.</p>
          </Formulir>
        </Dialog>
      )}
    </Halaman>
  );
}
