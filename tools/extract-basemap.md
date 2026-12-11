# Menyiapkan aset peta di laptop server (sekali saja)

Dua aset peta disimpan di folder `data/` (tidak masuk git) dan disajikan server sendiri, jadi saat sesi peta tidak butuh internet:

| Aset | Lokasi | Sumber | Lisensi / atribusi |
|---|---|---|---|
| Ubin DEM Terrarium z8–13 (medan 3D + hillshade) | `data/tiles/terrarium/{z}/{x}/{y}.png` | AWS Terrain Tiles (`s3.amazonaws.com/elevation-tiles-prod`) | Data SRTM dkk.; atribusi "SRTM courtesy of the U.S. Geological Survey" |
| Basemap vektor (jalan, sungai, nama tempat) | `data/basemap.pmtiles` | Build harian Protomaps (`build.protomaps.com`) | Data OpenStreetMap, ODbL; atribusi "© OpenStreetMap contributors" |
| Glyph (huruf label peta) | `data/tiles/fonts/{fontstack}/{range}.pbf` | `protomaps/basemaps-assets` (GitHub) | Noto Sans, SIL Open Font License 1.1 |
| Sprite (ikon peta) | `data/tiles/sprites/v4/light.json`, `light.png`, `light@2x.json`, `light@2x.png` | `protomaps/basemaps-assets` (GitHub) | Turunan `tangrams/icons`, MIT |

Bbox keduanya sama dengan skenario Semeru: **lon 112,65–113,20; lat −8,38 – −7,84** (`112.65,-8.38,113.20,-7.84`).

Bila `data/basemap.pmtiles` tidak ada, layar fasilitator memakai style OpenFreeMap daring (butuh internet). Bila ubin DEM tidak ada, peta tetap tampil tetapi datar. Bila glyph tidak ada, label peta digambar dengan huruf bawaan peramban (bisa berbeda tampilan) dan basemap luring kehilangan sebagian label; sprite yang tidak ada membuat ikon basemap hilang.

Glyph dan sprite disimpan **di dalam** `data/tiles/` karena server sudah menyajikan folder itu di `/tiles/*` (tidak perlu route baru). Layar fasilitator memintanya di `/tiles/fonts/...` dan `/tiles/sprites/v4/light`.

Semua perintah di bawah dijalankan di **PowerShell** dari **root repo** (folder yang berisi `package.json` utama), setelah `npm install`.

## 1. Ubin DEM Terrarium

```powershell
npx tsx tools/fetch-dem-tiles.ts
```

- Mengunduh 253 ubin (z8: 1, z9: 1, z10: 4, z11: 16, z12: 49, z13: 182), jeda 100 ms antar-ubin. Perkiraan 20–50 MB, 1–3 menit.
- Ubin yang sudah ada dilewati. Bila ada yang gagal (pesan `gagal ...`, kode keluar 1), jalankan ulang perintah yang sama.
- Skrip membaca `TILES_DIR` dari environment (bawaan `./data/tiles`), **tidak** membaca `.env`. Bila `TILES_DIR` di `.env` diubah, samakan dulu: `$env:TILES_DIR = "./data/tiles"`.

Cek hasil:

```powershell
(Get-ChildItem data\tiles\terrarium -Recurse -Filter *.png).Count   # harus 253
Test-Path data\tiles\terrarium\13\6665\4281.png                     # ubin puncak Semeru, harus True
```

## 2. Pasang CLI `pmtiles` (go-pmtiles, BSD-3-Clause)

CLI resmi Protomaps berupa satu berkas `pmtiles.exe`, tanpa instalasi. Ambil rilis terbaru dari <https://github.com/protomaps/go-pmtiles/releases>:

```powershell
$rilis = Invoke-RestMethod https://api.github.com/repos/protomaps/go-pmtiles/releases/latest
$aset  = $rilis.assets | Where-Object name -like "*Windows_x86_64.zip"
Invoke-WebRequest $aset.browser_download_url -OutFile "$env:TEMP\pmtiles.zip"
Expand-Archive "$env:TEMP\basemaps-assets.zip" -DestinationPath "$env:TEMP\basemaps-assets" -Force
$pmtiles = "$env:USERPROFILE\alat\pmtiles\pmtiles.exe"
& $pmtiles version
```

Laptop ARM (Snapdragon): ganti `*Windows_x86_64.zip` dengan `*Windows_arm64.zip`. Bila perintah di atas diblokir, unduh zip yang sama lewat peramban dari halaman rilis, ekstrak, lalu isi `$pmtiles` dengan path `pmtiles.exe`. Catat versi yang dipakai (keluaran `version`).

## 3. Ekstrak basemap

`pmtiles extract` hanya mengambil potongan wilayah bbox dari berkas dunia di server Protomaps (HTTP range request), jadi yang terunduh hanya puluhan MB, bukan berkas dunia.

Daftar build harian ada di <https://maps.protomaps.com/builds/> (nama berkas `YYYYMMDD.pmtiles`; build lama dihapus setelah beberapa hari). Pakai build kemarin:

```powershell
$tanggal = (Get-Date).AddDays(-1).ToString("yyyyMMdd")
New-Item -ItemType Directory -Force data | Out-Null
& $pmtiles extract "https://build.protomaps.com/$tanggal.pmtiles" data\basemap.pmtiles --bbox=112.65,-8.38,113.20,-7.84 --maxzoom=15
```

- Bila muncul 404, buka halaman builds, pilih tanggal yang tersedia, isi `$tanggal` dengan tanggal itu, lalu ulangi.
- Perkiraan ukuran 15–60 MB (sekitar 3.400 ubin z0–15). Bila terlalu besar, ganti `--maxzoom=15` menjadi `--maxzoom=14`.

Cek hasil:

```powershell
& $pmtiles show data\basemap.pmtiles     # bounds ≈ 112.65,-8.38,113.20,-7.84; max zoom 15
& $pmtiles verify data\basemap.pmtiles
```

Varian `cmd.exe` (bila tidak memakai PowerShell; ganti `20261209` dengan tanggal build yang tersedia):

```bat
mkdir data
"%USERPROFILE%\alat\pmtiles\pmtiles.exe" extract https://build.protomaps.com/20261209.pmtiles data\basemap.pmtiles --bbox=112.65,-8.38,113.20,-7.84 --maxzoom=15
```

## 4. Glyph dan sprite basemap (label dan ikon peta saat luring)

Style Protomaps memakai huruf `Noto Sans Regular`, `Noto Sans Medium`, `Noto Sans Italic` dan sprite `v4/light`. Ambil dari zip repo `protomaps/basemaps-assets` (sekali saja, sekitar puluhan MB):

```powershell
Invoke-WebRequest https://github.com/protomaps/basemaps-assets/archive/refs/heads/main.zip -OutFile "$env:TEMP\basemaps-assets.zip"
Expand-Archive "$env:TEMP\basemaps-assets.zip" -DestinationPath "$env:TEMP\basemaps-assets" -Force
$aset = "$env:TEMP\basemaps-assets\basemaps-assets-main"
New-Item -ItemType Directory -Force data\tiles\fonts, data\tiles\sprites\v4 | Out-Null
foreach ($f in "Noto Sans Regular", "Noto Sans Medium", "Noto Sans Italic") { Copy-Item -Recurse -Force "$aset\fonts\$f" data\tiles\fonts\ }
Copy-Item -Force "$aset\fonts\OFL.txt" data\tiles\fonts\
Copy-Item -Force "$aset\sprites\v4\light*" data\tiles\sprites\v4\
```

- Bila `TILES_DIR` diubah, ganti `data\tiles` di atas dengan folder itu.
- Bila `Invoke-WebRequest` diblokir, unduh zip yang sama lewat peramban (tombol **Code → Download ZIP** di <https://github.com/protomaps/basemaps-assets>), ekstrak, lalu salin folder yang sama secara manual.

Cek hasil:

```powershell
Test-Path "data\tiles\fonts\Noto Sans Regular\0-255.pbf"   # harus True
Test-Path "data\tiles\fonts\Noto Sans Medium\0-255.pbf"    # harus True
Test-Path data\tiles\sprites\v4\light.json                  # harus True
Test-Path data\tiles\sprites\v4\light@2x.png                # harus True
```

Setelah server jalan, `http://localhost:3000/tiles/fonts/Noto%20Sans%20Regular/0-255.pbf` harus terunduh (bukan 404).

## 5. Catat untuk dokumentasi

Kirim ke koordinator (untuk `docs/DATA_LICENSES.md` dan `docs/KOMPONEN.md`):

- tanggal build Protomaps yang dipakai (`$tanggal`),
- versi `pmtiles` (`& $pmtiles version`),
- jumlah ubin DEM dan ukuran `data\basemap.pmtiles` (`(Get-Item data\basemap.pmtiles).Length / 1MB`),
- tanggal unduh zip `basemaps-assets` (glyph OFL-1.1, sprite MIT).

Jangan commit isi `data/` (sudah di `.gitignore`).
