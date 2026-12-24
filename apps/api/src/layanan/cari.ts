/** Memecah pencarian menjadi kata. % dan _ dicari apa adanya, bukan sebagai wildcard LIKE. */
export const kataCari = (cari: string) => cari.split(/\s+/).filter(Boolean).map((k) => k.replace(/[\\%_]/g, "\\$&"));
