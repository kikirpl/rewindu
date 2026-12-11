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

---

## T11b: layar fasilitator 3D (langkah 6 dan 8; langkah 7 manual belum)

> Bagian ini catatan pelaksana T11b (Claude Code, Opus 5.5). Penjelasan lengkap untuk tim/juri ditulis penulis dokumen setelah merge.

**Berkas baru:** `apps/web/fasil.html`, `apps/web/src/fasil/{main,peta,panel,tampilan,gaya-peta}.ts`, `apps/web/src/fasil/style.css`, `apps/web/test/fasil-{tampilan,peta,panel}.test.ts`.
**Berkas diubah:** `apps/web/vite.config.ts` (input `fasil`), `apps/web/package.json`, `apps/server/src/{server.ts,realtime/socket.ts,routes/fasil.ts}`, `apps/server/test/server.test.ts`, `tools/extract-basemap.md` (langkah 4 glyph dan sprite).

### Keputusan (T11b)

- Keputusan: layar fasil menahan tampilan sendiri lewat fungsi murni `bolehTampil(fase)` — rekomendasi hanya di fase rekomendasi/panduan/debrief, panduan hanya di panduan/debrief, debrief (termasuk `terbit_kemudian`) hanya di debrief, hasil hanya di hasil/rekomendasi/panduan — alasan: `sesi:status` fasil memuat rekomendasi dan panduan sejak awal tahap (T08), sedangkan layar ini diproyeksikan; tes untuk semua 10 fase, di tingkat fungsi dan DOM — risiko: spec F5 menyebut layar pembuka menampilkan "status & rekomendasi yang berlaku saat itu"; dengan aturan koordinator, rekomendasi tahap pembuka (tanpa voting, hanya fase `pengantar`) tidak pernah tampil di layar fasil. Bila tim ingin rekomendasi pembuka tampil, ubah `bolehTampil` untuk tahap tanpa `pertanyaan` (satu baris + tes).
- Keputusan: `sesi:status` fasil ditambah `infoPembuka` (butir `info_saat_itu` tahap 0 hasil `kontenTahap`, disaring lagi `diketahuiPada` ≤ jam tahap berjalan), `lapisanPeta` (hanya definisi lapisan aktif: `tahap.lapisan`, atau `debrief.lapisan` di fase debrief), dan `atribusiPeta` — alasan: berkas task meminta "status saat itu (dari tahap pembuka)", lapisan dari `tahap.lapisan`, dan atribusi skenario, tetapi payload T08 tidak memuat data itu; lapisan debrief (lokasi terdampak) tidak terkirim sebelum debrief — risiko: bila status berubah di tengah skenario (mis. skenario cadangan 2025), panel "Status saat itu (dari pembuka)" tetap menampilkan status pembuka; status baru harus ditulis sebagai `info_saat_itu` di tahap itu (tampil di kartu INFO SAAT ITU).
- Keputusan: `GET /api/fasil/scenarios` menambah `kodeGunung` — alasan: panel "Status gunung saat ini" sudah tampil di layar pilih skenario (spec flow F2) — risiko: tidak ada.
- Keputusan: CSP `connect-src` dan `img-src` mengizinkan `https://tiles.openfreemap.org` (konstanta `ORIGIN_OPENFREEMAP`) — alasan: tanpa itu cadangan basemap daring diblokir CSP `default-src 'self'` — risiko: satu host luar diizinkan; hanya dipakai bila `basemap.pmtiles` tidak ada.
- Keputusan: glyph dan sprite di-host di `TILES_DIR` (`data/tiles/fonts/{fontstack}/{range}.pbf`, `data/tiles/sprites/v4/light*`), disajikan route `/tiles/*` yang sudah ada (tanpa route baru; tes server membuktikan nama berspasi `Noto%20Sans%20Regular` tersaji) — risiko: bila `TILES_DIR` diubah, aset harus disalin ke folder itu.
- Keputusan: route `/fasil` → `fasil.html` dan opsi `dirWeb` di `buildServer` (untuk tes; bawaan `apps/web/dist`) — alasan: spec menyebut halaman `/fasil`; route `/j/:kode` sebelumnya belum dites — risiko: tidak ada.
- Keputusan: pilihan basemap lewat `HEAD /basemap.pmtiles` (200 → luring Protomaps `light`, label `lang: "id"`; selain itu OpenFreeMap `liberty`; bila OpenFreeMap juga gagal → latar polos + medan lokal). Medan (`raster-dem` Terrarium, exaggeration 1,5, `hillshade` di bawah garis/label pertama) ditambahkan ke style mana pun lewat `tambahMedan` — risiko: tanpa internet dan tanpa `basemap.pmtiles`, peta hanya latar polos + medan.
- Keputusan: MapLibre 6 memuat worker dari samping modulnya; setelah dibundel Vite lokasinya diberikan lewat `setWorkerUrl(import "maplibre-gl/dist/maplibre-gl-worker.mjs?url")` — risiko: tidak ada (worker dari origin sendiri, sesuai CSP `worker-src 'self'`).
- Keputusan: kontrol atribusi `compact: false` (selalu terbuka) berisi `atribusiPeta` + "SRTM courtesy of the U.S. Geological Survey" + "© OpenStreetMap contributors"; teks skenario di-escape dulu karena kontrol atribusi MapLibre merender HTML — risiko: tidak ada.
- Keputusan: label lapisan dari `labelLapisan`: `poligon` + `ilustrasi:true` → "(perkiraan bentuk)", `garis`/`kolom`/`titik` + `ilustrasi:true` → "(ilustrasi)"; titik diberi jarak `jarakKePuncak` "(dihitung aplikasi)"; daftar lapisan aktif juga tampil di panel ("Di peta") supaya label tetap terbaca bila bertumpuk di peta. Lapisan `wms` (KRB) belum digambar (nama layer belum ada). Lapisan `kolom` memakai properti fitur `tinggiM` (tinggi kolom di atas permukaan, m; bawaan 1000) — risiko: **T09** harus menulis `tinggiM` dari angka resmi bila memakai lapisan kolom; `zonaRekomendasi`/`jalurApg` (T11a) dipakai T09 untuk membuat GeoJSON lapisan, layar fasil tidak menghitung ulang geometri.
- Keputusan: `flyTo` 4.000 ms, hanya saat target berganti (`kunciKamera`: tahap baru, atau masuk/keluar ikhtisar), zoom dibatasi 8–16 dan pitch 0–70 (`maxPitch` 70), tanpa `essential` (pengguna `prefers-reduced-motion` langsung melompat) — risiko: tidak ada.
- Keputusan: tombol aksi (termasuk Tutup sesi) nonaktif sejak diklik sampai `sesi:status` atau `galat` berikutnya, dengan pengaman 5 detik; `galat` ditampilkan sopan (`pesanGalat`; `terlalu_cepat` → "Tunggu sebentar…"); `fasil:tutup` hanya dikirim setelah dialog konfirmasi (overlay sendiri, bukan `window.confirm`) — risiko: tidak ada.
- Keputusan: label jenis waktu memakai `labelJenisWaktu` bersama (T10b; `periode` → "periode laporan"); `catatanWaktu` ditulis dalam kurung tepat di samping waktunya; banner tanpa tanggal (`pasangBanner` tanpa tanggal, T10b) di layar login dan pilih skenario — risiko: tidak ada.
- Keputusan: QR lobi digambar di peramban dengan `qrcode` (MIT, sudah dipakai server) dari `location.origin + /j/<kode>`; bila layar dibuka lewat `localhost`/`127.0.0.1` muncul peringatan untuk membuka lewat alamat LAN — alasan: FR-001 dan spec flow F4 (QR besar di proyektor) — risiko: tidak ada.
- Keputusan: sesi terakhir disimpan di `localStorage` (`rewindu.fasil.sesi`: `sessionId`, `roomCode`) untuk tombol "Lanjutkan sesi"; UUID sesi tidak pernah tampil di layar (hanya di `href` ekspor) — risiko: siapa pun dengan akses peramban laptop itu dan cookie fasil yang berlaku bisa melanjutkan sesi; sama dengan keputusan T08.
- Keputusan: panel status terkini menampilkan semua field skalar record `/v2/volcano/list` apa adanya (objek bersarang diratakan satu tingkat), karena nama field belum dipastikan — risiko: panel bisa panjang; rapikan setelah nama field asli diketahui dari keluaran CLI.
- Keputusan: reveal terbaru (lapis 1, lapis 2, hasil, debrief) ditaruh di atas panel dan panel digulir ke atas saat fase berganti; halaman dikunci satu layar (panel bergulir di dalam) sehingga bilah aksi, atribusi peta, dan footer selalu terlihat — alasan: hasil smoke test 1600×900 — risiko: tidak ada.
- Catatan: konsol peramban mencatat satu pelanggaran CSP `script-src` dari chunk bersama: itu probe `allowsEval` zod (`try { Function("") } catch`), sudah ada sejak `j.html` T10, ditangkap zod dan tidak berdampak. Bisa dibisukan dengan `z.config({ jitless: true })` di `packages/shared` bila tim mau.

### Komponen baru (T11b)

Versi persis dari `package-lock.json`. Semua dipakai runtime hanya di bundle `fasil` (bundle `j` tidak memuatnya).

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| maplibre-gl | 6.22.0 | BSD-3-Clause | peta 3D, medan, hillshade (runtime, `apps/web`) |
| pmtiles | 4.5.0 | BSD-3-Clause | protokol `pmtiles://` untuk basemap luring (runtime, `apps/web`) |
| @protomaps/basemaps | 5.7.2 | BSD-3-Clause | layer style Protomaps `light` (runtime, `apps/web`) |
| qrcode | 1.5.4 | MIT | QR kode ruang di lobi (runtime, `apps/web`; versi sama dengan server) |
| @types/qrcode | 1.5.6 | MIT | tipe (pengembangan) |

Dependensi transitif baru (semua open source): @mapbox/point-geometry 1.1.0 (ISC), @mapbox/tiny-sdf 2.3.0 (BSD-2-Clause), @mapbox/unitbezier 1.0.0 (BSD-2-Clause), @mapbox/vector-tile 3.0.0 (BSD-3-Clause), @mapbox/jsonlint-lines-primitives 2.0.3 (MIT), @maplibre/geojson-vt 7.0.1 (ISC), @maplibre/maplibre-gl-style-spec 27.2.0 (ISC), @maplibre/mlt 1.4.0 (MIT OR Apache-2.0), @maplibre/vt-pbf 4.3.3 (MIT), bidi-js 1.1.0 (MIT), earcut 3.2.4 (ISC), fflate 0.8.4 (MIT), gl-matrix 3.4.4 (MIT), json-stringify-pretty-compact 4.0.0 (MIT), kdbush 4.1.0 (ISC), minimist 1.2.8 (MIT), murmurhash-js 1.0.0 (MIT), pbf 5.2.1 (BSD-3-Clause), potpack 2.1.0 (ISC), protocol-buffers-schema 3.6.1 (MIT), quickselect 3.0.0 (ISC), tinyqueue 3.0.0 (ISC), zustand 5.1.0 (MIT). Paket `@mapbox/*` adalah pustaka open source, bukan layanan Mapbox.

Aset data (diunduh manual, tidak di git): glyph Noto Sans dari `protomaps/basemaps-assets` (SIL Open Font License 1.1); sprite `v4/light` dari repo yang sama (turunan `tangrams/icons`, MIT). Layanan cadangan daring: OpenFreeMap (`tiles.openfreemap.org`, data OSM ODbL; atribusi dari style-nya ikut tampil).

Ukuran bundle (gzip, `vite build`): halaman `j` 43,7 KB (j.js 3,0 + chunk bersama 39,4 + css 0,8 + html 0,4; tanpa MapLibre; sebelumnya 41,7 KB, kenaikan dari T10b dan pemecahan chunk bersama). Halaman `fasil`: 381 KB (fasil.js 329,1 + chunk bersama 39,4 + css 12,1 + html 0,6) + worker MapLibre 150 KB dimuat terpisah.

### Uji manual untuk ketua tim (langkah 7, BELUM dijalankan)

Di laptop server, setelah langkah 5 dan `tools/extract-basemap.md` langkah 1–4 (ubin DEM, `basemap.pmtiles`, glyph, sprite).

1. Siapkan: `npm install && npm run build`. Pastikan skenario terbit (`npm run admin -- validate` lalu `npm run admin -- publish`) dan buat kode akses (`npm run admin -- code:create --label uji --hari 1`, catat kodenya).
2. `npm start`. Catat alamat LAN yang dicetak (mis. `http://192.168.137.1:3000`).
3. Di Chrome/Edge laptop buka **`http://<alamat-LAN>:3000/fasil`** (bukan `localhost`, supaya QR bisa dipakai ponsel). Harus terlihat: banner "REPLAY HISTORIS, bukan status terkini, …" dan form kode akses. Masuk dengan kode dari langkah 1.
4. Layar pilih: tombol "Buat sesi baru: Semeru, …" dan kotak bergaris putus "Status gunung saat ini · Semeru" dengan "diambil … WIB" (atau "Belum ada data status terkini tersimpan" + "pembaruan tidak tersedia" bila tanpa kredensial). Klik buat sesi.
5. Lobi: QR besar, kode ruang 6 huruf, URL `http://<alamat-LAN>:3000/j/<kode>`. Buka URL itu di **2 tab peserta** (atau 2 ponsel di hotspot), pilih peran berbeda. Lobi harus menulis "2 peserta bergabung".
6. Footer bawah peta harus berisi "Basemap: luring (PMTiles lokal)". Bila tertulis "daring (OpenFreeMap)" berarti `data/basemap.pmtiles` tidak ditemukan; "tidak tersedia" berarti tidak ada basemap dan tidak ada internet.
7. Klik **Mulai sesi** → **Mulai tahap 1**. Harus terlihat: medan Semeru **3D** (kerucut terlihat, ada bayangan hillshade), label jalan/desa berbahasa Indonesia dengan huruf rapi (bukan kotak), kamera terbang pelan (±4 detik) ke lokasi tokoh, titik puncak dan titik tokoh dengan "±x,x km (dihitung aplikasi)". Kontrol atribusi kanan bawah peta selalu terbuka dan memuat atribusi skenario + "SRTM courtesy of the U.S. Geological Survey" + "© OpenStreetMap contributors".
8. Di setiap tahap: zona berlabel "(perkiraan bentuk)" dan jalur awan panas berlabel "(ilustrasi)" di peta dan di daftar "Di peta" panel. Kartu PERISTIWA dan INFO SAAT ITU punya sumber dan waktu; butir VEN dengan `catatanWaktu` menampilkan catatan itu dalam kurung di samping waktunya; laporan berperiode tertulis "periode laporan …".
9. Sebelum fase rekomendasi: **tidak boleh** ada teks rekomendasi resmi, panduan, atau butir "Terbit kemudian" di layar fasil (cek di fase pengantar, voting, terkunci, hasil).
10. **Buka voting**: timer berjalan mundur dari `timerDetik`, "x/y menjawab" berubah saat tab peserta memilih (tanpa distribusi). Klik tombol cepat dua kali: tombol harus nonaktif sampai layar berganti; bila muncul "Tunggu sebentar, permintaan terlalu cepat", itu batas server dan aman.
11. **Kunci voting** → **Buka hasil**: batang per pilihan dipecah per peran + "Tidak menjawab", tanpa skor. **Buka rekomendasi resmi** (lapis 1, teks verbatim) → **Buka kewenangan dan panduan** (lapis 2 + pertanyaan diskusi). Ponsel peserta menampilkan rekomendasi pada saat yang sama.
12. Ulangi sampai tahap terakhir → **Buka debrief**: butir "Terbit kemudian" bertanggal, pertanyaan diskusi, lapisan debrief di peta, tombol **Ekspor CSV** dan **Ekspor JSON** di footer mengunduh berkas.
13. **Tutup sesi**: muncul dialog konfirmasi. **Batal** → sesi tetap. **Ya, tutup sesi** → panel "Sesi ditutup", ekspor tetap bisa.
14. Uji pulih: di tengah voting, muat ulang halaman fasil → "Lanjutkan sesi ruang …" kembali ke fase yang sama dengan timer yang sama.
15. Uji luring: putus Wi-Fi internet laptop (hotspot tetap jalan), muat ulang `/fasil`: peta, label, dan medan tetap tampil.

Kirim ke koordinator: screenshot langkah 7, 11, dan 12; teks footer "Basemap: …"; dan galat merah di konsol peramban (F12) bila ada (abaikan pesan CSP `script-src` dari probe zod).


## T11c (perbaikan review)

Perbaikan dari `docs/REVIEW_AKHIR.md` untuk peta dan panel fasilitator: Minor 4, 11, dan 12. Tes di `apps/web/test/fasil-panel.test.ts` (+1 tes) dan `apps/web/test/fasil-peta.test.ts` (+2 tes; `daftarAtribusi` dan `spesifikasiLapisan` diperbarui).

- **Minor 4 (cache dan kata "terkini").** Panel status gunung tidak menyebut data cache "terkini" atau "saat ini". Judulnya sekarang "Status gunung · data cache MAGMA · Semeru", catatannya "Data dari cache MAGMA Indonesia, PVMBG, bukan bagian replay.", dan lencana "mungkin kedaluwarsa" dari `ringkasStatusTerkini` tetap. Tes memeriksa kedua nilai `kedaluwarsa` (US6 #2). Uji manual langkah 4 di bagian ini perlu membaca teks baru.
- **Minor 11 (atribusi DEM).** `ATRIBUSI_DEM` memuat dua bagian: "SRTM courtesy of the U.S. Geological Survey" (sesuai `docs/DATA_LICENSES.md`) dan "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration" (kalimat resmi dari atribusi joerd yang dikutip `docs/referensi/riset/catatan-stack-teknis.md`, bukan karangan). Keduanya digabung dengan " · " dan tampil lewat `daftarAtribusi`.
- **Minor 12 (kolom tanpa tinggi).** Lapisan `kolom` hanya menggambar fitur yang `tinggiM`-nya angka hingga > 0. Fitur lain dibuang, dan bila tidak ada fitur valid `spesifikasiLapisan` mengembalikan `null`. Nilai bawaan 1000 m dihapus; ekspresi tinggi sekarang `["get", "tinggiM"]`.

Keputusan: judul dan catatan panel status gunung memakai "data cache MAGMA" tanpa kata "terkini" atau "saat ini" — alasan: US6 #2 dan Prinsip II, data yang melewati TTL tidak boleh disebut terkini — risiko: rujukan di uji manual langkah 4 perlu disesuaikan dengan teks baru; kesegaran hanya terlihat dari waktu "diambil" dan lencana.

Keputusan: atribusi DEM memakai SRTM/USGS dan ETOPO1/NOAA sekaligus, dengan kalimat ETOPO1 dari kutipan joerd di `catatan-stack-teknis.md` — alasan: plan "Peta 3D" dan Minor 11 menyebut keduanya — risiko: `docs/DATA_LICENSES.md` baris Terrarium masih hanya memuat kalimat SRTM di kolom atribusi; koordinator perlu menyamakannya saat merge (berkas itu di luar cakupan T11c).

Keputusan: kolom abu yang tidak punya `tinggiM` valid tidak digambar, dan bawaan 1000 m dihapus — alasan: Prinsip I, angka tinggi harus berasal dari data resmi (ditulis T09), bukan karangan aplikasi — risiko: bila T09 lupa menulis `tinggiM`, kolom itu hilang dari peta; pratinjau di T09 harus memeriksa ini.

Hasil tes: `npm test` di root hijau, 198 tes (shared 13, server 130, web 49, tools 6; web sebelumnya 43).
