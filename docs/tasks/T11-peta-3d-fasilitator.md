# T11: Aset peta dan layar fasilitator 3D

**Status:** selesai pada 2026-12-11 untuk T11a, T11b, dan T11c (sudah di `main`). Langkah 5 (unduh aset) dan langkah 7 (uji manual) menunggu ketua tim.
**Commit:** T11a `8070ee2..f44f85a` (merge `7e3a586`); T11b `22417c3..7e1420b` (merge `5bfd587`); T11c `420346a..8142874` (merge `eb95a65`).
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat

Layar fasilitator di laptop server (`/fasil`) punya peta 3D medan Semeru. Kamera terbang ke lokasi tokoh di setiap tahap. Di atas peta ada zona rekomendasi, jalur awan panas (ilustrasi), dan lokasi terdampak di sesi debrief. Peta dibangun dari aset yang disimpan di laptop server, jadi tetap jalan tanpa internet. Ponsel peserta tidak memuat peta ini (FR-032).

## Kenapa begini

- **Setiap bentuk diberi label.** Zona, jalur, dan jarak bukan data resmi. Label "perkiraan bentuk", "ilustrasi", dan "dihitung aplikasi" dipasang oleh kode, jadi tidak bisa terlewat (Constitution Prinsip II, FR-024).
- **Jarak dihitung aplikasi, bukan dikutip.** Aplikasi hanya menghitung garis lurus dari puncak. Angkanya diberi label supaya tidak dikira angka resmi.
- **Layar ini diproyeksikan ke peserta.** Server mengirim rekomendasi dan panduan ke layar fasilitator sejak awal tahap (keputusan T08). Karena itu layar sendiri yang menahan apa yang boleh tampil. Ini aturan "tanpa hindsight" (Constitution Prinsip III). Lihat bagian "Cara layar tidak membocorkan".
- **Sumber terbuka dan aset disimpan sendiri** (Constitution Prinsip VI). DEMNAS dilarang karena lisensinya tidak jelas. Tile OpenStreetMap publik dilarang untuk prefetch atau offline. Karena itu ubin elevasi diambil dari AWS Terrain Tiles (SRTM dari USGS), dan basemap dibuat dari ekstrak Protomaps.
- **Atribusi tampil di peta** (Constitution Prinsip IV dan VI). Kontrol atribusi selalu terbuka.
- **Tanpa kredensial.** Semua unduhan memakai data publik. Skrip tidak membaca `.env`, dan agent tidak menyentuhnya.

## Layar fasilitator per fase

Tombol di bilah bawah menentukan pindah fase. Urutannya seperti di bawah.

| Fase | Yang tampil di layar | Tombol berikutnya |
|---|---|---|
| Lobi | QR besar, kode ruang 6 huruf, alamat `/j/<kode>`, jumlah peserta yang sudah gabung | Mulai sesi |
| Pembuka | Banner "REPLAY HISTORIS", tanggal kejadian, kartu "Rekomendasi resmi yang berlaku saat itu" (verbatim, dengan sumber, waktu, jenis waktu, catatan waktu, tautan), "Status saat itu (dari pembuka)", peta ke puncak | Mulai tahap 1 |
| Pengantar | Kamera terbang ke lokasi tokoh. Kartu PERISTIWA dan INFO SAAT ITU, lengkap dengan sumber dan waktu. Lapisan peta untuk tahap ini | Buka voting. Bila tahap tanpa pertanyaan, tombol langsung ke tahap berikutnya |
| Voting | Pertanyaan dan timer mundur. Hanya jumlah "x/y menjawab", tanpa pilihan dan tanpa hasil | Kunci voting |
| Terkunci | Voting sudah tutup, hasil belum dibuka | Buka hasil |
| Hasil | Batang per pilihan, dipecah per peran, plus "Tidak menjawab". Tanpa skor | Buka rekomendasi resmi |
| Rekomendasi | Rekomendasi resmi (lapis 1, teks verbatim) | Buka kewenangan dan panduan |
| Panduan | Kewenangan dan panduan (lapis 2), dan pertanyaan diskusi | Tahap berikutnya. Di tahap terakhir: Buka debrief |
| Debrief | Butir "Terbit kemudian" yang bertanggal, pertanyaan diskusi, lapisan debrief di peta, tombol Ekspor CSV dan Ekspor JSON | Tidak ada |
| Ditutup | Panel "Sesi ditutup". Ekspor tetap bisa diunduh | Tidak ada |

Tombol "Tutup sesi" selalu ada. Tombol itu meminta konfirmasi dulu. Pilihan "Batal" membiarkan sesi tetap jalan.

## Cara peta 3D dibangun

1. **Medan (ketinggian).** Ubin Terrarium untuk kotak Semeru (lon 112,65–113,20; lat −8,38 sampai −7,84), zoom 8 sampai 13. Totalnya 253 ubin. Diunduh sekali dengan `tools/fetch-dem-tiles.ts` dari AWS Terrain Tiles. Peta memakai ubin ini sebagai medan 3D dengan skala 1,5 kali, ditambah lapisan bayangan (hillshade) supaya kerucut terlihat.
2. **Basemap (jalan, sungai, nama tempat).** Hasil ekstrak build harian Protomaps untuk kotak yang sama, zoom maksimal 15, disimpan sebagai `data/basemap.pmtiles`. Datanya dari OpenStreetMap (ODbL). Gaya yang dipakai Protomaps `light` dengan label bahasa Indonesia.
3. **Huruf dan ikon.** Glyph Noto Sans dan sprite `light` disimpan di `data/tiles/`. Server menyajikannya di `/tiles/*`, jadi peta tidak mengambil huruf dari internet.
4. **Pilihan basemap saat layar dibuka.** Layar mengecek `/basemap.pmtiles`. Bila ada, dipakai basemap luring. Bila tidak ada, dipakai cadangan OpenFreeMap (butuh internet). Bila itu juga gagal, peta memakai latar polos dengan medan lokal. Footer peta menulis pilihannya: "luring", "daring (OpenFreeMap)", atau "tidak tersedia".
5. **Lapisan per tahap.** Lapisan aktif diambil dari tahap berjalan. Di debrief, diambil dari lapisan debrief. Tiap jenis digambar berbeda: poligon sebagai area dengan garis putus-putus, garis sebagai garis tebal, titik sebagai lingkaran dengan jarak ke puncak, dan kolom abu sebagai kolom 3D dengan tinggi dari `tinggiM`. Kolom tanpa `tinggiM` yang valid tidak digambar. Geometri zona dan jalur dibuat T09 lewat `zonaRekomendasi` dan `jalurApg`. Layar tidak menghitung ulang geometri itu. Lapisan KRB (WMS) belum digambar (lihat Keterbatasan).
6. **Kamera.** Kamera terbang (`flyTo`, 4 detik) ke lokasi tokoh, dengan sudut pandang dari tahap itu. Zoom dibatasi 8 sampai 16, dan kemiringan 0 sampai 70 derajat. Kamera hanya terbang saat tahap berganti atau saat masuk dan keluar tampilan puncak. Pengguna yang memilih "kurangi gerakan" di peramban langsung melompat ke target.
7. **Atribusi.** Kontrol atribusi di kanan bawah peta selalu terbuka. Isinya atribusi skenario, "SRTM courtesy of the U.S. Geological Survey", "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration", dan "© OpenStreetMap contributors". Teks skenario di-escape, jadi tidak bisa menyisipkan HTML.

## Cara layar tidak membocorkan rekomendasi ke proyektor

- Server mengirim rekomendasi, panduan, dan butir debrief ke layar fasilitator sejak awal tahap (keputusan T08). Layar sendiri yang memutuskan apa yang tampil.
- Fungsi murni `bolehTampil(fase)` di `apps/web/src/fasil/tampilan.ts` mengatur ini:
  - Rekomendasi tampil di fase pembuka (rekomendasi yang berlaku pada jam tahap pembuka, T06b), rekomendasi, panduan, dan debrief. Rekomendasi tahap berikutnya tetap tertahan sampai fase rekomendasi tahap itu.
  - Panduan tampil hanya di fase panduan dan debrief.
  - Debrief, termasuk butir "Terbit kemudian", tampil hanya di fase debrief.
  - Hasil voting tampil hanya di fase hasil, rekomendasi, dan panduan. Saat voting, yang tampil hanya jumlah yang sudah menjawab (FR-006).
- Tes memeriksa semua fase, di tingkat fungsi dan di tingkat DOM (`fasil-panel.test.ts`).
- Batasnya: penjagaan ini ada di tampilan. Data tetap ada di memori peramban laptop, jadi siapa pun yang membuka alat pengembang di laptop itu bisa melihatnya. Batas ini sama dengan batas akses fasilitator yang sudah dicatat di T08.

## Label dan jarak

| Teks di layar | Dipakai untuk | Dibuat oleh |
|---|---|---|
| (perkiraan bentuk) | Poligon buatan aplikasi, misalnya zona rekomendasi | `LABEL_PERKIRAAN_BENTUK` di `lapisan.ts` |
| (ilustrasi) | Garis, kolom, dan titik yang punya `ilustrasi: true`, misalnya jalur awan panas | `LABEL_ILUSTRASI`, dan `labelLapisan` di `gaya-peta.ts` |
| ±x,x km (dihitung aplikasi) | Jarak garis lurus dari puncak ke titik atau ke lokasi tokoh | `LABEL_DIHITUNG_APLIKASI` dan `jarakKePuncak` |
| Data cache MAGMA | Panel status gunung, yang bukan bagian replay | `panel.ts` |
| periode laporan | Butir yang waktunya berupa periode | `labelJenisWaktu` (T10b) |

Validator T05 menolak lapisan garis, poligon, atau kolom buatan aplikasi yang tidak punya `ilustrasi: true` (`apps/server/src/scenario/validator.ts`). Jadi lapisan seperti itu tidak bisa lolos validasi tanpa tanda ilustrasi, dan layar menambahkan labelnya.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/web/src/fasil/lapisan.ts` | Tiga fungsi geometri dan teks lapisan, serta konstanta label (T11a) |
| `tools/fetch-dem-tiles.ts` | `daftarUbin`, `urlUbin`, `unduhUbin`, dan skrip unduh ubin (T11a) |
| `tools/extract-basemap.md` | Panduan manual di laptop Windows: unduh ubin, pasang `pmtiles`, ekstrak basemap, glyph dan sprite (T11a, T11b) |
| `apps/web/fasil.html`, `apps/web/src/fasil/main.ts` | Halaman dan alur sesi fasilitator: masuk, pilih skenario, lobi, tombol, ekspor, tutup sesi (T11b) |
| `apps/web/src/fasil/peta.ts` | Lem MapLibre: memasang style, sumber, lapisan, dan kamera ke peta WebGL (T11b) |
| `apps/web/src/fasil/gaya-peta.ts` | Logika murni peta: style luring dan daring, medan, atribusi, kamera, dan gaya lapisan (T11b, T11c) |
| `apps/web/src/fasil/tampilan.ts` | Aturan tampil per fase (`bolehTampil`), tombol aksi, hasil, waktu butir, status terkini (T11b) |
| `apps/web/src/fasil/panel.ts` | Kartu butir, batang hasil, bilah aksi, dialog konfirmasi, panel status terkini (T11b, T11c) |
| `apps/web/src/fasil/style.css` | Tampilan layar fasilitator (T11b) |
| `apps/server/src/server.ts` | Menyajikan `/tiles/*`, `/basemap.pmtiles`, dan `/fasil`; CSP untuk cadangan OpenFreeMap (T11b) |
| `apps/server/src/realtime/socket.ts`, `apps/server/src/routes/fasil.ts` | `sesi:status` fasil memuat info pembuka, lapisan aktif, dan atribusi; daftar skenario memuat kode gunung (T11b) |
| `apps/web/vite.config.ts`, `apps/web/package.json`, `tools/package.json`, `package.json`, `package-lock.json` | Input halaman `fasil`, dependensi, dan `tools` sebagai workspace npm (T11a, T11b) |

## Cara kerja

1. **Hitung ubin.** `daftarUbin` mengubah kotak Semeru (lon 112,65–113,20; lat −8,38 sampai −7,84) menjadi daftar nomor ubin XYZ untuk zoom 8 sampai 13. Panduan menyebut hasilnya 253 ubin (z8: 1, z9: 1, z10: 4, z11: 16, z12: 49, z13: 182).
2. **Unduh ubin.** `unduhUbin` mengunduh satu per satu dengan jeda 100 ms. Ubin ditulis dulu ke berkas `.part`, lalu diganti namanya. Ubin yang sudah ada dilewati. Ubin yang gagal dicatat, dan perintah bisa dijalankan ulang.
3. **Ekstrak basemap.** Panduan memakai `pmtiles extract` untuk mengambil kotak yang sama dari build harian Protomaps, dengan zoom maksimal 15. Hasilnya `data/basemap.pmtiles`.
4. **Bentuk zona.** `zonaRekomendasi` membuat lingkaran dengan radius tertentu dan sektor (busur) dari titik pusat, dengan sudut awal dan akhir dalam derajat. Keduanya diberi label "perkiraan bentuk".
5. **Potong jalur.** `jalurApg` memotong garis alur sepanjang `km` dari titik awal, yaitu titik paling hulu. Garis harus urut dari hulu ke hilir. Hasilnya diberi label "ilustrasi". Angka `km` harus angka resmi yang sudah terbit pada tahap itu.
6. **Tulis jarak.** `jarakKePuncak` menghitung jarak garis lurus dan menulisnya dengan koma desimal, misalnya `±11,1 km (dihitung aplikasi)`.

## Bukti: tes yang menjaga

Penulis dokumen menjalankan ulang tes di worktree `main` pada 2026-12-11. Hasilnya: `apps/web` (empat berkas tes T11, 36 tes) lulus semua. `tools` (6 tes) lulus semua. `apps/server` (9 berkas, 278 tes) lulus semua. `npm test` penuh di root belum dijalankan ulang oleh penulis dokumen (lihat Perlu dicek tim). Tes unduhan memakai `fetch` palsu, jadi tidak pernah mengunduh dari internet.

| Tes (berkas, nama) | Yang dibuktikan |
|---|---|
| `daftarUbin bbox Semeru z8 berisi ubin yang memuat puncak` (tools) | Ubin z8 untuk puncak adalah x 208, y 133 |
| `daftarUbin z8–13 mencakup setiap zoom dan ubin puncak di z13` (tools) | Semua zoom 8 sampai 13 ada, tidak ada ubin ganda, dan ubin puncak z13 (6665, 4281) ikut. Penulis dokumen juga menghitung 253 ubin: z8 1, z9 1, z10 4, z11 16, z12 49, z13 182 |
| `daftarUbin menolak zMin > zMax dan bbox terbalik` (tools) | Input terbalik ditolak, tidak diam-diam menghasilkan daftar kosong |
| `urlUbin memakai AWS Terrain Tiles format Terrarium` (tools) | Alamat unduhan sesuai format sumber |
| `unduhUbin melewati berkas yang sudah ada dan menulis yang belum` (tools) | Ubin yang sudah ada tidak diunduh ulang dan tidak ditimpa |
| `unduhUbin mencatat kegagalan HTTP tanpa menulis berkas` (tools) | Ubin yang gagal tidak meninggalkan berkas rusak |
| `zonaRekomendasi: lingkaran 1 km dan sektor 5 km berlabel perkiraan bentuk` (web, lapisan) | Dua fitur, keduanya berlabel "perkiraan bentuk", dengan jarak dan arah yang sesuai |
| `jalurApg memotong garis sepanjang 4 km (toleransi 50 m)` (web, lapisan) | Panjang hasil 4 km ± 50 m, mulai dari titik awal, berlabel "ilustrasi", dan garis asli tidak diubah |
| `jalurApg menolak panjang tidak positif` (web, lapisan) | Panjang 0 dan NaN ditolak |
| `jarakKePuncak memakai koma desimal dan label dihitung aplikasi` (web, lapisan) | Format angka Indonesia dan label "dihitung aplikasi" |
| `bolehTampil: rekomendasi hanya di rekomendasi/panduan/debrief, …` (web, fasil-tampilan) | Aturan tampil per fase untuk rekomendasi, panduan, debrief, dan hasil |
| `aksiUntuk: tombol sesuai fase dan tahap` (web, fasil-tampilan) | Tombol berikutnya sesuai fase dan tahap |
| `barisHasil: per pilihan × peran, lebar relatif terhadap total peserta, …` (web, fasil-tampilan) | Batang hasil tanpa skor, dan yang tidak menjawab dipisah |
| `teksWaktuButir: zona skenario, jenis waktu, dan catatanWaktu di samping waktu` (web, fasil-tampilan) | Waktu butir memakai zona skenario, dan catatan waktu tampil di sampingnya |
| `tautanAman hanya http/https` (web, fasil-tampilan) | Tautan sumber hanya boleh http atau https |
| `ringkasStatusTerkini: data apa adanya, waktu ambil di zona skenario, lencana` (web, fasil-tampilan) | Status terkini tampil apa adanya, dengan waktu ambil dan lencana |
| `urlGabung dan peringatanAlamat: …` (web, fasil-tampilan) | Peringatan muncul bila layar dibuka lewat localhost, karena QR tidak akan bisa dipakai ponsel |
| `panel tidak membocorkan rekomendasi, panduan, debrief, atau hasil sebelum fasenya (semua fase)` (web, fasil-panel) | Di tingkat DOM, untuk semua fase, tidak ada yang tampil sebelum waktunya |
| `panel tahap: status saat itu dari pembuka, PERISTIWA dan INFO SAAT ITU bersumber, …` (web, fasil-panel) | Kartu tahap menampilkan sumber dan waktu, serta label lapisan |
| `debrief: butir terbit kemudian berlabel dan bertanggal` (web, fasil-panel) | Butir "Terbit kemudian" berlabel dan bertanggal |
| `blokStatusTerkini: data yang melewati TTL tidak pernah disebut 'terkini' atau 'saat ini' (US6 #2)` (web, fasil-panel, T11c) | Data cache tidak diberi kata "terkini" atau "saat ini" |
| `konfirmasi: Batal → false, Ya → true, dialog hilang setelahnya` (web, fasil-panel) | Sesi hanya ditutup setelah dikonfirmasi |
| `cekBasemap: luring bila HEAD /basemap.pmtiles 200, daring bila 404 atau galat` (web, fasil-peta) | Pemilihan basemap luring atau daring |
| `styleLuring: PMTiles lewat protokol pmtiles, glyph dan sprite di-host sendiri, …` (web, fasil-peta) | Style luring memakai aset sendiri dan tidak merujuk host publik Protomaps, Mapbox, atau OSM |
| `tambahMedan: raster-dem Terrarium lokal, exaggeration 1.5, hillshade di bawah garis dan label` (web, fasil-peta) | Medan dari ubin lokal, skala 1,5, dan bayangan di bawah garis dan label |
| `kolom abu: fitur tanpa tinggiM yang valid tidak digambar (Minor 12)` (web, fasil-peta, T11c) | Kolom tanpa tinggi resmi tidak digambar |
| `ATRIBUSI_DEM memuat SRTM/USGS dan ETOPO1/NOAA (Minor 11), …` (web, fasil-peta, T11c) | Atribusi DEM lengkap dan tampil di kontrol atribusi |
| `daftarAtribusi: DEM (SRTM + ETOPO1) dan OSM selalu ada, …` (web, fasil-peta) | Atribusi skenario di-escape dan tidak ada yang ganda |
| `opsiKamera: tahap.kamera + tahap.lokasi …` (web, fasil-peta) | Kamera menuju lokasi tahap; ikhtisar puncak di lobi, pembuka, dan debrief |
| `lapisanAktif: dari tahap.lapisan, …` (web, fasil-peta) | Lapisan aktif diambil dari tahap, atau dari debrief di fase debrief. Id yang tidak dikenal diabaikan |
| `labelLapisan: poligon 'perkiraan bentuk', garis/kolom 'ilustrasi', …` (web, fasil-peta) | Label sesuai jenis lapisan |
| `spesifikasiLapisan: fitur membawa labelTampil; …` (web, fasil-peta) | Setiap fitur membawa label. Titik diberi jarak. Tipe layer sesuai jenis. WMS tidak digambar |
| `fiturDasar: puncak selalu; lokasi tokoh dengan jarak …` (web, fasil-peta) | Puncak selalu tampil. Lokasi tokoh hanya saat tahap berjalan |
| `kunciKamera: kamera hanya terbang saat tahap berganti atau masuk/keluar ikhtisar` (web, fasil-peta) | Kamera tidak terbang ulang saat status lain berubah |
| `sesi:status fasil memuat atribusiPeta, lapisan aktif saja, dan info pembuka` (server) | Data peta yang dikirim ke layar fasil hanya lapisan aktif |
| `daftar skenario fasil memuat kode gunung untuk panel status terkini` (server) | Kode gunung ikut dikirim |
| `glyph dan sprite basemap disajikan dari TILES_DIR; CSP mengizinkan cadangan OpenFreeMap` (server) | Glyph dan sprite bisa diambil dari `/tiles/`, dan CSP hanya mengizinkan host cadangan itu |
| `halaman /fasil menyajikan fasil.html dan /j/:kode menyajikan j.html dari dist web` (server) | Route halaman benar |

## Keterbatasan yang jujur

- **Lem MapLibre belum diuji dengan aset asli.** `main.ts` dan `peta.ts` hanya punya smoke test Playwright, tanpa ubin dan tanpa basemap. Medan 3D, basemap, dan huruf label belum pernah dilihat di layar dengan data asli. Itu dicek di uji manual langkah 7.
- **Medan 3D dan basemap belum diuji dengan aset asli.** Ubin DEM dan `basemap.pmtiles` belum diunduh (langkah 5 belum selesai menurut PROGRESS), jadi kualitas tampilan peta di laptop belum dibuktikan.
- **Lapisan KRB (WMS) belum digambar.** Spec FR-031 meminta KRB MAGMA saat ini di debrief. Nama layer KRB Semeru belum diketahui (spec: menunggu panitia). Karena itu `spesifikasiLapisan` mengembalikan `null` untuk jenis `wms`, dan debrief belum punya KRB.
- **Arah garis alur belum dicek di kode.** `jalurApg` menganggap garis sudah berurutan dari hulu ke hilir. Tidak ada kode yang membalik garis OSM yang arahnya terbalik. Ini harus ditangani di T09 atau di data (lihat Perlu dicek tim).
- **`jalurApg` untuk garis yang lebih pendek dari `km`.** Fungsi mengembalikan seluruh garis, tetapi properti `panjangKm` tetap berisi nilai `km` yang diminta. Penulis dokumen menemukan ini saat menyiapkan dokumen dengan contoh garis pendek (2 titik, sekitar 1 km, diminta 4 km). Tidak ada tes untuk kasus ini. Belum diperbaiki, karena tugas ini hanya dokumen. Dilaporkan ke koordinator.
- **Panel status gunung menampilkan semua field apa adanya.** Nama field `/v2/volcano/list` belum dipastikan, jadi panelnya bisa panjang dan nama fieldnya teknis.
- **Basemap luring bergantung pada folder induk.** Route `/basemap.pmtiles` membaca dari folder induk `TILES_DIR`. Bila `TILES_DIR` diubah, `basemap.pmtiles` harus ada di folder induk yang sama, bukan hanya di `data/`.
- **Panduan ekstrak punya salah langkah.** `tools/extract-basemap.md` bagian 2 memanggil `Expand-Archive` untuk `basemaps-assets.zip`, padahal zip itu baru diunduh di bagian 4. Zip `pmtiles.zip` yang diunduh di bagian 2 juga tidak pernah diekstrak ke `$env:USERPROFILE\alat\pmtiles`. Akibatnya bagian 2 tidak jalan apa adanya. Belum diperbaiki di dokumen ini. Dilaporkan ke koordinator.
- **Pesan CSP di konsol.** Satu pelanggaran CSP `script-src` dari probe zod muncul di konsol peramban. Tidak berdampak (T11b).

## Keputusan yang diambil saat implementasi

### T11a (langkah 1–5)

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

### T11b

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

## T11c (perbaikan review)

Perbaikan dari `docs/REVIEW_AKHIR.md` untuk peta dan panel fasilitator: Minor 4, 11, dan 12. Tes di `apps/web/test/fasil-panel.test.ts` (+1 tes) dan `apps/web/test/fasil-peta.test.ts` (+2 tes; `daftarAtribusi` dan `spesifikasiLapisan` diperbarui).

- **Minor 4 (cache dan kata "terkini").** Panel status gunung tidak menyebut data cache "terkini" atau "saat ini". Judulnya sekarang "Status gunung · data cache MAGMA · Semeru", catatannya "Data dari cache MAGMA Indonesia, PVMBG, bukan bagian replay.", dan lencana "mungkin kedaluwarsa" dari `ringkasStatusTerkini` tetap. Tes memeriksa kedua nilai `kedaluwarsa` (US6 #2). Uji manual langkah 4 di bagian ini perlu membaca teks baru.
- **Minor 11 (atribusi DEM).** `ATRIBUSI_DEM` memuat dua bagian: "SRTM courtesy of the U.S. Geological Survey" (sesuai `docs/DATA_LICENSES.md`) dan "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration" (kalimat resmi dari atribusi joerd yang dikutip `docs/referensi/riset/catatan-stack-teknis.md`, bukan karangan). Keduanya digabung dengan " · " dan tampil lewat `daftarAtribusi`.
- **Minor 12 (kolom tanpa tinggi).** Lapisan `kolom` hanya menggambar fitur yang `tinggiM`-nya angka hingga > 0. Fitur lain dibuang, dan bila tidak ada fitur valid `spesifikasiLapisan` mengembalikan `null`. Nilai bawaan 1000 m dihapus; ekspresi tinggi sekarang `["get", "tinggiM"]`.

Keputusan: judul dan catatan panel status gunung memakai "data cache MAGMA" tanpa kata "terkini" atau "saat ini" — alasan: US6 #2 dan Prinsip II, data yang melewati TTL tidak boleh disebut terkini — risiko: rujukan di uji manual langkah 4 perlu disesuaikan dengan teks baru; kesegaran hanya terlihat dari waktu "diambil" dan lencana.

Keputusan: atribusi DEM memakai SRTM/USGS dan ETOPO1/NOAA sekaligus, dengan kalimat ETOPO1 dari kutipan joerd di `catatan-stack-teknis.md` — alasan: plan "Peta 3D" dan Minor 11 menyebut keduanya — risiko: `docs/DATA_LICENSES.md` baris Terrarium masih hanya memuat kalimat SRTM di kolom atribusi; koordinator perlu menyamakannya saat merge (berkas itu di luar cakupan T11c).

Keputusan: kolom abu yang tidak punya `tinggiM` valid tidak digambar, dan bawaan 1000 m dihapus — alasan: Prinsip I, angka tinggi harus berasal dari data resmi (ditulis T09), bukan karangan aplikasi — risiko: bila T09 lupa menulis `tinggiM`, kolom itu hilang dari peta; pratinjau di T09 harus memeriksa ini.

Hasil tes: `npm test` di root hijau, 198 tes (shared 13, server 130, web 49, tools 6; web sebelumnya 43).

### T11d

Keputusan: `panjangKm` jalur APG dihitung dari panjang garis yang benar-benar dikembalikan (jumlah jarak `@turf/distance` antar titik), bukan dari `km` yang diminta — alasan: bila garis lebih pendek dari `km`, `jalurApg` mengembalikan seluruh garis (keputusan T11a), jadi angka yang ditampilkan harus sesuai geometri — risiko: label lapisan jalur tidak menampilkan `panjangKm` di `gaya-peta.ts` maupun `panel.ts` (diperiksa, tidak dipakai), sehingga tidak ada teks yang berubah; bila tim kelak menampilkannya, angka itu adalah panjang garis, bukan angka resmi.

## T06b (rekomendasi di layar pembuka)

- Keputusan: `bolehTampil("pembuka").rekomendasi = true`; panel pembuka menampilkan `s.konten.rekomendasi` dengan judul "Rekomendasi resmi yang berlaku saat itu" (tanpa "Lapis 1"), lewat `kartuButir`/`aturTeks` (sumber, waktu, `labelJenisWaktu`, `catatanWaktu`, tautan aman) — alasan: keputusan ketua tim 11 Des (spec F5). Tidak ada perubahan server: di pembuka `tahapIndex` = 0, jadi `konten` sudah dari `kontenTahap(sk, 0)`, yang hanya memuat rekomendasi dengan `diketahuiPada` ≤ jam tahap itu (terbaru) — risiko: bila tahap 0 tidak punya rekomendasi yang terbit sebelum jamnya, kartu menulis "Belum ada rekomendasi tercatat untuk jam ini."
- Keputusan: halaman peserta tidak diubah (peserta menerima rekomendasi tahap 0 di fase rekomendasinya seperti biasa) — risiko: rekomendasi tahap 0 tampil dua kali di proyektor (pembuka dan fase rekomendasi tahap 0, bila tahap itu bervoting); tahap 0 pembuka normalnya tanpa voting sehingga tidak ada fase rekomendasi. Jika T09 membuat tahap 0 bervoting, rekomendasinya sudah terlihat sebelum voting; itu konsekuensi keputusan tim.
- Tes: `bolehTampil` untuk semua fase (pembuka kini `rekomendasi: true`); `panel pembuka memuat rekomendasi … tanpa panduan/hasil/debrief` (web); `di pembuka hanya rekomendasi yang diketahui pada jam tahap pembuka …` dan `bila satu-satunya rekomendasi … terbit setelah jamnya …` (server; mutasi menghapus filter `diketahuiPada` di `kontenTahap` membuat keduanya gagal); `barisHasil`/`blokHasil` untuk "Peran lain".
- Privasi hasil per peran: grafik batang kini menerima kelompok `peran_lain` dari server (label "Peran lain", kelas CSS `peran-peran_lain`); lihat `docs/tasks/T06-mesin-sesi.md`.

## Perlu dicek tim

- **Status langkah 5 (unduh aset).** Catatan T11a di atas menulis bahwa skrip ubin dan panduan ekstrak "sudah dijalankan tim sekali". PROGRESS dan permintaan penulisan dokumen ini menulis bahwa langkah 5 masih menunggu ketua tim. Catatan T11a perlu diperbaiki sesuai kenyataan. Cek di laptop server: `(Get-ChildItem data\tiles\terrarium -Recurse -Filter *.png).Count` harus 253, dan `Test-Path data\basemap.pmtiles` harus True.
- **Tanggal build Protomaps dan versi `pmtiles`.** Dicatat saat langkah 5 (`tools/extract-basemap.md` bagian 5), untuk `docs/DATA_LICENSES.md` dan `docs/KOMPONEN.md`.
- **Versi go-pmtiles yang dipakai.** Lihat tabel Komponen baru.
- **Panduan ekstrak bagian 2.** Perbaiki salah langkah yang dicatat di Keterbatasan sebelum dipakai untuk langkah 5.
- **Arah garis alur OSM.** Belum ada kode yang membalik garis yang terbalik. Tentukan di T09 atau di data skenario, lalu cek hasilnya di peta.
- **Nama layer KRB.** Menunggu panitia. Setelah itu lapisan `wms` perlu digambar (belum ada).
- **`jalurApg` dan `panjangKm` untuk garis pendek.** Perbaiki dan tambahkan tes, atau catat sebagai risiko yang diterima.
- **`npm test` penuh di `main`.** Penulis dokumen menjalankan ulang tes paket `apps/web` (empat berkas T11), `tools`, dan `apps/server`, tetapi belum menjalankan `npm test` penuh dari root.
- **Ukuran dan hasil unduh.** Jumlah ubin di laptop dan ukuran `data\basemap.pmtiles` dicatat ke koordinator, sesuai langkah 5.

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

## Uji manual untuk ketua tim

Dua langkah ini belum dijalankan. Dijalankan ketua tim di laptop server.

- **Langkah 5 (unduh aset).** Dari root repo: `npx tsx tools/fetch-dem-tiles.ts`, lalu ikuti `tools/extract-basemap.md` bagian 2 sampai 4 (bagian 2 perlu diperbaiki dulu, lihat Keterbatasan). Catat tanggal build Protomaps dan versi `pmtiles`.
- **Langkah 7 (uji sesi penuh).** Ikuti daftar di bawah.

Di laptop server, setelah langkah 5 dan `tools/extract-basemap.md` langkah 1–4 (ubin DEM, `basemap.pmtiles`, glyph, sprite).

1. Siapkan: `npm install && npm run build`. Pastikan skenario terbit (`npm run admin -- validate` lalu `npm run admin -- publish`) dan buat kode akses (`npm run admin -- code:create --label uji --hari 1`, catat kodenya).
2. `npm start`. Catat alamat LAN yang dicetak (mis. `http://192.168.137.1:3000`).
3. Di Chrome/Edge laptop buka **`http://<alamat-LAN>:3000/fasil`** (bukan `localhost`, supaya QR bisa dipakai ponsel). Harus terlihat: banner "REPLAY HISTORIS, bukan status terkini, …" dan form kode akses. Masuk dengan kode dari langkah 1.
4. Layar pilih: tombol "Buat sesi baru: Semeru, …" dan kotak bergaris putus "Status gunung saat ini · Semeru" dengan "diambil … WIB" (atau "Belum ada data status terkini tersimpan" + "pembaruan tidak tersedia" bila tanpa kredensial). Klik buat sesi.
5. Lobi: QR besar, kode ruang 6 huruf, URL `http://<alamat-LAN>:3000/j/<kode>`. Buka URL itu di **2 tab peserta** (atau 2 ponsel di hotspot), pilih peran berbeda. Lobi harus menulis "2 peserta bergabung".
6. Footer bawah peta harus berisi "Basemap: luring (PMTiles lokal)". Bila tertulis "daring (OpenFreeMap)" berarti `data/basemap.pmtiles` tidak ditemukan; "tidak tersedia" berarti tidak ada basemap dan tidak ada internet.
7. Klik **Mulai sesi** → **Mulai tahap 1** (dari pembuka langsung ke pengantar tahap voting pertama; judul panel "Tahap 1/N" dengan N = jumlah tahap setelah pembuka; tombol berikutnya "Tahap 2 ▸", dan seterusnya; pembuka tidak tampil dua kali). Harus terlihat: medan Semeru **3D** (kerucut terlihat, ada bayangan hillshade), label jalan/desa berbahasa Indonesia dengan huruf rapi (bukan kotak), kamera terbang pelan (±4 detik) ke lokasi tokoh, titik puncak dan titik tokoh dengan "±x,x km (dihitung aplikasi)". Kontrol atribusi kanan bawah peta selalu terbuka dan memuat atribusi skenario + "SRTM courtesy of the U.S. Geological Survey" + "© OpenStreetMap contributors".
8. Di setiap tahap: zona berlabel "(perkiraan bentuk)" dan jalur awan panas berlabel "(ilustrasi)" di peta dan di daftar "Di peta" panel. Kartu PERISTIWA dan INFO SAAT ITU punya sumber dan waktu; butir VEN dengan `catatanWaktu` menampilkan catatan itu dalam kurung di samping waktunya; laporan berperiode tertulis "periode laporan …".
9. Di fase **pembuka** (langkah 7) harus tampil kartu "Rekomendasi resmi yang berlaku saat itu" dengan sumber dan waktu. Sebelum fase rekomendasi tahap 1 dan seterusnya: **tidak boleh** ada teks rekomendasi tahap itu, panduan, atau butir "Terbit kemudian" di layar fasil (cek di fase pengantar, voting, terkunci, hasil).
10. **Buka voting**: timer berjalan mundur dari `timerDetik`, "x/y menjawab" berubah saat tab peserta memilih (tanpa distribusi). Klik tombol cepat dua kali: tombol harus nonaktif sampai layar berganti; bila muncul "Tunggu sebentar, permintaan terlalu cepat", itu batas server dan aman.
11. **Kunci voting** → **Buka hasil**: batang per pilihan dipecah per peran + "Tidak menjawab", tanpa skor. Peran dengan kurang dari 3 peserta di sesi itu tidak disebut; angkanya muncul di segmen "Peran lain" (dengan 2 tab peserta, semuanya masuk "Peran lain"). **Buka rekomendasi resmi** (lapis 1, teks verbatim) → **Buka kewenangan dan panduan** (lapis 2 + pertanyaan diskusi). Ponsel peserta menampilkan rekomendasi pada saat yang sama.
12. Ulangi sampai tahap terakhir → **Buka debrief**: butir "Terbit kemudian" bertanggal, pertanyaan diskusi, lapisan debrief di peta, tombol **Ekspor CSV** dan **Ekspor JSON** di footer mengunduh berkas.
13. **Tutup sesi**: muncul dialog konfirmasi. **Batal** → sesi tetap. **Ya, tutup sesi** → panel "Sesi ditutup", ekspor tetap bisa.
14. Uji pulih: di tengah voting, muat ulang halaman fasil → "Lanjutkan sesi ruang …" kembali ke fase yang sama dengan timer yang sama.
15. Uji luring: putus Wi-Fi internet laptop (hotspot tetap jalan), muat ulang `/fasil`: peta, label, dan medan tetap tampil.

Kirim ke koordinator: screenshot langkah 7, 11, dan 12; teks footer "Basemap: …"; dan galat merah di konsol peramban (F12) bila ada (abaikan pesan CSP `script-src` dari probe zod).

## T11e (m9): zona panel status di layar pilih skenario

Keputusan: zona panel status dipilih lewat fungsi murni `zonaUntukGunung(daftar, kodeGunung)` (`apps/web/src/fasil/zona.ts`): `zonaWaktu` skenario pertama dengan `kodeGunung` sama, bukan lagi `Asia/Jakarta` tetap — alasan: gunung di WITA/WIT salah ditampilkan sebagai WIB (Prinsip I) — risiko: skenario lama tanpa `zonaWaktu` di respons jatuh ke zona cadangan `Asia/Jakarta`.

Keputusan: `GET /api/fasil/scenarios` kini memuat `zonaWaktu` tiap skenario (`apps/server/src/routes/fasil.ts`, satu field) — alasan: klien tidak punya sumber zona lain — risiko: tambahan field publik di respons fasilitator, hanya berisi nama zona IANA.

Tes baru: `apps/web/test/fasil-zona.test.ts` (2: WIB, WITA, WIT dan cadangan); `apps/server/test/server.test.ts` memeriksa `zonaWaktu` di respons (ditulis dulu, gagal `expected undefined to be 'Asia/Jakarta'`, lulus setelah route diubah).

Uji mutasi tes web T11e (kode diubah sementara, lalu dikembalikan):

| Mutasi | Tes yang gagal |
|---|---|
| `teksWaktuButir` tanpa tanggal terbit untuk `terbit_kemudian` | waktu-butir (terbit_kemudian), peserta-kartu (terbit_kemudian), fasil-panel (debrief) |
| `teksWaktuButir` tanpa `catatanWaktu` | waktu-butir (kejadian), peserta-kartu, fasil-panel (2) |
| `kartuButir` ponsel tanpa `teksWaktuButir` | peserta-kartu (2) |
| `zonaUntukGunung` selalu `Asia/Jakarta` | fasil-zona (WIB/WITA/WIT) |

Keempat mutasi tertangkap; tidak ada tes tambahan diperlukan.


## Kemungkinan pertanyaan juri

1. **Kenapa ada tulisan "perkiraan bentuk" dan "ilustrasi" di peta?** Karena bentuk zona dan jalur bukan data resmi. Konstitusi (Prinsip II) mewajibkan label itu. Kode yang memasangnya, jadi tidak bisa terlewat.
2. **Apakah angka jarak di peta itu data resmi?** Tidak. Itu hitungan garis lurus dari puncak oleh aplikasi, dan labelnya "dihitung aplikasi".
3. **Dari mana data elevasi berasal, dan kenapa bukan DEMNAS?** Dari AWS Terrain Tiles (format Terrarium), yang memuat data SRTM dari USGS (domain publik) dan ETOPO1 dari NOAA. DEMNAS dilarang konstitusi karena lisensinya tidak jelas.
4. **Kenapa peta tidak diambil dari internet saat sesi?** Supaya tetap jalan tanpa internet. Ubin, basemap, huruf, dan ikon disimpan di laptop server. Ubin OpenStreetMap publik juga dilarang untuk prefetch atau offline.
5. **Apakah peta ini memakai kredensial MAGMA?** Tidak. Semua aset peta adalah data publik. Skrip tidak membaca `.env`.
6. **Apakah jalur di peta itu jalur awan panas yang sebenarnya?** Bukan data resmi. Jalur itu garis alur sungai dari OSM, dipotong sepanjang angka km yang sudah terbit, dan diberi label "ilustrasi". Validator menolak lapisan buatan aplikasi tanpa tanda ilustrasi.
7. **Kenapa peserta tidak melihat peta?** Ponsel peserta tidak memuat peta 3D (FR-032). Ponsel hanya dipakai untuk menjawab. Peta hanya ada di layar fasilitator yang diproyeksikan.
8. **Bagaimana rekomendasi tidak bocor ke proyektor sebelum waktunya?** Layar hanya menampilkan rekomendasi di fase rekomendasi, dan panduan di fase panduan. Aturannya ada di fungsi `bolehTampil` dan diuji untuk semua fase. Catatan jujur: data tetap ada di memori laptop, jadi ini penjagaan tampilan, bukan larangan akses.
9. **Kenapa pakai MapLibre dan bukan three.js?** Plan memilih MapLibre (BSD-3) karena medan, hillshade, kamera `flyTo`, dan GeoJSON sudah tersedia, serta jarak dalam km akurat. Three.js lebih sinematik, tetapi kamera dan label harus dibuat sendiri dan risikonya lebih besar.
10. **Apakah zona di peta sudah sesuai teks resmi?** Zona mengikuti radius 1 km dan sektor 5 km SSE dari teks rekomendasi resmi, dan diberi label "perkiraan bentuk". Bentuk ini belum diuji dengan data skenario asli (perlu dicek tim).
