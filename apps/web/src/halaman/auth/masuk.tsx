import { Navigate, useLocation } from "react-router";
import { Formulir, Isian } from "../../komponen/dasar.tsx";
import { IsianSandi } from "../../komponen/isian-sandi.tsx";
import { api, GalatPermintaan } from "../../lib/api.ts";
import { klienData, useSaya } from "../../lib/data.ts";
import { KerangkaAuth } from "./kerangka.tsx";

export function Masuk() {
  const { data: saya } = useSaya();
  const { state } = useLocation() as { state: { tujuan?: string } | null };
  if (saya) return <Navigate to={state?.tujuan ?? "/portal"} replace />;

  return (
    <KerangkaAuth judul="Login ke portal">
      <Formulir
        tombol="Login"
        kirim={async (f) => {
          try {
            await api("/auth/sign-in/email", "POST", { email: String(f.get("email")).trim(), password: f.get("sandi") });
          } catch (e) {
            if (e instanceof GalatPermintaan && (e.status === 401 || e.status === 400))
              throw new GalatPermintaan(e.status, e.kode, "Email atau password tidak cocok. Periksa lagi keduanya.");
            throw e;
          }
          await klienData.invalidateQueries({ queryKey: ["saya"] });
        }}
      >
        <Isian label="Email" name="email" type="email" autoComplete="username" inputMode="email" required />
        <IsianSandi label="Password" name="sandi" autoComplete="current-password" />
      </Formulir>
      <p className="mt-6 text-redup">
        Lupa password atau belum punya akun? Minta link baru ke admin prodi.
      </p>
    </KerangkaAuth>
  );
}
