import type { Agenda } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bungkus, Dialog, Formulir, GagalMemuat, Isian, Memuat, useKabar } from "../../../../komponen/dasar.tsx";
import { api } from "../../../../lib/api.ts";
import { opsiAgendaAdmin } from "../../../../lib/berita.ts";
import { hariAgenda, jamAgenda } from "../../../../lib/format.ts";
import { segarkanWebsite } from "../../../../lib/website.ts";
import { KerangkaWebsite } from "./kerangka.tsx";

export function AgendaDiWebsite() {
  const [buka, setBuka] = useState<Agenda | "baru" | null>(null);
  const [hapus, setHapus] = useState<Agenda | null>(null);
  const q = useQuery(opsiAgendaAdmin);
  const kabar = useKabar();
  const batal = (tutup: () => void) => <button type="button" className="tombol tombol-biasa" onClick={tutup}>Batal</button>;
  const bagian = (daftar: Agenda[]) => (
    <ul className="border-t border-garis">
      {daftar.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-garis py-4">
          <div className="min-w-0 flex-1 basis-72">
            <p className="font-semibold break-words">{a.judul}</p>
            <p className="break-words text-redup">{[hariAgenda(a), jamAgenda(a), a.tempat].filter(Boolean).join(", ")}</p>
          </div>
          <div className="flex gap-2">
            <button className="tombol tombol-biasa" aria-label={`Ubah ${a.judul}`} onClick={() => setBuka(a)}>Ubah</button>
            <button className="tombol tombol-biasa" aria-label={`Hapus ${a.judul}`} onClick={() => setHapus(a)}>Hapus</button>
          </div>
        </li>
      ))}
    </ul>
  );
  return (
    <KerangkaWebsite>
      {() => (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <p className="max-w-xl text-redup">Langsung tampil di website setelah disimpan. Kegiatan terdekat juga tampil di beranda, dan pindah ke daftar yang sudah lewat dengan sendirinya.</p>
            <button className="tombol tombol-utama" onClick={() => setBuka("baru")}>Tambah agenda</button>
          </div>
          {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
            <div className="space-y-10">
              {q.data.akanDatang.length ? bagian(q.data.akanDatang) : <p className="text-redup">Belum ada kegiatan yang akan datang.</p>}
              {q.data.lewat.length > 0 && <section><h2 className="mb-3">Sudah lewat</h2>{bagian(q.data.lewat)}</section>}
            </div>
          )}
          {buka && (
            <Dialog judul={buka === "baru" ? "Tambah agenda" : "Ubah agenda"} tutup={() => setBuka(null)}>
              <FormAgenda a={buka === "baru" ? null : buka} tutup={() => setBuka(null)} batal={batal(() => setBuka(null))} />
            </Dialog>
          )}
          {hapus && (
            <Dialog judul="Hapus agenda ini?" tutup={() => setHapus(null)}>
              <Formulir tombol="Hapus" batal={batal(() => setHapus(null))} kirim={async () => {
                await api(`/admin/agenda/${hapus.id}`, "DELETE");
                await segarkanWebsite();
                setHapus(null);
                kabar("Agenda dihapus");
              }}>
                <p>“{hapus.judul}” hilang dari website dan tidak bisa dikembalikan.</p>
              </Formulir>
            </Dialog>
          )}
        </>
      )}
    </KerangkaWebsite>
  );
}

function FormAgenda({ a, tutup, batal }: { a: Agenda | null; tutup: () => void; batal: React.ReactNode }) {
  const kabar = useKabar();
  const nilai = (name: keyof Agenda) => ({ name, defaultValue: a?.[name] ?? "" });
  return (
    <Formulir tombol="Simpan" batal={batal} kirim={async (f) => {
      await api(a ? `/admin/agenda/${a.id}` : "/admin/agenda", a ? "PUT" : "POST", Object.fromEntries(f));
      await segarkanWebsite();
      tutup();
      kabar("Agenda tersimpan dan tampil di website");
    }}>
      <Isian label="Nama kegiatan" maxLength={160} {...nilai("judul")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Isian label="Tanggal" type="date" {...nilai("tanggal")} />
        <Isian label="Sampai (opsional)" type="date" petunjuk="Untuk kegiatan beberapa hari" {...nilai("sampai")} />
        <Isian label="Jam mulai (opsional)" type="time" {...nilai("jamMulai")} />
        <Isian label="Jam selesai (opsional)" type="time" {...nilai("jamSelesai")} />
      </div>
      <Isian label="Tempat (opsional)" maxLength={160} {...nilai("tempat")} />
      <Bungkus label="Keterangan (opsional)" name="keterangan">{(p) => <textarea {...p} {...nilai("keterangan")} rows={3} maxLength={1000} className="isian" />}</Bungkus>
      <Isian label="Link (opsional)" inputMode="url" maxLength={500} petunjuk="Misalnya link pendaftaran" {...nilai("tautan")} />
    </Formulir>
  );
}
