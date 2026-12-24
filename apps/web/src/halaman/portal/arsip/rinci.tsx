import {
  BISA_DITAMPILKAN, DAFTAR_AKSES, type DokumenRinci, keteranganAkses, LABEL_AKSES, LABEL_KEGIATAN, LABEL_MEDIA, LABEL_STATUS_VERSI, labelKelas,
  namaTahunAkademik, ukuranFile, type VersiRinci,
} from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import {
  type Asal, Bungkus, Centang, Dialog, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pemberitahuan, Pilihan, useKabar,
} from "../../../komponen/dasar.tsx";
import { jenisDokumen, LabelStatus, Petak } from "../../../komponen/dokumen.tsx";
import { DialogUpload, IsianPublikasi } from "../../../komponen/upload.tsx";
import { api, GalatPermintaan } from "../../../lib/api.ts";
import {
  jalurKegiatan, opsiAntrean, opsiDaftarKegiatan, opsiDaftarKelas, opsiDokumen, opsiKriteria, opsiSemester, segarkanArsip, useRuang,
} from "../../../lib/arsip.ts";
import { BUKTI, opsiBukti } from "../../../lib/bukti.ts";
import { waktu } from "../../../lib/format.ts";
import { namaSemester } from "../../../lib/semester.ts";

const alamatFile = (v: { id: string }) => `/api/v1/versi/${v.id}/file`;
function TombolFile({ v, utama }: { v: VersiRinci; utama?: boolean }) {
  const tampil = BISA_DITAMPILKAN.has(v.mime);
  const gaya = `tombol ${utama ? "tombol-utama" : "tombol-biasa"}`;
  return (
    <>
      {tampil && <a href={`${alamatFile(v)}?tampil=1`} target="_blank" rel="noreferrer" className={gaya} aria-label={`Buka file versi ${v.nomor}`}>Buka file</a>}
      <a href={alamatFile(v)} className={tampil ? "tombol tombol-biasa" : gaya} aria-label={`Download versi ${v.nomor}`}>Download</a>
    </>
  );
}

type JenisDialog = "elemen" | "versi" | "ubah" | "pakai" | "hapus" | "kembalikan";

export function RinciDokumen() {
  const { id = "" } = useParams();
  const q = useQuery(opsiDokumen(id));
  const ruang = useRuang();
  const asal = (useLocation().state as { asal?: Asal } | null)?.asal ?? { ke: `${ruang}/arsip`, label: "Semua dokumen" };
  if (q.isPending) return <Halaman judul="Dokumen" kembali={asal}><Memuat /></Halaman>;
  if (q.isError)
    return <Halaman judul="Dokumen tidak bisa dibuka" kembali={asal}><GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /></Halaman>;
  return <Isi d={q.data} asal={asal} />;
}

function Isi({ d, asal }: { d: DokumenRinci; asal: Asal }) {
  const ruang = useRuang();
  const admin = ruang === "/portal/admin";
  const kabar = useKabar();
  const pergi = useNavigate();
  const [dialog, setDialog] = useState<JenisDialog | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const tutup = () => setDialog(null);
  const batal = <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>;
  const v = d.versiSemua[0]!;
  const tempat = tempatDokumen(d, ruang);

  const kirim = async (jalur: string, metode: string, isi: unknown, pesan: string) => {
    await api(jalur, metode, isi);
    await segarkanArsip();
    tutup();
    kabar(pesan);
  };
  const jalankan = async (kerja: () => Promise<unknown>) => {
    setSibuk(true);
    setGalat(null);
    try {
      await kerja();
    } catch (e) {
      setGalat((e as Error).message);
      void segarkanArsip();
    } finally {
      setSibuk(false);
    }
  };
  const putuskan = async (isi: object, pesan: string) => {
    await kirim(`/admin/versi/${v.id}/putusan`, "POST", isi, pesan);
    if (asal.ke === opsiAntrean.halaman) void pergi(asal.ke);
  };

  const tombolVersi = (utama = false) =>
    d.bolehKelola && !d.dariSurat && <button className={`tombol ${utama ? "tombol-utama" : "tombol-biasa"}`} onClick={() => setDialog("versi")}>Upload versi baru</button>;
  const KEADAAN: Record<typeof v.status, { teks: ReactNode; aksi: ReactNode }> = {
    DRAF: {
      teks: "Draf ini belum diajukan, jadi belum dihitung sebagai dokumen masuk.",
      aksi: (
        <>
          <button className="tombol tombol-utama" disabled={sibuk}
            onClick={() => void jalankan(() => kirim(`/dokumen/${d.id}/ajukan`, "POST", undefined, "Dokumen diajukan untuk diperiksa"))}>
            Ajukan untuk diperiksa
          </button>
          {tombolVersi()}
        </>
      ),
    },
    DIAJUKAN: admin ? {
      teks: "Buka filenya di bawah, lalu verifikasi atau kembalikan dengan catatan.",
      aksi: (
        <>
          <button className="tombol tombol-utama" disabled={sibuk}
            onClick={() => void jalankan(() => putuskan({ putusan: "VERIFIKASI" }, "Dokumen terverifikasi"))}>
            Verifikasi
          </button>
          <button className="tombol tombol-biasa" onClick={() => setDialog("kembalikan")}>Kembalikan</button>
        </>
      ),
    } : { teks: "Admin prodi akan memeriksa versi ini. Bila ada yang keliru, upload versi baru.", aksi: tombolVersi() },
    DIKEMBALIKAN: {
      teks: <><strong>{v.pemeriksa}:</strong> <span className="whitespace-pre-line">{v.catatan}</span></>,
      aksi: tombolVersi(true),
    },
    TERVERIFIKASI: {
      teks: d.dariSurat ? <>Salinan <Link to={`/portal/admin/surat/${d.dariSurat.id}`} className="tautan">surat{d.dariSurat.nomor && ` nomor ${d.dariSurat.nomor}`}</Link>. Bila file suratnya diganti, salinan ini ikut diperbarui.</>
        : v.pemeriksa && v.diperiksaPada ? `Diperiksa ${v.pemeriksa} pada ${waktu(v.diperiksaPada)}.` : "",
      aksi: !d.dariSurat && (
        <>
          {tombolVersi()}
          {admin && <button className="tombol tombol-biasa" onClick={() => setDialog("kembalikan")}>Kembalikan</button>}
        </>
      ),
    },
  };

  return (
    <Halaman
      judul={d.judul}
      kembali={asal}
      ket={jenisDokumen(d)}
      aksi={d.bolehKelola && <button className="tombol tombol-terang" onClick={() => setDialog("ubah")}>Ubah info</button>}
    >
      <div className="grid gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
        <div className="min-w-0 space-y-10">
          {d.bolehKelola ? (
            <section aria-label="Status" className="flex gap-4">
              <Petak status={v.status} />
              <div className="min-w-0 space-y-4">
                <div>
                  <h2>{LABEL_STATUS_VERSI[v.status]}</h2>
                  <p className="break-words">{KEADAAN[v.status].teks}</p>
                  {d.versiSah && d.versiSah !== v.nomor && <p className="text-redup">Versi {d.versiSah} tetap berlaku sampai versi ini diverifikasi.</p>}
                </div>
                {galat && <Pemberitahuan>{galat}</Pemberitahuan>}
                {KEADAAN[v.status].aksi && <div className="flex flex-wrap gap-3">{KEADAAN[v.status].aksi}</div>}
              </div>
            </section>
          ) : (
            <section aria-label="File" className="flex flex-wrap gap-3"><TombolFile v={v} utama /></section>
          )}
          <section>
            <h2 className="mb-3">{d.versiSemua.length > 1 ? "Semua versi" : "File"}</h2>
            <ul className="border-t border-garis">
              {d.versiSemua.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-garis py-4">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="flex flex-wrap items-center gap-x-4">
                      <span className="font-semibold">Versi {x.nomor}</span>
                      {d.bolehKelola && d.versiSemua.length > 1 && <LabelStatus status={x.status} />}
                    </p>
                    <p className="break-words">{x.namaAsli} <span className="text-redup">({ukuranFile(x.ukuran)})</span></p>
                    <p className="text-redup">{x.pengupload}, {waktu(x.waktu)}</p>
                    {x.catatan && x.id !== v.id && <p className="mt-1 whitespace-pre-line text-redup">Catatan: {x.catatan}</p>}
                  </div>
                  {d.bolehKelola && <div className="flex gap-2"><TombolFile v={x} /></div>}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="space-y-6 self-start bg-kabut p-6">
          {ruang !== "/portal/mahasiswa" && (
            <Info label="Tingkat akses"><span className="font-semibold">{LABEL_AKSES[d.akses]}</span>. {keteranganAkses(d.akses, d.jenis.modul, d.untukMahasiswa)}.</Info>
          )}
          {d.dosenLain.length ? (
            <Info label="Dosen yang tercantum"><ul>{[d.pemilik, ...d.dosenLain].map((x) => <li key={x}>{x}</li>)}</ul></Info>
          ) : <Info label="Pemilik">{d.pemilik}</Info>}
          {d.tautan && (
            <Info label="Link"><a href={d.tautan} target="_blank" rel="noreferrer" className="tautan break-all">{d.tautan.replace(/^https?:\/\//, "")}</a></Info>
          )}
          {tempat && (
            <Info label={tempat.isi.length > 1 ? `Dipakai di ${tempat.isi.length} ${tempat.sebutan}` : tempat.label}>
              <ul className="space-y-2">
                {tempat.isi.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      {t.ke && d.bolehKelola ? <Link to={t.ke} className="tautan">{t.nama}</Link> : t.nama}
                      {t.ket && <span className="block text-redup">{t.ket}</span>}
                    </span>
                    {d.bolehKelola && tempat.isi.length > 1 && (
                      <button className="tautan shrink-0" disabled={sibuk} aria-label={`Lepas dari ${t.nama}`}
                        onClick={() => void jalankan(() => kirim(`/dokumen/${d.id}/${tempat.jalur}/${t.id}`, "DELETE", undefined, `Dokumen dilepas dari ${tempat.sebutan}`))}>
                        Lepas
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {d.bolehKelola && <button className="tautan mt-2 min-h-8" onClick={() => setDialog("pakai")}>Pakai di {tempat.sebutan} lain</button>}
            </Info>
          )}
          {ruang !== "/portal/mahasiswa" && d.kriteria.length > 0 && (
            <Info label="Kriteria akreditasi">
              <ul>{d.kriteria.map((k) => <li key={k.nomor}>{k.nomor}. {k.nama}</li>)}</ul>
            </Info>
          )}
          {d.publikasi?.media && (
            <Info label="Publikasi">{LABEL_MEDIA[d.publikasi.media]}{d.publikasi.tahunTerbit && `, ${namaTahunAkademik(d.publikasi.tahunTerbit)}`}</Info>
          )}
          {ruang !== "/portal/mahasiswa" && (admin || d.elemen.length > 0) && (
            <Info label="Bukti untuk elemen akreditasi">
              <ul className="space-y-1">
                {d.elemen.map((e) => <li key={e.nomor}>{admin ? <Link to={`${BUKTI}/${e.nomor}`} className="tautan">{e.nomor}. {e.nama}</Link> : `${e.nomor}. ${e.nama}`}</li>)}
              </ul>
              {admin && <button className="tautan mt-2 min-h-8" onClick={() => setDialog("elemen")}>{d.elemen.length ? "Tambah elemen lain" : "Pilih elemen"}</button>}
            </Info>
          )}
          {d.bolehKelola && <button className="tombol tombol-bahaya" onClick={() => setDialog("hapus")}>Hapus dokumen</button>}
        </aside>
      </div>

      {dialog === "versi" && <DialogUpload tujuan={{ dokumenId: d.id, nomorBerikut: v.nomor + 1 }} tutup={tutup} />}
      {dialog === "kembalikan" && (
        <Dialog judul="Kembalikan untuk diperbaiki" tutup={tutup}>
          <Formulir tombol="Kembalikan" batal={batal}
            kirim={(f) => putuskan({ putusan: "KEMBALIKAN", catatan: f.get("catatan") }, "Dokumen dikembalikan")}>
            <Bungkus label="Yang perlu diperbaiki" name="catatan" petunjuk={`Catatan ini dibaca ${d.pemilik}`}>
              {(p) => <textarea {...p} name="catatan" rows={4} maxLength={2000} className="isian" />}
            </Bungkus>
          </Formulir>
        </Dialog>
      )}
      {dialog === "hapus" && (
        <Dialog judul="Hapus dokumen ini?" tutup={tutup}>
          <Formulir tombol="Hapus dokumen" batal={batal} kirim={async () => {
            await api(`/dokumen/${d.id}`, "DELETE");
            void pergi(asal.ke, { replace: true });
            kabar("Dokumen dipindahkan ke tempat sampah");
            await segarkanArsip();
          }}>
            <p>
              Semua versinya pindah ke tempat sampah{tempat && tempat.isi.length > 1 && ` dan hilang dari ${tempat.isi.length} ${tempat.sebutan}`}.
              Admin prodi masih bisa memulihkannya.
            </p>
          </Formulir>
        </Dialog>
      )}
      {dialog === "ubah" && <DialogUbah d={d} admin={admin} kirim={kirim} tutup={tutup} batal={batal} />}
      {dialog === "elemen" && <DialogElemen d={d} kirim={kirim} tutup={tutup} batal={batal} />}
      {dialog === "pakai" && <DialogPakai d={d} kirim={kirim} tutup={tutup} batal={batal} />}
    </Halaman>
  );
}

/** Kelas atau kegiatan yang memakai dokumen ini. Dokumen dosen dan prodi berdiri sendiri. */
function tempatDokumen(d: DokumenRinci, ruang: string) {
  if (d.jenis.modul === "KELAS")
    return {
      jalur: "kelas", label: "Kelas", sebutan: "kelas",
      isi: d.kelas.map((k) => ({
        id: k.id, nama: k.label, ket: namaSemester(k.semester),
        ke: ruang === "/portal/mahasiswa" ? null : `${ruang}/${ruang === "/portal/admin" ? "perkuliahan" : "pengajaran"}/${k.id}`,
      })),
    };
  const jenis = d.jenis.modul;
  if (jenis !== "PENELITIAN" && jenis !== "PKM") return null;
  return {
    jalur: "kegiatan", label: LABEL_KEGIATAN[jenis], sebutan: jenis === "PKM" ? "PkM" : "penelitian",
    isi: d.kegiatan.map((k) => ({ id: k.id, nama: k.judul, ket: null, ke: `${jalurKegiatan(ruang, jenis)}/${k.id}` })),
  };
}

const Info = ({ label, children }: { label: string; children: ReactNode }) => (
  <section><h2 className="mb-1 font-sans! text-lg! font-semibold! text-redup">{label}</h2><div className="break-words">{children}</div></section>
);

interface PropsDialog {
  d: DokumenRinci;
  kirim: (jalur: string, metode: string, isi: unknown, pesan: string) => Promise<void>;
  tutup: () => void;
  batal: ReactNode;
}
function DialogUbah({ d, admin, kirim, tutup, batal }: PropsDialog & { admin: boolean }) {
  const kriteria = useQuery({ ...opsiKriteria, enabled: admin });
  const semester = useQuery({ ...opsiSemester, enabled: !!d.semester });
  const [akses, setAkses] = useState(d.akses);
  const jadiPublik = akses === "PUBLIK" && d.akses !== "PUBLIK";
  return (
    <Dialog judul="Ubah info dokumen" tutup={tutup}>
      <Formulir tombol="Simpan perubahan" batal={batal} kirim={async (f) => {
        if (jadiPublik && !f.has("yakinPublik"))
          throw new GalatPermintaan(422, "BELUM_YAKIN", "Centang dulu pernyataan bahwa dokumen ini aman dibuka untuk umum.");
        await kirim(`/dokumen/${d.id}`, "PATCH", {
          judul: f.get("judul"), akses, tautan: f.get("tautan"),
          ...(d.publikasi && { mediaPublikasi: f.get("mediaPublikasi"), tahunTerbit: f.get("tahunTerbit") }),
          ...(semester.data && { semesterId: f.get("semesterId") }), ...(kriteria.data && { kriteria: f.getAll("kriteria") }),
        }, "Perubahan tersimpan");
      }}>
        <Isian label="Judul" name="judul" defaultValue={d.judul} maxLength={180} />
        {d.semester && semester.data && (
          <Pilihan label="Semester" name="semesterId" defaultValue={d.semester.id}>
            {semester.data.map((s) => <option key={s.id} value={s.id}>{namaSemester(s)}</option>)}
          </Pilihan>
        )}
        <Isian label="Link atau DOI (opsional)" name="tautan" inputMode="url" defaultValue={d.tautan ?? ""} maxLength={480}
          petunjuk="Untuk artikel, video, atau halaman lain yang berkaitan" />
        {d.publikasi && <IsianPublikasi awal={d.publikasi} />}
        {d.aksesDikunci ? (
          <p className="text-redup">Tingkat akses selalu rahasia untuk jenis {d.jenis.nama}.</p>
        ) : (
          <Kelompok label="Tingkat akses" name="akses">
            {DAFTAR_AKSES.filter((a) => a !== "PUBLIK" || (admin && !d.dariSurat) || d.akses === "PUBLIK").map((a) => (
              <label key={a} className="flex items-start gap-2.5 py-1.5">
                <input type="radio" name="akses" value={a} checked={akses === a} onChange={() => setAkses(a)} className="mt-1 size-5 shrink-0 accent-biru" />
                <span>{LABEL_AKSES[a]}<span className="block text-[0.9375rem] text-redup">{keteranganAkses(a, d.jenis.modul, d.untukMahasiswa)}</span></span>
              </label>
            ))}
          </Kelompok>
        )}
        {jadiPublik && (
          <div className="bg-kabut px-4 py-2">
            <Centang name="yakinPublik" value="ya" label="Dokumen ini boleh dibaca siapa saja, termasuk di luar kampus"
              ket="Sudah saya periksa: tidak ada nilai, NIM, tanda tangan, atau data pribadi lain di dalamnya. Setelah terverifikasi, dokumen ini muncul di halaman Dokumen website" />
          </div>
        )}
        {kriteria.data && (
          <Kelompok label="Kriteria akreditasi" name="kriteria" className="grid gap-x-4 sm:grid-cols-2">
            {kriteria.data.map((k) => (
              <Centang key={k.nomor} name="kriteria" value={k.nomor} label={`${k.nomor}. ${k.nama}`} defaultChecked={d.kriteria.some((x) => x.nomor === k.nomor)} />
            ))}
          </Kelompok>
        )}
      </Formulir>
    </Dialog>
  );
}

/** Kaitan tambahan, di luar yang sudah mengikuti jenis dokumennya. Dilepas dari halaman elemennya. */
function DialogElemen({ d, kirim, tutup, batal }: PropsDialog) {
  const q = useQuery(opsiBukti);
  const sudah = new Set(d.elemen.map((e) => e.nomor));
  return (
    <Dialog judul="Jadikan bukti elemen lain" tutup={tutup}>
      {q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : !q.data ? <Memuat /> : (
        <Formulir tombol="Jadikan bukti" batal={batal} kirim={(f) => kirim(`/admin/bukti/${f.get("elemen")}/dokumen`, "POST", { dokumenId: d.id }, "Dokumen ditambahkan sebagai bukti")}>
          <Pilihan label="Elemen akreditasi" name="elemen" petunjuk="Dihitung sebagai bukti setelah dokumennya terverifikasi">
            {q.data.kriteria.map((k) => (
              <optgroup key={k.nomor} label={`Kriteria ${k.nomor}, ${k.nama}`}>
                {k.elemen.filter((e) => !sudah.has(e.nomor)).map((e) => <option key={e.nomor} value={e.nomor}>{e.nomor}. {e.nama}</option>)}
              </optgroup>
            ))}
          </Pilihan>
        </Formulir>
      )}
    </Dialog>
  );
}

function DialogPakai({ d, kirim, tutup, batal }: PropsDialog) {
  const jenis = d.jenis.modul === "PKM" ? "PKM" : "PENELITIAN";
  const diKelas = d.jenis.modul === "KELAS";
  const kelas = useQuery({ ...opsiDaftarKelas({}), enabled: diKelas });
  const kegiatan = useQuery({ ...opsiDaftarKegiatan(jenis, false), enabled: !diKelas });
  const sebutan = diKelas ? "kelas" : jenis === "PKM" ? "PkM" : "penelitian";
  const sudah = new Set([...d.kelas, ...d.kegiatan].map((x) => x.id));
  const pilihan = (
    diKelas
      ? kelas.data?.map((k) => ({ id: k.id, nama: `${labelKelas(k)}, ${namaSemester(k.semester)}` }))
      : kegiatan.data?.map((k) => ({ id: k.id, nama: `${k.judul} (${namaTahunAkademik(k.tahunMulai)})` }))
  )?.filter((x) => !sudah.has(x.id));
  const galat = kelas.error ?? kegiatan.error;
  return (
    <Dialog judul={`Pakai di ${sebutan} lain`} tutup={tutup}>
      {galat ? <GagalMemuat galat={galat} ulangi={() => void (diKelas ? kelas : kegiatan).refetch()} /> : !pilihan ? <Memuat /> : pilihan.length === 0 ? (
        <div className="space-y-5"><p>Tidak ada {sebutan} lain yang bisa Anda isi.</p>{batal}</div>
      ) : (
        <Formulir tombol={`Pakai di ${sebutan} ini`} batal={batal}
          kirim={(f) => kirim(`/dokumen/${d.id}/${diKelas ? "kelas" : "kegiatan"}`, "POST", { [diKelas ? "kelasId" : "kegiatanId"]: f.get("tujuan") }, `Dokumen dipakai di ${sebutan} itu`)}>
          <Pilihan label={diKelas ? "Kelas" : LABEL_KEGIATAN[jenis]} name="tujuan" petunjuk={`Perubahan pada dokumen ini berlaku di semua ${sebutan} yang memakainya`}>
            {pilihan.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </Pilihan>
        </Formulir>
      )}
    </Dialog>
  );
}
