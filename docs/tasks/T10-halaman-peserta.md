# T10: Halaman ponsel peserta

**Status:** selesai pada 2026-12-10, commit `df2f3f3..4c0d4ce` (merge `48f8aca`, tes web 7 baru)
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat

Halaman ini dibuka peserta di ponsel lewat link `/j/<kode>` atau dengan memindai QR. Peserta memilih peran, lalu menjawab setiap tahap replay dengan memilih satu tombol. Setelah voting dikunci, halaman menampilkan rekomendasi resmi dan panduan yang dikirim server. Halaman ini tidak memuat peta 3D.

## Kenapa begini

- **Peserta tidak punya akun** (Constitution Prinsip VII, FR-002, FR-055). Halaman hanya menyimpan ID acak per perangkat. Nama, email, dan lokasi tidak diminta.
- **Banner "REPLAY HISTORIS" harus ada di setiap layar** (Constitution Prinsip II). Teks banner memakai tanggal kejadian yang dikirim server.
- **Rekomendasi dan panduan hanya muncul saat fasenya tiba** (Constitution Prinsip III). Halaman hanya menampilkan apa yang dikirim server. Penyaringan dilakukan di server (T08).
- **Teks resmi tampil sebagai teks biasa** (Prinsip I dan Review Focus 4). Siaran pers memang berisi HTML, jadi halaman tidak pernah menjalankannya.
- **Ponsel tidak memuat peta 3D** (FR-032). Bundle halaman ini tidak memuat MapLibre.
- **Sederhana dulu** (Prinsip VIII). Halaman ditulis dengan DOM biasa tanpa framework. Catatan alasan ini tidak ada di spec, perlu dicek tim.

## Cara kerja

Alur layar peserta, langkah demi langkah:

1. Peserta membuka `/j/<kode>`. Halaman bertanya dulu ke server lewat `/api/join/<kode>`, apakah ruang itu ada dan masih terbuka. Kode salah atau sesi yang sudah tutup langsung dijawab dengan pesan.
2. Halaman tersambung ke server lewat Socket.IO, dengan kode ruang dan ID perangkat.
3. Peserta memilih salah satu dari enam peran: Warga, Pelajar, Guru/Pendidik, Perangkat desa, BPBD/Relawan, atau Lainnya. Setelah memilih, halaman menunggu.
4. Layar menunggu mengikuti fase sesi. Di lobi dan pembuka tertulis "Menunggu fasilitator memulai sesi." Di pengantar tertulis bahwa fasilitator sedang membacakan tahap.
5. Saat voting, layar menampilkan judul tahap, tokoh dan lokasi, pertanyaan, sisa waktu, dan tombol pilihan. Peserta boleh mengganti pilihannya selama belum dikunci.
6. Saat terkunci, layar menampilkan pilihan peserta dan menunggu fasilitator. Saat hasil, layar hanya memberi tahu bahwa hasil dibuka di layar fasilitator.
7. Saat rekomendasi, layar menampilkan rekomendasi resmi yang berlaku pada jam tahap itu, dengan sumber, waktu, dan tautan sumber bila ada.
8. Saat panduan, layar menambah kewenangan dan panduan kesiapsiagaan.
9. Saat debrief, layar menampilkan butir "terbit kemudian", pertanyaan diskusi, dan ringkasan pilihan peserta.
10. Saat sesi ditutup, layar menampilkan "Sesi sudah selesai" dan ringkasan.

Cara halaman bicara dengan server:

- Setiap kali server mengirim `sesi:status`, halaman menggambar ulang seluruh isinya dari data itu. Halaman tidak menyimpan kondisi lain selain riwayat tahap yang tercatat selama halaman terbuka.
- Peserta mengirim dua jenis pesan: `peserta:gabung` (memilih peran) dan `peserta:pilih` (memilih jawaban). Setelah klik, tombol dinonaktifkan sampai server membalas dengan `sesi:status` atau `galat`. Ini menjaga klik tetap di bawah batas 5 pesan per detik yang ditetapkan T08.
- Sisa waktu dihitung dari `batasWaktu` terhadap jam ponsel dan diperbarui tiap detik. Halaman hanya menampilkan angka itu. Penguncian voting tetap dilakukan server.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/web/j.html` | Halaman HTML peserta: banner, area isi, dan footer atribusi |
| `apps/web/src/peserta/main.ts` | Logika layar: sambung, pilih peran, voting, hitung mundur, rekomendasi, dan ringkasan |
| `apps/web/src/peserta/style.css` | Gaya untuk layar ponsel. Tanpa aset dari luar |
| `apps/web/src/shared-ui/dom.ts` | `aturTeks`: satu-satunya jalur menulis teks dari data ke DOM |
| `apps/web/src/shared-ui/banner.ts` | `pasangBanner`: mengisi teks banner REPLAY HISTORIS |
| `apps/web/src/shared-ui/device-id.ts` | `buatDeviceId`: ID acak 32 karakter hex, disimpan di localStorage |
| `apps/web/src/vite-env.d.ts` | Referensi tipe `vite/client` supaya impor `style.css` lolos cek tipe |
| `apps/web/vite.config.ts` | Build multi-page. Sekarang hanya `j.html`. Keluaran ke `apps/web/dist` |
| `apps/web/test/dom.test.ts` dan `apps/web/test/device-id.test.ts` | Tes untuk util (7 tes) |
| `apps/web/package.json` | Dependensi web: socket.io-client, @rewindu/shared, vite, happy-dom |

## Cara keamanan dijaga

- **Mencegah XSS.** Semua teks dari server, skenario, dan sumber masuk lewat `aturTeks`, yang hanya mengisi `textContent`. Karakter `<` tampil sebagai teks. Saat dokumen ini ditulis, tidak ada pemakaian `innerHTML`, `outerHTML`, atau `insertAdjacentHTML` di `apps/web/src` dan `j.html`.
- **Tautan hanya untuk http dan https.** Fungsi `tautanAman` memeriksa skema URL sumber. Tautan dengan skema lain tidak dibuat, tetapi teks sumbernya tetap tampil. Fungsi ini belum punya tes permanen (lihat Keterbatasan).
- **Anonim.** Ponsel hanya menyimpan satu nilai, yaitu kunci `rewindu.deviceId` di localStorage. Isinya 16 byte acak dari `crypto.getRandomValues`, ditulis sebagai 32 karakter hex. Tidak ada nama, nomor, atau lokasi.
- **ID perangkat dikirim lewat handshake Socket.IO**, bukan lewat alamat halaman. Server menyimpannya di tabel peserta bersama peran.
- **Ekspor tidak memuat ID perangkat.** CSV hanya berisi kolom tahap, judul, pilihan, teks pilihan, peran, dan jumlah. JSON memakai baris yang sama. Tes `ekspor CSV tanpa deviceId/participantId` (`apps/server/test/session.test.ts`) memeriksa keduanya.
- **Jawaban orang lain tidak terlihat.** Status untuk peserta hanya memuat pilihan peserta itu sendiri (`pilihanSaya`).
- **Bila localStorage tidak tersedia**, ID dibuat di memori. ID itu hilang saat halaman dimuat ulang.

### Ukuran bundle

Diukur dari hasil `vite build` untuk `apps/web`:

| Berkas | Mentah | Gzip |
|---|---|---|
| `j.html` | 0,65 kB | 0,40 kB |
| `assets/j-*.js` | 140,53 kB | 41,68 kB |
| `assets/j-*.css` | 1,86 kB | 0,82 kB |

Batas task adalah 150 KB terkompresi. Isi bundle berasal dari `@rewindu/shared` (termasuk zod) dan socket.io-client. Tidak ada MapLibre di dalam bundle.

## Bukti: tes yang menjaga

Ada 7 tes T10: 4 di `device-id.test.ts` dan 3 di `dom.test.ts`. Di `apps/web` ada 11 tes. 4 tes lain milik T11a (`lapisan.test.ts`). Tes dijalankan dengan `npx vitest run` di `apps/web`.

| Tes | Yang dibuktikan |
|---|---|
| aturTeks tidak mengeksekusi HTML | Teks `<img onerror>` tampil sebagai teks, dan tidak ada elemen `img` yang terbentuk (Review Focus 4) |
| aturTeks mengganti isi lama, bukan menambahkannya | Pemanggilan kedua mengganti teks. Tidak ada elemen yang menumpuk |
| pasangBanner memuat format banner wajib | Teks banner sama dengan format di Global Constraints, dengan tanggal yang diberikan |
| buatDeviceId menghasilkan 32 hex dan disimpan di localStorage | ID berformat 32 hex dan tersimpan di kunci `rewindu.deviceId` |
| buatDeviceId stabil di storage yang sama | Pemanggilan kedua mengembalikan ID yang sama. Peserta yang membuka ulang halaman tidak dihitung ganda |
| buatDeviceId tidak memakai crypto.randomUUID | Pembuatan ID tidak memanggil `crypto.randomUUID` (sesuai task) |
| buatDeviceId mengganti nilai tersimpan yang tidak valid | Nilai rusak di localStorage diganti dengan ID baru, sehingga peserta tidak terkunci |

Tes ini hanya menjaga util. Logika layar di `main.ts` belum punya tes permanen (lihat Keterbatasan).

## Keterbatasan yang jujur

- **Logika layar belum punya tes permanen.** `main.ts` (urutan layar, pilih peran, voting, ringkasan) hanya diuji dengan smoke test sementara saat pengerjaan. Tes itu tidak disimpan di repo.
- **Fungsi `tautanAman` belum punya tes.** Aturan http dan https dipastikan dari kode, belum dari tes.
- **Hitung mundur memakai jam ponsel.** Server tidak mengirim jam saat ini. Bila jam ponsel meleset, angka sisa waktu ikut meleset. Penguncian tetap dilakukan server.
- **Setelah waktu habis, tombol masih bisa diklik** sampai server mengunci voting. Klik yang terlambat ditolak server, dan halaman lalu menerima status terkunci. Perilaku ini dibaca dari kode, belum diuji di ponsel. Perlu dicek tim.
- **Banner belum tampil sebelum status pertama.** Teks banner baru diisi saat `sesi:status` pertama datang. Layar "Menyambungkan", "Kode ruang salah", dan "Tidak bisa menghubungi server" tampil tanpa teks banner. Prinsip II meminta banner di setiap layar. Perlu dicek tim.
- **Label jenis waktu memakai nilai teknis.** Kartu butir menulis `(terbit)`, `(kejadian)`, atau `(periode)`. Prinsip I memakai istilah "periode laporan". Perlu dicek tim.
- **Pesan untuk sesi yang sudah tutup belum sama dengan US2 #4.** Peserta yang membuka tautan sesi yang sudah tutup melihat "Kode ruang salah atau sesi sudah ditutup." Spec meminta pesan bahwa sesi sudah selesai. Perlu dicek tim.
- **Ringkasan hilang saat halaman dimuat ulang.** Server hanya mengirim tahap yang aktif, tanpa riwayat pilihan. Tahap sebelumnya tidak tampil lagi di ringkasan.
- **Ponsel yang menghapus data browser dihitung sebagai peserta baru.** ID lama tetap tercatat, dan peserta baru itu ikut dihitung ke batas 60 peserta.
- **Belum diuji di ponsel sungguhan.** Uji di hotspot ada di T12. Tes hanya berjalan di komputer.

## Keputusan yang diambil saat implementasi

- Keputusan: `j.html` memakai `@rewindu/shared` (`LABEL_PERAN`, `formatWaktu`, tipe) sehingga `zod` ikut masuk bundle — alasan: satu sumber label dan format waktu dengan server — risiko: bundle naik; sekarang 140,5 KB mentah, 41,7 KB gzip (JS) + 0,8 KB gzip (CSS), jauh di bawah 150 KB.
- Keputusan: sisa waktu dihitung dari `batasWaktu` terhadap jam perangkat peserta — alasan: server tidak mengirim jam server, dan task meminta perhitungan dari `batasWaktu` — risiko: jam ponsel yang meleset dari jam laptop membuat hitung mundur ikut meleset.
- Keputusan: `pasangBanner(root, tanggal)` menulis teks banner ke elemen `root` yang sudah ada di `j.html` (tidak membuat elemen baru) — alasan: banner statis di halaman lebih mudah diuji — risiko: tidak ada.
- Keputusan: `buatDeviceId` memakai nilai tersimpan hanya bila berformat 32 hex; nilai lain diganti — alasan: server menerima `deviceId` `[A-Za-z0-9_-]{8,64}`, dan nilai rusak tidak boleh mengunci peserta — risiko: tidak ada.
- Keputusan: bila `localStorage` tidak tersedia, halaman memakai ID sementara di memori — alasan: peserta tetap bisa bergabung — risiko: ID hilang saat halaman dimuat ulang, sehingga peserta dihitung sebagai peserta baru.
- Keputusan: tombol pilihan dan pilihan peran nonaktif dari klik sampai `sesi:status` atau `galat` berikutnya — alasan: batas 5 event/detik per koneksi (T08) — risiko: bila balasan hilang karena putus koneksi, tombol tetap nonaktif sampai tersambung lagi; server mengirim `sesi:status` penuh saat tersambung.
- Keputusan: ringkasan akhir hanya memuat tahap yang tercatat selama halaman itu terbuka — alasan: `sesi:status` peserta hanya membawa tahap yang aktif, tanpa riwayat pilihan — risiko: memuat ulang halaman di tengah sesi menghilangkan ringkasan tahap sebelumnya.
- Keputusan: tautan sumber dibuat hanya untuk skema `http:` dan `https:` — alasan: `sumber.url` berasal dari data skenario — risiko: tautan dengan skema lain tidak ditampilkan sebagai tautan (teksnya tetap tampil).
- Keputusan: `/api/join/:kode` dipanggil dulu sebelum socket dibuka, dan balasan 429 ditampilkan sebagai "server sibuk" — alasan: pesan galat yang jelas untuk kode salah, sesi tutup, dan jaringan putus — risiko: dua permintaan awal (REST lalu socket).
- Keputusan: `vite.config.ts` hanya memasukkan `j.html` sebagai input, dengan komentar TODO untuk `fasil.html` di T11b — alasan: `fasil.html` belum ada — risiko: tidak ada.
- Keputusan: `vite.config.ts` berada di luar `tsconfig` web sehingga tidak diperiksa tipenya — alasan: tipe Node tidak dimuat di tsconfig web (`types: []`) — risiko: galat tipe di config hanya terlihat saat `vite build`.
- Keputusan: `src/vite-env.d.ts` berisi referensi `vite/client` supaya impor `style.css` lolos pemeriksaan tipe — alasan: tsconfig web memakai `types: []` — risiko: tidak ada.

## T10b (perbaikan)

Memperbaiki empat temuan dari penulis dokumen T10.

- Keputusan: banner dipasang tanpa tanggal ("REPLAY HISTORIS, bukan status terkini, bukan kanal peringatan resmi PVMBG · MAGMA Indonesia, PVMBG") sejak halaman dimuat, lalu diganti versi bertanggal begitu `/api/join` atau `sesi:status` membawa `tanggalKejadian`; `pasangBanner(root, tanggal?)` tetap kompatibel — alasan: Prinsip II, FR-023 berlaku di setiap layar — risiko: tidak ada.
- Keputusan: `GET /api/join/:kode` kini memuat `tanggalKejadian` dan `zonaWaktu` untuk ruang terbuka, dan `{ ada: false, ditutup: true }` untuk ruang tertutup (tanpa data lain); kode salah tetap `{ ada: false }` — alasan: US2 #4, data skenario terbit tidak rahasia — risiko: orang yang tahu kode ruang bisa membedakan "ditutup" dari "salah"; kode 6 karakter acak, dampak kecil.
- Keputusan: label jenis waktu lewat `labelJenisWaktu` (`periode` menjadi "periode laporan") — alasan: Prinsip I — risiko: tidak ada.
- Keputusan: `bisaPilih(fase, batasWaktu, sekarangMs, menunggu)` di `peserta/logika.ts`; timer 1 detik menonaktifkan tombol saat sisa 0 tanpa render ulang — alasan: tombol tidak boleh aktif setelah waktu habis — risiko: jam ponsel meleset menonaktifkan tombol lebih awal/telat; server tetap yang mengunci.

Tes baru: `apps/web/test/label-waktu.test.ts` (1), `apps/web/test/peserta-logika.test.ts` (1), `pasangBanner tanpa tanggal` di `apps/web/test/dom.test.ts` (1), `/api/join` tiga kasus (ada dengan tanggal, ditutup, salah) di `apps/server/test/server.test.ts` (tes yang ada diperluas).

## T11c (perbaikan review)

Perbaikan dari `docs/REVIEW_AKHIR.md` untuk halaman peserta: Minor 8, 13, dan 14. Tes baru di `apps/web/test/peserta-logika.test.ts` (3 tes baru, logika dipisah dari DOM) dan `fasil-tampilan.test.ts` tetap menjaga `tautanAman` lewat re-export.

- **Minor 8 (galat koneksi).** `connect_error` tidak lagi membiarkan layar lama. `keputusanGalatKoneksi` (`logika.ts`) memetakan pesan: "… sudah ditutup" menjadi layar **"Sesi sudah selesai."** walaupun status lama sudah ada; pesan handshake ("tidak valid", "tidak dikenal") menjadi "Tidak bisa masuk ke sesi ini. Pindai ulang QR dari layar fasilitator."; galat lain menjadi "Koneksi terputus, mencoba lagi…". Mulai dari `/api/join` dengan `ditutup: true` juga memakai layar selesai.
- **Minor 13 (warna).** Banner dan aksen ponsel tidak lagi memakai cokelat `#7a3e00`/`#8a4b00`, yang dekat dengan oranye Level III. Banner memakai gradasi ungu yang sama dengan layar fasil. Kontras teks (WCAG): putih di banner ±15,4:1; `#5b2ea6` di latar `#f6f7f9` ±8,2:1; teks gelap di pilihan terpilih ±13,3:1; `#3d1f66` di putih ±13,2:1. Semua ≥ 4,5:1.
- **Minor 14 (ringkasan akhir, flow P9).** Setiap tahap di ringkasan menampilkan rekomendasi resmi beserta tautan "Buka sumber resmi" bila `url` berskema http/https (`barisRingkasan`). Teks tetap lewat `aturTeks`. `tautanAman` dipindah ke `shared-ui/tautan.ts` dan diekspor ulang dari `fasil/tampilan.ts`.

Keputusan: galat `connect_error` "sudah ditutup" menampilkan layar "Sesi sudah selesai." walaupun status lama ada — alasan: Minor 8 dan US2 #4, galat tidak boleh diam di layar lama — risiko: server hanya memakai satu pesan untuk ruang tertutup dan ruang tak dikenal di handshake socket. Alur normal tidak terkena karena `/api/join` menolak kode salah sebelum socket dibuka; hanya ruang yang ditutup di tengah jalan yang sampai ke handshake.

Keputusan: galat koneksi lain menampilkan "Koneksi terputus, mencoba lagi…" — alasan: socket.io mencoba lagi sendiri untuk galat transport, dan layar tidak boleh diam — risiko: galat handshake yang bukan transport tidak dicoba ulang, jadi untuk galat handshake dipakai teks khusus "Tidak bisa masuk…" (bukan "mencoba lagi").

Keputusan: warna banner dan aksen ponsel diganti ungu (`#3a1d6e`/`#2d1657` untuk banner, sama dengan layar fasil; `#5b2ea6` untuk timer dan pilihan terpilih; `#3d1f66` untuk status koneksi) — alasan: Prinsip II, warna replay harus berbeda dari warna level MAGMA (hijau/kuning/oranye/merah) — risiko: pilihan warna belum dilihat di ponsel sungguhan (T12); tim bisa mengganti nilainya, tes kontras perlu diulang.

Keputusan: ringkasan akhir menautkan sumber hanya untuk rekomendasi resmi per tahap (riwayat di halaman hanya menyimpan rekomendasi), bukan semua butir — alasan: flow P9 meminta "pilihan saya vs rekomendasi + tautan sumber resmi" — risiko: peserta yang memuat ulang kehilangan riwayat tahap sebelumnya, seperti sebelumnya (sudah dicatat di T10).

Ukuran: halaman `j` total 43.048 byte gzip (sekitar 42 KiB) di `apps/web/dist` (`j-*.js` 3.224 + chunk bersama `tautan-*.js` 38.940 + css 884), di bawah 150 KB.

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| socket.io-client | 4.8.4 | MIT | Klien Socket.IO di ponsel peserta (dependencies web) |
| vite | 8.4.2 | MIT | Build multi-page halaman web (devDependencies web) |
| happy-dom | 21.0.4 | MIT | Lingkungan DOM untuk tes Vitest (devDependencies web) |

`@rewindu/shared` adalah paket workspace internal (bukan paket baru dari luar).


## T11e (m6): waktu butir di ponsel

Keputusan: fungsi pembentuk teks waktu butir dipindah ke `apps/web/src/shared-ui/waktu-butir.ts` (`teksWaktuButir`), dipakai layar fasilitator (re-export di `fasil/tampilan.ts`) dan kartu ponsel (`peserta/kartu.ts`, dipisah dari `main.ts` agar bisa dites) — alasan: satu sumber untuk jenis waktu, waktu terbit, dan `catatanWaktu` (Prinsip I) — risiko: perubahan format memengaruhi dua layar sekaligus.

Keputusan: untuk butir `kejadian`/`periode`, waktu terbit tidak diulang bila sama dengan waktu kejadian/akhir periode; untuk `terbit` dan `terbit_kemudian` selalu tampil (US1 #5) — alasan: spec meminta terbit tampil "bila berbeda" — risiko: butir yang kebetulan sama persis tidak menampilkan kata "terbit".

Tes baru: `apps/web/test/waktu-butir.test.ts` (5, termasuk `terbit_kemudian` WIB/WITA), `apps/web/test/peserta-kartu.test.ts` (2, kartu ponsel memuat tanggal terbit dan `catatanWaktu`). Tes `teksWaktuButir` lama di `fasil-tampilan.test.ts` dipindah ke berkas baru.


## Kemungkinan pertanyaan juri

1. **Apa yang disimpan di ponsel peserta?** — Hanya satu nilai di localStorage: ID acak 16 byte yang ditulis sebagai 32 karakter hex, di kunci `rewindu.deviceId`. Tidak ada nama, nomor, atau lokasi.
2. **Kalau peserta menghapus data browser, apa yang terjadi?** — Halaman membuat ID baru, dan server menghitungnya sebagai peserta baru. Jawaban yang sudah masuk tetap tercatat untuk ID lama. Halaman tidak bisa memulihkan ID lama.
3. **Bagaimana mencegah teks dari server atau sumber dijalankan sebagai HTML?** — Semua teks masuk lewat `aturTeks`, yang hanya mengisi `textContent`. Tautan sumber hanya dibuat untuk skema http dan https. Tes "aturTeks tidak mengeksekusi HTML" membuktikan bagian pertama.
4. **Apakah peserta bisa melihat pilihan peserta lain?** — Tidak. Status untuk peserta hanya memuat pilihannya sendiri. Angka per pilihan hanya dikirim ke fasilitator, dan baru pada fase hasil.
5. **Kenapa hitung mundur memakai jam ponsel, bukan jam server?** — Server tidak mengirim jam saat ini. Penguncian tetap dilakukan server, jadi hitung mundur di ponsel hanya tampilan. Bila jam ponsel meleset, angkanya ikut meleset.
6. **Dari mana rekomendasi di ponsel berasal?** — Dari skenario yang sudah terbit, dan server mengirimkannya pada fase rekomendasi. Halaman tidak memanggil MAGMA.
7. **Apakah ponsel memuat peta 3D?** — Tidak. Bundle halaman ini tidak memuat MapLibre, sesuai FR-032.
8. **Seberapa berat halaman untuk peserta?** — `j.html` 0,65 kB, JavaScript 41,68 kB gzip, dan CSS 0,82 kB gzip. Jumlahnya di bawah batas 150 KB.
9. **Kenapa tidak memakai framework seperti React?** — Halaman ini kecil dan cukup dengan DOM biasa, sejalan dengan Prinsip VIII. Keputusan ini tidak dicatat terpisah di spec, perlu dicek tim.
10. **Bagaimana kalau Wi-Fi putus di tengah voting?** — Socket.IO mencoba menyambung lagi. Saat tersambung, server mengirim status penuh, termasuk pilihan yang sudah masuk. Tombol tetap nonaktif sampai ada balasan dari server.
11. **Apakah halaman ini sudah diuji di ponsel?** — Belum. Uji di hotspot dengan ponsel sungguhan ada di T12. Tes permanen yang ada menjaga util, bukan layar.
