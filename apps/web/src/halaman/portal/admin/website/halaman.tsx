import { type HalamanWebsiteRinci, type Tulisan, tulisanKosong } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useParams } from "react-router";
import { Dialog, GagalMemuat, Halaman, Memuat, Pemberitahuan, useKabar } from "../../../../komponen/dasar.tsx";
import { api, GalatPermintaan } from "../../../../lib/api.ts";
import { klienData } from "../../../../lib/data.ts";
import { waktu } from "../../../../lib/format.ts";
import { opsiSuntingHalaman, opsiWebsiteAdmin, WEBSITE } from "../../../../lib/website.ts";
import { KerangkaWebsite } from "./kerangka.tsx";

const EditorTulisan = lazy(async () => ({ default: (await import("../../../../komponen/editor.tsx")).EditorTulisan }));

export function DaftarHalaman() {
  return (
    <KerangkaWebsite>
      {(w) => (
        <>
          <p className="mb-5 max-w-2xl text-redup">Halaman ini tampil di menu Profil setelah diterbitkan. Halaman yang belum terbit tidak terlihat oleh pengunjung.</p>
          <ul className="border-t border-garis">
            {w.halaman.map((h) => (
              <li key={h.alamat} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-garis py-4">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="font-semibold">{h.judul}</p>
                  <p className="text-redup">{keadaan(h)}</p>
                </div>
                <Link to={`${WEBSITE}/halaman/${h.alamat}`} className="tombol tombol-biasa" aria-label={`Ubah halaman ${h.judul}`}>{h.diubahPada ? "Ubah" : "Tulis"}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </KerangkaWebsite>
  );
}

const keadaan = (h: { terbitPada: string | null; adaDraf: boolean; diubahPada: string | null; petunjuk: string }) =>
  !h.diubahPada ? h.petunjuk
  : !h.terbitPada ? `Draf, belum terlihat pengunjung. Diubah ${waktu(h.diubahPada)}`
  : h.adaDraf ? `Terbit, ada perubahan yang belum diterbitkan. Diubah ${waktu(h.diubahPada)}`
  : `Terbit ${waktu(h.terbitPada)}`;

export function SuntingHalaman() {
  const { alamat = "" } = useParams();
  const q = useQuery({ ...opsiSuntingHalaman(alamat), refetchOnWindowFocus: false });
  return (
    <Halaman judul={q.data?.judul ?? "Halaman"} ket={q.data && keadaan(q.data)} kembali={{ ke: WEBSITE, label: "Website" }}
      aksi={q.data?.terbitPada && <a href={`/profil/${alamat}`} target="_blank" rel="noreferrer" className="tombol tombol-terang">Lihat di website</a>}>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Sunting key={alamat} h={q.data} />}
    </Halaman>
  );
}

function Sunting({ h }: { h: HalamanWebsiteRinci }) {
  const kabar = useKabar();
  const isi = useRef<Tulisan>(h.isi ?? { type: "doc", content: [{ type: "paragraph" }] });
  const [versi, setVersi] = useState(0); // editor dipasang ulang bila isinya diganti dari server
  const [kotor, setKotor] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [tanya, setTanya] = useState<"tarik" | "buang" | null>(null);
  const penahan = useBlocker(kotor);
  useEffect(() => {
    if (!kotor) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", tahan);
    return () => removeEventListener("beforeunload", tahan);
  }, [kotor]);

  async function kerjakan(kerja: () => Promise<HalamanWebsiteRinci>, pesan: string, gantiIsi = false) {
    setSibuk(true);
    setGalat(null);
    const dikirim = isi.current;
    try {
      const baru = await kerja();
      klienData.setQueryData(opsiSuntingHalaman(h.alamat).queryKey, baru);
      if (gantiIsi) {
        isi.current = baru.isi!;
        setVersi((v) => v + 1);
      }
      if (gantiIsi || isi.current === dikirim) setKotor(false); // yang diketik selama menyimpan belum ikut tersimpan
      void klienData.invalidateQueries({ queryKey: opsiWebsiteAdmin.queryKey });
      kabar(pesan);
      return true;
    } catch (e) {
      setGalat(e instanceof GalatPermintaan ? (e.isian.isi ? `${e.isian.isi}.` : e.message) : "Terjadi gangguan. Coba lagi.");
      return false;
    } finally {
      setSibuk(false);
      setTanya(null);
    }
  }
  const jalur = `/admin/website/halaman/${h.alamat}`;
  const simpan = (terbitkan: boolean) => {
    if (terbitkan && tulisanKosong(isi.current)) return setGalat("Halaman ini masih kosong. Tulis isinya dulu sebelum diterbitkan.");
    void kerjakan(() => api(jalur, "PUT", { isi: isi.current, terbitkan }), terbitkan ? "Halaman terbit di website" : "Draf tersimpan");
  };
  const batal = <button type="button" className="tombol tombol-biasa" onClick={() => setTanya(null)}>Batal</button>;

  return (
    <div className="max-w-3xl">
      <p className="mb-4 text-redup">{h.petunjuk}.</p>
      <Suspense fallback={<Memuat />}>
        <EditorTulisan key={versi} awal={isi.current} label={`Isi halaman ${h.judul}`} ubah={(t) => { isi.current = t; setKotor(true); setGalat(null); }} />
      </Suspense>
      {galat && <div className="mt-4"><Pemberitahuan>{galat}</Pemberitahuan></div>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="tombol tombol-utama" disabled={sibuk} onClick={() => simpan(true)}>{h.terbitPada ? "Terbitkan perubahan" : "Terbitkan"}</button>
        <button className="tombol tombol-biasa" disabled={sibuk} onClick={() => simpan(false)}>Simpan draf</button>
        {h.terbitPada && h.adaDraf && <button className="tombol tombol-biasa" disabled={sibuk} onClick={() => setTanya("buang")}>Buang draf</button>}
        {h.terbitPada && <button className="tombol tombol-biasa" disabled={sibuk} onClick={() => setTanya("tarik")}>Tarik dari website</button>}
        {kotor && <span role="status" className="text-redup">Ada perubahan yang belum disimpan</span>}
      </div>

      {tanya === "tarik" && (
        <Dialog judul="Tarik halaman ini?" tutup={() => setTanya(null)}>
          <p className="mb-5">Halaman hilang dari website. Isinya tetap tersimpan di sini sebagai draf.{kotor && " Perubahan yang belum disimpan akan hilang."}</p>
          <div className="flex flex-wrap gap-3">
            <button className="tombol tombol-bahaya" disabled={sibuk} onClick={() => void kerjakan(() => api(`${jalur}/tarik`, "POST", {}), "Halaman ditarik dari website", true)}>Tarik</button>{batal}
          </div>
        </Dialog>
      )}
      {tanya === "buang" && (
        <Dialog judul="Buang draf?" tutup={() => setTanya(null)}>
          <p className="mb-5">Editor kembali ke isi yang sedang tampil di website. Perubahan di draf tidak bisa dikembalikan.</p>
          <div className="flex flex-wrap gap-3">
            <button className="tombol tombol-bahaya" disabled={sibuk} onClick={() => void kerjakan(() => api(`${jalur}/draf`, "DELETE"), "Draf dibuang", true)}>Buang draf</button>{batal}
          </div>
        </Dialog>
      )}
      {penahan.state === "blocked" && (
        <Dialog judul="Perubahan belum disimpan" tutup={penahan.reset}>
          <p className="mb-5">Simpan dulu sebagai draf supaya tulisan Anda tidak hilang.</p>
          <div className="flex flex-wrap gap-3">
            <button className="tombol tombol-utama" disabled={sibuk}
              onClick={async () => ((await kerjakan(() => api(jalur, "PUT", { isi: isi.current, terbitkan: false }), "Draf tersimpan")) ? penahan.proceed() : penahan.reset())}>Simpan draf</button>
            <button className="tombol tombol-bahaya" disabled={sibuk} onClick={penahan.proceed}>Keluar tanpa menyimpan</button>
            <button className="tombol tombol-biasa" onClick={penahan.reset}>Lanjut menulis</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
