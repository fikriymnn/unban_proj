import type { WebsiteAdmin } from "@pkim/shared";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { GagalMemuat, Halaman, Memuat, Tab } from "../../../../komponen/dasar.tsx";
import { api } from "../../../../lib/api.ts";
import { klienData } from "../../../../lib/data.ts";
import { opsiWebsiteAdmin, WEBSITE } from "../../../../lib/website.ts";

const TAB: [string, string][] = [
  [WEBSITE, "Halaman"], [`${WEBSITE}/berita`, "Berita"], [`${WEBSITE}/agenda`, "Agenda"], [`${WEBSITE}/dosen`, "Dosen"], [`${WEBSITE}/kurikulum`, "Kurikulum"], [`${WEBSITE}/dokumen`, "Dokumen"], [`${WEBSITE}/kontak`, "Beranda dan kontak"],
];

export function KerangkaWebsite({ children }: { children: (w: WebsiteAdmin) => ReactNode }) {
  const q = useQuery(opsiWebsiteAdmin);
  return (
    <Halaman judul="Website" ket="Yang dilihat pengunjung tanpa login" aksi={<a href="/" target="_blank" rel="noreferrer" className="tombol tombol-terang">Buka website</a>}>
      <Tab label="Bagian website" isi={TAB} />
      {q.isPending ? <Memuat /> : q.isError ? <GagalMemuat galat={q.error} ulangi={() => void q.refetch()} /> : children(q.data)}
    </Halaman>
  );
}

/** Setiap perubahan dijawab server dengan seluruh pengaturan terbaru. */
export async function aturWebsite(jalur: string, isi: unknown) {
  klienData.setQueryData(opsiWebsiteAdmin.queryKey, await api<WebsiteAdmin>(`/admin/website/${jalur}`, "PUT", isi));
}
