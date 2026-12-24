import { berisiOrang, type DefinisiIsian, type FormulirSurat as DataFormulir, type NilaiIsian, type SuratRinci } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Bungkus, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pilihan, useKabar } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { useRuang } from "../../../lib/arsip.ts";
import { opsiFormulirSurat, opsiPerbaikan, opsiPilihanSurat, segarkanSurat } from "../../../lib/surat.ts";

const namaDaftar = (ruang: string) => (ruang === "/portal/admin" ? "Persuratan" : "Surat");

export function PilihJenisSurat() {
  const q = useQuery(opsiPilihanSurat);
  const ruang = useRuang();
  return (
    <Halaman judul="Surat apa yang diperlukan?" kembali={{ ke: `${ruang}/surat`, label: namaDaftar(ruang) }}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : q.data.length === 0 ? (
        <p className="text-redup">
          {ruang === "/portal/admin"
            ? <>Belum ada jenis surat yang siap dipakai. Upload template-nya di <Link to="/portal/admin/pengaturan/jenis-surat" className="tautan">Pengaturan, Jenis surat</Link>.</>
            : "Belum ada surat yang bisa diajukan lewat portal. Hubungi admin prodi bila memerlukannya sekarang."}
        </p>
      ) : (
        <ul className="border-t border-garis">
          {q.data.map((j) => (
            <li key={j.id} className="border-b border-garis">
              <Link to={j.id} className="group -mx-2 flex items-center justify-between gap-5 px-2 py-4 hover:bg-kabut">
                <span><span className="block font-semibold">{j.nama}</span>{j.keterangan && <span className="block text-redup">{j.keterangan}</span>}</span>
                <ChevronRight aria-hidden className="size-6 shrink-0 text-biru" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Halaman>
  );
}

/** Mengajukan surat baru, atau memperbaiki yang dikembalikan bila alamatnya memuat id surat. */
export function FormulirSurat() {
  const { jenisId = "", id = "" } = useParams();
  const ruang = useRuang();
  const baru = useQuery({ ...opsiFormulirSurat(jenisId), enabled: !!jenisId });
  // Isian yang sedang diketik tidak boleh tertimpa penyegaran data
  const lama = useQuery({ ...opsiPerbaikan(id), enabled: !!id, staleTime: 0, refetchOnWindowFocus: false });
  const q = id ? lama : baru;
  const kembali = id ? { ke: `${ruang}/surat/${id}`, label: "Batal memperbaiki" } : { ke: `${ruang}/surat/baru`, label: "Pilih surat lain" };
  return (
    <Halaman judul={q.data?.jenis.nama ?? "Surat"} kembali={kembali}>
      {q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : !q.data || (id && lama.isFetching) ? <Memuat />
        : <Isi key={id || jenisId} f={q.data} id={id} nilai={lama.data?.nilai} catatan={lama.data?.catatan} ruang={ruang} batal={id ? kembali.ke : `${ruang}/surat`} />}
    </Halaman>
  );
}

function Isi({ f, id, nilai, catatan, ruang, batal }: {
  f: DataFormulir; id: string; nilai?: Record<string, NilaiIsian>; catatan?: string | null; ruang: string; batal: string;
}) {
  const pergi = useNavigate();
  const kabar = useKabar();
  return (
    <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
      <Formulir
        className="max-w-2xl min-w-0"
        tombol={id ? "Ajukan lagi" : "Ajukan surat"}
        batal={<Link to={batal} className="tombol tombol-biasa">Batal</Link>}
        kirim={async (data) => {
          const isian = Object.fromEntries(f.isian.map((d) => [d.kode, berisiOrang(d.tipe) ? data.getAll(`isian.${d.kode}`) : (data.get(`isian.${d.kode}`) ?? "")]));
          const s = id ? await api<SuratRinci>(`/surat/${id}`, "PUT", { isian }) : await api<SuratRinci>("/surat", "POST", { jenisId: f.jenis.id, isian });
          await segarkanSurat();
          kabar("Surat diajukan");
          void pergi(`${ruang}/surat/${s.id}`, { replace: true });
        }}
      >
        {f.isian.map((d) => <SatuIsian key={d.kode} d={d} f={f} nilai={nilai?.[d.kode]} />)}
        {f.isian.length === 0 && <p>Tidak ada yang perlu diisi. Surat ini memakai data profil Anda.</p>}
      </Formulir>
      <aside className="self-start bg-kabut p-6">
        {catatan ? (
          <><h2 className="mb-2">Yang perlu diperbaiki</h2><p className="break-words whitespace-pre-line">{catatan}</p></>
        ) : (
          <>
            <h2 className="mb-2">Setelah diajukan</h2>
            <p>Kaprodi memeriksa isiannya, lalu surat diberi nomor dan ditandatangani. File surat bisa di-download dari portal setelah terbit.</p>
            <p className="mt-3 text-redup">Nama, NIM atau NIDN, dan semester diambil dari data Anda, jadi tidak perlu ditulis lagi.</p>
          </>
        )}
      </aside>
    </div>
  );
}

function SatuIsian({ d, f, nilai }: { d: DefinisiIsian; f: DataFormulir; nilai?: NilaiIsian }) {
  const sama = { name: `isian.${d.kode}`, label: d.wajib ? d.label : `${d.label} (opsional)`, petunjuk: d.petunjuk ?? undefined };
  const awal = typeof nilai === "string" ? nilai : "";
  if (berisiOrang(d.tipe)) return <PilihOrang {...sama} pilihan={d.tipe === "DOSEN" ? f.dosen : f.mahasiswa} awal={Array.isArray(nilai) ? nilai : null} sebutan={d.tipe === "DOSEN" ? "dosen" : "mahasiswa"} />;
  if (d.tipe === "PARAGRAF")
    return <Bungkus {...sama}>{(p) => <textarea {...p} name={sama.name} rows={4} maxLength={2000} defaultValue={awal} className="isian" />}</Bungkus>;
  if (d.tipe === "PILIHAN" || d.tipe === "KEGIATAN") {
    const pilihan = d.tipe === "PILIHAN" ? d.pilihan.map((p) => ({ id: p, judul: p })) : f.kegiatan;
    return (
      <Pilihan {...sama} defaultValue={pilihan.some((p) => p.id === awal) ? awal : ""}
        petunjuk={d.tipe === "KEGIATAN" && !pilihan.length ? "Belum ada penelitian atau PkM yang mencantumkan nama Anda" : sama.petunjuk}>
        <option value="">Pilih salah satu</option>
        {pilihan.map((p) => <option key={p.id} value={p.id}>{p.judul}</option>)}
      </Pilihan>
    );
  }
  return <Isian {...sama} defaultValue={awal} maxLength={250} {...(d.tipe === "TANGGAL" ? { type: "date", className: "isian sm:w-56" } : d.tipe === "ANGKA" ? { inputMode: "decimal", className: "isian sm:w-56" } : {})} />;
}

/** Urutan memilih dipertahankan, karena begitulah nama tercetak di surat. */
function PilihOrang({ name, label, petunjuk, pilihan, awal, sebutan }: {
  name: string; label: string; petunjuk?: string; pilihan: DataFormulir["dosen"]; awal: string[] | null; sebutan: string;
}) {
  const [ikut, setIkut] = useState(() => (awal ? awal.filter((id) => pilihan.some((p) => p.id === id)) : pilihan.filter((p) => p.saya).map((p) => p.id)));
  const [terpilih, setTerpilih] = useState("");
  const sisa = pilihan.filter((p) => !ikut.includes(p.id));
  return (
    <Kelompok {...{ label, name, petunjuk }}>
      {ikut.length > 0 && (
        <ol className="mb-3 border-t border-garis">
          {ikut.map((id, i) => {
            const { nama } = pilihan.find((p) => p.id === id)!;
            return (
              <li key={id} className="flex min-h-12 items-center justify-between gap-4 border-b border-garis py-1.5">
                <input type="hidden" name={name} value={id} />
                <span>{i + 1}. {nama}</span>
                <button type="button" className="tautan min-h-8" aria-label={`Hapus ${nama}`} onClick={() => setIkut(ikut.filter((x) => x !== id))}>Hapus</button>
              </li>
            );
          })}
        </ol>
      )}
      {sisa.length > 0 && (
        <div className="flex gap-3">
          <select aria-label={`Pilih ${sebutan}`} className="isian" value={terpilih} onChange={(e) => setTerpilih(e.target.value)}>
            <option value="">Pilih {sebutan}</option>
            {sisa.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
          </select>
          <button type="button" className="tombol tombol-biasa" disabled={!terpilih}
            onClick={() => { setIkut([...ikut, terpilih]); setTerpilih(""); }}>Tambahkan</button>
        </div>
      )}
    </Kelompok>
  );
}
