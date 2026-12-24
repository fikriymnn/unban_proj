import type { GalatApi } from "@pkim/shared";

export class GalatAplikasi extends Error {
  constructor(
    readonly status: number,
    readonly kode: string,
    pesan: string,
    readonly isian?: Record<string, string>,
    readonly tambahan?: Pick<GalatApi, "dokumenSama">,
  ) {
    super(pesan);
  }
}
export const tidakDitemukan = (apa: string) => new GalatAplikasi(404, "TIDAK_DITEMUKAN", `${apa} tidak ditemukan.`);
