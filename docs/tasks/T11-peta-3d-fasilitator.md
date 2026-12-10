# T11: Aset peta dan layar fasilitator 3D

> Dokumen ini ditulis per bagian. Bagian ini menjelaskan **T11a** (langkah 1–5): fungsi lapisan peta dan skrip unduh aset. **T11b** (langkah 6–8, layar fasilitator 3D di laptop) belum dikerjakan. Bagian "Layar fasilitator" akan ditambahkan setelah T11b selesai.

**Status:** T11a selesai pada 2026-12-11, commit `8070ee2..f44f85a` (sudah di-merge ke `main`, merge `7e3a586`). Langkah 5 (unduh aset) dijalankan tim di laptop server. T11b belum.
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat (T11a)

- `apps/web/src/fasil/lapisan.ts`: fungsi murni pembentuk geometri lapisan peta: `zonaRekomendasi` (lingkaran + sektor, berlabel "perkiraan bentuk"), `jalurApg` (potongan alur sungai sepanjang angka resmi, berlabel "ilustrasi"), `jarakKePuncak` (teks jarak berlabel "dihitung aplikasi").
- `tools/fetch-dem-tiles.ts`: `daftarUbin` (ubin XYZ untuk bbox) dan skrip unduh ubin DEM Terrarium z8–13 ke `data/tiles/terrarium/`.
- `tools/extract-basemap.md`: langkah unduh ubin DEM, pasang CLI `pmtiles`, dan ekstrak basemap PMTiles di laptop server Windows.

Fungsi `lapisan.ts` belum dipakai layar mana pun. Pemakaiannya ada di T11b. Skrip ubin dan panduan ekstrak sudah dijalankan tim sekali di laptop server.

## Kenapa begini

- **Label wajib di setiap geometri (constitution Prinsip II).** Jalur, zona, dan jarak di peta bukan data resmi, jadi tiap fitur membawa label. Labelnya adalah konstanta di kode (`"perkiraan bentuk"`, `"ilustrasi"`, `"dihitung aplikasi"`), bukan teks yang diketik manual. Tes memeriksa label setiap fungsi.
- **Angka jarak dihitung aplikasi, bukan dikutip.** Prinsip II melarang aplikasi memprakirakan atau menafsir status. `jarakKePuncak` hanya menghitung garis lurus dari puncak. Hasilnya diberi label "dihitung aplikasi", supaya peserta tidak mengira itu angka resmi.
- **Sumber data hanya yang terbuka (constitution Prinsip VI).** Ubin DEM diambil dari AWS Terrain Tiles (Terrarium, data SRTM dari USGS). Konstitusi melarang DEMNAS karena lisensinya tidak jelas, dan melarang `tile.openstreetmap.org` untuk prefetch atau offline. Karena itu skrip mengambil dari AWS, bukan dari sumber yang dilarang.
- **Aset di-host sendiri (constitution Prinsip VI).** Ubin dan basemap disimpan di `data/` di laptop server. Dengan begitu peta tetap jalan saat tidak ada internet, dan sesi replay tidak bergantung pada layanan luar.
- **Atribusi dicatat (constitution Prinsip VI).** Lisensi dan kalimat atribusi (SRTM, OpenStreetMap) dicatat di `docs/DATA_LICENSES.md`. Kalimat atribusi tampil di peta saat T11b selesai.
- **Tanpa kredensial.** Unduhan ini memakai data publik. Skrip tidak membaca `.env`, dan agent tidak menyentuh `.env`.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/web/src/fasil/lapisan.ts` | Tiga fungsi geometri/teks lapisan peta dan konstanta label |
| `apps/web/test/lapisan.test.ts` | Empat tes untuk tiga fungsi di atas |
| `tools/fetch-dem-tiles.ts` | `daftarUbin`, `urlUbin`, `unduhUbin`, dan skrip utama |
| `tools/test/tiles.test.ts` | Enam tes untuk daftar dan unduhan ubin (unduhan memakai `fetch` palsu) |
| `tools/extract-basemap.md` | Panduan manual di laptop Windows: unduh ubin, pasang `pmtiles`, ekstrak basemap |
| `apps/web/tsconfig.json`, `tools/tsconfig.json` | Konfigurasi type-check |
| `apps/web/package.json`, `tools/package.json`, `package.json`, `package-lock.json` | Dependensi baru dan `tools` sebagai workspace npm |

## Cara kerja

1. **Hitung ubin.** `daftarUbin` mengubah kotak Semeru (lon 112,65–113,20; lat −8,38 sampai −7,84) menjadi daftar nomor ubin XYZ untuk zoom 8 sampai 13. Panduan menyebut hasilnya 253 ubin (z8: 1, z9: 1, z10: 4, z11: 16, z12: 49, z13: 182).
2. **Unduh ubin.** `unduhUbin` mengunduh satu per satu dengan jeda 100 ms. Ubin ditulis dulu ke berkas `.part`, lalu diganti namanya. Ubin yang sudah ada dilewati. Ubin yang gagal dicatat, dan perintah bisa dijalankan ulang.
3. **Ekstrak basemap.** Panduan memakai `pmtiles extract` untuk mengambil kotak yang sama dari build harian Protomaps, dengan zoom maksimal 15. Hasilnya `data/basemap.pmtiles`.
4. **Bentuk zona.** `zonaRekomendasi` membuat lingkaran dengan radius tertentu dan sektor (busur) dari titik pusat, dengan sudut awal dan akhir dalam derajat. Keduanya diberi label "perkiraan bentuk".
5. **Potong jalur.** `jalurApg` memotong garis alur sepanjang `km` dari titik awal, yaitu titik paling hulu. Garis harus urut dari hulu ke hilir. Hasilnya diberi label "ilustrasi". Angka `km` harus angka resmi yang sudah terbit pada tahap itu.
6. **Tulis jarak.** `jarakKePuncak` menghitung jarak garis lurus dan menulisnya dengan koma desimal, misalnya `±11,1 km (dihitung aplikasi)`.

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| `daftarUbin bbox Semeru z8 berisi ubin yang memuat puncak` (tiles) | Ubin z8 untuk puncak adalah x 208, y 133 |
| `daftarUbin z8–13 mencakup setiap zoom dan ubin puncak di z13` (tiles) | Semua zoom 8–13 ada, tidak ada ubin ganda, ubin puncak z13 (6665, 4281) ikut |
| `daftarUbin menolak zMin > zMax dan bbox terbalik` (tiles) | Input terbalik ditolak, tidak diam-diam menghasilkan daftar kosong |
| `urlUbin memakai AWS Terrain Tiles format Terrarium` (tiles) | Alamat unduhan sesuai format sumber |
| `unduhUbin melewati berkas yang sudah ada dan menulis yang belum` (tiles) | Ubin yang sudah ada tidak diunduh ulang dan tidak ditimpa |
| `unduhUbin mencatat kegagalan HTTP tanpa menulis berkas` (tiles) | Ubin yang gagal tidak meninggalkan berkas rusak |
| `zonaRekomendasi: lingkaran 1 km dan sektor 5 km berlabel perkiraan bentuk` (lapisan) | Dua fitur, keduanya berlabel "perkiraan bentuk", jarak dan arah sesuai |
| `jalurApg memotong garis sepanjang 4 km (toleransi 50 m)` (lapisan) | Panjang hasil 4 km ± 50 m, mulai dari puncak, label "ilustrasi", garis asli tidak diubah |
| `jalurApg menolak panjang tidak positif` (lapisan) | Panjang 0 dan NaN ditolak |
| `jarakKePuncak memakai koma desimal dan label dihitung aplikasi` (lapisan) | Format angka Indonesia dan label "dihitung aplikasi" |

Tes ini memakai `fetch` palsu, jadi tes tidak pernah mengunduh dari internet. Menurut `PROGRESS.md`, ke-10 tes ini lulus di `npm test` (paket web dan tools). Penulis dokumen ini tidak menjalankan ulang tes. Perlu dicek tim: jalankan `npm test` di `main`.

## Keputusan yang diambil saat implementasi

- **`tools/` dijadikan workspace npm (`@rewindu/tools`)** — supaya `npm test` dan `npm run build` di root ikut menjalankan `tools/test/tiles.test.ts` dan type-check skrip tanpa mencampurnya ke paket web — risiko bila salah: kecil; satu entri tambahan di `workspaces` root dan `package-lock.json`.
- **`daftarUbin` diletakkan di `tools/fetch-dem-tiles.ts`** (bukan di `lapisan.ts`) karena hanya dipakai skrip unduh; skrip hanya berjalan bila dieksekusi langsung, jadi aman diimpor tes — risiko: bila layar web kelak butuh daftar ubin, fungsi perlu dipindah ke modul bersama.
- **Submodul `@turf/*` 7.5.1, bukan `@turf/turf`** — hanya 4 fungsi yang dipakai, bundle peta lebih kecil; versi sama dengan plan — risiko: tidak ada perbedaan perilaku.
- **`apps/web` diberi `tsconfig.json` (Bundler, DOM, noEmit) dan skrip `build` = type-check** — supaya build root memeriksa tipe `lapisan.ts`; T11b menambah `vite build`.
- **Skrip ubin menulis ke berkas `.part` lalu rename**, dan melewati berkas yang sudah ada — unduhan terputus tidak meninggalkan PNG rusak yang dianggap selesai.
- **Skrip tidak membaca `.env`**; `TILES_DIR` hanya dari environment proses (bawaan `./data/tiles`) — agent dilarang menyentuh `.env`; risiko: bila tim mengubah `TILES_DIR` di `.env`, perlu diset juga saat menjalankan skrip (tertulis di `tools/extract-basemap.md`).
- **Koordinat semua fungsi berurutan GeoJSON `[lon, lat]`**; `jalurApg` mengasumsikan garis berurutan hulu → hilir; bila garis lebih pendek dari `km`, hasilnya seluruh garis.
- **`unduhUbin` menerima `fetch` sebagai opsi** — supaya tes bisa memakai `fetch` palsu dan tidak bergantung pada internet.

### Catatan untuk T11b (dari PROGRESS.md)

- Basemap PMTiles luring butuh style Protomaps (`@protomaps/basemaps`, BSD-3-Clause) beserta glyph dan sprite yang di-host sendiri. Tanpa itu, label peta tidak tampil saat luring.
- Garis OSM yang arahnya terbalik harus dibalik di T09 atau T11b, karena `jalurApg` mengasumsikan urutan hulu → hilir.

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
| go-pmtiles (CLI `pmtiles`) | perlu dicek tim: versi yang dipakai saat langkah 5 (catat dari `pmtiles version`) | BSD-3-Clause | ekstrak basemap; dijalankan manual, bukan dependensi npm |

Data (untuk `docs/DATA_LICENSES.md`): AWS Terrain Tiles Terrarium (SRTM, "courtesy of the U.S. Geological Survey"); basemap Protomaps dari OpenStreetMap (ODbL, "© OpenStreetMap contributors"). Tanggal build Protomaps: perlu dicek tim (dicatat saat langkah 5).

## Kemungkinan pertanyaan juri

1. **Kenapa ada tulisan "perkiraan bentuk" dan "ilustrasi" di peta?** — Karena bentuk zona dan jalur bukan data resmi. Aturan konstitusi (Prinsip II) mewajibkan label itu. Label dipasang oleh kode, jadi tidak bisa terlewat.
2. **Apakah angka jarak di peta itu data resmi?** — Tidak. Itu hitungan garis lurus dari puncak oleh aplikasi, dan diberi label "dihitung aplikasi".
3. **Dari mana data elevasi (DEM) berasal, dan kenapa bukan DEMNAS?** — Dari AWS Terrain Tiles (data SRTM dari USGS, domain publik). DEMNAS dilarang konstitusi karena lisensinya tidak jelas.
4. **Kenapa peta tidak diambil langsung dari internet saat sesi?** — Supaya peta tetap jalan tanpa internet. Aset disimpan di laptop server. Tile OpenStreetMap publik juga dilarang untuk prefetch.
5. **Apakah unduhan ini memakai kredensial MAGMA?** — Tidak. Data peta terbuka. Skrip tidak membaca `.env`.
6. **Apakah jalur di peta itu jalur awan panas yang sebenarnya?** — Bukan data resmi. `jalurApg` hanya memotong garis alur OSM sepanjang angka km resmi, dan diberi label "ilustrasi". Pengecekan angka km ada di data skenario (validator T05 mewajibkan `ilustrasi: true` untuk garis, poligon, dan kolom). Perlu dicek tim: pengecekan ini belum diuji dengan data skenario asli.
7. **Berapa ubin yang diunduh?** — 253 ubin untuk zoom 8 sampai 13, dengan kotak Semeru. Jumlah di laptop server perlu dicek tim dengan `Get-ChildItem` seperti di panduan.
