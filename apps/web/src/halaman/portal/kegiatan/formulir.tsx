import {
  DAFTAR_STATUS_KEGIATAN, DAFTAR_SUMBER_DANA, dariLembagaLain, type JenisKegiatan, type KegiatanRingkas, LABEL_KEGIATAN,
  LABEL_STATUS_KEGIATAN, LABEL_SUMBER_DANA, namaTahunAkademik, type PilihanAnggota, type SumberDana,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Bungkus, Centang, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pilihan, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { jalurKegiatan, opsiAnggota, opsiKegiatan, segarkanArsip, useRuang } from "../../../lib/arsip.ts";
import { useAkun } from "../../../lib/data.ts";
import { angka } from "../../../lib/format.ts";

/** Halaman untuk menambah dan mengubah. Tanpa id di alamat berarti menambah. */
export function FormulirKegiatan({ jenis }: { jenis: JenisKegiatan }) {
  const { id } = useParams();
  const ruang = useRuang();
  const anggota = useQuery(opsiAnggota);
  const lama = useQuery({ ...opsiKegiatan(id ?? ""), enabled: !!id });
  const sebutan = jenis === "PKM" ? "PkM" : "penelitian";
  const daftar = jalurKegiatan(ruang, jenis);
  const kembali = id ? { ke: `${daftar}/${id}`, label: lama.data?.kegiatan.judul ?? LABEL_KEGIATAN[jenis] } : { ke: daftar, label: LABEL_KEGIATAN[jenis] };
  const galat = anggota.error ?? lama.error;
  return (
    <Halaman judul={id ? `Ubah info ${sebutan}` : `Tambah ${sebutan}`} kembali={kembali}>
      {galat ? <GagalMemuat galat={galat} ulangi={() => { void anggota.refetch(); if (id) void lama.refetch(); }} />
        : !anggota.data || (id && !lama.data) ? <Memuat />
        : <Isi jenis={jenis} sebutan={sebutan} k={lama.data?.kegiatan} pilihan={anggota.data} daftar={daftar} admin={ruang === "/portal/admin"} />}
    </Halaman>
  );
}

function Isi({ jenis, sebutan, k, pilihan, daftar, admin }: {
  jenis: JenisKegiatan; sebutan: string; k?: KegiatanRingkas; pilihan: PilihanAnggota; daftar: string; admin: boolean;
}) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const { semesterAktif } = useAkun();
  const [sumber, setSumber] = useState<SumberDana | "">(k?.sumberDana ?? "");
  const [ketua, setKetua] = useState(k ? (k.dosen.find((d) => d.ketua)?.dosenId ?? "") : admin ? "" : (pilihan.saya ?? ""));
  // Anggota lama yang akunnya sudah nonaktif tetap ditampilkan
  const dosen = [...pilihan.dosen, ...(k?.dosen.filter((x) => !pilihan.dosen.some((d) => d.dosenId === x.dosenId)) ?? [])];
  const tahunIni = semesterAktif?.tahunMulai ?? new Date().getFullYear();
  const tahun = [...new Set([...Array.from({ length: 7 }, (_, i) => tahunIni + 1 - i), k?.tahunMulai ?? tahunIni])].sort((a, b) => b - a);
  return (
    <Formulir
      className="max-w-2xl"
      tombol={k ? "Simpan perubahan" : `Tambah ${sebutan}`}
      batal={<Link to={k ? `${daftar}/${k.id}` : daftar} className="tombol tombol-biasa">Batal</Link>}
      kirim={async (f) => {
        const isi = {
          jenis, judul: f.get("judul"), tahunMulai: f.get("tahunMulai"), status: f.get("status"),
          sumberDana: sumber, namaPendana: f.get("namaPendana") ?? "", dana: f.get("dana"),
          ketuaId: ketua || null, anggota: f.getAll("anggota"),
          mahasiswa: f.getAll("mahasiswaId").map((mahasiswaId) => ({ mahasiswaId, peran: f.get(`peran-${String(mahasiswaId)}`) })),
        };
        const id = k ? k.id : (await api<{ id: string }>("/kegiatan", "POST", isi)).id;
        if (k) await api(`/kegiatan/${id}`, "PUT", isi);
        await segarkanArsip();
        kabar(k ? "Perubahan tersimpan" : `${LABEL_KEGIATAN[jenis]} ditambahkan`);
        void pergi(`${daftar}/${id}`, { replace: true });
      }}
    >
      <Bungkus label="Judul" name="judul">
        {(p) => <textarea {...p} name="judul" rows={2} maxLength={300} defaultValue={k?.judul} className="isian" />}
      </Bungkus>
      <div className="grid gap-5 sm:grid-cols-2">
        <Pilihan label="Tahun akademik" name="tahunMulai" defaultValue={k?.tahunMulai ?? tahunIni}>
          {tahun.map((t) => <option key={t} value={t}>{namaTahunAkademik(t)}</option>)}
        </Pilihan>
        <Pilihan label="Status" name="status" defaultValue={k?.status ?? "BERJALAN"}>
          {DAFTAR_STATUS_KEGIATAN.map((s) => <option key={s} value={s}>{LABEL_STATUS_KEGIATAN[s]}</option>)}
        </Pilihan>
        <Pilihan label="Sumber dana" name="sumberDana" value={sumber} onChange={(e) => setSumber(e.target.value as SumberDana)}>
          <option value="" disabled>Pilih sumber dana</option>
          {DAFTAR_SUMBER_DANA.map((s) => <option key={s} value={s}>{LABEL_SUMBER_DANA[s]}</option>)}
        </Pilihan>
        <Isian label="Jumlah dana (Rp)" name="dana" inputMode="numeric" defaultValue={k ? angka(k.dana) : ""} petunjuk="Tulis 0 bila tanpa dana"
          onBlur={(e) => { const n = e.target.value.replace(/[.\s]/g, ""); if (/^\d+$/.test(n)) e.target.value = angka(Number(n)); }} />
      </div>
      {sumber && dariLembagaLain(sumber) && <Isian label="Nama lembaga pemberi dana" name="namaPendana" defaultValue={k?.namaPendana ?? ""} maxLength={150} />}
      <Pilihan label="Ketua" name="ketuaId" value={ketua} onChange={(e) => setKetua(e.target.value)}>
        <option value="">Bukan dosen prodi ini</option>
        {dosen.map((d) => <option key={d.dosenId} value={d.dosenId}>{d.nama}</option>)}
      </Pilihan>
      <Kelompok label="Dosen anggota" name="anggota" petunjuk="Semua dosen di tim bisa membuka dan meng-upload dokumennya, termasuk yang rahasia">
        {dosen.filter((d) => d.dosenId !== ketua).map((d) => (
          <Centang key={d.dosenId} name="anggota" value={d.dosenId} label={d.nama}
            defaultChecked={k ? k.dosen.some((x) => x.dosenId === d.dosenId) : d.dosenId === pilihan.saya && !admin} />
        ))}
      </Kelompok>
      <IsianMahasiswa awal={k?.mahasiswa ?? []} pilihan={pilihan.mahasiswa} />
    </Formulir>
  );
}

type Mhs = PilihanAnggota["mahasiswa"][number] & { peran?: string | null };
function IsianMahasiswa({ awal, pilihan }: { awal: Mhs[]; pilihan: Mhs[] }) {
  const [ikut, setIkut] = useState(awal);
  const [terpilih, setTerpilih] = useState("");
  const sisa = pilihan.filter((m) => !ikut.some((x) => x.mahasiswaId === m.mahasiswaId));
  return (
    <Kelompok label="Mahasiswa yang terlibat" name="mahasiswa">
      {ikut.length > 0 && (
        <ul className="mb-3 border-t border-garis">
          {ikut.map((m) => (
            <li key={m.mahasiswaId} className="border-b border-garis py-3">
              <input type="hidden" name="mahasiswaId" value={m.mahasiswaId} />
              <div className="mb-2 flex items-center justify-between gap-4">
                <span><span className="font-semibold">{m.nama}</span> <span className="text-redup">({m.nim})</span></span>
                <button type="button" className="tautan min-h-8" aria-label={`Hapus ${m.nama} dari tim`}
                  onClick={() => setIkut(ikut.filter((x) => x !== m))}>Hapus</button>
              </div>
              <input name={`peran-${m.mahasiswaId}`} aria-label={`Kegiatan ${m.nama}`} defaultValue={m.peran ?? ""} maxLength={300} className="isian"
                placeholder="Kegiatannya, misalnya judul tugas akhir" />
            </li>
          ))}
        </ul>
      )}
      {sisa.length > 0 ? (
        <div className="flex gap-3">
          <select aria-label="Pilih mahasiswa" className="isian" value={terpilih} onChange={(e) => setTerpilih(e.target.value)}>
            <option value="">Pilih mahasiswa</option>
            {sisa.map((m) => <option key={m.mahasiswaId} value={m.mahasiswaId}>{m.nama} ({m.nim})</option>)}
          </select>
          <button type="button" className="tombol tombol-biasa" disabled={!terpilih}
            onClick={() => { setIkut([...ikut, sisa.find((m) => m.mahasiswaId === terpilih)!]); setTerpilih(""); }}>Tambahkan</button>
        </div>
      ) : ikut.length === 0 && <p className="text-redup">Belum ada mahasiswa yang terdaftar.</p>}
    </Kelompok>
  );
}
