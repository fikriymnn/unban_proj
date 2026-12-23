import type { Saya } from "@pkim/shared";
import { QueryCache, QueryClient, useQuery } from "@tanstack/react-query";
import { api, GalatPermintaan } from "./api.ts";

export const klienData = new QueryClient({
  queryCache: new QueryCache({
    onError: (e, q) => {
      // Sesi dicabut di tengah pemakaian: muat ulang data akun supaya portal mengarahkan ke halaman masuk
      if (e instanceof GalatPermintaan && (e.status === 401 || e.status === 403) && q.queryKey[0] !== "saya")
        void klienData.invalidateQueries({ queryKey: ["saya"] });
    },
  }),
  defaultOptions: {
    queries: { staleTime: 15_000, retry: (n, e) => n < 2 && e instanceof GalatPermintaan && (e.status === 0 || e.status >= 500) },
  },
});

/** null berarti belum masuk. */
export const useSaya = () =>
  useQuery({
    queryKey: ["saya"],
    queryFn: async () => {
      try {
        return await api<Saya>("/saya");
      } catch (e) {
        if (e instanceof GalatPermintaan && e.status === 401) return null;
        throw e;
      }
    },
  });

/** Dipakai di dalam portal, tempat akun sudah pasti ada. */
export function useAkun(): Saya {
  const { data } = useSaya();
  if (!data) throw new Error("useAkun hanya boleh dipakai di dalam portal");
  return data;
}
