import {
  DAFTAR_PERAN, DAFTAR_STATUS_MAHASISWA, LABEL_PERAN, LABEL_STATUS_MAHASISWA, type PenggunaRinci, type Peran, type TautanSandi,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Dialog, Formulir, GagalMemuat, Halaman, Isian, Memuat, Pemberitahuan, Pilihan, useKabar } from "../../../komponen/dasar.tsx";
import { ambilBagian, IsianDosen } from "../../../komponen/isian-dosen.tsx";
import { api, GalatPermintaan } from "../../../lib/api.ts";
import { klienData } from "../../../lib/data.ts";
import { waktu } from "../../../lib/format.ts";
import { labelStatus } from "./pengguna.tsx";

const segarkan = () =>
  Promise.all([["pengguna"], ["saya"]].map((queryKey) => klienData.invalidateQueries({ queryKey })));

function IsianPengguna({ data }: { data?: PenggunaRinci }) {
  const [peran, setPeran] = useState<Peran[]>(data?.peran ?? ["DOSEN"]);
  const m = data?.mahasiswa;
  return (
    <>
      <Isian label="Nama tanpa gelar" name="nama" defaultValue={data?.nama} autoComplete="off" />
      <Isian label="Email" name="email" type="email" defaultValue={data?.email} autoComplete="off" petunjuk="Dipakai untuk login ke portal" />
      <fieldset>
        <legend className="mb-1 font-semibold">Peran</legend>
        <div className="flex flex-wrap gap-x-6">
          {DAFTAR_PERAN.map((p) => (
            <label key={p} className="inline-flex min-h-11 items-center gap-2">
              <input type="checkbox" name="peran" value={p} className="size-5 accent-biru" checked={peran.includes(p)}
                onChange={(e) => setPeran(e.target.checked ? [...peran, p] : peran.filter((x) => x !== p))} />
              {LABEL_PERAN[p]}
            </label>
          ))}
        </div>
        <p className="text-[0.9375rem] text-redup">Kaprodi yang juga mengajar memakai dua peran: admin prodi dan dosen.</p>
      </fieldset>
      {peran.includes("DOSEN") && (
        <fieldset className="border-t border-garis pt-5">
          <legend className="float-left mb-4 w-full font-judul text-2xl">Data dosen</legend>
          <div className="clear-both"><IsianDosen data={data?.dosen ?? null} /></div>
        </fieldset>
      )}
      {peran.includes("MAHASISWA") && (
        <fieldset className="border-t border-garis pt-5">
          <legend className="float-left mb-4 w-full font-judul text-2xl">Data mahasiswa</legend>
          <div className="clear-both grid gap-5 sm:grid-cols-2">
            <Isian label="NIM" name="mahasiswa.nim" defaultValue={m?.nim} />
            <Isian label="Angkatan" name="mahasiswa.angkatan" inputMode="numeric" defaultValue={m?.angkatan ?? new Date().getFullYear()} />
            <Pilihan label="Status" name="mahasiswa.status" defaultValue={m?.status ?? "AKTIF"}>
              {DAFTAR_STATUS_MAHASISWA.map((s) => <option key={s} value={s}>{LABEL_STATUS_MAHASISWA[s]}</option>)}
            </Pilihan>
            <Isian label="Telepon" name="mahasiswa.telepon" type="tel" defaultValue={m?.telepon ?? ""} />
          </div>
        </fieldset>
      )}
    </>
  );
}

function bacaIsian(f: FormData) {
  const peran = f.getAll("peran") as Peran[];
  if (peran.length === 0) throw new GalatPermintaan(0, "", "Pilih minimal satu peran.");
  return {
    nama: f.get("nama"), email: f.get("email"), peran,
    dosen: peran.includes("DOSEN") ? ambilBagian(f, "dosen") : undefined,
    mahasiswa: peran.includes("MAHASISWA") ? ambilBagian(f, "mahasiswa") : undefined,
  };
}

function DialogTautan({ nama, data, tutup }: { nama: string; data: TautanSandi; tutup: () => void }) {
  const [disalin, setDisalin] = useState(false);
  return (
    <Dialog judul={`Kirim link ini ke ${nama}`} tutup={tutup}>
      <p className="mb-4">
        Link ini untuk membuat password. Hanya bisa dipakai sekali, sampai {waktu(data.berlakuSampai)}. Kirim langsung ke orangnya, jangan ke grup.
      </p>
      <input readOnly aria-label="Link password" className="isian mb-4" value={data.tautan} onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-3">
        <button className="tombol tombol-utama" onClick={() =>
          void navigator.clipboard.writeText(data.tautan).then(() => setDisalin(true), () => setDisalin(false))}>
          {disalin ? "Tersalin" : "Salin link"}
        </button>
        <button className="tombol tombol-biasa" onClick={tutup}>Tutup</button>
      </div>
      <p className="mt-4 text-[0.9375rem] text-redup">Setelah ditutup, link tidak bisa dilihat lagi. Anda bisa membuat yang baru kapan saja.</p>
    </Dialog>
  );
}

export function PenggunaBaru() {
  const pergi = useNavigate();
  const [hasil, setHasil] = useState<(TautanSandi & { id: string; nama: string }) | null>(null);
  return (
    <Halaman judul="Tambah akun">
      <Formulir
        className="max-w-2xl"
        tombol="Tambah akun"
        batal={<Link to="/portal/admin/pengguna" className="tombol tombol-biasa">Batal</Link>}
        kirim={async (f) => {
          const isi = bacaIsian(f);
          setHasil({ nama: String(isi.nama), ...(await api<TautanSandi & { id: string }>("/admin/pengguna", "POST", isi)) });
          await segarkan();
        }}
      >
        <IsianPengguna />
      </Formulir>
      {hasil && <DialogTautan nama={hasil.nama} data={hasil} tutup={() => void pergi("/portal/admin/pengguna", { replace: true })} />}
    </Halaman>
  );
}

export function UbahPengguna() {
  const { id } = useParams();
  const kabar = useKabar();
  const [tautan, setTautan] = useState<TautanSandi | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["pengguna", id], queryFn: () => api<PenggunaRinci>(`/admin/pengguna/${id}`) });
  if (q.isPending) return <Halaman judul="Akun"><Memuat /></Halaman>;
  if (q.isError) return <Halaman judul="Akun"><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  const p = q.data;

  async function jalankan(aksi: () => Promise<unknown>) {
    setGalat(null);
    try {
      await aksi();
    } catch (e) {
      setGalat((e as Error).message);
    }
  }
  const aturStatus = (aktif: boolean) =>
    jalankan(async () => {
      setKonfirmasi(false);
      await api(`/admin/pengguna/${id}/status`, "PUT", { aktif });
      await segarkan();
      kabar(aktif ? "Akun diaktifkan" : "Akun dinonaktifkan");
    });

  return (
    <Halaman judul={p.nama} ket={`Akun ${labelStatus(p).toLowerCase()}`}>
      <Formulir
        key={p.id}
        className="max-w-2xl"
        tombol="Simpan perubahan"
        batal={<Link to="/portal/admin/pengguna" className="tombol tombol-biasa">Kembali ke daftar</Link>}
        kirim={async (f) => {
          await api(`/admin/pengguna/${id}`, "PUT", bacaIsian(f));
          await segarkan();
          kabar("Perubahan tersimpan");
        }}
      >
        <IsianPengguna data={p} />
      </Formulir>

      <section className="mt-12 max-w-2xl border-t border-garis pt-6">
        <h2>Akses akun</h2>
        {galat && <div className="mt-3"><Pemberitahuan>{galat}</Pemberitahuan></div>}
        <p className="mt-2 mb-4 text-redup">
          {!p.aktif
            ? "Akun ini nonaktif dan tidak bisa login. Data dan arsipnya tetap tersimpan."
            : p.sudahAktivasi
              ? "Bila lupa password, buat link baru dan kirim ke orangnya. Password lama berlaku sampai link dipakai."
              : "Akun ini belum punya password. Buat link aktivasi dan kirim ke orangnya."}
        </p>
        <div className="flex flex-wrap gap-3">
          {p.aktif ? (
            <>
              <button className="tombol tombol-biasa" onClick={() =>
                void jalankan(async () => setTautan(await api<TautanSandi>(`/admin/pengguna/${id}/tautan-sandi`, "POST")))}>
                Buat link password
              </button>
              <button className="tombol tombol-bahaya" onClick={() => setKonfirmasi(true)}>Nonaktifkan akun</button>
            </>
          ) : (
            <button className="tombol tombol-biasa" onClick={() => void aturStatus(true)}>Aktifkan akun</button>
          )}
        </div>
      </section>

      {tautan && <DialogTautan nama={p.nama} data={tautan} tutup={() => setTautan(null)} />}
      {konfirmasi && (
        <Dialog judul={`Nonaktifkan akun ${p.nama}?`} tutup={() => setKonfirmasi(false)}>
          <p className="mb-5">Orang ini otomatis logout dari semua perangkat dan tidak bisa login lagi. Datanya tidak dihapus, dan akun bisa diaktifkan kembali.</p>
          <div className="flex flex-wrap gap-3">
            <button className="tombol tombol-bahaya" onClick={() => void aturStatus(false)}>Nonaktifkan akun</button>
            <button className="tombol tombol-biasa" onClick={() => setKonfirmasi(false)}>Batal</button>
          </div>
        </Dialog>
      )}
    </Halaman>
  );
}
