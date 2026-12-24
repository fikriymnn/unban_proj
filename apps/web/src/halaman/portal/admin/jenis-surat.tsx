import {
  berisiOrang, DAFTAR_JALUR_SURAT, DAFTAR_TIPE_ISIAN, type DefinisiIsian, type JenisSuratRinci, KODE_ORANG, KODE_OTOMATIS, LABEL_JALUR_SURAT, LABEL_MODUL, LABEL_TIPE_ISIAN, MODUL_ARSIP_SURAT,
  type TipeIsian,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  Bungkus, Centang, Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Pilihan, useKabar,
} from "../../../komponen/dasar.tsx";
import { DialogKirimFile } from "../../../komponen/upload.tsx";
import { api } from "../../../lib/api.ts";
import { opsiJenis } from "../../../lib/arsip.ts";
import { waktu } from "../../../lib/format.ts";
import { PENGATURAN } from "../../../lib/menu.ts";
import { opsiJenisSurat, opsiSatuJenisSurat, segarkanSurat } from "../../../lib/surat.ts";

const untuk = (j: JenisSuratRinci) =>
  j.untukMahasiswa && j.untukDosen ? "Diajukan mahasiswa dan dosen" : j.untukMahasiswa ? "Diajukan mahasiswa" : j.untukDosen ? "Diajukan dosen" : "Hanya dibuat admin";

export function DaftarJenisSurat() {
  const q = useQuery(opsiJenisSurat);
  const [tambah, setTambah] = useState(false);
  return (
    <Halaman judul="Jenis surat" kembali={PENGATURAN} aksi={<button className="tombol tombol-terang" onClick={() => setTambah(true)}>Tambah jenis</button>}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">Belum ada jenis surat. Tambahkan satu, lalu upload template Word-nya.</p>
      ) : (
        <ul className="border-t border-garis">
          {q.data.map((j) => (
            <li key={j.id} className="border-b border-garis">
              <Link to={j.id} className="-mx-2 grid gap-x-8 gap-y-1 px-2 py-3.5 hover:bg-kabut sm:grid-cols-[1fr_14rem] sm:items-center">
                <span><span className="block font-semibold">{j.nama} ({j.kode})</span><span className="block text-redup">{untuk(j)}, dinomori {LABEL_JALUR_SURAT[j.jalur].toLowerCase()}</span></span>
                <span className={!j.aktif ? "text-redup" : j.template ? "text-sukses" : "font-semibold text-bahaya"}>
                  {!j.aktif ? "Tidak dipakai lagi" : j.template ? "Siap dipakai" : "Belum ada template"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {tambah && <DialogJenis tutup={() => setTambah(false)} />}
    </Halaman>
  );
}

function DialogJenis({ j, tutup }: { j?: JenisSuratRinci; tutup: () => void }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  return (
    <Dialog judul={j ? `Ubah ${j.nama}` : "Tambah jenis surat"} tutup={tutup}>
      <Formulir
        tombol={j ? "Simpan perubahan" : "Tambah jenis"}
        batal={<button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>}
        kirim={async (f) => {
          const hasil = await api<JenisSuratRinci>(`/admin/jenis-surat${j ? `/${j.id}` : ""}`, j ? "PUT" : "POST", {
            nama: f.get("nama"), kode: f.get("kode"), jalur: f.get("jalur"), keterangan: f.get("keterangan"),
            untukMahasiswa: f.has("untukMahasiswa"), untukDosen: f.has("untukDosen"), aktif: j ? f.has("aktif") : true,
          });
          await segarkanSurat();
          kabar(j ? "Perubahan tersimpan" : "Jenis surat ditambahkan");
          tutup();
          if (!j) void pergi(hasil.id);
        }}
      >
        <Isian label="Nama surat" name="nama" defaultValue={j?.nama} maxLength={120} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian label="Kode" name="kode" defaultValue={j?.kode} maxLength={15} petunjuk="Masuk ke nomor surat, misalnya ST" />
          <Pilihan label="Nomor dibuat oleh" name="jalur" defaultValue={j?.jalur ?? "PRODI"}>
            {DAFTAR_JALUR_SURAT.map((x) => <option key={x} value={x}>{LABEL_JALUR_SURAT[x]}</option>)}
          </Pilihan>
        </div>
        <Isian label="Keterangan (opsional)" name="keterangan" defaultValue={j?.keterangan ?? ""} maxLength={300} petunjuk="Membantu pemohon memilih, misalnya kapan surat ini dipakai" />
        <fieldset>
          <legend className="font-semibold">Siapa yang bisa mengajukan</legend>
          <Centang name="untukMahasiswa" label="Mahasiswa" defaultChecked={j?.untukMahasiswa} />
          <Centang name="untukDosen" label="Dosen" defaultChecked={j?.untukDosen} />
          <p className="text-[0.9375rem] text-redup">Bila keduanya kosong, surat hanya bisa dibuat admin.</p>
        </fieldset>
        {j && <Centang name="aktif" label="Masih dipakai" ket="Bila dimatikan, surat lama tetap ada tetapi jenis ini tidak bisa diajukan lagi" defaultChecked={j.aktif} />}
      </Formulir>
    </Dialog>
  );
}

/** Tanpa ketiga kode ini surat tetap bisa dibuat, tetapi hampir pasti ada yang terlewat. */
const PENTING = ["nomor", "tanggal", "qr"];

export function HalamanJenisSurat() {
  const { id = "" } = useParams();
  const q = useQuery(opsiSatuJenisSurat(id));
  const [dialog, setDialog] = useState<"ubah" | "template" | null>(null);
  const kabar = useKabar();
  const kembali = { ke: "/portal/admin/pengaturan/jenis-surat", label: "Jenis surat" };
  const j = q.data;
  if (!j) return <Halaman judul="Jenis surat" kembali={kembali}>{q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Memuat />}</Halaman>;
  const terlewat = j.template ? PENTING.filter((k) => !j.otomatis.includes(k)) : [];
  return (
    <Halaman judul={j.nama} kembali={kembali} ket={`${untuk(j)}, dinomori ${LABEL_JALUR_SURAT[j.jalur].toLowerCase()}`}
      aksi={<button className="tombol tombol-terang" onClick={() => setDialog("ubah")}>Ubah info</button>}>
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="mb-2">Template Word</h2>
            {j.template ? (
              <p className="break-words">{j.template.namaAsli} <span className="block text-redup">Versi {j.template.nomor}, di-upload {waktu(j.template.waktu)}</span></p>
            ) : <p className="max-w-2xl">Tulis suratnya di Word lengkap dengan kop, lalu ganti bagian yang berubah-ubah dengan kode seperti {"{nama}"} atau {"{tujuan_surat}"}.</p>}
            {terlewat.length > 0 && <p className="mt-3 max-w-2xl text-bahaya">Template ini belum memuat {terlewat.map((k) => `{${k}}`).join(", ")}. Tambahkan bila memang perlu tercetak.</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              <button className={`tombol ${j.template ? "tombol-biasa" : "tombol-utama"}`} onClick={() => setDialog("template")}>{j.template ? "Ganti template" : "Upload template"}</button>
              {j.template && <a href={`/api/v1/admin/jenis-surat/${j.id}/template`} className="tombol tombol-biasa">Download template</a>}
            </div>
          </section>
          {j.template && (
            <section>
              <h2 className="mb-2">Yang diisi pemohon</h2>
              {j.isian.length ? <FormulirDefinisi key={j.template.nomor} j={j} /> : <p className="text-redup">Tidak ada. Semua kode di template ini diisi otomatis.</p>}
            </section>
          )}
          <TujuanArsip key={j.arsip.join()} j={j} />
        </div>
        <aside className="self-start bg-kabut p-6">
          <h2 className="mb-2">Kode yang diisi otomatis</h2>
          <DaftarKode isi={KODE_OTOMATIS} />
          <h2 className="mt-6 mb-2">Daftar orang</h2>
          <p className="mb-3">
            Tulis {"{#dosen_ditugaskan}"} di awal baris tabel dan {"{/dosen_ditugaskan}"} di akhirnya. Barisnya diulang untuk tiap orang, dengan kode berikut di dalamnya.
          </p>
          <DaftarKode isi={KODE_ORANG} />
          <p className="mt-6">Kode lain yang Anda tulis akan ditanyakan ke pemohon. Pakai huruf kecil dan garis bawah, tanpa spasi.</p>
        </aside>
      </div>
      {dialog === "ubah" && <DialogJenis j={j} tutup={() => setDialog(null)} />}
      {dialog === "template" && (
        <DialogKirimFile judul={j.template ? "Ganti template" : "Upload template"} jalur={`/admin/jenis-surat/${j.id}/template`} tipe={["docx"]}
          petunjuk="File Word (.docx), paling besar 5 MB" tombol="Upload template" tutup={() => setDialog(null)}
          selesai={async () => { await segarkanSurat(); kabar("Template tersimpan"); }}>
          {j.template && <p>Surat yang sudah disetujui tidak ikut berubah. Pengaturan isian untuk kode yang sama tetap dipakai.</p>}
        </DialogKirimFile>
      )}
    </Halaman>
  );
}

function TujuanArsip({ j }: { j: JenisSuratRinci }) {
  const kabar = useKabar();
  const semua = useQuery(opsiJenis).data;
  if (!semua) return null;
  const adaKegiatan = j.isian.some((d) => d.tipe === "KEGIATAN");
  return (
    <section>
      <h2 className="mb-1">Simpan otomatis ke arsip</h2>
      <p className="mb-4 max-w-2xl text-redup">
        Setelah terbit, salinan surat masuk ke PkM atau penelitian yang disebut di suratnya. Bila tidak ada, salinan masuk ke dokumen dosen yang tercantum.
        {!adaKegiatan && ` Supaya bisa masuk ke PkM atau penelitian, surat ini perlu satu isian berbentuk “${LABEL_TIPE_ISIAN.KEGIATAN}”.`}
      </p>
      <Formulir tombol="Simpan tujuan" kirim={async (f) => {
        await api(`/admin/jenis-surat/${j.id}/arsip`, "PUT", { arsip: MODUL_ARSIP_SURAT.map((m) => f.get(m)).filter(Boolean) });
        await segarkanSurat();
        kabar("Tujuan arsip tersimpan");
      }}>
        <div className="grid gap-5 sm:grid-cols-3">
          {MODUL_ARSIP_SURAT.map((m) => {
            const isi = semua.filter((x) => x.modul === m && x.aktif);
            return (
              <Pilihan key={m} label={LABEL_MODUL[m]} name={m} defaultValue={isi.find((x) => j.arsip.includes(x.id))?.id ?? ""}>
                <option value="">Tidak disimpan</option>
                {isi.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
              </Pilihan>
            );
          })}
        </div>
      </Formulir>
    </section>
  );
}

const DaftarKode = ({ isi }: { isi: Record<string, string> }) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
    {Object.entries(isi).map(([k, ket]) => <div key={k} className="contents"><dt className="font-semibold">{`{${k}}`}</dt><dd className="text-redup">{ket}</dd></div>)}
  </dl>
);

function FormulirDefinisi({ j }: { j: JenisSuratRinci }) {
  const kabar = useKabar();
  return (
    <Formulir
      tombol="Simpan isian"
      kirim={async (f) => {
        const teks = (n: string) => String(f.get(n) ?? "");
        await api(`/admin/jenis-surat/${j.id}/isian`, "PUT", {
          isian: j.isian.map((d, i) => ({
            kode: d.kode, label: teks(`isian.${i}.label`), tipe: teks(`isian.${i}.tipe`), wajib: f.has(`isian.${i}.wajib`), petunjuk: teks(`isian.${i}.petunjuk`),
            pilihan: teks(`isian.${i}.pilihan`).split("\n").map((p) => p.trim()).filter(Boolean),
          })),
        });
        await segarkanSurat();
        kabar("Isian tersimpan");
      }}
    >
      <ul className="border-t border-garis">{j.isian.map((d, i) => <BarisDefinisi key={d.kode} d={d} i={i} />)}</ul>
    </Formulir>
  );
}

function BarisDefinisi({ d, i }: { d: DefinisiIsian; i: number }) {
  const [tipe, setTipe] = useState<TipeIsian>(d.tipe);
  return (
    <li className="border-b border-garis py-5">
      <p className="mb-3 break-all text-redup">Kode {`{${d.berulang ? "#" : ""}${d.kode}}`}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Isian label="Label" name={`isian.${i}.label`} defaultValue={d.label} maxLength={100} />
        <Pilihan label="Bentuk isian" name={`isian.${i}.tipe`} value={tipe} onChange={(e) => setTipe(e.target.value as TipeIsian)}>
          {DAFTAR_TIPE_ISIAN.filter((t) => !d.berulang || berisiOrang(t)).map((t) => <option key={t} value={t}>{LABEL_TIPE_ISIAN[t]}</option>)}
        </Pilihan>
        {tipe === "PILIHAN" && (
          <div className="sm:col-span-2">
            <Bungkus label="Pilihannya, satu per baris" name={`isian.${i}.pilihan`}>
              {(p) => <textarea {...p} name={`isian.${i}.pilihan`} rows={3} defaultValue={d.pilihan.join("\n")} className="isian" />}
            </Bungkus>
          </div>
        )}
        <div className="sm:col-span-2"><Isian label="Petunjuk (opsional)" name={`isian.${i}.petunjuk`} defaultValue={d.petunjuk ?? ""} maxLength={200} /></div>
      </div>
      <Centang name={`isian.${i}.wajib`} label="Wajib diisi" defaultChecked={d.wajib} />
    </li>
  );
}
