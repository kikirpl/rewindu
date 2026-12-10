# T11: Aset peta dan layar fasilitator 3D

**Status:** T11a (langkah 1–4) selesai; langkah 5 (unduh aset) menunggu laptop server; T11b (layar fasilitator) belum.
**Penanggung jawab di tim (yang menjelaskan ke juri):** <nama>

## Apa yang dibuat (T11a)

- `apps/web/src/fasil/lapisan.ts`: fungsi murni pembentuk geometri lapisan peta: `zonaRekomendasi` (lingkaran + sektor, berlabel "perkiraan bentuk"), `jalurApg` (potongan alur sungai sepanjang angka resmi, berlabel "ilustrasi"), `jarakKePuncak` (teks jarak berlabel "dihitung aplikasi").
- `tools/fetch-dem-tiles.ts`: `daftarUbin` (ubin XYZ untuk bbox) dan skrip unduh ubin DEM Terrarium z8–13 ke `data/tiles/terrarium/`.
- `tools/extract-basemap.md`: langkah unduh ubin DEM, pasang CLI `pmtiles`, dan ekstrak basemap PMTiles di laptop server Windows.

## Keputusan yang diambil saat implementasi

- **`tools/` dijadikan workspace npm (`@rewindu/tools`)** — supaya `npm test` dan `npm run build` di root ikut menjalankan `tools/test/tiles.test.ts` dan type-check skrip tanpa mencampurnya ke paket web — risiko bila salah: kecil; satu entri tambahan di `workspaces` root dan `package-lock.json`.
- **`daftarUbin` diletakkan di `tools/fetch-dem-tiles.ts`** (bukan di `lapisan.ts`) karena hanya dipakai skrip unduh; skrip hanya berjalan bila dieksekusi langsung, jadi aman diimpor tes — risiko: bila layar web kelak butuh daftar ubin, fungsi perlu dipindah ke modul bersama.
- **Submodul `@turf/*` 7.5.1, bukan `@turf/turf`** — hanya 4 fungsi yang dipakai, bundle peta lebih kecil; versi sama dengan plan — risiko: tidak ada perbedaan perilaku.
- **`apps/web` diberi `tsconfig.json` (Bundler, DOM, noEmit) dan skrip `build` = type-check** — supaya build root memeriksa tipe `lapisan.ts`; T11b menambah `vite build`.
- **Skrip ubin menulis ke berkas `.part` lalu rename**, dan melewati berkas yang sudah ada — unduhan terputus tidak meninggalkan PNG rusak yang dianggap selesai.
- **Skrip tidak membaca `.env`**; `TILES_DIR` hanya dari environment proses (bawaan `./data/tiles`) — agent dilarang menyentuh `.env`; risiko: bila tim mengubah `TILES_DIR` di `.env`, perlu diset juga saat menjalankan skrip (tertulis di `tools/extract-basemap.md`).
- **Koordinat semua fungsi berurutan GeoJSON `[lon, lat]`**; `jalurApg` mengasumsikan garis berurutan hulu → hilir; bila garis lebih pendek dari `km`, hasilnya seluruh garis.

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| @turf/circle | 7.5.1 | MIT | lingkaran zona rekomendasi (runtime, `apps/web`) |
| @turf/sector | 7.5.1 | MIT | sektor zona rekomendasi (runtime, `apps/web`) |
| @turf/line-slice-along | 7.5.1 | MIT | potong alur sungai untuk ilustrasi jalur APG (runtime, `apps/web`) |
| @turf/distance | 7.5.1 | MIT | jarak lokasi ke puncak (runtime, `apps/web`) |
| @types/geojson | 7946.0.16 | MIT | tipe GeoJSON (pengembangan) |
| tsx | 4.23.15 | MIT | menjalankan `tools/fetch-dem-tiles.ts` (alat pengembangan, tidak di runtime) |
| vitest, typescript | sama dengan workspace lain (^5.1.2, ^7.0.2) | MIT, Apache-2.0 | tes dan type-check `apps/web`, `tools` (pengembangan) |
| go-pmtiles (CLI `pmtiles`) | rilis terbaru saat langkah 5 (catat versinya) | BSD-3-Clause | ekstrak basemap; dijalankan manual, bukan dependensi npm |

Data (untuk `docs/DATA_LICENSES.md`): AWS Terrain Tiles Terrarium (SRTM, "courtesy of the U.S. Geological Survey"); basemap Protomaps dari OpenStreetMap (ODbL, "© OpenStreetMap contributors"), tanggal build dicatat saat langkah 5.
