import { PANJANG_SANDI_MIN } from "@pkim/shared";
import { Formulir, Halaman, useKabar } from "../../../komponen/dasar.tsx";
import { IsianSandi } from "../../../komponen/isian-sandi.tsx";
import { api } from "../../../lib/api.ts";

export function GantiSandi() {
  const kabar = useKabar();
  return (
    <Halaman judul="Ganti password">
      <Formulir
        className="max-w-sm"
        tombol="Ganti password"
        kirim={async (f, form) => {
          await api("/saya/sandi", "POST", { sandiLama: f.get("sandiLama"), sandiBaru: f.get("sandiBaru") });
          form.reset();
          kabar("Password diganti. Perangkat lain perlu login lagi.");
        }}
      >
        <IsianSandi label="Password yang sekarang" name="sandiLama" autoComplete="current-password" />
        <IsianSandi label="Password baru" name="sandiBaru" autoComplete="new-password" petunjuk={`Minimal ${PANJANG_SANDI_MIN} karakter`} />
      </Formulir>
    </Halaman>
  );
}
