# T14g: Medan mandiri (peta tanpa basemap OSM)

**Status:** selesai 13 Des 2026 (branch `task/T14g-medan-mandiri`). Claude Code, Opus 5.5 (sesi utama), atas permintaan ketua tim dengan dua gambar referensi (balok medan hijau dengan puncak abu-abu; citra satelit dengan aliran lava merah).

## Yang berubah

- Peta fasil tidak lagi memakai basemap OSM/Protomaps (`basemap.pmtiles`) atau cadangan daring OpenFreeMap. Style baru `styleMedan`: hanya latar gelap + glyph lokal; medan seluruhnya dari DEM Terrarium lokal (SRTM/ETOPO1) lewat `tambahMedan`.
- Warna ketinggian baru (`WARNA_MEDAN`): hijau segar di dataran dan lereng, zaitun di atas 2.300 m, lalu pasir/abu vulkanik abu-abu pucat dari ±2.600 m sampai putih di puncak (batas vegetasi Semeru ±2.700–3.000 m).
- Bayangan bukit `multidirectional` (tiga arah) supaya punggungan dan jurang tajam; exaggeration medan 1,5 → 1,8.
- Langit dan kabut biru dongker gelap: tepi cakupan DEM tampak sebagai balok di atas latar dasbor.
- Garis lapisan (alur sungai, jalur awan panas ilustrasi) putih netral, bukan arang, supaya terbaca di atas hijau.
- Keterangan peta di kaki halaman: "Peta: medan dari data ketinggian (DEM SRTM) yang tersimpan di laptop ini".

## Yang sengaja tidak diikuti dari gambar referensi

- **Citra satelit:** tidak ada citra satelit berlisensi terbuka yang tersimpan luring; layanan seperti Esri/Google tidak boleh dipakai (komponen open source, aplikasi luring).
- **Aliran lava merah menyala:** merah/oranye adalah warna level Siaga/Awas (Konstitusi Prinsip II), dan jalur awan panas di skenario adalah ilustrasi, bukan data pengamatan. Jalur tetap garis putus putih berlabel "ilustrasi".
- **Nama desa dan jalan dari basemap** ikut hilang (keputusan "tanpa OSM"). Label skenario (puncak, lokasi tokoh dengan jarak, lapisan) tetap ada. Alur sungai dan titik lokasi skenario masih bersumber OSM (data skenario, berlisensi ODbL, atribusinya tetap).

## Tes

+2 tes peta baru, 2 tes lama diganti (warna medan sekarang dikunci: ada hijau segar, puncak abu-abu, tanpa kuning/oranye/merah jenuh; exaggeration 1,5–2). Total 446 lulus (shared 14, server 312, web 115, tools 6). Uji layar Edge headless 1600×900 sampai debrief: 0 galat konsol.

## Catatan

- `styleLuring`, `cekBasemap`, dan `data/basemap.pmtiles` tidak lagi dipakai layar fasil, tetapi kodenya tetap (beserta tesnya) bila basemap ingin dipakai lagi.
