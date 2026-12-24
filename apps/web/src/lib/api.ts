import type { DokumenSama, GalatApi } from "@pkim/shared";

export class GalatPermintaan extends Error {
  constructor(readonly status: number, readonly kode: string, pesan: string, readonly isian: Record<string, string> = {},
    readonly dokumenSama?: DokumenSama) {
    super(pesan);
  }
}
const takTersambung = () =>
  new GalatPermintaan(0, "TIDAK_TERSAMBUNG", "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.");

function galatDari(status: number, data: unknown) {
  const g = (data ?? {}) as Partial<GalatApi> & { code?: string };
  return new GalatPermintaan(
    status, g.kode ?? g.code ?? "",
    g.pesan ?? (status === 429 ? "Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi." : "Terjadi gangguan di server. Coba lagi beberapa saat."),
    g.isian, g.dokumenSama,
  );
}

export async function api<T = void>(jalur: string, metode = "GET", isi?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${jalur}`, {
      method: metode,
      headers: isi === undefined ? undefined : { "Content-Type": "application/json" },
      body: isi === undefined ? undefined : JSON.stringify(isi),
    });
  } catch {
    throw takTersambung();
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw galatDari(res.status, data);
  return data as T;
}

/** Memakai XMLHttpRequest karena fetch belum bisa melaporkan kemajuan upload. */
export function upload<T>(jalur: string, isi: FormData, kemajuan: (persen: number) => void, batal: AbortSignal): Promise<T> {
  return new Promise((ok, gagal) => {
    const x = new XMLHttpRequest();
    x.open("POST", `/api/v1${jalur}`);
    x.responseType = "json";
    x.upload.onprogress = (e) => e.lengthComputable && kemajuan(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status < 400 ? ok(x.response as T) : gagal(galatDari(x.status, x.response)));
    x.onerror = () => gagal(takTersambung());
    x.onabort = () => gagal(new GalatPermintaan(0, "DIBATALKAN", "Upload dibatalkan."));
    batal.addEventListener("abort", () => x.abort(), { once: true });
    x.send(isi);
  });
}
