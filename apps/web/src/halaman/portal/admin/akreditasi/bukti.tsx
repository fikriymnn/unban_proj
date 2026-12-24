import {
  DAFTAR_STATUS_ELEMEN, type ElemenRingkas, hariIni, LABEL_STATUS_ELEMEN, namaTahunAkademik, type PengaturanAkreditasi, type PetaBukti, type StatusElemen, usulanTs,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Dialog, Formulir, GagalMemuat, Isian, Memuat, Pilihan, useKabar } from "../../../../komponen/dasar.tsx";
import { PilihSaringan, useSaringan } from "../../../../komponen/saringan.tsx";
import { api } from "../../../../lib/api.ts";
import { segarkanArsip } from "../../../../lib/arsip.ts";
import { BUKTI, opsiBukti } from "../../../../lib/bukti.ts";
import { angka, tanggal } from "../../../../lib/format.ts";
import { KerangkaAkreditasi } from "./kerangka.tsx";

/** Isi petaknya mengikuti petak daftar periksa di arsip: makin penuh, makin selesai. */
export const RUPA_ELEMEN: Record<StatusElemen, string> = {
  KOSONG: "border-dashed border-[#7f8ca3] bg-white text-tinta",
  ADA_BUKTI: "border-biru-langit bg-biru-langit text-biru-tua",
  CUKUP: "border-biru bg-biru text-white",
  BELUM_BERLAKU: "border-kabut bg-kabut text-redup",
};

export function PetaElemen() {
  const q = useQuery(opsiBukti);
  const [atur, setAtur] = useState(false);
  const p = q.data?.pengaturan;
  return (
    <KerangkaAkreditasi
      ket={p && (p.tanggalPengajuan
        ? `Pengajuan ${tanggal(p.tanggalPengajuan)}, tahun penilaian (TS) ${namaTahunAkademik(p.ts)}`
        : `Tanggal pengajuan belum diisi, tahun penilaian (TS) ${namaTahunAkademik(p.ts)}`)}
      aksi={p && <button className="tombol tombol-terang" onClick={() => setAtur(true)}>Atur tenggat</button>}
    >
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Peta d={q.data} />}
      {atur && p && <DialogTenggat p={p} tutup={() => setAtur(false)} />}
    </KerangkaAkreditasi>
  );
}

/** "Target 29 Februari 2028, 431 hari lagi" */
function sisaWaktu(p: PengaturanAkreditasi) {
  if (!p.targetBukti) return null;
  const hari = Math.round((Date.parse(p.targetBukti) - Date.parse(hariIni())) / 86_400_000);
  return `Target semua bukti lengkap ${tanggal(p.targetBukti)}, ${hari > 0 ? `${angka(hari)} hari lagi` : hari === 0 ? "hari ini" : `sudah lewat ${angka(-hari)} hari`}.`;
}

function Peta({ d }: { d: PetaBukti }) {
  const saringan = useSaringan();
  const semua = d.kriteria.flatMap((k) => k.elemen);
  const jumlah = (s: StatusElemen) => semua.filter((e) => e.status === s).length;
  const status = saringan.s.get("status");
  const tampil = d.kriteria
    .filter((k) => !saringan.s.get("kriteria") || String(k.nomor) === saringan.s.get("kriteria"))
    .map((k) => ({ ...k, isi: k.elemen.filter((e) => !status || e.status === status) }))
    .filter((k) => k.isi.length > 0);
  return (
    <>
      <p className="mb-5 max-w-3xl">
        <strong>{jumlah("KOSONG")} dari {semua.length} elemen masih kosong.</strong> {sisaWaktu(d.pengaturan)}
      </p>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <PilihSaringan nama="status" label="Semua status" saringan={saringan} isi={DAFTAR_STATUS_ELEMEN.map((s) => [s, `${LABEL_STATUS_ELEMEN[s]} (${jumlah(s)})`])} />
        <PilihSaringan nama="kriteria" label="Semua kriteria" saringan={saringan} isi={d.kriteria.map((k) => [String(k.nomor), `${k.nomor}. ${k.nama}`])} />
        {saringan.disaring && <button className="tautan min-h-11" onClick={saringan.hapus}>Hapus saringan</button>}
      </div>
      {tampil.length === 0 && <p className="text-redup">Tidak ada elemen dengan saringan ini.</p>}
      <div className="space-y-10 lg:space-y-6">
        {tampil.map((k) => (
          <section key={k.nomor} aria-labelledby={`kriteria-${k.nomor}`} className="grid gap-x-8 gap-y-3 lg:grid-cols-[11rem_1fr] lg:border-t lg:border-garis lg:pt-6">
            <div>
              <h2 id={`kriteria-${k.nomor}`} className="hyphens-auto">{k.nomor}. {k.nama}</h2>
              <p className="text-redup">{ringkasKriteria(k.elemen)}</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">{k.isi.map((e) => <Sel key={e.nomor} e={e} />)}</ul>
          </section>
        ))}
      </div>
    </>
  );
}

export function ringkasKriteria(elemen: ElemenRingkas[]) {
  const kosong = elemen.filter((e) => e.status === "KOSONG").length;
  return kosong ? `${kosong} dari ${elemen.length} kosong` : "Tidak ada yang kosong";
}

const keadaan = (e: ElemenRingkas) =>
  e.status === "ADA_BUKTI" ? `${e.terverifikasi} bukti`
  : e.status === "KOSONG" && e.belum ? `Kosong, ${e.belum} belum terverifikasi`
  : LABEL_STATUS_ELEMEN[e.status];

/** Satu petak seperti di tabel periodik: nomor, nama, lalu keadaannya. Di ponsel menjadi baris. */
function Sel({ e }: { e: ElemenRingkas }) {
  const [cari] = useSearchParams();
  return (
    <li>
      <Link to={{ pathname: `${BUKTI}/${e.nomor}` }} state={{ asal: { ke: `${BUKTI}${cari.size ? `?${cari}` : ""}`, label: "Peta bukti" } }}
        className={`grid h-full grid-cols-[2.5rem_1fr] gap-x-3 rounded-kotak border-2 p-3 transition-colors hover:border-biru sm:min-h-40 sm:grid-cols-1 sm:grid-rows-[auto_1fr_auto] ${RUPA_ELEMEN[e.status]}`}>
        <span className="font-judul text-[1.75rem] leading-none max-sm:row-span-2">{e.nomor}</span>
        <span className="text-base leading-snug hyphens-auto sm:mt-2">{e.nama}</span>
        <span className="mt-1 text-[0.9375rem] leading-snug font-semibold">{keadaan(e)}</span>
      </Link>
    </li>
  );
}

function DialogTenggat({ p, tutup }: { p: PengaturanAkreditasi; tutup: () => void }) {
  const kabar = useKabar();
  const [pengajuan, setPengajuan] = useState(p.tanggalPengajuan ?? "");
  const usulan = usulanTs(pengajuan || hariIni());
  const tahun = [...new Set([usulan + 1, usulan, usulan - 1, p.ts])].sort((a, b) => b - a);
  return (
    <Dialog judul="Atur tenggat akreditasi" tutup={tutup}>
      <Formulir tombol="Simpan" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={async (f) => {
        await api("/admin/bukti/pengaturan", "PUT", { tanggalPengajuan: pengajuan, targetBukti: f.get("targetBukti"), tsMulai: f.get("tsMulai") || null });
        await segarkanArsip();
        kabar("Tenggat tersimpan");
        tutup();
      }}>
        <Isian label="Tanggal pengajuan akreditasi" name="tanggalPengajuan" type="date" value={pengajuan} onChange={(e) => setPengajuan(e.target.value)} />
        <Isian label="Target semua bukti lengkap" name="targetBukti" type="date" defaultValue={p.targetBukti ?? ""} />
        <Pilihan label="Tahun penilaian (TS)" name="tsMulai" defaultValue={p.tsMulai ?? ""} petunjuk="TS adalah tahun akademik penuh terakhir saat pengajuan">
          <option value="">Ikuti tanggal pengajuan ({namaTahunAkademik(usulan)})</option>
          {tahun.map((t) => <option key={t} value={t}>{namaTahunAkademik(t)}</option>)}
        </Pilihan>
      </Formulir>
    </Dialog>
  );
}
