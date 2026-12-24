import { buatApp } from "./app.ts";
import { db } from "./db.ts";
import { konfigurasi } from "./konfigurasi.ts";
import { siapkanPenyimpanan } from "./layanan/penyimpanan.ts";

await siapkanPenyimpanan();

// Hanya mendengarkan di localhost; dari luar selalu lewat Nginx (atau Vite saat pengembangan)
const server = buatApp().listen(konfigurasi.API_PORT, "127.0.0.1", (galat) => {
  if (galat) throw galat;
  console.log(`API berjalan di http://127.0.0.1:${konfigurasi.API_PORT}`);
});

// Upload 25 MB lewat jaringan seluler yang lambat bisa lebih lama dari batas bawaan 5 menit
server.requestTimeout = 15 * 60_000;

for (const sinyal of ["SIGINT", "SIGTERM"] as const)
  process.once(sinyal, () => {
    server.close(() => void db.$disconnect().then(() => process.exit(0)));
    server.closeIdleConnections();
  });
