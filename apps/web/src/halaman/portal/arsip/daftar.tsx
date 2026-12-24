import { DAFTAR_MODUL, DAFTAR_STATUS_VERSI, LABEL_MODUL, LABEL_STATUS_VERSI, type ModulDokumen } from "@pkim/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router";
import { GagalMemuat, Halaman, Memuat, Tab } from "../../../komponen/dasar.tsx";
import { BarisDokumen } from "../../../komponen/dokumen.tsx";
import { KotakCari, PilihSaringan, PindahHalaman, useSaringan } from "../../../komponen/saringan.tsx";
import { opsiCari, opsiPilihan } from "../../../lib/arsip.ts";
import { namaSemester } from "../../../lib/semester.ts";

export const TAB_ARSIP: [string, string][] = [["/portal/admin/arsip", "Semua dokumen"], ["/portal/admin/arsip/prodi", "Dokumen prodi"]];
const SEMUA: Record<ModulDokumen, string> = {
  KELAS: "Semua dokumen perkuliahan", PENELITIAN: "Semua dokumen penelitian", PKM: "Semua dokumen PkM",
  DOSEN: "Semua dokumen dosen", PRODI: "Semua dokumen prodi",
};

export function ArsipDokumen({ judul, ket, bagian }: { judul: string; ket: string; bagian: "admin" | "dosen" | "mahasiswa" }) {
  const saringan = useSaringan();
  const { s, ubah, ubahSekaligus, disaring } = saringan;
  const { pathname, search } = useLocation();
  const q = useQuery({ ...opsiCari(s), placeholderData: keepPreviousData });
  const pilihan = useQuery(opsiPilihan).data;
  const modul = DAFTAR_MODUL.filter((m) => pilihan?.jenis.some((j) => j.modul === m));
  const saringJenis = pilihan && pilihan.jenis.length > 1 && (
    <select aria-label="Semua jenis" className="isian sm:w-auto sm:max-w-60" value={s.get("jenisId") ?? s.get("modul") ?? ""}
      onChange={(e) => {
        const seluruhModul = modul.some((m) => m === e.target.value);
        ubahSekaligus({ modul: seluruhModul ? e.target.value : "", jenisId: seluruhModul ? "" : e.target.value });
      }}>
      <option value="">Semua jenis</option>
      {modul.map((m) => {
        const isi = pilihan.jenis.filter((j) => j.modul === m).map((j) => <option key={j.id} value={j.id}>{j.nama}</option>);
        return modul.length === 1 ? isi : (
          <optgroup key={m} label={LABEL_MODUL[m]}><option value={m}>{SEMUA[m]}</option>{isi}</optgroup>
        );
      })}
    </select>
  );
  return (
    <Halaman judul={judul} ket={ket}>
      {bagian === "admin" && <Tab label="Bagian arsip" isi={TAB_ARSIP} />}
      <div className="mb-5 grid gap-3 sm:flex sm:flex-wrap">
        <KotakCari label="Cari judul, mata kuliah, atau dosen" saringan={saringan} />
        {saringJenis}
        {pilihan && pilihan.semester.length > 1 && <PilihSaringan nama="semesterId" label="Semua semester" isi={pilihan.semester.map((x) => [x.id, namaSemester(x)])} saringan={saringan} />}
        {bagian !== "mahasiswa" && <PilihSaringan nama="status" label="Semua status" isi={DAFTAR_STATUS_VERSI.map((x) => [x, LABEL_STATUS_VERSI[x]])} saringan={saringan} />}
        {bagian === "dosen" && (
          <button aria-pressed={s.has("milikSaya")} onClick={() => ubah("milikSaya", s.has("milikSaya") ? "" : "ya")}
            className="tombol tombol-biasa aria-pressed:border-biru aria-pressed:bg-biru/10 aria-pressed:text-biru">
            Milik saya
          </button>
        )}
      </div>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.jumlah === 0 ? (
        <div className="space-y-4 border-t border-garis py-6 text-redup">
          <p>
            {disaring ? "Tidak ada dokumen yang cocok."
              : bagian === "mahasiswa" ? "Belum ada dokumen yang dibagikan."
              : "Belum ada dokumen. Upload dari halaman kelas, penelitian, PkM, atau Dokumen saya."}
          </p>
          {disaring && <button className="tombol tombol-biasa" onClick={saringan.hapus}>Hapus semua saringan</button>}
        </div>
      ) : (
        <div className={q.isPlaceholderData ? "opacity-60" : ""}>
          <p role="status" className="mb-2 text-redup">{q.data.jumlah} dokumen</p>
          <ul className="border-t border-garis">
            {q.data.dokumen.map((d) => <BarisDokumen key={d.id} d={d} asal={{ ke: pathname + search, label: judul }} />)}
          </ul>
          <PindahHalaman d={q.data} saringan={saringan} />
        </div>
      )}
    </Halaman>
  );
}
