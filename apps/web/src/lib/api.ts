import type { GalatApi } from "@pkim/shared";

export class GalatPermintaan extends Error {
  constructor(readonly status: number, readonly kode: string, pesan: string, readonly isian: Record<string, string> = {}) {
    super(pesan);
  }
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
    throw new GalatPermintaan(0, "TIDAK_TERSAMBUNG", "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.");
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const g = (data ?? {}) as Partial<GalatApi> & { code?: string };
    throw new GalatPermintaan(
      res.status, g.kode ?? g.code ?? "",
      g.pesan ?? (res.status === 429 ? "Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi." : "Terjadi gangguan di server. Coba lagi beberapa saat."),
      g.isian,
    );
  }
  return data as T;
}
