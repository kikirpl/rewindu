# T04: Klien MAGMA, snapshot, dan CLI admin data

**Status:** langkah 1-5 selesai pada 2026-12-11, commit `8070ee2..09d687f`; langkah 6-7 (tarik data sungguhan dan go/no-go) dikerjakan ketua tim di laptop server.
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat

Modul `magma/` adalah satu-satunya jalan Rewindu ke API MAGMA. Modul ini login (paling sering sekali per jam), menyimpan token, mengatur kecepatan permintaan, lalu menyimpan setiap jawaban MAGMA ke tabel `magma_snapshot` di basis data. Peserta dan halaman web tidak pernah memanggil MAGMA. Ketua tim memakai lima perintah CLI admin (`snapshot`, `snapshot:list`, `snapshot:show`, `magma:status`, `status:refresh`) di laptop server untuk menarik dan memeriksa data.

Perintah `wms:fetch` baru berupa stub yang menolak dengan pesan jelas, karena nama layer KRB belum diberikan panitia.

## Kenapa begini

- **Login maksimal 1 kali per jam.** Ketentuan Teknis dan Keamanan §3.2 dan Ketentuan Kredensial membatasinya. Kode menolak login kedua dalam 60 menit (`LoginDitolakError`) dan menyebut jam kapan boleh login lagi. Percobaan login yang gagal juga dihitung, supaya ulangan yang cepat tidak lolos.
- **Constitution Prinsip V (tidak bisa ditawar).** Token disimpan di basis data dan dipakai ulang sampai habis masa berlakunya, termasuk setelah aplikasi restart. Permintaan dibatasi 50 per menit dengan jeda minimal 1 detik. Balasan 429 dihormati lewat `Retry-After`. Secret key dan token tidak pernah masuk log.
- **Kredensial mati tidak dicoba terus.** Bila MAGMA menjawab 401 atau 403, kode menandai kredensial tidak aktif dan berhenti. Kode tidak login ulang, karena itu bisa dianggap upaya melewati batas.
- **Replay dibaca dari snapshot.** Data ditarik dulu dan disimpan, lalu sesi replay membacanya. Dengan begitu replay tetap jalan walau kredensial dicabut atau habis masa berlakunya (Ketentuan Kredensial: tidak boleh polling di bawah 3 detik, wajib cache).
- **Kredensial hanya di `.env` laptop server.** CLI memuat `.env` saat dijalankan. Bila `.env` tidak ada, CLI tetap jalan dan memberi tahu bahwa kredensial belum diisi.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/magma/token-manager.ts` | Menyimpan token, penjaga 60 menit, penanda kredensial tidak aktif |
| `apps/server/src/magma/rate-limiter.ts` | Antrean permintaan: maksimal 50 per menit, jeda minimal 1 detik |
| `apps/server/src/magma/client.ts` | Fungsi `get`: login, kirim token, ulang sekali bila 429, tangani 401/403, hitung pemakaian harian |
| `apps/server/src/magma/errors.ts` | Dua galat khusus: `LoginDitolakError`, `KredensialTidakAktifError` |
| `apps/server/src/magma/request-key.ts` | Kunci unik per permintaan (sha256 dari path dan parameter yang diurutkan) |
| `apps/server/src/magma/snapshot.ts` | `tarikSnapshot`: ikuti halaman berikutnya, tarik detail siaran pers |
| `apps/server/src/magma/status.ts` | `perbaruiStatus` dan `ambilStatusTerkini` (dengan batas umur cache) |
| `apps/server/src/cli/magma.ts` | Isi enam perintah admin MAGMA |
| `apps/server/src/cli/index.ts` | Dispatcher gabungan semua perintah CLI (ditulis koordinator saat merge) |
| `apps/server/src/cli/konteks.ts` | Tipe konteks untuk perintah MAGMA |
| `apps/server/src/db/schema.ts` | Tabel `magma_token`, `magma_snapshot`, `magma_usage` (dipakai, dibuat di T02/T03) |
| `apps/server/test/magma.test.ts`, `snapshot.test.ts`, `helpers-magma.ts` | 17 tes (11 + 6) dengan fetch palsu dan jam palsu |

## Cara kerja

1. Ketua tim mengisi `.env` di laptop server. CLI membacanya saat dijalankan.
2. Setiap kali aplikasi perlu memanggil MAGMA, `TokenManager` lebih dulu mengecek token yang tersimpan. Bila masih berlaku, token itu dipakai dan tidak ada login.
3. Bila token tidak ada atau sudah habis, kode melihat kapan login terakhir. Bila belum lewat 60 menit, kode berhenti dan menulis jam boleh login lagi.
4. Bila boleh, kode login sekali dan menyimpan token. Bila login gagal, kegagalannya tetap dicatat sebagai percobaan.
5. Setiap permintaan masuk antrean `RateLimiter`. Antrean memastikan tidak lebih dari 50 permintaan per menit dan ada jeda 1 detik antarpermintaan.
6. Bila MAGMA menjawab 429, kode menunggu sesuai `Retry-After` (60 detik bila header tidak ada), lalu mengulang sekali.
7. Bila MAGMA menjawab 401 atau 403, kredensial ditandai tidak aktif. Permintaan berikutnya langsung ditolak tanpa login.
8. Setiap jawaban disimpan ke `magma_snapshot` dengan `request_key`. Menarik ulang parameter yang sama menimpa baris yang ada, jadi tidak ada data ganda.
9. Untuk daftar yang bersambung (VAR, VEN, VONA, siaran pers), kode terus mengambil halaman berikutnya sampai `links.next` kosong. Siaran pers juga diambil detailnya satu per satu.
10. Ringkasan menghitung item `data` yang tersimpan per jenis. Jenis yang hasilnya 0 diberi peringatan.
11. `status:refresh` mengambil daftar gunung api terkini dan menyimpannya. Saat dibaca, kode mencari baris gunung yang kodenya cocok. Bila umur datanya melewati batas TTL, ditandai "kedaluwarsa". Bila kredensial tidak aktif, ditandai "pembaruan tidak tersedia".

```
perintah admin -> TokenManager (token? jeda 60 menit?) -> RateLimiter (50/menit, 1 detik)
              -> fetch MAGMA -> 429? tunggu Retry-After, ulang sekali
              -> 401/403? tandai tidak aktif, berhenti
              -> simpan ke magma_snapshot (request_key)
```

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| tidak login bila token tersimpan masih berlaku | Token yang masih berlaku dipakai ulang, login tidak dipanggil |
| menolak login kedua dalam 60 menit | Login jam 10.00, token dihapus, minta lagi jam 10.20 ditolak dengan boleh login jam 11.00 |
| percobaan login gagal juga dicatat dan dihitung | Login yang gagal tetap memulai jeda 60 menit |
| 3 panggilan berjarak >= 1000 ms | Jeda 1 detik antarpermintaan ditegakkan |
| batas per menit ditegakkan | Dengan batas 2 per menit, panggilan ketiga menunggu sampai menit berikutnya |
| login sekali, token dipakai ulang, Bearer terkirim | Dua permintaan hanya satu login, dan token dikirim sebagai Bearer |
| 401 menandai tidak aktif tanpa login ulang | Kredensial mati ditandai, permintaan kedua tidak memicu login |
| 429 menunggu Retry-After lalu mengulang | Dengan `Retry-After: 5`, kode menunggu 5 detik lalu berhasil |
| secret tidak muncul di log, juga saat login gagal | Teks secret key dan App ID tidak ada di log maupun pesan galat |
| tanpa kredensial: pesan jelas, tidak dihitung login | Tanpa kredensial, galat jelas dan tidak ada catatan login |
| magma_usage menghitung per hari UTC | Pemakaian harian tercatat (login dan permintaan dihitung) |
| requestKey stabil terhadap urutan parameter | Urutan parameter tidak mengubah kunci |
| tarikSnapshot mengikuti links.next dan berhenti di null | Tiga halaman menghasilkan tiga record, lalu berhenti |
| tarik ulang menimpa record dengan request_key sama | Jumlah baris tetap, waktu ambil diperbarui |
| press: tarik daftar lalu detail per route | Daftar siaran pers diikuti detail per route |
| ambilStatusTerkini: lewat TTL kedaluwarsa; tidak aktif -> pembaruanTersedia false | Umur cache dan status kredensial dibaca dengan benar |
| CLI: snapshot mencetak tabel dan peringatan 0 record; magma:status tanpa kredensial tidak crash | Peringatan "0 record VEN" muncul; perintah tetap jalan tanpa kredensial |

Tes ini memakai `fetch` palsu. Tidak ada tes yang memanggil API MAGMA asli. Koordinator juga menguji enam mutasi kode (penjaga 60 menit, 401 tanpa login ulang, jeda 1 detik, Retry-After, secret di log, login gagal dicatat). Semua mutasi tertangkap tes.

## Keputusan yang diambil saat implementasi

- Handler CLI ada di `cli/magma.ts`, `cli/index.ts` hanya dispatcher berbasis tabel `perintah` supaya merge dengan T05/T07 mudah.
- `.env` dimuat lewat `process.loadEnvFile` (Node 22) di `cli/index.ts`; bila tidak ada, CLI jalan tanpa kredensial.
- Jumlah record per jenis = jumlah item `data` yang tersimpan (bukan jumlah halaman), supaya peringatan "0 record" bermakna.
- Kredensial belum diisi tidak dihitung sebagai percobaan login. Galat jaringan saat login diganti pesan generik agar URL (berisi secret_key) tidak bocor.
- Token dianggap berlaku sampai 00.00 UTC sesudah tanggal `expired_at`.
- `wms:fetch` baru berupa stub berpesan jelas (nama layer KRB belum diberikan).
- Redaksi pino belum dipasang karena Fastify belum ada; klien menerima `log` opsional dan tidak pernah mencatat URL login.
- Catatan proses: tes T04 ditulis setelah implementasi, sehingga fase "lihat gagal" dari TDD dilewati. Risiko: tes yang tidak pernah terlihat gagal bisa lolos palsu. Koordinator menutupnya dengan mutasi (lihat bagian Bukti).
- Detail siaran pers diambil dari field `route` (atau `slug`) item daftar. Status terkini dicocokkan lewat field `code`, `kode`, `ga_code`, atau `volcano_code`. Keduanya belum diuji dengan data asli (langkah 6).
- Paginasi (T04c): `adaHalamanBerikutnya` lanjut bila `links.next`, `next_page_url`, `current_page < last_page`, atau `meta.current_page < meta.last_page`. Temuan data asli: VAR memakai paginator Laravel polos di tingkat atas (bukan `links`/`meta`), sehingga semula hanya halaman 1 (15 dari 149) yang tertarik. Halaman berikutnya selalu lewat param `page` + 1, bukan mengikuti URL respons; batas 200 halaman dilaporkan lewat `padaGagal` (status 0).
- Perbaikan T04b (kegagalan snapshot): respons non-2xx pada halaman daftar maupun detail siaran pers kini dilaporkan lewat `opts.padaGagal` (opsional, signature `tarikSnapshot` tidak berubah; dipilih karena paling sederhana dan tidak memecah tes lama). CLI `snapshot` mencetak `GAGAL: <JENIS> halaman N → HTTP xxx ...`, menandai baris jenis itu "(tidak lengkap)", tidak mencetak peringatan "0 record" untuk jenis gagal, melanjutkan jenis lain, lalu keluar dengan kode 1. `simpanSnapshot` tidak lagi menimpa record ber-http_status 2xx dengan respons non-2xx (disimpan hanya bila belum ada record atau record lama juga gagal); respons 2xx tetap menimpa dan memperbarui `retrieved_at`. `snapshot:list` menampilkan kolom http_status.
- Perbaikan T04d (token kedaluwarsa dan login 401/403): `expired_at` asli berformat `YYYY-MM-DD HH:MM:SS`; hanya bagian tanggal (diawali `YYYY-MM-DD`, juga untuk ISO) yang dipakai, token berlaku sampai 00.00 UTC sesudahnya. Setelah token yang pernah tersimpan kedaluwarsa (atau `expired_at` tak terbaca), `ambilToken()` tidak login sama sekali: kredensial ditandai tidak aktif dan `KredensialTidakAktifError` dilempar, berapa pun lama sesudahnya (spec US6 skenario 3). Login hanya terjadi bila belum ada token tersimpan, penjaga 60 menit mengizinkan, dan belum ditandai tidak aktif. Login yang dibalas HTTP 401/403 dicatat sebagai login gagal dan menandai tidak aktif (galat lain seperti 500 atau jaringan tidak, hanya mengikuti penjaga 60 menit). Pemulihan manual: `magma:reset-tidak-aktif` (`TokenManager.resetTidakAktif()`) menghapus tanda `tidak_aktif` dan token lama, tanpa login dan tanpa menghapus `last_login_at`, sehingga penjaga 60 menit tetap berlaku. Dipakai hanya bila panitia menyatakan kredensial diperpanjang.
- **T04e (perbaikan review)** (I-2, I-3, Minor 1, Minor 10; tes di `apps/server/test/t04e.test.ts`, 8 tes; 5 terlihat gagal dulu (dua perintah salin, kedaluwarsa status, reservasi login, login paralel), 3 sudah benar sejak awal (status sebelum batas, tanpa token, login gagal)):
  - Keputusan: perintah `db:salin-tanpa-token <tujuan>` memakai `VACUUM INTO`, mengosongkan `token` dan `expired_at` di salinan lalu `VACUUM` ulang dan mode jurnal DELETE; `tidak_aktif` dan `last_login_at` dipertahankan; menolak tujuan yang sudah ada atau sama dengan db asli — alasan: token adalah kredensial tim (Prinsip V) dan tabel `magma_token` ada di `app.db`; VACUUM ulang agar byte token tidak tertinggal di halaman bebas — risiko: penerima yang tetap menerima `app.db` asli membocorkan token; panduan dan plan sekarang melarangnya.
  - Keputusan: `ambilStatusTerkini` menurunkan `pembaruanTersedia` menjadi false bila token tersimpan sudah kedaluwarsa menurut fungsi murni `tokenMasihBerlaku` (diekspor dari `token-manager.ts`, dipakai bersama `TokenManager`), tanpa login dan tanpa menulis tanda `tidak_aktif` — alasan: US6 skenario 3, panel tidak boleh menawarkan pembaruan setelah kredensial mati walau `.env` terisi — risiko: tidak ada.
  - Keputusan: `TokenManager.ambilToken` menulis reservasi `last_login_at` sebelum `login()` dan membagi satu promise login untuk panggilan paralel dalam proses; reservasi dibatalkan bila kredensial `.env` kosong (bukan percobaan login) — alasan: penjaga 60 menit tidak boleh bocor pada panggilan paralel atau proses yang mati di tengah login — risiko: login yang crash di tengah tetap menghabiskan jatah 60 menit (disengaja, lebih aman).
  - Keputusan: `package.json` root memakai `overrides: { "engine.io-client": { "ws": "^8.23.2" } }`; `package-lock.json` diperbarui — alasan: `ws` 8.21.3 rentan (GHSA-37g9-w4hg-h9qr) lewat `socket.io-client`; `npm audit --omit=dev` sebelumnya 3 high, sesudahnya 0 — risiko: override perlu dicabut bila `engine.io-client` sudah memakai `ws` aman.

## Perlu dicek tim

- **Angka 50 per menit dan 5000 per hari.** Kode memakai 50 per menit (`client.ts`) dan menampilkan batas 5000 per hari sebagai angka tetap (`cli/magma.ts`). Ketentuan Teknis §3.1 hanya menyebut "sebagaimana tercantum dalam dokumentasi API". Angka itu belum saya temukan di `docs/referensi/` atau `docs/API_MAGMA.md`. Cek dokumentasi Postman sebelum pengumpulan.
- **Nama field belum diuji dengan data asli.** Field siaran pers dan kode gunung di status terkini adalah tebakan dari dokumentasi. Setelah langkah 6, lihat hasil `snapshot:show` dan sesuaikan bila perlu.
- **Halaman gagal terlihat seperti 0 record.** Bila halaman menjawab selain 2xx (misalnya 500, atau 429 kedua), kode berhenti dan hasilnya dihitung 0. Peringatan "0 record" tidak membedakan data kosong dari permintaan yang gagal. Kode HTTP-nya tersimpan di kolom `http_status`, tetapi `snapshot:list` tidak menampilkannya. Perlu dibaca langsung dari tabel bila angka 0 mencurigakan.
- **Jeda 1 detik hanya berlaku dalam satu proses.** Setiap perintah CLI dijalankan sebagai proses baru, sehingga dua perintah yang dijalankan berurutan tidak diberi jeda di antara keduanya. Penjaga 60 menit tetap berlaku karena disimpan di basis data.
- **Langkah 6-7 belum selesai.** Tarik data sungguhan, dan go/no-go di `docs/API_MAGMA.md`, dikerjakan ketua tim. Hasilnya belum ada di repo.

## Komponen baru

Tidak ada paket npm baru. Hanya `node:util`, `node:crypto`, `fetch` bawaan Node dan paket yang sudah ada.

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|

## Kemungkinan pertanyaan juri

1. **Kenapa data tidak diambil langsung dari MAGMA saat peserta bermain?** — Ketentuan wajib cache dan login dibatasi. Data ditarik sekali di laptop server, disimpan, lalu dibaca replay. Replay jadi stabil dan tidak bergantung pada kredensial yang bisa dicabut.
2. **Bagaimana kalau login dicoba dua kali dalam satu jam?** — Kode menolak login kedua dan menampilkan jam kapan boleh login lagi. Token yang tersimpan tetap dipakai sampai habis masa berlakunya.
3. **Apakah secret key ada di kode atau log?** — Tidak. Secret key dibaca dari `.env` di laptop server. Tes memastikan teksnya tidak muncul di log, termasuk saat login gagal. Redaksi log di server aplikasi baru dipasang saat Fastify ada (T08).
4. **Apa yang terjadi bila kredensial dicabut di tengah jalan?** — MAGMA menjawab 401 atau 403. Kode menandai kredensial tidak aktif dan tidak mencoba login lagi. Replay tetap jalan dari snapshot. Panel status terkini menampilkan "pembaruan tidak tersedia".
5. **Apa beda `snapshot` dan `status:refresh`?** — `snapshot` menarik data per gunung untuk rentang tanggal tertentu (VAR, VEN, VONA, siaran pers). `status:refresh` menarik daftar gunung terkini untuk panel status terpisah, yang diberi batas umur cache.
6. **Kenapa ada peringatan "0 record"?** — Itu berarti tidak ada item untuk gunung dan rentang itu. Bisa juga permintaannya gagal, dan itu belum terbedakan dari CLI (lihat Perlu dicek tim).
7. **Apakah tes memanggil MAGMA sungguhan?** — Tidak. Tes memakai `fetch` palsu dan jam palsu. Pemanggilan asli dilakukan ketua tim di laptop server (langkah 6).
8. **Batas 50 per menit dan 5000 per hari dari mana?** — Ketentuan hanya menyebut batas "sebagaimana tercantum dalam dokumentasi API". Asal angka di kode belum bisa ditunjukkan dari repo, jadi perlu dicek terhadap dokumentasi Postman (lihat Perlu dicek tim).

## T04f: minor ditunda (m4, m5, m7)

- Keputusan: `route`/`slug` siaran pers dari payload hanya diterima bila cocok `/^[\w-]+$/` dan dimasukkan ke path dengan `encodeURIComponent`; nilai lain dilaporkan lewat `padaGagal` (status 0) tanpa permintaan HTTP — payload tidak dipercaya dan peraturan melarang mengakses endpoint di luar dokumentasi API resmi — risiko bila salah: slug asli yang memuat titik atau huruf non-ASCII ikut ditolak (terlihat sebagai peringatan gagal, bukan data hilang diam-diam). Path lain di klien (`/v2/volcano/{jenis}/filter`, `/v2/press-release`, status) disusun dari konstanta atau enum; kode gunung dan tanggal hanya lewat query string.
- Keputusan: reservasi login memakai satu `UPDATE magma_token SET last_login_at=? WHERE id=1 AND (last_login_at IS NULL OR last_login_at <= ?)` dan memeriksa `changes`; yang kalah memakai token baru bila sudah ada, selain itu melempar `LoginDitolakError` — baca-lalu-tulis lama punya celah antarproses — risiko bila salah: pembanding string ISO bergantung pada format `toISOString()` yang konsisten (selalu begitu di kode ini). Perilaku T04d/T04e dipertahankan (token kedaluwarsa tidak login, reservasi dibatalkan bila `.env` kosong).
- Keputusan: `db:salin-tanpa-token` juga mengosongkan `participant`, `vote`, `stage_lock` di salinan — salinan dibagikan ke penulis konten dan data per peserta tidak diperlukan (Prinsip V) — risiko bila salah: salinan tidak bisa dipakai memeriksa hasil sesi nyata; pakai db asli di laptop server untuk itu.
- Tes baru (`apps/server/test/t04f.test.ts`): route berbahaya (`../../x`, `a/b`, `%2e%2e`, kosong, `a?b=1`, spasi, `..`, `a#b`) menghasilkan 0 permintaan ke path lain; route sah tetap diminta; dua `TokenManager` pada dua koneksi `node:sqlite` ke berkas sama (satu dengan pembacaan basi) menghasilkan tepat 1 login; salinan db tanpa baris peserta/suara dan byte berkas tanpa `deviceId`.
