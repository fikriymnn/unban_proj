import type { KuesionerAdmin, PeriodeRingkas, StatusKuesioner } from "@pkim/shared";
import { hariIni } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Dialog, Formulir, GagalMemuat, Isian, Memuat, useKabar } from "../../../../komponen/dasar.tsx";
import { api } from "../../../../lib/api.ts";
import { AKREDITASI, opsiKuesioner, segarkanEvaluasi } from "../../../../lib/evaluasi.ts";
import { tanggal } from "../../../../lib/format.ts";
import { namaSemester } from "../../../../lib/semester.ts";
import { opsiWebsiteAdmin } from "../../../../lib/website.ts";
import { KerangkaAkreditasi } from "./kerangka.tsx";
import { aturWebsite } from "../website/kerangka.tsx";

export const LABEL_STATUS: Record<StatusKuesioner, string> = { TERBUKA: "Sedang terbuka", DITUTUP: "Ditutup, hasil belum terbit", TERBIT: "Hasil sudah terbit" };

export function DaftarKuesioner() {
  const q = useQuery(opsiKuesioner);
  return (
    <KerangkaAkreditasi ket="Kepuasan mahasiswa dan tindak lanjutnya">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Isi d={q.data} />}
    </KerangkaAkreditasi>
  );
}

function Isi({ d }: { d: KuesionerAdmin }) {
  // Semester yang sudah lewat tetap ditawarkan, supaya kuesioner yang terlambat dibuka masih bisa dikejar
  const siap = d.persiapan.filter((s) => s.kelas.length > 0 && s.semester.tanggalMulai <= hariIni());
  return (
    <div className="space-y-12">
      {siap.map((s) => <Persiapan key={s.semester.id} s={s} />)}
      <section>
        <h2 className="mb-3">Kuesioner per semester</h2>
        <ul className="border-t border-garis">
          {d.periode.map((p) => <Baris key={p.id} p={p} />)}
          {!d.periode.length && <li className="py-4 text-redup">Belum pernah dibuka. LAMDIK meminta kepuasan mahasiswa diukur setiap akhir semester.</li>}
        </ul>
      </section>
      {d.periode.some((p) => p.status === "TERBIT") && <DiWebsite />}
    </div>
  );
}

const Baris = ({ p }: { p: PeriodeRingkas }) => (
  <li className="border-b border-garis">
    <Link to={p.id} className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-4 hover:bg-kabut sm:grid-cols-[1fr_auto] sm:items-center">
      <span><span className="block font-semibold">{namaSemester(p.semester)}</span><span className="block text-redup">{LABEL_STATUS[p.status]}{p.status === "TERBUKA" && ` sampai ${tanggal(p.tutup)}`}</span></span>
      <span className="text-redup">{p.terisi} dari {p.total} formulir terisi</span>
    </Link>
  </li>
);

function Persiapan({ s }: { s: KuesionerAdmin["persiapan"][number] }) {
  const [buka, setBuka] = useState(false);
  const tanpaPeserta = s.kelas.filter((k) => !k.peserta);
  const tanpaDosen = s.kelas.filter((k) => !k.pengampu);
  const siap = s.kelas.some((k) => k.peserta && k.pengampu);
  return (
    <section className="bg-kabut p-6">
      <h2>{namaSemester(s.semester)} belum punya kuesioner</h2>
      <p className="mt-1 max-w-2xl">Buka menjelang akhir perkuliahan. Semester ini berakhir {tanggal(s.semester.tanggalSelesai)}.</p>
      {tanpaPeserta.length > 0 && (
        <div className="mt-4">
          <p className="font-semibold">Kelas yang pesertanya belum diisi</p>
          <ul className="mt-1">
            {tanpaPeserta.map((k) => <li key={k.id}><Link to={`/portal/admin/perkuliahan/${k.id}`} className="tautan">{k.nama}</Link></li>)}
          </ul>
          <p className="mt-1 text-redup">Dosen di kelas ini tidak akan dinilai sampai pesertanya diisi.</p>
        </div>
      )}
      {tanpaDosen.length > 0 && <p className="mt-4">Belum punya dosen pengampu: {tanpaDosen.map((k) => k.nama).join(", ")}.</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {siap && <button className="tombol tombol-utama" onClick={() => setBuka(true)}>Buka kuesioner</button>}
        <Link to={`cetak/${s.semester.id}`} className="tombol tombol-biasa">Cetak versi kertas</Link>
      </div>
      {buka && <DialogBuka s={s} tutup={() => setBuka(false)} />}
    </section>
  );
}

function DialogBuka({ s, tutup }: { s: KuesionerAdmin["persiapan"][number]; tutup: () => void }) {
  const pergi = useNavigate();
  const kabar = useKabar();
  return (
    <Dialog judul={`Buka kuesioner ${namaSemester(s.semester)}?`} tutup={tutup}>
      <Formulir tombol="Buka kuesioner" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={async (f) => {
        const { id } = await api<{ id: string }>("/admin/kuesioner", "POST", { semesterId: s.semester.id, tutup: f.get("tutup") });
        await segarkanEvaluasi();
        kabar("Kuesioner terbuka untuk mahasiswa");
        void pergi(`${AKREDITASI}/kuesioner/${id}`);
      }}>
        <p>Mahasiswa akan melihatnya di beranda portal. Pertanyaannya dikunci mulai sekarang, jadi <Link to={`${AKREDITASI}/pertanyaan`} className="tautan">periksa dulu</Link> bila belum.</p>
        <Isian label="Bisa diisi sampai" name="tutup" type="date" min={hariIni()} petunjuk="Sampai akhir hari itu. Masih bisa diubah nanti" />
      </Formulir>
    </Dialog>
  );
}

function DiWebsite() {
  const kabar = useKabar();
  const [sibuk, setSibuk] = useState(false);
  const w = useQuery(opsiWebsiteAdmin).data;
  if (!w) return null;
  const { tampil } = w.kepuasan;
  const atur = async () => {
    setSibuk(true);
    try {
      await aturWebsite("kepuasan", { tampil: !tampil });
      kabar(tampil ? "Halaman kepuasan dimatikan" : "Halaman kepuasan tampil");
    } catch (e) {
      kabar((e as Error).message);
    } finally {
      setSibuk(false);
    }
  };
  return (
    <section className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-6 ${tampil ? "bidang-gelap bg-biru-tua text-white" : "bg-kabut"}`}>
      <div className="max-w-2xl">
        <h2>{tampil ? "Hasil tampil di website" : "Hasil belum tampil di website"}</h2>
        <p className={tampil ? "text-biru-langit" : "text-redup"}>
          LAMDIK meminta hasilnya bisa dibuka lewat web. Yang tampil hanya persentase tingkat prodi dan rencana tindak lanjut, dari semester yang diisi minimal tiga mahasiswa.
        </p>
        {tampil && <a href="/kepuasan-mahasiswa" target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold underline underline-offset-4">Lihat halamannya</a>}
      </div>
      <button className={`tombol ${tampil ? "tombol-terang" : "tombol-utama"}`} disabled={sibuk} onClick={() => void atur()}>{tampil ? "Matikan" : "Tampilkan"}</button>
    </section>
  );
}
