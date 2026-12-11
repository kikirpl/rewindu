# Lisensi dan Atribusi Data

Setiap dataset dan sumber konten dicatat di sini beserta kewajiban atribusinya. Atribusi peta juga harus tampil di kontrol atribusi peta.

| Data | Sumber | Lisensi / dasar pemakaian | Atribusi yang ditampilkan |
|---|---|---|---|
| Data MAGMA (VAR, VEN, VONA, siaran pers) | API MAGMA Indonesia, PVMBG | Akses peserta hackathon; data tidak diubah | "MAGMA Indonesia, PVMBG" + waktu terbit/pembaruan |
| Siaran pers Kementerian ESDM, BNPB, BPBD | Situs resmi masing-masing | Karya pemerintah, UU 28/2014 Pasal 43; dikutip verbatim dengan sumber | Nama lembaga + tanggal + tautan |
| Ubin elevasi Terrarium | AWS Terrain Tiles (`s3.amazonaws.com/elevation-tiles-prod`), diunduh sekali lewat `tools/fetch-dem-tiles.ts` | Data terbuka; SRTM/USGS (domain publik), ETOPO1/NOAA | "SRTM courtesy of the U.S. Geological Survey" · "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration" (kalimat dari joerd `attribution.md`) |
| Basemap vektor | Protomaps build harian 20261210 (diekstrak 11 Des 2026 dengan `pmtiles` 1.31.2), data OpenStreetMap | ODbL 1.0 | "© OpenStreetMap contributors" |
| Glyph Noto Sans | `protomaps/basemaps-assets` (GitHub), diunduh manual ke `data/tiles/fonts/` | SIL Open Font License 1.1 | Tidak wajib ditampilkan; dicatat di `docs/KOMPONEN.md` |
| Sprite peta `v4/light` | `protomaps/basemaps-assets` (GitHub), diunduh manual ke `data/tiles/sprites/v4/` | MIT (turunan `tangrams/icons`) | Tidak wajib ditampilkan; dicatat di `docs/KOMPONEN.md` |
| Basemap cadangan daring | OpenFreeMap (`tiles.openfreemap.org`), dipakai hanya bila `basemap.pmtiles` tidak ada | Layanan gratis; data OpenStreetMap ODbL 1.0 | "© OpenStreetMap contributors" + atribusi dari style OpenFreeMap |

Copernicus DEM dicatat di sini bila dipakai.

## Sumber butir non-MAGMA skenario `semeru-2021-12-04` (T09, draf)

Semua dikutip verbatim (tanpa tag HTML) dengan nama lembaga, tautan, dan waktu terbit. Teks diambil 11 Des 2026 dan wajib dicocokkan tim kata per kata.

| Butir | Sumber | Waktu terbit yang dipakai | Dasar pemakaian |
|---|---|---|---|
| `t3-bnpb-1447`, `t4-bnpb-1510`, `t4-bnpb-1520`, `t5-bnpb-imbauan`, `t5-bnpb-pengungsian` | BNPB, [Aktifitas Awan Panas Guguran (APG) Gunung Semeru Berdampak pada Masyarakat di Kecamatan Pronojiwo](https://www.bnpb.go.id/berita/aktifitas-awan-panas-guguran-apg-gunung-semeru-berdampak-pada-masyarakat-di-kecamatan-pronojiwo-kabupaten-lumajang-) | 4 Des 2021 18.31 WIB (tercantum di halaman) | Karya pemerintah, UU 28/2014 Pasal 43 |
| `d-bnpb09-lokasi`, `d-bnpb09-korban`, lapisan `lokasi-bnpb-*` | BNPB, [[Update] Hari Kelima Paska Erupsi Semeru](https://www.bnpb.go.id/berita/-update-hari-kelima-paska-erupsi-semeru-tim-gabungan-temukan-total-43-korban-meninggal-dunia) | 9 Des 2021 16.02 WIB (tercantum) | Sama |
| `d-pr428-*`, lapisan `jalur-apg-4km-pr428` | Kementerian ESDM, [Siaran Pers 428.Pers/04/SJI/2021](https://www.esdm.go.id/id/media-center/arsip-berita/aktivitas-vulkanik-gunung-semeru-jawa-timur-4-desember-2021) | 5 Des 2021 23.59 WIB (tayang 5 Des, jam tidak tercantum; dokumen bertanggal 4 Des) | Sama |
| `d-pr431-*` | Kementerian ESDM, [Siaran Pers 431.Pers/04/SJI/2021](https://www.esdm.go.id/id/media-center/arsip-berita/pascaerupsi-gunungapi-semeru-masyarakat-diimbau-beraktivitas-di-luar-radius-1-km-dari-kawah-dan-5-km-arah-bukaan-kawah-sektor-selatan-tenggara) | 5 Des 2021 23.59 WIB (jam tidak tercantum) | Sama |
| `d-pr451-landaan`, lapisan `jalur-apg-11km-pr451` | Kementerian ESDM, [Siaran Pers 451.Pers/04/SJI/2021](https://www.esdm.go.id/id/media-center/arsip-berita/kepala-pvmbg-waspadai-awan-panas-erupsi-sekunder-dan-lahar) | 11 Des 2021 23.59 WIB (jam tidak tercantum) | Sama |
| `d-pr463-level3` | Kementerian ESDM, [Siaran Pers 463.Pers/04/SJI/2021](https://www.esdm.go.id/id/media-center/arsip-berita/status-gunung-semeru-naik-menjadi-level-iii-siaga-jarak-rawan-bencana-diperluas) | 17 Des 2021 23.59 WIB (jam tidak tercantum) | Sama |
| `d-pr22-krb` | Kementerian ESDM, [Siaran Pers 22.Pers/04/SJI/2022](https://www.esdm.go.id/id/media-center/arsip-berita/badan-geologi-terbitkan-pemutakhiran-peta-kawasan-rawan-bencana-gunung-api-semeru) | 14 Jan 2022 23.59 WIB (jam tidak tercantum) | Sama |
| Panduan lapis 2 `t*-pd-*` | Kementerian ESDM, [Permen ESDM 15/2011, Lampiran I (PDF JDIH)](https://jdih.esdm.go.id/storage/document/permen%20ESDM%2015%202011.pdf) | 9 Sep 2011 (ditetapkan dan diundangkan) | Peraturan perundang-undangan, UU 28/2014 Pasal 42. Teks dari OCR PDF hasil pindaian; satu kata dibetulkan ("Oaya" → "Daya"), kata lain identik dengan hasil OCR. Salinan BPK dan peraturan.go.id hanya memuat batang tubuh tanpa lampiran |
| Lapisan `alur-besuk-kobokan` (way OSM 1009765181 + 1212099054 "Kali Rejati"), titik `lokasi-bnpb-*`, koordinat lokasi tokoh | OpenStreetMap lewat Overpass API dan Nominatim, diambil 11 Des 2026 | – | ODbL 1.0; atribusi "© kontributor OpenStreetMap" (ada di `atribusiPeta`) |
