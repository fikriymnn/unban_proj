import { PANJANG_SANDI_MIN, skemaSandi } from "@pkim/shared";
import { useState } from "react";
import { Link } from "react-router";
import { Formulir, Pemberitahuan } from "../../komponen/dasar.tsx";
import { IsianSandi } from "../../komponen/isian-sandi.tsx";
import { api, GalatPermintaan } from "../../lib/api.ts";
import { klienData } from "../../lib/data.ts";
import { KerangkaAuth } from "./kerangka.tsx";

export function AturSandi() {
  const [token] = useState(() => location.hash.slice(1));
  const [keadaan, setKeadaan] = useState<"isi" | "selesai" | "tidak-berlaku">(token ? "isi" : "tidak-berlaku");

  if (keadaan === "tidak-berlaku")
    return (
      <KerangkaAuth judul="Link tidak berlaku">
        <Pemberitahuan>Link ini sudah dipakai, diganti yang baru, atau lewat 24 jam. Minta link baru ke admin prodi.</Pemberitahuan>
      </KerangkaAuth>
    );
  if (keadaan === "selesai")
    return (
      <KerangkaAuth judul="Password tersimpan">
        <p className="mb-6">Login dengan email Anda dan password yang baru dibuat.</p>
        <Link to="/login" className="tombol tombol-utama self-start">Login</Link>
      </KerangkaAuth>
    );
  return (
    <KerangkaAuth judul="Buat password">
      <Formulir
        tombol="Simpan password"
        kirim={async (f) => {
          const cek = skemaSandi.safeParse(f.get("sandi"));
          if (!cek.success) throw new GalatPermintaan(0, "", "Periksa lagi isian yang ditandai.", { sandi: cek.error.issues[0]!.message });
          if (cek.data !== f.get("ulang"))
            throw new GalatPermintaan(0, "", "Periksa lagi isian yang ditandai.", { ulang: "Kedua password belum sama" });
          try {
            await api("/auth/reset-password", "POST", { token, newPassword: cek.data });
          } catch (e) {
            if (e instanceof GalatPermintaan && e.status === 400) return setKeadaan("tidak-berlaku");
            throw e;
          }
          klienData.clear();
          history.replaceState(null, "", "/atur-password"); // token tidak tertinggal di riwayat browser
          setKeadaan("selesai");
        }}
      >
        <IsianSandi label="Password baru" name="sandi" autoComplete="new-password" petunjuk={`Minimal ${PANJANG_SANDI_MIN} karakter. Gabungan beberapa kata lebih mudah diingat.`} />
        <IsianSandi label="Ulangi password baru" name="ulang" autoComplete="new-password" />
      </Formulir>
    </KerangkaAuth>
  );
}
