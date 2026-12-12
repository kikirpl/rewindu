# T14d: peta 3D yang lebih segar dan realistis

Dikerjakan: Claude Code, Opus 5.5 (sesi utama), dengan pedoman plugin Impeccable. 12 Des 2026, atas permintaan ketua tim ("3D-nya kurang nyaman dipandang").

## Masalah sebelumnya

- Medan abu-abu kusam. Lapisan taman nasional (TN Bromo Tengger Semeru) menutup seluruh gunung dengan hijau datar, jadi tinggi rendahnya medan sulit terbaca.
- Bidang abu-abu `#cccccc` kosong di atas gunung pada kamera miring. Itu lapisan latar basemap, bukan langit.
- Air sian terang dan jaringan jalan kecil putih penuh yang tampak seperti coretan pada kamera dekat.

## Perubahan

Semuanya tetap luring: dihitung dari ubin elevasi dan basemap yang sudah tersimpan di laptop, tanpa citra satelit dan tanpa sumber baru.

| Bagian | Sesudah |
|---|---|
| Warna medan | Lapisan `color-relief` MapLibre dari DEM: hijau sawah pucat di dataran rendah, hijau hutan di lereng, zaitun dan cokelat abu di atas 2.300 m, abu pasir di puncak (3.676 m). |
| Bayangan bukit | Metode `igor`, bayangan hijau arang dan sorot hangat, cahaya dari barat laut. |
| Langit | Gradasi biru pagi di wadah peta, kabut MapLibre yang memudarkan lereng jauh, latar basemap transparan. |
| Basemap | Air biru keabuan, taman nasional dan tutupan lahan 30%, jalan kecil 50%. Jalan besar tetap tegas (jalan Lumajang–Malang di tahap 5). |

Yang tidak diubah: garis dan zona replay (biru tinta), label wajib "ilustrasi", "perkiraan bentuk", "dihitung aplikasi", atribusi peta, kamera, dan exaggeration medan 1,5.

## Batas warna (Prinsip II)

Hijau di medan adalah warna alam, bukan aksen, tombol, banner, atau grafik hasil. Supaya tidak bisa dikira warna level aktivitas MAGMA, setiap warna medan dan air dibatasi saturasi paling tinggi 0,4, dan batas ini diuji.

## Tes (TDD, tiap tes terlihat gagal dulu)

- `color-relief` ada di atas `earth`, rampnya naik dari 0 sampai minimal 3.676 m, semua warna redup.
- Style memuat `sky` dengan kabut, hillshade punya metode, latar basemap transparan.
- Basemap luring: air tidak sian, taman nasional dan tutupan lahan maksimal 40%, jalan kecil maksimal 60%, jalan besar tidak diubah.

## Hasil

- `npm test`: 424 lulus (shared 14, server 311, web 93, tools 6). `npm run build` tanpa galat.
- Bundle `j` 78,4 KB gzip, `fasil` 404,4 KB.
- `uji-layar` 1600×900 dan 1280×720: galat konsol tidak ada. Tangkapan di `data/t14d/` dan `data/t14d/1280/`.
- Detektor Impeccable: hanya temuan advisory (warna langit yang kini dicatat di DESIGN.md).
