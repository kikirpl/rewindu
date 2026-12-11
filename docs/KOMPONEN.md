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
| qrcode | 1.5.4 | https://www.npmjs.com/package/qrcode | MIT | QR URL LAN di terminal (server) dan QR kode ruang di lobi (web) |
| maplibre-gl | 6.22.0 | https://www.npmjs.com/package/maplibre-gl | BSD-3-Clause | Peta 3D, medan, hillshade di layar fasilitator (hanya bundle `fasil`) |
| pmtiles | 4.5.0 | https://www.npmjs.com/package/pmtiles | BSD-3-Clause | Protokol `pmtiles://` untuk basemap luring (hanya bundle `fasil`) |
| @protomaps/basemaps | 5.7.2 | https://www.npmjs.com/package/@protomaps/basemaps | BSD-3-Clause | Layer style Protomaps `light` (hanya bundle `fasil`) |

Dependensi transitif MapLibre (semua open source, ISC/MIT/BSD/Apache-2.0): @mapbox/point-geometry, @mapbox/tiny-sdf, @mapbox/unitbezier, @mapbox/vector-tile, @mapbox/jsonlint-lines-primitives, @maplibre/geojson-vt, @maplibre/maplibre-gl-style-spec, @maplibre/mlt, @maplibre/vt-pbf, bidi-js, earcut, fflate, gl-matrix, json-stringify-pretty-compact, kdbush, minimist, murmurhash-js, pbf, potpack, protocol-buffers-schema, quickselect, tinyqueue, zustand (versi dan lisensi persis di `docs/tasks/T11-peta-3d-fasilitator.md`). Paket `@mapbox/*` adalah pustaka open source, bukan layanan Mapbox.

Dependensi transitif runtime berlisensi BlueOak-1.0.0 (lisensi permisif yang disetujui OSI, setara MIT), ikut lewat `@fastify/static`: glob 14.0.9, minimatch 11.0.12, lru-cache 11.6.0, minipass 7.1.3, path-scurry 3.0.3, @isaacs/nonrecursive-glob-match 1.1.0.

Ringkasan lisensi seluruh paket produksi (`npm ls --omit=dev --all`, 11 Des 2026, 163 paket pihak ketiga): MIT 128, ISC 20, BSD-3-Clause 9, BlueOak-1.0.0 6 (di atas), BSD-2-Clause 2 (`@mapbox/tiny-sdf` 2.3.0, `@mapbox/unitbezier` 1.0.0), 0BSD 1 (`tslib` 2.9.1), MIT OR Apache-2.0 1 (`@maplibre/mlt` 1.4.0). Semuanya lisensi open source permisif. Daftar lengkap versi dan lisensi ada di `docs/sbom.json` (CycloneDX). Paket workspace sendiri (`@rewindu/*`) belum punya field `license`: lisensi karya mengikuti keputusan tim dan ketentuan pengalihan hak ekonomi ke PVMBG (Peraturan §9).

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
| go-pmtiles (CLI `pmtiles`) | 1.31.2 (dipakai 11 Des 2026) | https://github.com/protomaps/go-pmtiles | BSD-3-Clause | Ekstrak basemap `data/basemap.pmtiles` (dijalankan manual, bukan paket npm) |

SQLite sendiri (mesin basis data yang dibundel Node.js di `node:sqlite`) berstatus public domain. better-sqlite3 dan @types/better-sqlite3 dihapus 11 Des 2026 (T03b) karena butuh compiler C++ di Windows.

## Data dan layanan eksternal

| Nama | Sumber | Lisensi / ketentuan | Dipakai untuk |
|---|---|---|---|
| API MAGMA Indonesia (PVMBG) | https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW | Akses terbatas peserta MAGMA API Hackathon 2026 | Data VAR, VEN, VONA, siaran pers, status gunung |
| AWS Terrain Tiles (Terrarium) | https://registry.opendata.aws/terrain-tiles/ | Data terbuka; SRTM courtesy of the U.S. Geological Survey | Ubin elevasi medan 3D, diunduh sekali ke `data/tiles/` (11 Des 2026: 253 ubin z8–13, 9,7 MB) |
| Protomaps basemap (OpenStreetMap) | https://maps.protomaps.com/builds/ | ODbL (© OpenStreetMap contributors) | Basemap luring `data/basemap.pmtiles`: build 20261210, diekstrak 11 Des 2026, bbox 112.65,-8.38,113.20,-7.84, z0–15, 3.340 ubin, 14,6 MB |
| Glyph Noto Sans (basemaps-assets) | https://github.com/protomaps/basemaps-assets | SIL Open Font License 1.1 | Huruf label peta luring, diunduh manual ke `data/tiles/fonts/` (zip cabang `main`, 11 Des 2026) |
| Atkinson Hyperlegible Next (font variabel wght 200–800, subset latin, woff2) | https://github.com/googlefonts/atkinson-hyperlegible-next (diambil lewat Google Fonts 11 Des 2026; sha256 `1e4cea71d75ec427581d6259fc07148a2e60d60d16cabf4b4f5360487b3f9dc3`) | SIL Open Font License 1.1 (`apps/web/src/shared-ui/fonts/OFL.txt`) | Huruf antarmuka layar fasilitator dan ponsel, di-host sendiri di `apps/web/src/shared-ui/fonts/` (T14) |
| Sprite Protomaps `v4/light` (basemaps-assets) | https://github.com/protomaps/basemaps-assets | MIT (turunan `tangrams/icons`) | Ikon peta luring, diunduh manual ke `data/tiles/sprites/v4/` (zip cabang `main`, 11 Des 2026) |
| OpenFreeMap | https://openfreemap.org | Layanan gratis; data OSM (ODbL) | Basemap cadangan daring bila `basemap.pmtiles` tidak ada |
