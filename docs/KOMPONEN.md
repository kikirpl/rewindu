# Daftar Komponen Perangkat Lunak

Wajib menurut Peraturan §6.5 dan Ketentuan Teknis §10.7. Perbarui tabel ini **dalam commit yang sama** setiap kali menambah atau mengubah paket, dataset, atau layanan.

## Runtime (ikut dijalankan aplikasi)

| Nama | Versi | Sumber | Lisensi | Dipakai untuk |
|---|---|---|---|---|
| node:sqlite (bawaan Node.js ≥ 22.13) | ikut versi Node | https://nodejs.org/api/sqlite.html | MIT (Node.js) | Basis data SQLite (snapshot, sesi, suara), tanpa dependensi native |
| zod | 4.6.7 | https://www.npmjs.com/package/zod | MIT | Validasi konfigurasi, skema skenario, payload HTTP/socket |
| @turf/circle | 7.5.1 | https://www.npmjs.com/package/@turf/circle | MIT | Lingkaran zona rekomendasi di peta (web) |
| @turf/sector | 7.5.1 | https://www.npmjs.com/package/@turf/sector | MIT | Sektor zona rekomendasi di peta (web) |
| @turf/line-slice-along | 7.5.1 | https://www.npmjs.com/package/@turf/line-slice-along | MIT | Potong alur sungai untuk ilustrasi jalur APG (web) |
| @turf/distance | 7.5.1 | https://www.npmjs.com/package/@turf/distance | MIT | Jarak lokasi ke puncak, label "dihitung aplikasi" (web) |
| fastify | 5.12.8 | https://www.npmjs.com/package/fastify | MIT | Server HTTP |
| @fastify/static | 11.0.0 | https://www.npmjs.com/package/@fastify/static | MIT | Aset statis web dan ubin peta |
| @fastify/cookie | 11.1.5 | https://www.npmjs.com/package/@fastify/cookie | MIT | Cookie sesi fasilitator |
| @fastify/rate-limit | 11.3.0 | https://www.npmjs.com/package/@fastify/rate-limit | MIT | Batas laju login dan gabung |
| @fastify/helmet | 13.2.1 | https://www.npmjs.com/package/@fastify/helmet | MIT | Header keamanan dan CSP |
| socket.io | 4.8.4 | https://www.npmjs.com/package/socket.io | MIT | Voting realtime |
| socket.io-client | 4.8.4 | https://www.npmjs.com/package/socket.io-client | MIT | Klien Socket.IO di ponsel peserta (web); juga klien tes integrasi server |
| qrcode | 1.5.4 | https://www.npmjs.com/package/qrcode | MIT | QR URL LAN di terminal |

## Alat pengembangan (tidak ikut runtime)

| Nama | Versi | Sumber | Lisensi | Dipakai untuk |
|---|---|---|---|---|
| typescript | 7.0.2 | https://www.npmjs.com/package/typescript | Apache-2.0 | Kompilasi TypeScript |
| vitest | 5.1.2 | https://www.npmjs.com/package/vitest | MIT | Uji otomatis |
| cross-env | 10.1.0 | https://www.npmjs.com/package/cross-env | MIT | Menjalankan tes dengan `TZ=UTC` di semua OS |
| @types/node | 26.6.12 | https://www.npmjs.com/package/@types/node | MIT | Tipe Node.js |
| @types/geojson | 7946.0.16 | https://www.npmjs.com/package/@types/geojson | MIT | Tipe GeoJSON |
| vite | 8.4.2 | https://www.npmjs.com/package/vite | MIT | Build multi-page halaman web (`j.html`, `fasil.html`) |
| happy-dom | 21.0.4 | https://www.npmjs.com/package/happy-dom | MIT | Lingkungan DOM untuk tes web |
| tsx | 4.23.15 | https://www.npmjs.com/package/tsx | MIT | Menjalankan `tools/fetch-dem-tiles.ts` |
| @types/qrcode | 1.5.6 | https://www.npmjs.com/package/@types/qrcode | MIT | Tipe qrcode |
| go-pmtiles (CLI `pmtiles`) | dicatat saat ekstrak basemap | https://github.com/protomaps/go-pmtiles | BSD-3-Clause | Ekstrak basemap `data/basemap.pmtiles` (dijalankan manual, bukan paket npm) |

SQLite sendiri (mesin basis data yang dibundel Node.js di `node:sqlite`) berstatus public domain. better-sqlite3 dan @types/better-sqlite3 dihapus 11 Des 2026 (T03b) karena butuh compiler C++ di Windows.

## Data dan layanan eksternal

| Nama | Sumber | Lisensi / ketentuan | Dipakai untuk |
|---|---|---|---|
| API MAGMA Indonesia (PVMBG) | https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW | Akses terbatas peserta MAGMA API Hackathon 2026 | Data VAR, VEN, VONA, siaran pers, status gunung |
| AWS Terrain Tiles (Terrarium) | https://registry.opendata.aws/terrain-tiles/ | Data terbuka; SRTM courtesy of the U.S. Geological Survey | Ubin elevasi medan 3D, diunduh sekali ke `data/tiles/` |
| Protomaps basemap (OpenStreetMap) | https://maps.protomaps.com/builds/ | ODbL (© OpenStreetMap contributors) | Basemap luring `data/basemap.pmtiles` (tanggal build dicatat saat ekstrak) |
