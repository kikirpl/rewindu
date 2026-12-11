// Mengisi folder sumber (bawaan data/sumber-t09/, di luar git) untuk susun-skenario.mjs. Jalankan dari root repo.
// - snap/<request_key>.txt : payload snapshot MAGMA lewat CLI lokal `snapshot:show` (membaca data/app.db, TIDAK memanggil API MAGMA)
// - web/<nama>.html        : halaman sumber resmi non-MAGMA (BNPB, Kementerian ESDM)
// - web/ww.json            : dua ruas sungai OpenStreetMap lewat Overpass API (ODbL)
// Butuh `npm run build` (CLI admin di apps/server/dist) dan snapshot SMR 30 Nov 2021–1 Jan 2022 di data/app.db.
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const S = process.env.SUMBER_T09 ?? "data/sumber-t09";
fs.mkdirSync(`${S}/snap`, { recursive: true });
fs.mkdirSync(`${S}/web`, { recursive: true });

// Halaman snapshot yang dipakai skenario: VAR halaman 10 (30 Nov–5 Des 2021), VEN halaman 1 dan 2.
const KUNCI = [
  "61d33cc5042312146dad60311145f23763b4fabf333ad414539ccc757b4c82f8",
  "f33a3f55af714dc9b77c4ba1a60823f4f44f6f7330d2a613213a98969edb1806",
  "50f270fea235c03c96bb68c9008c8fd4d6823bee6f82de910779658444803e89",
];
for (const k of KUNCI) {
  const keluar = execFileSync(process.execPath, ["apps/server/dist/cli/index.js", "snapshot:show", "--key", k], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  JSON.parse(keluar); // gagal di sini bila snapshot tidak ada atau keluaran bukan JSON
  fs.writeFileSync(`${S}/snap/${k}.txt`, keluar);
  console.log("snapshot", k.slice(0, 8), "ok");
}

const HALAMAN = {
  pr428: "https://www.esdm.go.id/id/media-center/arsip-berita/aktivitas-vulkanik-gunung-semeru-jawa-timur-4-desember-2021",
  pr431: "https://www.esdm.go.id/id/media-center/arsip-berita/pascaerupsi-gunungapi-semeru-masyarakat-diimbau-beraktivitas-di-luar-radius-1-km-dari-kawah-dan-5-km-arah-bukaan-kawah-sektor-selatan-tenggara",
  pr451: "https://www.esdm.go.id/id/media-center/arsip-berita/kepala-pvmbg-waspadai-awan-panas-erupsi-sekunder-dan-lahar",
  pr463: "https://www.esdm.go.id/id/media-center/arsip-berita/status-gunung-semeru-naik-menjadi-level-iii-siaga-jarak-rawan-bencana-diperluas",
  pr22: "https://www.esdm.go.id/id/media-center/arsip-berita/badan-geologi-terbitkan-pemutakhiran-peta-kawasan-rawan-bencana-gunung-api-semeru",
  bnpb04: "https://www.bnpb.go.id/berita/aktifitas-awan-panas-guguran-apg-gunung-semeru-berdampak-pada-masyarakat-di-kecamatan-pronojiwo-kabupaten-lumajang-",
  bnpb09: "https://www.bnpb.go.id/berita/-update-hari-kelima-paska-erupsi-semeru-tim-gabungan-temukan-total-43-korban-meninggal-dunia",
};
for (const [nama, url] of Object.entries(HALAMAN)) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`${nama}: HTTP ${r.status}`);
  fs.writeFileSync(`${S}/web/${nama}.html`, await r.text());
  console.log("halaman", nama, "ok");
  await new Promise((s) => setTimeout(s, 1000));
}

// Ruas alur Besuk Kobokan: way 1009765181 (alur tanpa nama dari hulu) + 1212099054 ("Kali Rejati", lewat di bawah jembatan "Besuk Kobo'an").
const Q = "[out:json][timeout:60];way(id:1009765181,1212099054);out geom tags;";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
let osm = null;
for (const ep of OVERPASS) {
  try {
    const r = await fetch(`${ep}?data=${encodeURIComponent(Q)}`, { headers: { "user-agent": "rewindu-content-script" } });
    const j = r.ok ? await r.json() : null;
    if (j?.elements?.length === 2) { osm = j; break; }
  } catch { /* coba server berikutnya */ }
}
if (!osm) throw new Error("Overpass tidak menjawab; ulangi beberapa menit lagi");
fs.writeFileSync(`${S}/web/ww.json`, JSON.stringify(osm));
console.log("OSM 2 ruas ok →", S);
