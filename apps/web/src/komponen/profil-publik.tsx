import type { GambarRinci, ProfilPublikSaya } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../lib/api.ts";
import { klienData, useAkun } from "../lib/data.ts";
import { gambarPortal, opsiProfilPublik, segarkanWebsite } from "../lib/website.ts";
import { Bungkus, Centang, Formulir, GagalMemuat, Isian, Lambang, Memuat, Pemberitahuan, useKabar } from "./dasar.tsx";
import { DialogKirimFile } from "./upload.tsx";

/** Bagian di Profil saya tempat dosen menentukan apa yang dilihat pengunjung tentang dirinya. */
export function ProfilPublik() {
  const q = useQuery({ ...opsiProfilPublik, refetchOnWindowFocus: false });
  return (
    <section className="mt-14 border-t border-garis pt-10">
      <h2 className="mb-1">Profil di website</h2>
      <p className="mb-5 text-redup">Bisa dilihat siapa saja tanpa login, dan hanya bila Anda menyalakannya. NIP, NIDN, NUPTK, dan telepon tidak ikut tampil.</p>
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : <Isi p={q.data} />}
    </section>
  );
}

function Isi({ p }: { p: ProfilPublikSaya }) {
  const kabar = useKabar();
  const { email } = useAkun();
  const [fotoId, setFotoId] = useState(p.fotoId);
  const [memilih, setMemilih] = useState(false);
  return (
    <>
      {p.disembunyikan && <div className="mb-5"><Pemberitahuan>Profil ini sedang disembunyikan admin prodi, jadi belum tampil walaupun dinyalakan.</Pemberitahuan></div>}
      <Formulir tombol="Simpan profil website"
        batal={p.tampil && !p.disembunyikan && <a href={`/dosen/${p.alamat}`} target="_blank" rel="noreferrer" className="tombol tombol-biasa">Lihat di website</a>}
        kirim={async (f) => {
          const isi = Object.fromEntries(["bidang", "riwayat", "sinta", "scholar", "orcid"].map((k) => [k, f.get(k)]));
          const baru = await api<ProfilPublikSaya>("/saya/profil-publik", "PUT", { ...isi, fotoId, tampil: f.get("tampil") === "ya", emailTampil: f.get("emailTampil") === "ya" });
          klienData.setQueryData(opsiProfilPublik.queryKey, baru);
          void segarkanWebsite();
          kabar(baru.tampil ? "Profil tersimpan dan tampil di website" : "Profil tersimpan, belum ditampilkan");
        }}>
        <Centang name="tampil" value="ya" defaultChecked={p.tampil} label={<strong>Tampilkan profil saya di website prodi</strong>} />
        <div className="flex items-center gap-5">
          {fotoId ? <img src={gambarPortal(fotoId, true)} alt="Foto profil Anda" className="aspect-[4/5] w-28 rounded-kotak object-cover" />
            : <span className="flex aspect-[4/5] w-28 items-center justify-center rounded-kotak bg-kabut"><Lambang className="w-14 text-biru-langit" /></span>}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="tombol tombol-biasa" onClick={() => setMemilih(true)}>{fotoId ? "Ganti foto" : "Pilih foto"}</button>
            {fotoId && <button type="button" className="tombol tombol-biasa" onClick={() => setFotoId(null)}>Hapus foto</button>}
          </div>
        </div>
        <Isian label="Bidang keahlian" name="bidang" defaultValue={p.bidang ?? ""} maxLength={200} petunjuk="Misalnya Kimia organik dan etnosains" />
        <Bungkus label="Riwayat singkat" name="riwayat" petunjuk="Pendidikan, minat penelitian, atau mata kuliah yang diampu. Paling panjang 1.500 karakter">
          {(x) => <textarea {...x} name="riwayat" rows={6} maxLength={1500} defaultValue={p.riwayat ?? ""} className="isian" />}
        </Bungkus>
        <Isian label="Link SINTA" name="sinta" inputMode="url" defaultValue={p.sinta ?? ""} maxLength={500} />
        <Isian label="Link Google Scholar" name="scholar" inputMode="url" defaultValue={p.scholar ?? ""} maxLength={500} />
        <Isian label="ORCID" name="orcid" defaultValue={p.orcid ?? ""} maxLength={60} petunjuk="Misalnya 0000-0002-1825-0097" />
        <Centang name="emailTampil" value="ya" defaultChecked={p.emailTampil} label={`Tampilkan email saya (${email})`} />
      </Formulir>
      {memilih && (
        <DialogKirimFile<GambarRinci> judul="Foto profil" jalur="/gambar" tipe={["jpg", "jpeg", "png"]} petunjuk="JPG atau PNG. Foto tegak dengan wajah di tengah paling pas"
          tombol="Pakai foto ini" tutup={() => setMemilih(false)} selesai={async (g) => setFotoId(g.id)} />
      )}
    </>
  );
}
