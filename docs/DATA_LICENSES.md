# Lisensi dan Atribusi Data

Setiap dataset dan sumber konten dicatat di sini beserta kewajiban atribusinya. Atribusi peta juga harus tampil di kontrol atribusi peta.

| Data | Sumber | Lisensi / dasar pemakaian | Atribusi yang ditampilkan |
|---|---|---|---|
| Data MAGMA (VAR, VEN, VONA, siaran pers) | API MAGMA Indonesia, PVMBG | Akses peserta hackathon; data tidak diubah | "MAGMA Indonesia, PVMBG" + waktu terbit/pembaruan |
| Siaran pers Kementerian ESDM, BNPB, BPBD | Situs resmi masing-masing | Karya pemerintah, UU 28/2014 Pasal 43; dikutip verbatim dengan sumber | Nama lembaga + tanggal + tautan |
| Ubin elevasi Terrarium | AWS Terrain Tiles (`s3.amazonaws.com/elevation-tiles-prod`), diunduh sekali lewat `tools/fetch-dem-tiles.ts` | Data terbuka; SRTM/USGS (domain publik), ETOPO1/NOAA | "SRTM courtesy of the U.S. Geological Survey" · "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration" (kalimat dari joerd `attribution.md`) |
| Basemap vektor | Protomaps build harian (diekstrak dengan `pmtiles extract`), data OpenStreetMap | ODbL 1.0 | "© OpenStreetMap contributors" |
| Glyph Noto Sans | `protomaps/basemaps-assets` (GitHub), diunduh manual ke `data/tiles/fonts/` | SIL Open Font License 1.1 | Tidak wajib ditampilkan; dicatat di `docs/KOMPONEN.md` |
| Sprite peta `v4/light` | `protomaps/basemaps-assets` (GitHub), diunduh manual ke `data/tiles/sprites/v4/` | MIT (turunan `tangrams/icons`) | Tidak wajib ditampilkan; dicatat di `docs/KOMPONEN.md` |
| Basemap cadangan daring | OpenFreeMap (`tiles.openfreemap.org`), dipakai hanya bila `basemap.pmtiles` tidak ada | Layanan gratis; data OpenStreetMap ODbL 1.0 | "© OpenStreetMap contributors" + atribusi dari style OpenFreeMap |

Copernicus DEM dicatat di sini bila dipakai.
