import type { AspekKepuasan, PeriodeRinci } from "@pkim/shared";
import { DAFTAR_STATUS_RENCANA, hariIni, LABEL_ASPEK, LABEL_BAGIAN, LABEL_STATUS_RENCANA } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { Check, Circle } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Bungkus, Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Pilihan, useKabar } from "../../../../komponen/dasar.tsx";
import { jumlahPengisi, RekapAspekProdi, RekapKelas, RekapPertanyaanProdi } from "../../../../komponen/evaluasi.tsx";
import { api } from "../../../../lib/api.ts";
import { klienData } from "../../../../lib/data.ts";
import { AKREDITASI, opsiPeriode, segarkanEvaluasi } from "../../../../lib/evaluasi.ts";
import { tanggal } from "../../../../lib/format.ts";
import { namaSemester } from "../../../../lib/semester.ts";
import { LABEL_STATUS } from "./kuesioner.tsx";

const DAFTAR = { ke: `${AKREDITASI}/kuesioner`, label: "Kuesioner" };

export function RinciKuesioner() {
  const { id = "" } = useParams();
  const q = useQuery(opsiPeriode(id));
  if (q.isPending) return <Halaman judul="Kuesioner" kembali={DAFTAR}><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Kuesioner tidak bisa dibuka" kembali={DAFTAR}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi p={q.data} />;
}

type Buka = "tutup" | "tanggal" | "terbit" | "batal" | { aspek: AspekKepuasan };
function Isi({ p }: { p: PeriodeRinci }) {
  const [buka, setBuka] = useState<Buka | null>(null);
  const tutupDialog = () => setBuka(null);
  return (
    <Halaman judul={`Kuesioner ${namaSemester(p.semester)}`} kembali={DAFTAR} ket={`${LABEL_STATUS[p.status]}${p.status === "TERBUKA" ? ` sampai ${tanggal(p.tutup)}` : ""}`}>
      {p.hasil ? <Hasil h={p.hasil} ubah={(aspek) => setBuka({ aspek })} /> : (
        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
          <Progres p={p} buka={setBuka} />
          <Syarat p={p} terbitkan={() => setBuka("terbit")} />
        </div>
      )}
      {buka && (typeof buka === "object" ? <DialogRencana p={p} aspek={buka.aspek} tutup={tutupDialog} /> : <DialogAksi p={p} jenis={buka} tutup={tutupDialog} />)}
    </Halaman>
  );
}

function Progres({ p, buka }: { p: PeriodeRinci; buka: (b: Buka) => void }) {
  return (
    <section>
      <h2 className="mb-1">Yang sudah mengisi</h2>
      <p className="mb-3 text-redup">Ingatkan yang belum selesai. Jawabannya tidak bisa dibuka siapa pun sebelum hasil terbit.</p>
      <ul className="border-t border-garis">
        {p.mahasiswa.map((m) => (
          <li key={m.nim} className="flex items-baseline justify-between gap-6 border-b border-garis py-3">
            <span className="min-w-0"><span className="font-semibold break-words">{m.nama}</span> <span className="text-redup">{m.nim}</span></span>
            <span className={`shrink-0 ${m.terisi === m.total ? "text-sukses" : ""}`}>{m.terisi === m.total ? "Selesai" : `${m.terisi} dari ${m.total}`}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        <button className="tombol tombol-biasa" onClick={() => buka("tanggal")}>{p.status === "TERBUKA" ? "Ubah tanggal tutup" : "Buka lagi"}</button>
        {p.status === "TERBUKA" && <button className="tombol tombol-biasa" onClick={() => buka("tutup")}>Tutup sekarang</button>}
        {p.terisi === 0 && <button className="tombol tombol-bahaya" onClick={() => buka("batal")}>Batalkan kuesioner</button>}
      </div>
    </section>
  );
}

const Butir = ({ ya, children }: { ya: boolean; children: ReactNode }) => (
  <li className="flex gap-3 border-b border-garis py-3">
    {ya ? <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-sukses" /> : <Circle aria-hidden className="mt-0.5 size-5 shrink-0 text-redup" />}
    <div className="min-w-0 flex-1"><span className="sr-only">{ya ? "Sudah: " : "Belum: "}</span>{children}</div>
  </li>
);

function Syarat({ p, terbitkan }: { p: PeriodeRinci; terbitkan: () => void }) {
  const kabar = useKabar();
  const [sibuk, setSibuk] = useState(false);
  const { syarat } = p;
  const tandai = async (id: string, diumumkan: boolean) => {
    setSibuk(true);
    try {
      await api(`/admin/kelas/${id}/nilai-diumumkan`, "PUT", { diumumkan });
      await segarkanEvaluasi();
    } catch (e) {
      kabar((e as Error).message);
    } finally {
      setSibuk(false);
    }
  };
  return (
    <section>
      <h2 className="mb-1">Sebelum hasil bisa dibuka</h2>
      <p className="mb-3 text-redup">Hasil ditahan supaya jawaban mahasiswa tidak memengaruhi nilainya. Nilai dianggap keluar bila dokumen Nilainya terverifikasi, atau Anda tandai sudah diumumkan di luar portal.</p>
      <ul className="border-t border-garis">
        <Butir ya={syarat.ditutup}>Kuesioner ditutup</Butir>
        <Butir ya={syarat.semesterBerakhir}>Semester berakhir ({tanggal(p.semester.tanggalSelesai)})</Butir>
        {syarat.kelas.map((k) => (
          <Butir key={k.id} ya={!!k.nilai}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-5">
              <span>Nilai <Link to={`/portal/admin/perkuliahan/${k.id}`} className="tautan">{k.nama}</Link> keluar</span>
              {k.nilai !== "TERVERIFIKASI" && (
                <button className="tautan disabled:cursor-progress" disabled={sibuk} aria-label={`${k.nilai ? "Batalkan tanda nilai" : "Tandai nilai sudah diumumkan"} ${k.nama}`} onClick={() => void tandai(k.id, !k.nilai)}>
                  {k.nilai ? "Batalkan tanda" : "Tandai sudah diumumkan"}
                </button>
              )}
            </div>
            {k.nilai && <p className="text-base text-redup">{k.nilai === "TERVERIFIKASI" ? "Dokumen Nilai sudah terverifikasi" : "Ditandai sudah diumumkan di luar portal"}</p>}
          </Butir>
        ))}
      </ul>
      {p.bolehTerbit ? <button className="tombol tombol-utama mt-5" onClick={terbitkan}>Terbitkan hasil</button>
        : <p className="mt-4 text-redup">{p.terisi ? "Tombol untuk menerbitkan hasil muncul setelah semuanya terpenuhi." : "Belum ada yang mengisi, jadi belum ada hasil yang bisa diterbitkan."}</p>}
    </section>
  );
}

function DialogAksi({ p, jenis, tutup }: { p: PeriodeRinci; jenis: "tutup" | "tanggal" | "terbit" | "batal"; tutup: () => void }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const jalur = `/admin/kuesioner/${p.id}`;
  const kurang = p.mahasiswa.filter((m) => m.terisi < m.total).length;
  const sedikit = p.mahasiswa.filter((m) => m.terisi > 0).length < 3;
  const simpan = async (sesudah: Promise<PeriodeRinci>, pesan: string) => {
    klienData.setQueryData(opsiPeriode(p.id).queryKey, await sesudah);
    await segarkanEvaluasi();
    kabar(pesan);
    tutup();
  };
  const isi = {
    tutup: {
      judul: "Tutup kuesioner sekarang?", tombol: "Tutup kuesioner", kirim: () => simpan(api(`${jalur}/tutup`, "POST"), "Kuesioner ditutup"),
      teks: kurang ? `${kurang} mahasiswa belum selesai mengisi. Kuesioner masih bisa dibuka lagi selama hasilnya belum terbit.` : "Semua mahasiswa sudah selesai mengisi.",
    },
    tanggal: {
      judul: p.status === "TERBUKA" ? "Ubah tanggal tutup" : "Buka kuesioner lagi", tombol: "Simpan", kirim: (f: FormData) => simpan(api(jalur, "PUT", { tutup: f.get("tutup") }), "Tanggal tersimpan"), teks: "",
    },
    terbit: {
      judul: "Terbitkan hasil?", tombol: "Terbitkan hasil", kirim: () => simpan(api(`${jalur}/terbitkan`, "POST"), "Hasil sudah terbit"),
      teks: `Setiap dosen akan melihat hasil kelasnya sendiri. ${sedikit ? "Rekap prodi hanya terlihat oleh Anda, karena yang mengisi kurang dari tiga orang." : "Rekap prodi terlihat oleh dosen dan mahasiswa."} Setelah terbit, kuesioner tidak bisa dibuka lagi.`,
    },
    batal: {
      judul: "Batalkan kuesioner?", tombol: "Batalkan kuesioner", teks: "Belum ada yang mengisi, jadi tidak ada jawaban yang hilang. Anda bisa membukanya lagi dengan pertanyaan terbaru.",
      kirim: async () => {
        await api(jalur, "DELETE");
        void pergi(DAFTAR.ke, { replace: true });
        kabar("Kuesioner dibatalkan");
        await klienData.invalidateQueries({ queryKey: ["evaluasi", "admin"] });
      },
    },
  }[jenis];
  return (
    <Dialog judul={isi.judul} tutup={tutup}>
      <Formulir tombol={isi.tombol} batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Kembali</button>} kirim={isi.kirim}>
        {isi.teks && <p>{isi.teks}</p>}
        {jenis === "tanggal" && <Isian label="Bisa diisi sampai" name="tutup" type="date" min={hariIni()} defaultValue={p.tutup < hariIni() ? "" : p.tutup} petunjuk="Sampai akhir hari itu" />}
      </Formulir>
    </Dialog>
  );
}

function Hasil({ h, ubah }: { h: NonNullable<PeriodeRinci["hasil"]>; ubah: (a: AspekKepuasan) => void }) {
  return (
    <>
      <section>
        <h2>Tingkat kepuasan</h2>
        <p className="mb-4 max-w-3xl text-redup">
          {jumlahPengisi(h)}. Susunannya sama dengan Tabel 5 DKPS.
          {h.tidakDihitung > 0 && ` ${h.tidakDihitung} penilaian dosen tidak ikut dihitung karena pengisi kelasnya kurang dari tiga orang.`}
          {h.pengisi < 3 && " Rekap ini hanya terlihat oleh Anda karena pengisinya kurang dari tiga orang."}
        </p>
        <RekapAspekProdi h={h} aksi={(a) => (
          <button className="tautan" aria-label={`${a.tindakLanjut ? "Ubah" : "Tulis"} tindak lanjut ${LABEL_ASPEK[a.aspek]}`} onClick={() => ubah(a.aspek)}>{a.tindakLanjut ? "Ubah" : "Tulis rencana"}</button>
        )} />
      </section>
      <RekapPertanyaanProdi h={h} />
      {h.komentar.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-1">Saran dan keluhan</h2>
          <p className="mb-3 text-redup">Hanya terlihat oleh Anda, dan urutannya diacak.</p>
          <ul className="border-t border-garis">
            {h.komentar.map((k, i) => <li key={i} className="border-b border-garis py-3"><p className="max-w-3xl break-words whitespace-pre-line">{k.isi}</p><p className="text-base text-redup">{LABEL_BAGIAN[k.bagian]}</p></li>)}
          </ul>
        </section>
      )}
      <section className="mt-12">
        <h2 className="mb-1">Penilaian dosen</h2>
        <p className="mb-6 max-w-3xl text-redup">Setiap dosen hanya melihat hasilnya sendiri. Bicarakan langsung dengan dosennya, jangan membagikan halaman ini.</p>
        <div className="space-y-10">{h.kelas.map((k) => <RekapKelas key={`${k.kelasId}${k.dosen}`} k={k} judul={k.dosen} ket={`${k.kelas}, ${jumlahPengisi(k)}`} />)}</div>
      </section>
    </>
  );
}

function DialogRencana({ p, aspek, tutup }: { p: PeriodeRinci; aspek: AspekKepuasan; tutup: () => void }) {
  const kabar = useKabar();
  const lama = p.hasil?.aspek.find((a) => a.aspek === aspek)?.tindakLanjut;
  return (
    <Dialog judul={`Tindak lanjut: ${LABEL_ASPEK[aspek]}`} tutup={tutup}>
      <Formulir tombol="Simpan" batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>} kirim={async (f) => {
        klienData.setQueryData(opsiPeriode(p.id).queryKey, await api<PeriodeRinci>(`/admin/kuesioner/${p.id}/tindak-lanjut/${aspek}`, "PUT", Object.fromEntries(f)));
        kabar("Tindak lanjut tersimpan");
        tutup();
      }}>
        <Bungkus label="Rencana" name="rencana" petunjuk="Terlihat oleh dosen, mahasiswa, dan pengunjung bila hasilnya tampil di website. Jangan menyebut nama orang.">
          {(x) => <textarea {...x} name="rencana" rows={4} maxLength={600} className="isian" defaultValue={lama?.rencana} />}
        </Bungkus>
        <Isian label="Penanggung jawab (opsional)" name="penanggungJawab" maxLength={150} defaultValue={lama?.penanggungJawab ?? ""} />
        <Pilihan label="Status" name="status" defaultValue={lama?.status ?? "DIRENCANAKAN"}>
          {DAFTAR_STATUS_RENCANA.map((s) => <option key={s} value={s}>{LABEL_STATUS_RENCANA[s]}</option>)}
        </Pilihan>
        <Bungkus label="Yang sudah dilakukan (opsional)" name="pelaksanaan" petunjuk="Wajib diisi bila statusnya selesai">
          {(x) => <textarea {...x} name="pelaksanaan" rows={3} maxLength={1000} className="isian" defaultValue={lama?.pelaksanaan ?? ""} />}
        </Bungkus>
      </Formulir>
    </Dialog>
  );
}
