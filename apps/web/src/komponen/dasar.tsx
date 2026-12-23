import { CircleAlert } from "lucide-react";
import { type ComponentProps, createContext, type ReactNode, useContext, useEffect, useId, useRef, useState } from "react";
import { GalatPermintaan } from "../lib/api.ts";

/** Lambang universitas dalam satu warna, mengikuti warna teks. Untuk versi berwarna pakai /lambang.svg. */
export function Lambang({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block aspect-[1320/1355] bg-current mask-[url(/lambang.svg)] mask-contain mask-no-repeat ${className}`} />;
}

export function Identitas() {
  return (
    <span className="flex items-center gap-3">
      <img src="/lambang.svg" alt="" className="h-12 w-auto" />
      <span className="leading-tight">
        <span className="block font-judul text-xl text-tinta">Pendidikan Kimia</span>
        <span className="block text-base text-redup">Universitas Bandung</span>
      </span>
    </span>
  );
}

export function useJudul(judul: string) {
  useEffect(() => {
    document.title = `${judul} | Pendidikan Kimia, Universitas Bandung`;
  }, [judul]);
}

/** Bidang judul bermotif kelopak lambang, diikuti isi halaman. */
export function Halaman({ judul, ket, aksi, children }: { judul: string; ket?: ReactNode; aksi?: ReactNode; children: ReactNode }) {
  useJudul(judul);
  return (
    <>
      <div className="bidang-gelap relative overflow-hidden bg-biru-tua text-white">
        <Lambang className="absolute -top-32 -right-72 w-[34rem] text-biru/45 sm:right-0" />
        <div className="wadah relative flex min-h-36 flex-wrap items-end justify-between gap-x-6 gap-y-4 py-7 sm:min-h-44">
          <div>
            <h1>{judul}</h1>
            {ket && <div className="mt-1 text-biru-langit">{ket}</div>}
          </div>
          {aksi}
        </div>
      </div>
      <div className="wadah py-8 sm:py-10">{children}</div>
    </>
  );
}

const KonteksIsian = createContext<Record<string, string>>({});

type PropsIsian = { label: string; name: string; petunjuk?: string };
export function Isian({ label, name, petunjuk, ...sisa }: PropsIsian & ComponentProps<"input">) {
  return (
    <Bungkus {...{ label, name, petunjuk }}>
      {(p) => <input {...p} name={name} className="isian" {...sisa} />}
    </Bungkus>
  );
}
export function Pilihan({ label, name, petunjuk, ...sisa }: PropsIsian & ComponentProps<"select">) {
  return (
    <Bungkus {...{ label, name, petunjuk }}>
      {(p) => <select {...p} name={name} className="isian" {...sisa} />}
    </Bungkus>
  );
}
function Bungkus({ label, name, petunjuk, children }: PropsIsian & {
  children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const galat = useContext(KonteksIsian)[name];
  const ket = galat ?? petunjuk;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">{label}</label>
      {children({ id, "aria-invalid": galat ? true : undefined, "aria-describedby": ket ? `${id}-ket` : undefined })}
      {ket && <p id={`${id}-ket`} className={`mt-1 text-[0.9375rem] ${galat ? "text-bahaya" : "text-redup"}`}>{ket}</p>}
    </div>
  );
}

/** Formulir yang menampilkan galat dari API tepat di isiannya. */
export function Formulir({ kirim, tombol, batal, children, className = "" }: {
  kirim: (data: FormData, form: HTMLFormElement) => Promise<unknown>;
  tombol: string;
  batal?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [galat, setGalat] = useState<GalatPermintaan | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (galat) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [galat]);
  return (
    <form
      ref={ref}
      noValidate
      className={`space-y-5 ${className}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setSibuk(true);
        setGalat(null);
        try {
          await kirim(new FormData(form), form);
        } catch (err) {
          setGalat(err instanceof GalatPermintaan ? err : new GalatPermintaan(0, "", "Terjadi gangguan. Muat ulang halaman, lalu coba lagi."));
        } finally {
          setSibuk(false);
        }
      }}
    >
      <KonteksIsian value={galat?.isian ?? {}}>
        {children}
        {galat && <Pemberitahuan>{galat.message}</Pemberitahuan>}
        <div className="flex flex-wrap gap-3">
          <button className="tombol tombol-utama" disabled={sibuk}>{tombol}</button>
          {batal}
        </div>
      </KonteksIsian>
    </form>
  );
}

export function Pemberitahuan({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 rounded-kotak bg-bahaya/8 px-3 py-2.5 text-[#7d211d]">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function Memuat() {
  return <p role="status" className="py-10 text-redup">Memuat…</p>;
}
export function GagalMemuat({ galat, ulangi }: { galat: Error; ulangi: () => void }) {
  return (
    <div className="space-y-3 py-6">
      <Pemberitahuan>{galat.message}</Pemberitahuan>
      <button className="tombol tombol-biasa" onClick={ulangi}>Coba lagi</button>
    </div>
  );
}

const KonteksKabar = createContext<(pesan: string) => void>(() => {});
export const useKabar = () => useContext(KonteksKabar);
export function PenyediaKabar({ children }: { children: ReactNode }) {
  const [kabar, setKabar] = useState<{ pesan: string; n: number } | null>(null);
  useEffect(() => {
    if (!kabar) return;
    const t = setTimeout(() => setKabar(null), 5000);
    return () => clearTimeout(t);
  }, [kabar]);
  return (
    <KonteksKabar value={(pesan) => setKabar((k) => ({ pesan, n: (k?.n ?? 0) + 1 }))}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
        {kabar && <p className="rounded-kotak bg-tinta px-4 py-3 text-white">{kabar.pesan}</p>}
      </div>
    </KonteksKabar>
  );
}

/** Dialog bawaan browser: fokus terkunci di dalam dan Esc menutup. */
export function Dialog({ judul, tutup, children }: { judul: string; tutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); tutup(); }}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-kotak border border-garis bg-white p-6 text-tinta backdrop:bg-tinta/50"
    >
      <h2 id={id} className="mb-3">{judul}</h2>
      {children}
    </dialog>
  );
}
