# T09: Konten skenario Semeru 4 Desember 2021

**Status:** v0.1 selesai pada 2026-12-11, branch `task/T09-konten-semeru` (di-merge koordinator). Tokoh, lokasi, pertanyaan, dan pilihan masih draf tim.
**Penanggung jawab di tim (yang menjelaskan ke juri):** `<diisi tim>`

## Apa yang dibuat

Berkas `scenarios/semeru-2021-12-04.json`: pembuka, 6 tahap bervoting, dan debrief tentang erupsi Semeru 4 Des 2021. Semua informasi bahaya diambil dari snapshot API MAGMA (VAR dan VEN) atau dari halaman resmi BNPB dan Kementerian ESDM, dikutip verbatim dengan sumber, tautan, dan waktu terbit. Ditambah `docs/PANDUAN_FASILITATOR.md` (satu halaman).

## Kenapa begini

- Ketentuan Teknis §8.1–8.3 dan §8.6: status dan rekomendasi harus sama dengan sumber resmi MAGMA. Karena itu teks rekomendasi disalin langsung dari field `rekomendasi` VAR, termasuk spasi ganda dan baris barunya.
- Konstitusi Prinsip III (tanpa hindsight): setiap butir punya `diketahuiPada`. Angka revisi (11 km, Level III, KRB 2022) dan data korban hanya ada di debrief.
- Konstitusi Prinsip II: zona dan jalur di peta bukan data resmi, jadi berlabel "perkiraan bentuk" atau "ilustrasi". Jalur awan panas hanya muncul di debrief karena angka jarak resmi baru terbit 5 Des (PR 428) dan 11 Des (PR 451).

## File yang terlibat

| File | Isinya |
|---|---|
| `scenarios/semeru-2021-12-04.json` | Skenario lengkap: 7 tahap (0 = pembuka), 11 butir debrief, 7 lapisan peta, 8 catatan konflik sumber |
| `docs/PANDUAN_FASILITATOR.md` | Alur sesi satu halaman dan checklist netralitas |
| `docs/DATA_LICENSES.md` | Sumber setiap butir non-MAGMA dan data OSM |
| `specs/001-replay-erupsi/spec.md` | Tabel "Skenario Pertama" diganti isi final |

## Cara kerja

1. **Data MAGMA:** `snapshot:list --kode SMR` → 10 halaman VAR, 2 halaman VEN. Teks disalin dari payload UTF-8 (bukan dari layar Command Prompt). `sumber.url` = `share.url`, `rujukanSnapshot` = `request_key` halaman snapshot.
2. **Waktu:** VAR adalah laporan berperiode (`jenisWaktu: "periode"`, `diketahuiPada` = akhir periode). VEN hanya punya waktu kejadian, jadi `diketahuiPada` diambil dari nama berkas foto (mis. VEN 14.50 → foto `…20211204172213.png` ≈ 17.22 WIB) atau waktu kejadian + 30 menit bila foto kosong, dengan `catatanWaktu` "perkiraan".
3. **Status pembuka:** VAR hanya memuat kode `gunung_api.status = 2`. Teks "Level II (Waspada)" ditulis dengan label `diolah`, mengikuti penulisan field `tingkat_aktivitas` VEN.
4. **Non-MAGMA:** paragraf utuh dari halaman BNPB (jam terbit tercantum) dan ESDM (hanya tanggal → akhir hari tayang). PR 428 tayang 5 Des tanpa jam, jadi melewati batas rekonstruksi dan hanya ada di debrief.
5. **Geometri:** zona dihitung dengan `@turf/circle` dan `@turf/sector` (1 km + 5 km, sudut 135°–180°), alur Besuk Kobokan dari dua ruas OSM yang bersambung (ruas puncak–hulu digambar lurus), jalur 4 km dan 11 km dipotong dari garis itu dengan `@turf/line-slice-along`.

## Bukti: pemeriksaan yang dijalankan

| Pemeriksaan | Hasil |
|---|---|
| `npm run admin -- validate --id semeru-2021-12-04` | LOLOS |
| `preview --tahap 0..6` | Semua butir tampil di tahapnya; tidak ada butir yang tersaring tanpa sengaja |
| Teks MAGMA dibandingkan otomatis dengan payload snapshot | 19 butir identik (status pembuka berlabel diolah) |
| Teks BNPB/ESDM dibandingkan dengan halaman yang diambil ulang | 14 butir identik |
| Pencarian 11/13/16/17 km, Level III, Siaga, KRB, korban, luka, hilang, putus di tahap 0–6 | 0 temuan |
| Pencarian "akan", "diperkirakan", "berpotensi", "kemungkinan" di teks non-kutipan | 0 temuan ("akan" hanya ada di kutipan rekomendasi resmi) |
| `npm test` | Semua lulus (berkas skenario tidak mengubah kode) |

## Keputusan yang diambil saat implementasi

- Status pembuka diolah dari kode VAR (disetujui ketua tim 11 Des 2026) — risiko: bila juri menganggap konversi kode sebagai tafsir, ganti dengan butir VEN 14.50 yang memuat teks level (tetapi baru terbit ±17.22).
- Tahap 6 "5 Des pagi" ditambahkan (disetujui ketua tim) — risiko: durasi sesi mendekati 45 menit.
- Kutipan Permen ESDM 15/2011 dari OCR PDF pindaian JDIH; satu kata dibetulkan ("Oaya" → "Daya") — risiko: kata lain salah baca OCR; cocokkan dengan PDF.
- `&deg;C` di field klimatologi VAR ditampilkan apa adanya.

## Komponen baru

Tidak ada paket baru. Data baru: OpenStreetMap (ODbL), dicatat di `docs/DATA_LICENSES.md`.

## Kemungkinan pertanyaan juri

1. **Kenapa tahap 2 tidak berisi informasi baru?** — Pada 13.30 WIB laporan resmi yang sudah terbit masih laporan 3 Des. Catatan getaran banjir 13.30 baru tayang di siaran pers 5 Des, jadi ditampilkan di debrief.
2. **Kenapa tidak ada tinggi kolom abu 15 km?** — Angka itu dari Darwin VAAC, tetapi advisory aslinya tidak bisa dibuka di arsip resmi; yang tersedia hanya kutipan media. Kolom abu yang tampil (tahap 6) dari VEN MAGMA 5 Des 05.03: ±500 m di atas puncak.
3. **Apakah lokasi tokoh dan dusun pasti benar?** — Koordinat dari OpenStreetMap; jarak ke puncak diberi label "dihitung aplikasi". Dusun tanpa koordinat OSM (Curah Kobokan, Kajar Kuning, Kebondeli) tidak digambar.
4. **Kenapa rekomendasi tahap 6 dari laporan lain?** — Tahap 6 pukul 06.00 tanggal 5 Des; rekomendasi terakhir yang terbit saat itu ada di VAR 5 Des 00.00–06.00. Teksnya sama dengan sebelumnya.
