import { useState } from "react";
import { Isian } from "./dasar.tsx";

export function IsianSandi(props: { label: string; name: string; autoComplete: string; petunjuk?: string }) {
  const [terlihat, setTerlihat] = useState(false);
  return (
    <div>
      <Isian {...props} type={terlihat ? "text" : "password"} autoCapitalize="none" spellCheck={false} />
      <label className="mt-1 inline-flex min-h-9 items-center gap-2 text-[0.9375rem]">
        <input type="checkbox" className="size-4 accent-biru" checked={terlihat} onChange={(e) => setTerlihat(e.target.checked)} />
        Tampilkan password
      </label>
    </div>
  );
}
