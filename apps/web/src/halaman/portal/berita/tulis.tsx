import { type BeritaRinci, type GambarRinci, LABEL_STATUS_BERITA, type Tulisan } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useBlocker, useLocation, useNavigate, useParams } from "react-router";
import {
  type Asal, Bungkus, Centang, Dialog, Formulir, GagalMemuat, Halaman, Isian, Kelompok, Memuat, Pemberitahuan, useKabar,
} from "../../../komponen/dasar.tsx";
import { IsiTulisan } from "../../../komponen/tulisan.tsx";
import { DialogKirimFile } from "../../../komponen/upload.tsx";
import { api } from "../../../lib/api.ts";
import { useRuang } from "../../../lib/arsip.ts";
import { jalurBerita, opsiBerita } from "../../../lib/berita.ts";
import { klienData, useAkun } from "../../../lib/data.ts";
import { tanggal, waktu } from "../../../lib/format.ts";
import { gambarPortal, segarkanWebsite } from "../../../lib/website.ts";

const EditorTulisan = lazy(async () => ({ default: (await import("../../../komponen/editor.tsx")).EditorTulisan }));

/** Menulis, membaca, dan memeriksa satu berita. Alamat ".../baru" untuk berita yang belum pernah disimpan. */
export function HalamanTulisBerita() {
  const { id = "baru" } = useParams();
  const { state } = useLocation() as { state: { asal?: Asal; lanjut?: boolean } | null };
  const daftar = jalurBerita(useRuang());
  const baru = id === "baru";
  const lanjut = !!state?.lanjut; // baru saja disimpan pertama kali, penulisnya masih mengetik
  const q = useQuery({ ...opsiBerita(id), enabled: !baru, refetchOnMount: lanjut ? true : "always", refetchOnWindowFocus: false, refetchOnReconnect: false });
  const b = baru ? null : q.data;
  // Isi lama dari ingatan browser tidak dipakai, supaya orang tidak menyunting versi yang sudah berubah
  const siap = baru || (!!b && (lanjut || q.isFetchedAfterMount));
  return (
    <Halaman judul={baru ? "Tulis berita" : b?.judul ?? "Berita"} kembali={state?.asal ?? { ke: daftar, label: "Berita" }} ket={b && keadaan(b)}
      aksi={b?.status === "TERBIT" && <a href={`/berita/${b.alamat}`} target="_blank" rel="noreferrer" className="tombol tombol-terang">Lihat di website</a>}>
      {siap ? <Isi key={baru || lanjut ? "baru" : id} b={b ?? null} /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Memuat />}
    </Halaman>
  );
}

const keadaan = (b: BeritaRinci) => [
  b.status === "TERBIT" ? `Terbit ${tanggal(b.terbitPada!)}` : b.status === "DIAJUKAN" ? `Menunggu diperiksa sejak ${waktu(b.diajukanPada!)}` : `${LABEL_STATUS_BERITA[b.status]}, disimpan ${waktu(b.diubahPada)}`,
  !b.milikSaya && `ditulis ${b.penulis}`,
].filter(Boolean).join(", ");

type Lalu = "SIMPAN" | "AJUKAN" | "TERBITKAN";
type Tanya = "tarik" | "buang" | "kembalikan" | null;

function Isi({ b }: { b: BeritaRinci | null }) {
  const [mengubah, setMengubah] = useState(false);
  const [tanya, setTanya] = useState<Tanya>(null);
  const kabar = useKabar();
  const pergi = useNavigate();
  const daftar = jalurBerita(useRuang());
  // Kaprodi membaca ajuan dosen dulu, baru mengubahnya bila perlu
  const menulis = !b || (b.bolehUbah && (!b.bolehPutuskan || mengubah));

  const pakai = (baru: BeritaRinci) => {
    klienData.setQueryData(opsiBerita(baru.id).queryKey, baru);
    void segarkanWebsite();
  };
  const putuskan = async (isi: object, pesan: string) => {
    pakai(await api<BeritaRinci>(`/admin/berita/${b!.id}/putusan`, "POST", { ...isi, revisi: b!.revisi }));
    setTanya(null);
    kabar(pesan);
  };
  const batal = <button type="button" className="tombol tombol-biasa" onClick={() => setTanya(null)}>Batal</button>;
  const lain = b && (
    <>
      {b.bolehTarik && <button type="button" className="tombol tombol-biasa" onClick={() => setTanya("tarik")}>{b.status === "TERBIT" ? "Tarik dari website" : "Tarik pengajuan"}</button>}
      {b.bolehBuang && <button type="button" className="tombol tombol-biasa" onClick={() => setTanya("buang")}>Hapus</button>}
    </>
  );
  return (
    <div className="max-w-3xl">
      {b?.status === "DIKEMBALIKAN" && b.catatan && (
        <div className="mb-6 border-l-4 border-bahaya bg-bahaya/8 px-4 py-3">
          <p className="font-semibold">Catatan kaprodi</p>
          <p className="break-words whitespace-pre-line">{b.catatan}</p>
        </div>
      )}
      {menulis ? <Tulis b={b} pakai={pakai} lain={lain} /> : (
        <>
          <Baca b={b} />
          <div className="mt-8 border-t border-garis pt-6">
            {b.bolehPutuskan ? (
              <Formulir tombol="Terbitkan" kirim={() => putuskan({ putusan: "TERBITKAN" }, "Berita terbit di website")}
                batal={<>
                  <button type="button" className="tombol tombol-biasa" onClick={() => setTanya("kembalikan")}>Kembalikan</button>
                  <button type="button" className="tombol tombol-biasa" onClick={() => setMengubah(true)}>Ubah</button>
                </>}>
                <p className="text-redup">Periksa isi dan izin foto sebelum menerbitkan. Pengunjung melihat nama “{b.tertulis}” sebagai penulis.</p>
              </Formulir>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="w-full text-redup">
                  {b.status === "TERBIT" ? "Berita yang sudah terbit hanya bisa diubah kaprodi." : b.status === "DIAJUKAN" ? "Kaprodi sedang memeriksa berita ini. Tarik pengajuannya bila masih ingin mengubah." : "Berita ini masih ditulis dosennya dan belum diajukan."}
                </p>
                {lain}
              </div>
            )}
          </div>
        </>
      )}

      {tanya === "tarik" && b && (
        <Dialog judul={b.status === "TERBIT" ? "Tarik berita ini?" : "Tarik pengajuan?"} tutup={() => setTanya(null)}>
          <Formulir tombol="Tarik" batal={batal} kirim={async () => {
            pakai(await api<BeritaRinci>(`/berita/${b.id}/tarik`, "POST", {}));
            setTanya(null);
            kabar(b.status === "TERBIT" ? "Berita ditarik dari website" : "Pengajuan ditarik");
          }}>
            <p>{b.status === "TERBIT" ? "Berita hilang dari website dan link yang sudah dibagikan tidak bisa dibuka. Isinya tetap tersimpan sebagai draf." : "Berita kembali menjadi draf, dan bisa diajukan lagi kapan saja."}</p>
          </Formulir>
        </Dialog>
      )}
      {tanya === "buang" && b && (
        <Dialog judul="Hapus berita ini?" tutup={() => setTanya(null)}>
          <Formulir tombol="Hapus" batal={batal} kirim={async () => {
            await api(`/berita/${b.id}`, "DELETE");
            setTanya(null);
            kabar("Berita dipindahkan ke tempat sampah");
            await pergi(daftar, { state: { buang: true } });
            klienData.removeQueries({ queryKey: opsiBerita(b.id).queryKey });
            void segarkanWebsite();
          }}>
            <p>Berita pindah ke tempat sampah{b.status === "TERBIT" && " dan hilang dari website"}. Kaprodi bisa memulihkannya.</p>
          </Formulir>
        </Dialog>
      )}
      {tanya === "kembalikan" && (
        <Dialog judul="Kembalikan ke penulis" tutup={() => setTanya(null)}>
          <Formulir tombol="Kembalikan" batal={batal} kirim={(f) => putuskan({ putusan: "KEMBALIKAN", catatan: f.get("catatan") }, "Berita dikembalikan ke penulis")}>
            <Bungkus label="Apa yang perlu diperbaiki?" name="catatan">
              {(p) => <textarea {...p} name="catatan" rows={4} maxLength={1000} className="isian" />}
            </Bungkus>
          </Formulir>
        </Dialog>
      )}
    </div>
  );
}

function Baca({ b }: { b: BeritaRinci }) {
  return (
    <article>
      {b.sampul && <img src={gambarPortal(b.sampul.id)} alt={b.sampul.alt} width={b.sampul.lebar} height={b.sampul.tinggi} className="mb-6 aspect-[16/9] w-full rounded-kotak object-cover" />}
      {b.ringkasan && <p className="mb-6 text-xl">{b.ringkasan}</p>}
      <IsiTulisan isi={b.isi} gambar={gambarPortal} />
    </article>
  );
}

const KOSONG: Tulisan = { type: "doc", content: [{ type: "paragraph" }] };
function Tulis({ b, pakai, lain }: { b: BeritaRinci | null; pakai: (b: BeritaRinci) => void; lain: React.ReactNode }) {
  const kabar = useKabar();
  const pergi = useNavigate();
  const daftar = jalurBerita(useRuang());
  const kaprodi = useAkun().peran.includes("ADMIN");
  const terbit = b?.status === "TERBIT";
  const isi = useRef<Tulisan>(b?.isi ?? KOSONG);
  // Diambil saat isian dipasang, bukan dari data yang mungkin dimuat ulang di belakang layar
  const revisi = useRef(b?.revisi ?? 0);
  const ref = useRef<HTMLDivElement>(null);
  const [sampul, setSampul] = useState<GambarRinci | null>(b?.sampul ?? null);
  const [memilih, setMemilih] = useState(false);
  const [ringkasan, setRingkasan] = useState(b?.ringkasan ?? "");

  // Dihitung, bukan ya atau tidak, supaya yang diketik selama menyimpan tetap dianggap belum tersimpan
  const ubahan = useRef(0);
  const tersimpan = useRef(0);
  const [kotor, setKotor] = useState(false);
  const tandai = () => { ubahan.current++; setKotor(true); };
  const penahan = useBlocker(({ nextLocation }) => ubahan.current !== tersimpan.current && !nextLocation.state?.buang && !nextLocation.state?.lanjut);
  useEffect(() => {
    if (!kotor) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", tahan);
    return () => removeEventListener("beforeunload", tahan);
  }, [kotor]);

  async function simpan(f: FormData, lalu: Lalu, pindah = true) {
    const dikirim = ubahan.current;
    const hasil = await api<BeritaRinci>(b ? `/berita/${b.id}` : "/berita", b ? "PUT" : "POST", {
      judul: f.get("judul"), ringkasan, isi: isi.current, sampulId: sampul?.id ?? null, sampulAlt: f.get("sampulAlt") ?? "",
      atasNamaProdi: f.get("atasNamaProdi") === "ya", lalu, revisi: revisi.current,
    });
    revisi.current = hasil.revisi;
    tersimpan.current = dikirim;
    setKotor(ubahan.current !== dikirim);
    pakai(hasil);
    kabar(lalu === "TERBITKAN" ? "Berita terbit di website" : lalu === "AJUKAN" ? "Berita diajukan ke kaprodi" : terbit ? "Perubahan tampil di website" : b?.status === "DIAJUKAN" ? "Perubahan tersimpan" : "Draf tersimpan");
    if (!b && pindah) await pergi(`${daftar}/${hasil.id}`, { replace: true, state: { lanjut: true } });
  }
  const utama: Lalu = terbit ? "SIMPAN" : kaprodi ? "TERBITKAN" : "AJUKAN";
  const label = { SIMPAN: "Simpan perubahan", TERBITKAN: "Terbitkan", AJUKAN: "Ajukan ke kaprodi" }[utama];
  // Enter di isian satu baris biasanya berarti "lanjut", bukan "terbitkan"
  const tahanEnter = (e: React.KeyboardEvent) => e.key === "Enter" && e.preventDefault();

  return (
    <div ref={ref}>
      <Formulir tombol={label}
        kirim={(f) => simpan(f, (f.get("lalu") as Lalu | null) ?? utama)}
        batal={<>
          {!terbit && <button name="lalu" value="SIMPAN" className="tombol tombol-biasa">{b?.status === "DIAJUKAN" ? "Simpan saja" : "Simpan draf"}</button>}
          {lain}
          {kotor && <span role="status" className="self-center text-redup">Ada perubahan yang belum disimpan</span>}
        </>}>
        <Isian label="Judul" name="judul" defaultValue={b?.judul} maxLength={160} onChange={tandai} onKeyDown={tahanEnter} petunjuk={b?.alamat ? "Alamat link tetap sama walaupun judulnya diubah" : undefined} />
        <Bungkus label="Ringkasan" name="ringkasan" petunjuk={`${ringkasan.length} dari 300 karakter. Tampil di daftar berita dan saat link dibagikan`}>
          {(p) => <textarea {...p} rows={3} maxLength={300} value={ringkasan} className="isian" onChange={(e) => { setRingkasan(e.target.value); tandai(); }} />}
        </Bungkus>
        <Kelompok label="Foto utama (opsional)" name="sampulId">
          {sampul && <img src={gambarPortal(sampul.id, true)} alt="Foto utama yang dipilih" width={sampul.lebar} height={sampul.tinggi} className="mb-3 aspect-[16/9] w-full max-w-md rounded-kotak object-cover" />}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="tombol tombol-biasa" onClick={() => setMemilih(true)}>{sampul ? "Ganti foto" : "Pilih foto"}</button>
            {sampul && <button type="button" className="tombol tombol-biasa" onClick={() => { setSampul(null); tandai(); }}>Hapus foto</button>}
          </div>
        </Kelompok>
        {sampul && <Isian label="Apa yang terlihat di foto utama?" name="sampulAlt" defaultValue={b?.sampul?.alt} maxLength={250} onChange={tandai} onKeyDown={tahanEnter} petunjuk="Dibacakan untuk pengunjung yang tidak bisa melihat foto" />}
        <Kelompok label="Isi berita" name="isi">
          <Suspense fallback={<Memuat />}>
            <EditorTulisan awal={isi.current} label="Isi berita" ubah={(t) => { isi.current = t; tandai(); }} />
          </Suspense>
        </Kelompok>
        <Centang name="atasNamaProdi" value="ya" defaultChecked={b?.atasNamaProdi} onChange={tandai} label="Terbitkan atas nama prodi"
          ket={b && !b.milikSaya ? "Bila tidak dicentang, nama penulis tampil selama profil website-nya menyala" : "Bila tidak dicentang, nama Anda tampil selama profil website Anda menyala"} />
        <p className="bg-kabut px-4 py-3">Bila berita menyebut atau memperlihatkan mahasiswa, pastikan mereka sudah mengizinkan.</p>
      </Formulir>

      {memilih && (
        <DialogKirimFile<GambarRinci> judul="Foto utama" jalur="/gambar" tipe={["jpg", "jpeg", "png"]} petunjuk="JPG atau PNG. Foto mendatar paling pas"
          tombol="Pakai foto ini" tutup={() => setMemilih(false)} selesai={async (g) => { setSampul(g); tandai(); }} />
      )}
      {penahan.state === "blocked" && (
        <Dialog judul="Perubahan belum disimpan" tutup={penahan.reset}>
          <PilihanKeluar tetap={terbit} keluar={penahan.proceed} batal={penahan.reset}
            simpan={() => simpan(new FormData(ref.current!.querySelector("form")!), "SIMPAN", false)} />
        </Dialog>
      )}
    </div>
  );
}

function PilihanKeluar({ tetap, simpan, keluar, batal }: { tetap: boolean; simpan: () => Promise<void>; keluar: () => void; batal: () => void }) {
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  return (
    <>
      <p className="mb-5">{tetap ? "Berita ini sedang tampil di website. Kembali untuk menyimpannya, atau keluar dan perubahannya hilang." : "Simpan dulu supaya tulisan Anda tidak hilang."}</p>
      {galat && <div className="mb-4"><Pemberitahuan>{galat}</Pemberitahuan></div>}
      <div className="flex flex-wrap gap-3">
        {!tetap && (
          <button className="tombol tombol-utama" disabled={sibuk} onClick={() => {
            setSibuk(true);
            simpan().then(keluar, (e: Error & { isian?: Record<string, string> }) => {
              setGalat(Object.values(e.isian ?? {})[0] ?? e.message);
              setSibuk(false);
            });
          }}>Simpan</button>
        )}
        <button className={`tombol ${tetap ? "tombol-utama" : "tombol-biasa"}`} onClick={batal}>Lanjut menulis</button>
        <button className="tombol tombol-bahaya" disabled={sibuk} onClick={keluar}>Keluar tanpa menyimpan</button>
      </div>
    </>
  );
}
