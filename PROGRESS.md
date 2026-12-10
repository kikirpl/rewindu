# Progres Rewindu

Hanya koordinator yang mengubah berkas ini, di `main`, setelah setiap merge. Format status: `belum` / `berjalan (branch, commit terakhir)` / `selesai (commit awal..akhir, tes)`.

## Status task

| Task | Status | Catatan |
|---|---|---|
| T01 Kerangka repo | selesai (`c7178bf..0e4c1d4`, 3 tes) | Belum direview; masuk review akhir |
| T02 Skema bersama | selesai (`0e4c1d4..1cf39a8`, 10 tes) | Belum direview; masuk review akhir |
| T03 Basis data | selesai (`1cf39a8..d71c0ad`, 5 tes) | Belum direview; masuk review akhir |
| T03b SQLite bawaan Node | selesai (`c72e235..bfed427`, +1 tes db; main 90 tes) | Claude Code, subagent Sonnet. better-sqlite3 diganti `node:sqlite`; TDD nyata (tes DatabaseSync terlihat gagal dulu) |
| T04 Klien MAGMA | langkah 1–5 selesai (`8070ee2..09d687f` + T04b `134bed9` + T04c `0a6340d` + T04d `b783346`, 39 tes magma/snapshot; main 108 tes); langkah 6–7 selesai 11 Des (VAR 149, VEN 21, VONA 0, siaran pers 0; GO Semeru 2021); langkah 6–7 menunggu ketua tim | Claude Code, subagent Sonnet. Tes ditulis setelah implementasi; koordinator menguji 6 mutasi (penjaga 60 menit, 401 tanpa login ulang, jeda 1 s, Retry-After, secret di log, login gagal dicatat) dan semuanya tertangkap tes |
| T05 Validator | selesai (`8070ee2..540ca96` + T05b `981e79a`, 28 tes skenario; main 117 tes) | Claude Code, subagent Sonnet. Belum direview; masuk review akhir |
| T06 Mesin sesi | selesai (`8070ee2..2099f7c`, 15 tes sesi; main 58 tes) | Claude Code, subagent Sonnet. Tes ditulis setelah implementasi; koordinator menguji 6 mutasi (fase voting, tahap salah, ruang penuh, opsi tak dikenal, ganti suara, waktu habis) dan semuanya tertangkap tes. Belum direview; masuk review akhir |
| T07 Akses fasilitator | selesai (`8070ee2..fed8d72`, 6 tes auth; main 24 tes) | Claude Code, subagent Sonnet. Belum direview; masuk review akhir |
| T08 Server realtime | belum | |
| T09 Konten Semeru | belum | Manusia; repo harus privat sebelum commit konten MAGMA |
| T10 Halaman peserta | belum | |
| T11a Peta: fungsi + skrip | langkah 1–4 selesai (`8070ee2..f44f85a`, 10 tes web/tools; main 85 tes); langkah 5 (unduh aset) menunggu pengguna di laptop server | Claude Code, subagent Opus. Belum direview; masuk review akhir |
| T11b Peta: layar 3D | belum | |
| T12 Uji hotspot | belum | Manusia |
| T13 Kepatuhan | belum | |
| Review akhir | belum | `peninjau-opus` |

Total tes saat ini: 117 lulus (shared 10, server 97, web 4, tools 6) (`npm test`).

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
- Catatan proses: pelaksana T04 dan T06 menulis implementasi sebelum tes (fase "lihat gagal" TDD dilewati). Koordinator menguji tes T04 dan T06 dengan mutasi (lihat baris tabel) — risiko: tes yang tidak pernah terlihat gagal bisa lolos palsu; masuk perhatian review akhir.
- Keputusan: jumlah record snapshot per jenis dihitung dari item `data` yang tersimpan, bukan jumlah halaman — risiko: kecil, hanya definisi angka ringkasan.
- Keputusan: kredensial kosong melempar `KredensialTidakAktifError` tanpa dicatat sebagai percobaan login (tidak memicu jeda 60 menit); galat jaringan saat login diganti pesan generik karena pesan asli bisa memuat URL berisi secret_key — risiko: diagnosis jaringan kurang rinci.
- Keputusan: token dianggap berlaku sampai 00.00 UTC setelah tanggal `expired_at` (berkas T04) — risiko: tidak ada.
- Keputusan: redaksi pino belum dipasang karena Fastify belum ada; `createMagmaClient` menerima `log` opsional dan tidak pernah mencatat URL login — risiko: **T08 wajib** memasang `redact: ["req.headers.authorization", "*.secret_key", "*.token"]`.
- Keputusan: CLI memuat `.env` lewat `process.loadEnvFile` (diabaikan bila tidak ada); `wms:fetch` masih stub karena nama layer KRB belum ada — risiko: tidak ada.
- Keputusan (perlu dicek di data asli langkah 6): detail siaran pers diambil dari field `route` (atau `slug`) item daftar; status terkini dicocokkan lewat field `code`/`kode`/`ga_code`/`volcano_code` — risiko: bila nama field berbeda, detail siaran pers dilewati atau status terkini kosong; perbaiki setelah melihat keluaran `snapshot:show`.
- Keputusan: dispatcher CLI gabungan T04/T05/T07 memakai satu `KonteksUmum` (`cetak`, `db`, `config`, `jam`, `fetch`, dibuka saat dibutuhkan) dengan adaptor per bentuk handler; `jalankan()` dan `main()` keduanya diekspor — risiko: tidak ada.
- Keputusan: `tools/` menjadi workspace npm `@rewindu/tools` (tes dan type-check ikut `npm test`/`npm run build` root) — risiko: tidak ada.
- Keputusan: `daftarUbin` berada di `tools/fetch-dem-tiles.ts`, bukan `lapisan.ts` (skrip aman diimpor tes) — risiko: bila web butuh, harus dipindah.
- Keputusan: memakai submodul `@turf/*` 7.5.1 (circle, sector, line-slice-along, distance), bukan `@turf/turf` — bundel lebih kecil — risiko: tidak ada.
- Keputusan: `apps/web` build = type-check saja (`tsc`, tanpa keluaran); T11b menambah `vite build` — risiko: tidak ada.
- Keputusan: skrip ubin menulis ke `.part` lalu rename; tidak membaca `.env` (`TILES_DIR` dari environment, bawaan `./data/tiles`) — risiko: bila `TILES_DIR` diubah di `.env`, nilainya harus diset juga saat menjalankan skrip.
- Keputusan: koordinat GeoJSON `[lon, lat]`; `jalurApg` menganggap garis berurutan hulu→hilir, menolak km ≤ 0, mengembalikan seluruh garis bila lebih pendek — risiko: garis OSM yang arahnya terbalik harus dibalik di T09/T11b.
- Catatan T11b: basemap PMTiles luring butuh style Protomaps (`@protomaps/basemaps`, BSD-3) plus glyph dan sprite yang di-host sendiri; tanpa itu label peta tidak tampil saat luring.
- Catatan untuk T08 (dari penulis dokumen): belum ada route login/middleware yang memakai `buatSesiAuth`/`cekSesiAuth`/`opsiCookie`; rate limit login 5/menit/IP belum ada; ekspor belum punya route; pemulihan setelah server mati baru diuji dengan satu koneksi db — semuanya cakupan T08.
- Perlu keputusan tim: hasil per peran bisa membuka pilihan satu orang bila peran itu hanya punya satu peserta (privasi, Prinsip VII). Usul: tampilkan apa adanya di MVP (peserta anonim, tanpa nama) — risiko: di kelompok kecil, pilihan orang bisa ditebak.
- Penjelasan per task: `docs/tasks/T05`, `T06`, `T07` ditulis `penulis-dokumen-haiku` (Haiku 5.5).
- Keputusan (T04b): respons non-2xx saat snapshot dilaporkan lewat `opts.padaGagal` (signature `tarikSnapshot` tetap); CLI mencetak `GAGAL: VAR halaman n → HTTP …`, tidak mencetak "0 record" untuk jenis yang gagal, melanjutkan jenis lain, lalu exit 1; record 2xx yang sudah ada tidak ditimpa respons non-2xx; `snapshot:list` menampilkan `http_status` — alasan: go/no-go tidak boleh salah membaca permintaan gagal sebagai data kosong, dan tarik ulang 13 Des tidak boleh merusak snapshot bagus — risiko: tidak ada. TDD nyata (4 tes terlihat gagal dulu).
- Catatan (dari penulis dokumen T04): limiter 50/menit dan jeda 1 s berlaku per proses CLI; dua perintah berurutan tidak saling menunggu — risiko: kecil karena perintah dijalankan manual satu per satu.
- Penjelasan per task: `docs/tasks/T04` dan `T11` ditulis `penulis-dokumen-haiku` (Haiku 5.5).
- Keputusan: better-sqlite3 dan @types/better-sqlite3 diganti `node:sqlite` (`DatabaseSync`) bawaan Node; `engines.node` menjadi `>=22.13`; tipe `Db` diekspor dari `db/index.ts`; pragma lewat `db.exec("PRAGMA …")` (WAL + foreign_keys tetap) — alasan: `npm install` di laptop server Windows (Node 24.14) gagal karena better-sqlite3 butuh node-gyp + Visual Studio C++, dan juri bisa kena masalah yang sama; instal bersih sekarang tanpa compile native — risiko: API `node:sqlite` masih berstatus eksperimental di Node 22 (mencetak `ExperimentalWarning`, dijelaskan di README, tidak ditekan) dan bisa berubah di versi Node mendatang; belum diuji langsung di Node 24.14 Windows (diuji di Node 22.23 Linux). Berkas `data/app.db` lama tetap kompatibel (format SQLite sama).
- Keputusan: plan.md, tasks.md, berkas task T03, dan KOMPONEN.md diperbarui untuk mencerminkan `node:sqlite` (perubahan arah dicatat di plan sesuai alur constitution) — risiko: tidak ada.
- Keputusan: go/no-go 11 Des — **GO Semeru 4 Des 2021** (sementara). VEN `tingkat_aktivitas` memuat level historis (Level II s.d. 16 Des 2021 15.42, Level III sejak 18 Des); VONA SMR kosong (`meta.total 0`) dan siaran pers API kosong — butir siaran pers diambil dari situs ESDM/BNPB berlabel lembaga. Konfirmasi akhir setelah VAR lengkap (cek `gunung_api.status` VAR 3–4 Des) — risiko: bila VAR tidak historis, status per tahap tetap dari VEN + siaran pers. Rincian di `docs/API_MAGMA.md`.
- Keputusan (T04c): `adaHalamanBerikutnya(body)` mengikuti halaman berikutnya bila ada `links.next`, `next_page_url`, atau `current_page < last_page` (tingkat atas maupun `meta`), untuk VAR/VEN/VONA dan siaran pers; halaman tetap diminta lewat `page + 1`, bukan URL dari respons; batas pengaman 200 halaman dilaporkan lewat `padaGagal` dengan status 0 — alasan: VAR asli memakai paginator Laravel polos tanpa `links`, sehingga penarikan pertama berhenti di halaman 1 (15 dari 149 record) — risiko: tidak ada. TDD nyata (5 tes terlihat gagal dulu).
- Keputusan: go/no-go **ditutup: GO Semeru 4 Des 2021**. VAR lengkap 149 record; `gunung_api.status` = 2 pada VAR 3–4 Des (24 jam) dan 5 Des (6 jam); laporan 6 jam mulai 5 Des 2021 (bukan 16 Des); 3–4 Des hanya laporan 24 jam — risiko: tidak ada. Rincian di `docs/API_MAGMA.md`.
- Keputusan (ketua tim): `batasRekonstruksi` Semeru digeser dari `2021-12-04T16:59:59Z` ke `2021-12-04T23:00:00Z` (5 Des 2021 06.00 WIB); Konstitusi naik ke 1.1.0; spec.md dan berkas T09 diperbarui — alasan: VAR 24 jam 4 Des (periode 00.00–24.00 WIB, diketahui pada akhir periode) tertolak batas lama, padahal itu catatan kegempaan resmi hari erupsi; dipakai sebagai `peristiwa` berlabel "terbit sesudah periode laporan"; revisi sesudahnya (11 km, Level III, KRB 2022) tetap `terbit_kemudian` — risiko: sumber lain yang terbit 5 Des 00.00–06.00 WIB (mis. laporan awal korban BNPB) ikut lolos validator; korban tetap hanya di debrief (Prinsip IV, checklist T09).
- Keputusan (koordinator, menyertai pergeseran batas): `waktuKejadian` laporan berperiode yang dipakai sebagai `peristiwa` = akhir periode (Konstitusi 1.1.0, Prinsip III) — alasan: jumlah gempa sehari mencakup kejadian sesudah jam tahap; tanpa aturan ini VAR 4 Des bisa tampil di tahap 13.30/14.50 (hindsight) — risiko: VAR 4 Des hanya tampil di debrief atau tahap ≥ 5 Des 00.00 WIB. Sejak T05b aturan ini ditegakkan validator.
- Keputusan (T04d): token yang pernah tersimpan dan sudah lewat 00.00 UTC sesudah tanggal `expired_at` (format `YYYY-MM-DD`, `YYYY-MM-DD HH:MM:SS`, atau ISO) tidak memicu login lagi: kredensial ditandai tidak aktif dan `KredensialTidakAktifError` dilempar; login yang dibalas 401/403 (`LoginKredensialDitolakError`) juga menandai tidak aktif; galat login lain (500, jaringan) tetap mengikuti penjaga 60 menit; `expired_at` kosong/tak terbaca dengan token tersimpan dianggap kedaluwarsa — alasan: spec US6#3 melarang mencoba login setelah kredensial mati; `expired_at "2026-12-13 00:00:00"` berlaku sampai 14 Des 2026 00.00 UTC (07.00 WIB) — risiko: bila panitia memperpanjang kredensial, admin harus menjalankan `magma:reset-tidak-aktif` (tidak login, tidak menghapus `last_login_at`, penjaga 60 menit tetap berlaku). TDD nyata (10 tes terlihat gagal dulu).
- Keputusan (ketua tim): data korban dijaga lewat checklist T09 (bukan validator) — risiko: bergantung pada disiplin kurasi dan review T09.
- Opsi konten T09 (belum diputuskan, keputusan tim konten): tahap 6 "5 Des pagi" (`waktu` = `2021-12-04T23:00:00Z`) menampilkan VAR 24 jam 4 Des dan VAR 6 jam pertama 5 Des sebagai info yang baru terbit. Rincian syarat di berkas task T09 sebelum Step 3 — risiko: mengubah struktur 5 tahap di spec dan durasi sesi.
- Keputusan (T05b): validator menolak, di `tahap[i].butir`, `tahap[i].panduan`, dan `debrief.butir`: `peristiwa` dengan `jenisWaktu: "periode"` tanpa `periode`; `peristiwa` berperiode dengan `waktuKejadian` < `periode.selesai`; butir apa pun dengan `periode.mulai` > `periode.selesai` atau `diketahuiPada` < `periode.selesai`. `filter.ts` tidak berubah (sudah menyaring dengan `waktuKejadian`) — risiko: jenis selain `peristiwa` dengan `jenisWaktu: "periode"` tanpa `periode` tidak ditolak. TDD nyata (7 tes terlihat gagal dulu); fixture lama tidak berubah.

