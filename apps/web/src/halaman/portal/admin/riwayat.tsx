import { type CatatanRiwayat, LABEL_PERAN } from "@pkim/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { GagalMemuat, Halaman, Memuat } from "../../../komponen/dasar.tsx";
import { api } from "../../../lib/api.ts";
import { waktu } from "../../../lib/format.ts";

const KALIMAT: Record<string, (objek: string) => string> = {
  "pengguna.dibuat": (o) => `menambahkan akun ${o}`,
  "pengguna.diubah": (o) => `mengubah akun ${o}`,
  "pengguna.diaktifkan": (o) => `mengaktifkan akun ${o}`,
  "pengguna.dinonaktifkan": (o) => `menonaktifkan akun ${o}`,
  "pengguna.tautan_sandi": (o) => `membuat link password untuk ${o}`,
  "pengguna.sandi_dibuat": () => "membuat password lewat link",
  "pengguna.sandi_diganti": () => "mengganti password",
  "profil.diubah": () => "mengubah profilnya",
  "tahun_akademik.dibuat": (o) => `menambahkan tahun akademik ${o}`,
  "semester.diubah": (o) => `mengubah tanggal semester ${o}`,
  "semester.diaktifkan": (o) => `mengaktifkan semester ${o}`,
};
const LABEL_KOLOM: Record<string, string> = {
  gelarDepan: "gelar depan", gelarBelakang: "gelar belakang", nip: "NIP", nidn: "NIDN", nuptk: "NUPTK", nim: "NIM",
};

function rincian(r: CatatanRiwayat["rincian"]) {
  return [
    r?.kolom && `Yang berubah: ${r.kolom.map((k) => LABEL_KOLOM[k] ?? k).join(", ")}`,
    r?.peran && `Peran: ${r.peran.map((p) => LABEL_PERAN[p]).join(", ")}`,
  ].filter(Boolean).join(". ");
}

export function BarisRiwayat({ c }: { c: CatatanRiwayat }) {
  return (
    <li className="grid gap-x-6 border-b border-garis py-3 sm:grid-cols-[12rem_1fr]">
      <time dateTime={c.waktu} className="text-redup">{waktu(c.waktu)}</time>
      <div>
        <p><strong>{c.pelaku ?? "Sistem"}</strong> {KALIMAT[c.aksi]?.(c.namaObjek ?? c.rincian?.nama ?? "") ?? c.aksi}</p>
        {rincian(c.rincian) && <p className="text-redup">{rincian(c.rincian)}</p>}
      </div>
    </li>
  );
}

export function Riwayat() {
  const q = useInfiniteQuery({
    queryKey: ["riwayat"],
    queryFn: ({ pageParam }) =>
      api<{ catatan: CatatanRiwayat[]; berikutnya: string | null }>(`/admin/riwayat${pageParam ? `?sebelum=${pageParam}` : ""}`),
    initialPageParam: null as string | null,
    getNextPageParam: (h) => h.berikutnya,
    staleTime: 0,
  });
  return (
    <Halaman judul="Riwayat aktivitas">
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : (
        <>
          <ul className="border-t border-garis">
            {q.data.pages.flatMap((h) => h.catatan).map((c) => (
              <BarisRiwayat key={c.id} c={c} />
            ))}
          </ul>
          {q.hasNextPage && (
            <button className="tombol tombol-biasa mt-5" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>Tampilkan yang lebih lama</button>
          )}
        </>
      )}
    </Halaman>
  );
}
