import type { KelasRingkas } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Centang, Dialog, Formulir, Isian, Kelompok, Memuat, Pilihan, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { opsiMataKuliah, opsiTahun, segarkanArsip } from "../../../lib/arsip.ts";
import { namaSemester } from "../../../lib/semester.ts";

/** Menambah kelas, atau mengubah nama dan pengampu kelas yang sudah ada. */
export function DialogKelas({ kelas, semesterId, tutup }: { kelas?: KelasRingkas; semesterId?: string; tutup: () => void }) {
  const kabar = useKabar();
  const dosen = useQuery({ queryKey: ["pengguna", "dosen"], queryFn: () => api<{ dosenId: string; nama: string }[]>("/admin/dosen") });
  const mk = useQuery({ ...opsiMataKuliah, enabled: !kelas });
  const tahun = useQuery({ ...opsiTahun, enabled: !kelas });
  if (!dosen.data || (!kelas && (!mk.data || !tahun.data))) return <Dialog judul="Kelas" tutup={tutup}><Memuat /></Dialog>;
  // Pengampu lama yang akunnya sudah nonaktif tetap ditampilkan
  const pilihan = [...dosen.data, ...(kelas?.pengampu.filter((p) => !dosen.data.some((d) => d.dosenId === p.dosenId)) ?? [])];
  return (
    <Dialog judul={kelas ? `Ubah kelas ${kelas.mataKuliah.nama}` : "Tambah kelas"} tutup={tutup}>
      <Formulir
        tombol={kelas ? "Simpan perubahan" : "Tambah kelas"}
        batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
        kirim={async (f) => {
          const isi = { nama: f.get("nama"), pengampu: f.getAll("pengampu") };
          if (kelas) await api(`/admin/kelas/${kelas.id}`, "PUT", isi);
          else await api("/admin/kelas", "POST", { ...isi, mataKuliahId: f.get("mataKuliahId"), semesterId: f.get("semesterId") });
          await segarkanArsip();
          kabar(kelas ? "Perubahan tersimpan" : "Kelas ditambahkan");
          tutup();
        }}
      >
        {!kelas && (
          <>
            <Pilihan label="Mata kuliah" name="mataKuliahId" defaultValue="">
              <option value="" disabled>Pilih mata kuliah</option>
              {mk.data!.map((m) => <option key={m.id} value={m.id}>{m.nama} ({m.kode})</option>)}
            </Pilihan>
            <Pilihan label="Semester" name="semesterId" defaultValue={semesterId}>
              {tahun.data!.flatMap((t) => t.semester).map((s) => <option key={s.id} value={s.id}>{namaSemester(s)}</option>)}
            </Pilihan>
          </>
        )}
        <Isian label="Nama kelas" name="nama" defaultValue={kelas?.nama ?? "A"} maxLength={20} petunjuk="Misalnya A, B, atau Reguler" />
        <Kelompok label="Dosen pengampu" name="pengampu" petunjuk="Pengampu bisa meng-upload dan membuka semua dokumen kelas ini">
          {pilihan.map((d) => (
            <Centang key={d.dosenId} name="pengampu" value={d.dosenId} label={d.nama} defaultChecked={kelas?.pengampu.some((p) => p.dosenId === d.dosenId)} />
          ))}
        </Kelompok>
      </Formulir>
    </Dialog>
  );
}
