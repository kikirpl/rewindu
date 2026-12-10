# Progres Rewindu

Hanya koordinator yang mengubah berkas ini, di `main`, setelah setiap merge. Format status: `belum` / `berjalan (branch, commit terakhir)` / `selesai (commit awal..akhir, tes)`.

## Status task

| Task | Status | Catatan |
|---|---|---|
| T01 Kerangka repo | selesai (`c7178bf..0e4c1d4`, 3 tes) | Belum direview; masuk review akhir |
| T02 Skema bersama | selesai (`0e4c1d4..1cf39a8`, 10 tes) | Belum direview; masuk review akhir |
| T03 Basis data | selesai (`1cf39a8..d71c0ad`, 5 tes) | Belum direview; masuk review akhir |
| T04 Klien MAGMA | belum | Langkah 6–7 manusia (kredensial di `.env` laptop server) |
| T05 Validator | selesai (`8070ee2..540ca96`, 19 tes skenario; main 43 tes) | Claude Code, subagent Sonnet. Belum direview; masuk review akhir |
| T06 Mesin sesi | selesai (`8070ee2..2099f7c`, 14 tes sesi; main 58 tes) | Claude Code, subagent Sonnet. Tes ditulis setelah implementasi (fase "lihat gagal" dilewati). Belum direview; masuk review akhir |
| T07 Akses fasilitator | selesai (`8070ee2..fed8d72`, 6 tes auth; main 24 tes) | Claude Code, subagent Sonnet. Belum direview; masuk review akhir |
| T08 Server realtime | belum | |
| T09 Konten Semeru | belum | Manusia; repo harus privat sebelum commit konten MAGMA |
| T10 Halaman peserta | belum | |
| T11a Peta: fungsi + skrip | belum | |
| T11b Peta: layar 3D | belum | |
| T12 Uji hotspot | belum | Manusia |
| T13 Kepatuhan | belum | |
| Review akhir | belum | `peninjau-opus` |

Total tes saat ini: 58 lulus (`npm test`).

## Keputusan

- Keputusan: T1–T3 dikerjakan di workspace cloud, lalu dipindah ke repo ini — pengguna minta T2–T3 dikerjakan sekalian; T1 diperlukan sebagai dasar — risiko: riwayat commit T1–T3 dibuat ulang di repo ini.
- Keputusan: TypeScript 7 tidak memuat tipe Node otomatis; `"types": ["node"]` ditambahkan di tsconfig server dan shared — risiko: tidak ada.
- Keputusan: `.superpowers/` ditambahkan ke `.gitignore`; tes konfigurasi tambahan: `MAGMA_APP_ID` kosong dianggap tidak ada — risiko: tidak ada.
- Keputusan: tes tambahan T02 (jenis butir di luar empat jenis ditolak, enam peran, label WITA/WIT, cek `TZ=UTC`); `Pilihan.id` maks. 8 karakter juga di skema — risiko: tidak ada.
- Keputusan: `@rewindu/shared` diekspor dari `dist/`, jadi shared harus di-build sebelum server — risiko: lupa build membuat tes server gagal impor.
- Keputusan: skema SQL disimpan di `apps/server/src/db/schema.ts` (string), bukan `schema.sql`, karena tsc tidak menyalin `.sql` ke `dist` — risiko: tidak ada.
- Keputusan: kolom `magma_token.tidak_aktif` ditambahkan (dibutuhkan T04 untuk menandai kredensial mati) dan `foreign_keys` aktif — risiko: T04 bisa mengganti nama kolom.
- Keputusan: repo GitHub `kikirpl/rewindu` saat ini **publik**. Isinya belum mengandung data MAGMA. Wajib dijadikan privat sebelum T09 atau snapshot apa pun di-commit.
- Keputusan: kode akses fasilitator memakai alfabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (diekspor `ALFABET_KODE`) — sama dengan kode ruang di Global Constraints — risiko: tidak ada.
- Keputusan: pencabutan kode akses langsung memutus sesi auth fasilitator yang sedang berlaku (`cekSesiAuth` mengecek `revoked_at`, sesuai berkas T07); kedaluwarsa kode tidak memutus sesi auth yang sudah terbit (maks. 8 jam). Sesi replay milik kode itu tetap berjalan (spec US5) — risiko: fasilitator yang kodenya dicabut di tengah sesi harus login dengan kode baru untuk mengendalikan sesinya.
- Keputusan: `verifikasiKodeAkses` menghitung scrypt untuk semua kode aktif tanpa berhenti dini (tidak membocorkan posisi lewat waktu) — risiko: biaya linear terhadap jumlah kode aktif, kecil.
- Keputusan: `cli/index.ts` dibuat dispatcher tipis (tabel `PERINTAH`); handler per task di modul sendiri (`cli/kode.ts`, dst.) untuk memudahkan merge T04/T05 — risiko: tidak ada.
- Keputusan: `package-lock.json` diberi flag `hasInstallScript` untuk better-sqlite3 (hasil `npm install` npm 10.9) — risiko: tidak ada.
- Keputusan: `skenarioTerbit(db, dir?)` menerima folder skenario (bawaan `SCENARIO_DIR` atau `./scenarios`) dan mensyaratkan berkas saat ini lolos validasi, bukan hanya hash cocok — risiko: pemanggil yang lupa `dir` memakai `./scenarios`.
- Keputusan: validator T05 menambah aturan: id `tahap.lapisan` harus ada di `lapisanPeta`; lapisan `wms` wajib punya field `wms`; `peristiwa` di debrief wajib `waktuKejadian`; tahap bervoting = punya `pertanyaan`/`pilihan`/`pilihanPerPeran`; `ilustrasi:true` wajib hanya untuk `garis`/`poligon`/`kolom` (`titik` dan `wms` boleh `false`) — risiko: T09 bisa ditolak bila datanya tidak konsisten.
- Keputusan: `publish` tanpa `--id` menerbitkan semua skenario; skenario yang tidak lolos disimpan `published=0` — risiko: tidak ada.
- Keputusan: dispatcher CLI gabungan memakai konteks `{db, cetak}` (db dibuka saat dibutuhkan); perintah T05 yang hanya butuh `tulis` dibungkus adaptor — risiko: tidak ada.
- Keputusan: `tutup` boleh dari fase mana pun selain `ditutup` (penghentian darurat) — risiko: salah klik; UI T11b wajib minta konfirmasi.
- Keputusan: `tahapBerikutnya` di tahap terakhir menuju `debrief`; tahap tanpa `pertanyaan` melompat dari `pengantar` lewat `tahapBerikutnya`, `bukaVoting` ditolak di sana — risiko: tidak ada.
- Keputusan: `pilih` memanggil `kunciJikaWaktuHabis` dulu, jadi suara setelah `batasWaktu` ditolak; `pilih` juga menolak `tahapIndex` selain tahap berjalan (Review Focus 3) — risiko: server belum punya timer; T08 wajib memanggil `kunciJikaWaktuHabis` dari timer agar fase pindah ke `terkunci` tepat waktu.
- Keputusan: opsi sah peserta = `pilihanPerPeran[peran]` bila ada, selain itu `pilihan`; `hasil` mengisi nol untuk semua pilihan × peran; ekspor menambah baris `pilihan="-"` "Tidak menjawab" dan kolom `peran` memakai label UI; sel CSV berawalan `= + - @` diberi awalan `'` (cegah injeksi rumus) — risiko: tidak ada.
- Keputusan: metode tambahan `SesiStore.skenarioDari(sessionId)`; `buat` mengulang ≤ 50 kali bila kode ruang bentrok — risiko: tidak ada.
- Keputusan: `@rewindu/shared` ditambahkan ke dependensi `apps/server` (sebelumnya hanya lewat hoisting workspace) — risiko: tidak ada.
- Catatan proses: pelaksana T04 dan T06 menulis implementasi sebelum tes (fase "lihat gagal" TDD dilewati). Koordinator menguji tes keamanan T04 dengan mutasi (lihat baris T04) — risiko: tes yang tidak pernah terlihat gagal bisa lolos palsu; masuk perhatian review akhir.
