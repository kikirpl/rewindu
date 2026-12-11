# T08: Server HTTP + Socket.IO

**Status:** selesai pada 2026-12-11, commit `47892c5` (merge `63a5113`)
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat

Server Rewindu adalah satu program Node.js. Program ini melayani tiga hal: halaman web, API HTTP untuk fasilitator, dan koneksi realtime (Socket.IO) untuk voting. Laptop fasilitator dan ponsel peserta sama-sama tersambung ke server ini. Server juga punya timer sendiri yang mengunci voting saat waktu habis, jadi tidak ada ponsel yang menentukan kapan voting selesai.

## Kenapa begini

- **Fasilitator harus masuk dulu** (Constitution Prinsip VII). Semua fungsi fasilitator lewat cookie login. Setiap input, lewat HTTP maupun socket, dicek dengan skema. Yang di luar skema ditolak.
- **Peserta tidak punya akun** (Constitution Prinsip VII). Server hanya tahu ID acak per perangkat dan peran yang dipilih. Tidak ada nama, email, atau lokasi.
- **Rekomendasi dan panduan tidak boleh bocor sebelum waktunya** (Constitution Prinsip III, "tanpa hindsight"). Penyaringan dilakukan di server. Ponsel peserta tidak diberi data yang belum waktunya, jadi tidak bisa dibuka lewat alat apa pun di sisi peramban.
- **Server tidak memanggil MAGMA saat melayani permintaan** (Constitution Prinsip V). Status terkini hanya dibaca dari cache. Pembaruannya lewat CLI di laptop server.
- **Tiga pemeriksaan dari Review Focus di `tasks.md`:**
  1. 60 ponsel di belakang satu IP Wi-Fi harus bisa masuk semua.
  2. Server dimulai ulang di tengah voting: sesi harus pulih di fase dan tahap yang sama, batas waktu tidak berubah, dan suara yang sudah masuk tetap ada.
  3. Peserta yang masuk saat fase hasil tidak boleh ikut memilih tahap itu.

## Alur fasilitator dan peserta

**Fasilitator (di laptop):**

1. Masuk dengan kode akses dari T07. Server memberi cookie yang berlaku 8 jam.
2. Membuat sesi dari skenario yang sudah terbit. Server membuat kode ruang 6 karakter dan link `/j/<kode>`.
3. Membuka koneksi realtime. Server memeriksa cookie lagi saat sambung.
4. Menekan tombol untuk pindah fase. Server hanya menerima urutan yang benar. Misalnya, voting hanya bisa dibuka dari fase pengantar, dan hanya kalau tahap itu punya pertanyaan.

**Peserta (di ponsel):**

1. Membuka link `/j/<kode>`. Server menjawab apakah ruang itu ada dan masih terbuka.
2. Tersambung dengan kode ruang dan ID perangkat acak.
3. Memilih peran: warga, pelajar, guru, perangkat desa, BPBD/relawan, atau lainnya. Satu sesi maksimal 60 peserta.
4. Memilih jawaban saat fase voting. Peserta boleh mengganti pilihannya selama belum terkunci (FR-005). Satu peserta hanya punya satu suara per tahap.
5. Menerima status saat ini. Data peserta lain tidak pernah dikirim ke ponsel.

**Urutan fase:**

```
lobi --mulai--> pembuka --tahapBerikutnya--> pengantar
pengantar --bukaVoting (bila ada pertanyaan)--> voting
voting --kunci atau timer habis--> terkunci --bukaHasil--> hasil
hasil --bukaRekomendasi--> rekomendasi --bukaPanduan--> panduan
panduan --tahapBerikutnya--> pengantar (tahap berikut) atau debrief (tahap terakhir)
pengantar tanpa pertanyaan --tahapBerikutnya--> langsung tahap berikut
dari fase mana pun --tutup--> ditutup
```

**Timer:** saat voting dibuka, server menghitung batas waktu dari `timerDetik` tahap itu. Setiap satu detik, server memeriksa sesi yang sedang voting. Bila batas sudah lewat, server mengunci voting sendiri. Ponsel tidak ikut menghitung.

**Hasil:** angka per pilihan hanya dikirim ke fasilitator, mulai fase hasil. Selama voting, fasilitator hanya melihat jumlah yang sudah menjawab.

**Catatan untuk tim UI:** layar fasilitator menerima isi rekomendasi dan panduan sejak awal tahap, karena datanya ada di status yang sama. Layar fasilitator sendiri yang harus menahan tampilannya sampai fasenya tiba.

## Cara keamanan dijaga

- **Log tidak memuat rahasia.** Logger menyamarkan header `authorization` dan `cookie`, `set-cookie`, serta field `secret_key`, `token`, dan `app_id`. Tes memakai lima nilai rahasia dan memastikan tidak ada yang muncul di log.
- **Cookie fasilitator.** Cookie tidak bisa dibaca JavaScript (`HttpOnly`) dan hanya dikirim ke situs yang sama (`SameSite=Strict`). Masa berlakunya 8 jam (`Max-Age=28800`). Atribut `Secure` hanya dipasang bila permintaan datang lewat HTTPS.
- **Batas login.** Login fasilitator maksimal 5 kali per menit per IP. Percobaan keenam dijawab 429.
- **Batas cek ruang.** `/api/join` maksimal 300 kali per menit per IP. Angkanya longgar karena banyak ponsel bisa berbagi satu IP Wi-Fi.
- **Batas socket.** Setiap koneksi maksimal 5 event per detik. Event yang berlebih dibuang dan dibalas `galat` dengan kode `terlalu_cepat`. Batas ini berlaku juga untuk fasilitator.
- **Batas kiriman jumlah.** `sesi:jumlah` dikirim paling banyak 4 kali per detik. Angka terakhir tetap dikirim, dengan jeda paling lama 250 ms.
- **Header keamanan (CSP).** Helmet memasang Content-Security-Policy. Aset hanya boleh dari server sendiri. Gambar boleh dari `data:` dan `blob:`, dan worker boleh dari `blob:`.
- **Batas ukuran isi.** Isi permintaan HTTP maksimal 16 KB. Yang lebih besar ditolak dengan 413.
- **Payload socket divalidasi.** Payload yang salah dijawab `galat`, dan suara tidak berubah.
- **Cookie dicek lagi di setiap aksi fasilitator.** Bila kode dicabut, koneksi fasilitator diputus.
- **Ekspor hanya untuk fasilitator.** File CSV dan JSON hanya bisa diunduh dengan cookie fasilitator, dan tidak memuat `deviceId` peserta.
- **Status terkini tanpa MAGMA.** Route `/api/status-terkini` hanya membaca cache. Tes memastikan nol panggilan ke MAGMA dan nol login.

## Bagaimana aturan "diketahui-pada" dijaga di event

Setiap butir konten punya tanggal `diketahuiPada`. Server menyaring butir dengan fungsi `kontenTahap` di `scenario/filter.ts`. Di atas itu, server juga menyaring per fase:

- **Peserta di lobi dan pembuka** tidak menerima isi tahap apa pun. Judul, pertanyaan, dan pilihan dikirim kosong.
- **Rekomendasi** hanya dikirim pada fase rekomendasi, panduan, dan debrief.
- **Panduan** hanya dikirim pada fase panduan dan debrief.
- **Debrief** (berisi butir `terbit_kemudian`) hanya dikirim pada fase debrief. Butir jenis ini tidak pernah masuk ke tahap mana pun.
- **Hasil voting** tidak pernah dikirim ke peserta.

Tes "butir terbit_kemudian dan rekomendasi/panduan tidak bocor sebelum fasenya" memeriksa seluruh event yang diterima ponsel peserta, lalu mencari teks rahasia. Teks itu tidak boleh ada sebelum fasenya.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/server.ts` | Merakit server: Fastify, helmet, cookie, batas laju, aset statis, dan Socket.IO. Berisi daftar `JALUR_REDAKSI` |
| `apps/server/src/index.ts` | Titik masuk. Memuat `.env` bila ada, menyalakan server, dan mencetak alamat LAN serta QR di terminal |
| `apps/server/src/routes/fasil.ts` | Route fasilitator: login, daftar skenario, buat sesi, ekspor CSV dan JSON |
| `apps/server/src/routes/peserta.ts` | Route `/api/join/:roomCode` untuk cek ruang |
| `apps/server/src/routes/status.ts` | Route `/api/status-terkini/:kode` yang hanya membaca cache |
| `apps/server/src/routes/konteks.ts` | Tipe konteks bersama dan nama cookie fasilitator |
| `apps/server/src/realtime/socket.ts` | Handshake, aturan per peran, timer 1 detik, batas socket, dan kiriman status |
| `apps/server/test/server.test.ts` | 22 tes integrasi dengan klien Socket.IO sungguhan di port acak |
| `apps/server/package.json` | Skrip `dev` (`tsc` lalu `node dist/index.js`) |

## Bukti: tes yang menjaga

Ada 22 tes di `apps/server/test/server.test.ts`. Saat penulisan dokumen ini, tes dijalankan ulang dan hasilnya 22 lulus.

| Tes | Yang dibuktikan |
|---|---|
| alur: fasil buat sesi, 3 peserta gabung, voting, kunci timer, hasil, rekomendasi | Alur lengkap dari buat sesi sampai panduan. Timer mengunci voting setelah jam palsu maju 30 detik |
| peserta mengirim fasil:kunci → galat, status tidak berubah | Peserta tidak bisa mengendalikan fase |
| payload pilih tidak valid ditolak tanpa mengubah suara | Enam payload salah (tipe salah, opsi tidak dikenal, tahap 7, field hilang, null, string) semuanya ditolak. Tabel suara tetap kosong |
| putus-sambung dengan deviceId sama tidak menggandakan suara | Peserta yang putus lalu sambung lagi tetap satu peserta. Pilihan terakhir yang tercatat |
| selama voting, fasil hanya menerima sesi:jumlah, bukan distribusi | Angka per pilihan tidak dikirim ke fasilitator sebelum fase hasil |
| 60 peserta dari IP yang sama bisa gabung | Review Focus 1. 60 cek ruang dari satu IP lolos, dan 60 peserta masuk tanpa galat |
| peserta yang gabung saat fase hasil tidak bisa memilih tahap itu | Review Focus 3. Peserta yang masuk saat hasil tidak bisa memilih, dan tidak ada suara tercatat |
| server dibangun ulang di db yang sama → klien tersambung lagi menerima fase dan batasWaktu yang sama | Review Focus 2. Server dimulai ulang dengan basis data file yang sama. Fase, batas waktu, pilihan peserta, dan jumlah tetap sama |
| tanpa kredensial MAGMA, server tetap start dan /api/status-terkini menyatakan pembaruan tidak tersedia | Tanpa kredensial, server tetap jalan. API menjawab `pembaruanTersedia: false` dan `data: null` |
| /api/status-terkini tidak pernah memanggil MAGMA atau login | Tiga permintaan status tidak memicu satu pun panggilan ke MAGMA |
| cookie fasil tanpa Secure pada http | Cookie punya `HttpOnly`, `SameSite=Strict`, `Max-Age=28800`, dan tidak punya `Secure` di http |
| login: kode salah 401, 5/menit/IP lalu 429, route fasil tanpa cookie 401 | Batas login 5 per menit berlaku. Semua route fasil menolak tanpa cookie |
| hanya skenario terbit yang terdaftar dan bisa dipakai membuat sesi | Skenario yang belum terbit tidak muncul dan tidak bisa dipakai (404). Skenario yang tidak valid ditolak (400) |
| kode akses dicabut → cookie lama ditolak di REST dan socket | Setelah kode dicabut, cookie lama ditolak di REST dan koneksi socket baru |
| /api/join: ada hanya untuk ruang yang ada dan terbuka | Kode ngawur dijawab `{"ada":false}`. Ruang yang sudah ditutup juga `false` |
| ekspor csv dan json hanya untuk fasil | CSV dan JSON bisa diunduh fasilitator. Isinya tidak memuat `deviceId` peserta. ID sesi yang tidak ada dijawab 404 |
| header CSP dan batas body 16 KB | Header CSP sesuai aturan. Isi di atas 16 KB ditolak 413 |
| logger menyamarkan cookie, token, secret_key, app_id | Lima nilai rahasia tidak muncul di log. Pesan log tetap tercatat |
| butir terbit_kemudian dan rekomendasi/panduan tidak bocor sebelum fasenya | Teks rahasia tidak sampai ke peserta sebelum fasenya. Fasilitator menerima rekomendasi dan panduan sesuai fasenya. Debrief memuat butir `terbit_kemudian` |
| fasil:tutup dari fase voting, dan tutup() menghentikan timer | Fasilitator bisa menutup sesi dari voting. Setelah `tutup()`, server berhenti mendengarkan |
| socket: lebih dari 5 event per detik per koneksi ditolak | Dari 15 event dalam satu detik, sebagian dibuang dan dibalas `galat` dengan pesan "terlalu" |
| peserta dengan roomCode tidak dikenal atau deviceId buruk ditolak saat handshake | Kode ruang tidak dikenal, data tidak lengkap, atau peran tidak dikenal ditolak saat sambung |

## Keputusan yang diambil saat implementasi

- Keputusan: `buildServer` menerima `log?: { stream?, level? }` (di luar tanda tangan di berkas task) — alasan: tes perlu menangkap keluaran logger untuk membuktikan redaksi, dan membisukan log tes — risiko: tidak ada, opsional.
- Keputusan: redaksi pino = `req.headers.authorization`, `req.headers.cookie`, `res.headers["set-cookie"]`, `*.secret_key`, `*.token`, `*.app_id` (diekspor `JALUR_REDAKSI`) — alasan: titipan T04 dan T07 — risiko: wildcard pino hanya satu tingkat; objek bersarang lebih dalam tidak tercakup, jadi kode tidak boleh mencatat objek kredensial.
- Keputusan: handshake fasilitator memakai `auth: { peran: "fasil", sessionId | roomCode }` plus cookie sesi; kepemilikan sesi per kode akses tidak diperiksa (kode akses mana pun yang masih berlaku boleh mengendalikan sesi mana pun) — alasan: keputusan T07 bahwa fasilitator yang kodenya dicabut login dengan kode baru untuk mengendalikan sesinya — risiko: dua fasilitator di satu server bisa saling mengendalikan sesi bila tahu `sessionId` (UUID acak).
- Keputusan: cookie sesi fasilitator dicek ulang pada setiap aksi `fasil:*`; bila dicabut, koneksi diputus — risiko: tidak ada.
- Keputusan: payload `sesi:status` peserta menambah `peran` (peran terdaftar atau null), `tanggalKejadian`, `zonaWaktu`, dan `debrief` (hanya fase debrief) — alasan: UI T10 perlu banner tanggal, format waktu, dan tahu apakah peserta sudah memilih peran setelah sambung ulang — risiko: T10 boleh mengabaikannya.
- Keputusan: di fase `lobi` dan `pembuka`, kolom tahap pada status peserta (`judul`, `pertanyaan`, `pilihan`, dst.) bernilai null/[] — alasan: tahap 1 tidak bocor sebelum dimulai — risiko: tidak ada.
- Keputusan: `rekomendasi` ke peserta hanya pada fase `rekomendasi`, `panduan`, `debrief`; `panduan` hanya `panduan` dan `debrief`; pada `ditutup` keduanya tidak dikirim — risiko: sesi yang ditutup darurat tidak memperlihatkan rekomendasi.
- Keputusan: `sesi:hasil` hanya ke fasilitator, dikirim pada fase `hasil`/`rekomendasi`/`panduan` (juga saat fasilitator tersambung ulang) — risiko: tidak ada.
- Keputusan: `sesi:jumlah` dibatasi 4x/detik dengan kiriman akhir tertunda (trailing) supaya angka terakhir selalu sampai — risiko: tertunda maks. 250 ms.
- Keputusan: batas socket 5 event/detik per koneksi berlaku juga untuk fasilitator; event berlebih dibuang dan dijawab `galat` kode `terlalu_cepat` — risiko: klik beruntun sangat cepat di UI fasilitator terbuang; UI sebaiknya menonaktifkan tombol selama menunggu `sesi:status`.
- Keputusan: `/api/status-terkini` mengembalikan `pembaruanTersedia: false` bila `MAGMA_APP_ID`/`MAGMA_SECRET_KEY` tidak ada, di atas penanda `tidak_aktif` dari T04 — alasan: tanpa kredensial (juri) panel harus menyatakan pembaruan tidak tersedia — risiko: tidak ada.
- Keputusan: `joinUrl` = `<protokol>://<Host>/j/<kode>`; `req.protocol` tanpa `trustProxy`, jadi di balik proxy HTTPS (mode final daring) atribut `Secure` cookie perlu `trustProxy` diaktifkan — risiko: hanya relevan bila hosting daring dipakai.
- Keputusan: server menyajikan `apps/web/dist` bila ada (`/j/:kode` → `j.html`), `/tiles/*` dari `TILES_DIR` (folder dibuat bila belum ada), dan `/basemap.pmtiles` dari folder induk `TILES_DIR` — risiko: tata letak keluaran T10/T11b harus menaruh `j.html`/`fasil.html` di akar `apps/web/dist`.
- Keputusan: skrip `dev` ditambahkan di `apps/server/package.json` (`tsc` lalu `node dist/index.js`) karena `npm run dev` root merujuknya — risiko: tidak ada.
- Keputusan: `index.ts` memuat `.env` dengan `process.loadEnvFile` (diabaikan bila tidak ada), sama seperti CLI; server tidak membuat `MagmaClient` — risiko: tidak ada.

## Perlu dicek tim

- **Hosting daring di belakang proxy HTTPS.** `trustProxy` belum dipasang. Di balik proxy yang mengakhiri HTTPS, server melihat `http`. Akibatnya atribut `Secure` tidak terpasang dan `joinUrl` memakai `http`. Ini hanya berlaku untuk demo daring.
- **Belum ada tes untuk beberapa aturan yang sudah ada di kode.** Yang belum diuji: pemeriksaan cookie di tengah sesi (kode dicabut setelah sambung), batas kiriman `sesi:jumlah` 4 per detik beserta kiriman tertunda, batas cek ruang di atas 60 permintaan, dan galat `bukan_fasilitator` serta `sesi_auth_habis`.
- **Batas socket berlaku per koneksi, bukan per perangkat.** Peserta yang membuka banyak tab punya batas yang lebih besar. Belum ada batas per perangkat.
- **Sesi tidak dimiliki kode tertentu.** Fasilitator dengan kode yang masih berlaku bisa mengendalikan sesi mana pun, asalkan tahu `sessionId`. Ini keputusan tim (sejalan dengan T07). Tim perlu memastikan UUID sesi tidak bocor.
- **Redaksi log tidak mencakup objek bersarang lebih dari satu tingkat.** Kode tidak boleh mencatat objek kredensial secara utuh.
- **Belum diuji di lapangan.** Ponsel sungguhan di LAN dan hotspot (T12) belum dijalankan. Tes T08 memakai satu komputer dengan klien Socket.IO.

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| fastify | 5.12.8 | MIT | HTTP server |
| @fastify/static | 11.0.0 | MIT | aset statis dan ubin peta |
| @fastify/cookie | 11.1.5 | MIT | cookie sesi fasilitator |
| @fastify/rate-limit | 11.3.0 | MIT | batas laju login dan gabung |
| @fastify/helmet | 13.2.1 | MIT | header keamanan dan CSP |
| socket.io | 4.8.4 | MIT | voting realtime |
| socket.io-client (dev) | 4.8.4 | MIT | klien tes integrasi |
| qrcode | 1.5.4 | MIT | QR terminal URL LAN |
| @types/qrcode (dev) | 1.5.6 | MIT | tipe TypeScript |

## Kemungkinan pertanyaan juri

1. **Apa yang terjadi kalau server mati di tengah voting?** — Sesi disimpan di basis data. Saat server dinyalakan lagi dengan basis data yang sama, sesi kembali di fase voting dengan batas waktu yang sama, dan suara yang sudah masuk tetap ada. Tes memeriksa ini dengan memulai ulang server. Belum diuji dengan listrik mati sungguhan.
2. **Kenapa timer ada di server?** — Supaya semua layar mengikuti satu jam yang sama. Server memeriksa setiap detik dan mengunci voting saat batas waktu lewat. Tes memajukan jam palsu 30 detik lalu memastikan fasenya menjadi terkunci.
3. **Apakah peserta bisa melihat pilihan peserta lain?** — Tidak. Peserta hanya menerima pilihannya sendiri. Angka per pilihan hanya dikirim ke fasilitator, dan baru pada fase hasil.
4. **Apakah peserta bisa memilih dua kali?** — Tidak. Satu peserta punya satu suara per tahap. Memilih lagi mengganti suara yang lama, bukan menambah.
5. **Dari mana rekomendasi dan panduan berasal?** — Dari skenario yang sudah terbit. Server tidak mengambilnya dari MAGMA saat sesi berjalan. Status terkini hanya dibaca dari cache, yang diperbarui lewat CLI `status:refresh`.
6. **Apa yang dilihat juri kalau kredensial MAGMA tidak ada?** — Server tetap jalan. API status terkini menjawab `pembaruanTersedia: false`. Tes memeriksa ini.
7. **Kenapa cookie fasilitator tidak `Secure` di hotspot?** — Hotspot lokal memakai `http`. Peramban tidak menyimpan cookie `Secure` yang datang lewat `http`. Cookie dipasang tanpa `Secure` di http dan dengan `Secure` di HTTPS. Lihat "Perlu dicek tim" untuk kasus proxy.
8. **Kalau kode fasilitator dicabut di tengah sesi, apa yang terjadi?** — Permintaan REST dan koneksi baru langsung ditolak. Aksi fasilitator di koneksi yang sudah tersambung juga dicek ulang, lalu koneksinya diputus. Sesi yang sedang berjalan tidak dihentikan otomatis. Tes untuk pemeriksaan di tengah sesi belum ada.
9. **Berapa peserta maksimal per sesi?** — 60 peserta. Peserta ke-61 ditolak dengan galat `ruang_penuh`. Tes memastikan 60 peserta bisa masuk. Tes khusus untuk peserta ke-61 belum ada.
10. **Apakah ada yang bisa membanjiri server dengan klik?** — Setiap koneksi dibatasi 5 event per detik. Event berlebih dibuang. Batas ini per koneksi, belum per perangkat.

## T08b (perbaikan review)

Menangani temuan I-1, I-4, I-5, Minor 5, 6, 9, 15, dan 16 di `docs/REVIEW_AKHIR.md`. Alat: Claude Code, Sonnet 5.5.

### Keputusan

- Keputusan: handshake socket (peserta dan fasilitator) ditolak dengan pesan `skenario_tidak_tersedia` bila skenario sesi tidak bisa dimuat — daripada membiarkan galat di handler `connection` menjadi `uncaughtException` yang mematikan server — risiko bila salah: sesi lama yang skenarionya hilang tidak bisa dibuka lagi sampai berkas skenario dikembalikan (sesi itu tetap ditutup otomatis setelah 6 jam).
- Keputusan: setiap handler socket dibungkus `try/catch` yang mengirim `galat` kode `galat_server` ke klien dan mencatat log berisi id sesi, nama event, dan pesan galat saja — supaya satu galat tak terduga tidak menjatuhkan proses — risiko bila salah: galat yang sering berulang hanya terlihat sebagai pesan umum di klien; detail ada di log server.
- Keputusan: timer 1 detik memakai `try/catch` per sesi, dan galat per sesi dicatat sekali saja (bukan tiap detik) — supaya sesi rusak tidak menunda penguncian sesi lain dan tidak membanjiri log — risiko bila salah: sesi rusak yang masih berstatus voting tidak pernah terkunci sendiri (ditutup oleh aturan 6 jam).
- Keputusan: FR-011 dijalankan oleh timer yang sama (`SesiStore.tutupTidakAktif`), batas `last_active_at` <= sekarang - 6 jam; `last_active_at` diperbarui oleh aksi fasilitator, gabung (juga gabung ulang), dan suara — sambung socket saja tidak dihitung aktivitas, supaya layar yang dibiarkan terbuka tidak menahan sesi selamanya — risiko bila salah: fasilitator yang hanya memandangi layar selama 6 jam tanpa menekan apa pun kehilangan sesinya.
- Keputusan: peserta yang bergabung sesudah voting suatu tahap dikunci tidak dihitung "tidak menjawab" untuk tahap itu, memakai tabel baru `stage_lock(session_id, stage_index, locked_at)` yang ditulis saat transisi ke `terkunci`, dibandingkan dengan `participant.joined_at` — `joined_at` saja tidak cukup karena waktu kunci tidak tersimpan — risiko bila salah: db lama tanpa catatan kunci menghitung semua peserta (perilaku lama) untuk tahap yang sudah terkunci. Migrasi: `create table if not exists`, aman untuk db lama.
- Keputusan: socket fasilitator diperiksa ulang (`cekSesiAuth`) setiap menyiarkan `sesi:status`, `sesi:hasil`, dan `sesi:jumlah`; yang kodenya dicabut atau kedaluwarsa menerima `galat` `sesi_auth_habis` lalu diputus — risiko bila salah: satu kueri DB tambahan per siaran per socket fasilitator (diabaikan; siaran `sesi:jumlah` dibatasi 4 per detik).
- Keputusan: `verifikasiKodeAkses` menjadi async (`crypto.scrypt` lewat `promisify`), tetap memeriksa semua baris tanpa berhenti dini dan tetap memakai `timingSafeEqual`; `buatKodeAkses` tetap memakai `scryptSync` karena hanya dipanggil CLI admin (sekali jalan, bukan jalur request) dan `src/cli/*` bukan bagian task ini — risiko bila salah: bila CLI kelak dipanggil dari dalam proses server, hashing itu memblokir event loop sebentar.
- Keputusan: CSP ditambah `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`; `upgrade-insecure-requests` tidak dipasang karena server melayani HTTP di LAN — risiko bila salah: tidak ada yang diketahui; semua aset memang satu origin.
- Keputusan: tabel transisi mesin fase tidak mengubah kode store (semua transisi ilegal yang disebut review ternyata sudah ditolak); yang kurang adalah tesnya — risiko bila salah: tabel tes mengikuti pembacaan plan.md "Mesin fase"; bila plan berubah, tabel tes harus diubah bersama.

### Perubahan skema dan kontrak

- Tabel baru `stage_lock` (lihat di atas). Tidak ada kolom lama yang berubah.
- Galat socket baru: `galat_server` (galat tak terduga di handler) dan pesan `connect_error` `skenario_tidak_tersedia: ...` saat handshake.
- `pasangSocket(io, k, log?)` menerima log opsional (pino-kompatibel); `verifikasiKodeAkses` mengembalikan `Promise<number | null>`.

### Tes baru

- `apps/server/test/session.test.ts`: tabel mesin fase (12 keadaan x 9 aksi, hasil yang diharapkan menurut plan), tutup dua kali dan buka kembali sesi ditutup ilegal; `tutupTidakAktif` (5j59m terbuka, 6j ditutup, aktivitas memperpanjang, sesi tutup manual tidak diproses); `hasil` dan ekspor CSV/JSON tidak menghitung yang gabung sesudah kunci, serta kompatibilitas db tanpa catatan kunci.
- `apps/server/test/auth.test.ts`: `verifikasiKodeAkses` async dan tidak memblokir event loop.
- `apps/server/test/server.test.ts` (blok "T08b perbaikan review"): skenario sesi lama hilang (handshake ditolak, proses hidup, sesi lain tetap terkunci tepat waktu); galat tak terduga di handler socket; sesi tidak aktif ditutup timer dan `/api/join` menjawab `{ada:false, ditutup:true}`; kode dicabut lalu aksi fasil menghasilkan `sesi_auth_habis` dan socket diputus; peserta mengirim aksi fasil menghasilkan tepat `bukan_fasilitator`; peserta ke-61 menghasilkan `ruang_penuh`; burst 40 suara menghasilkan paling banyak 4 `sesi:jumlah` per detik dan angka terakhir tiba; socket fasil yang dicabut atau kedaluwarsa tidak menerima siaran; header CSP; filter `infoPembuka`.

## T04f: minor ditunda (m8)

- Keputusan: logger Fastify memakai serializer `req` khusus yang hanya mencatat `method` dan `url` — IP peserta (`remoteAddress`, `remotePort`, `x-forwarded-for`) tidak boleh masuk stdout (peserta anonim, Prinsip V) — risiko bila salah: sulit melacak penyalahgunaan per IP dari log; pembatas laju tetap bekerja di memori. `JALUR_REDAKSI` dipertahankan.
- Tes baru (`apps/server/test/server.test.ts`, "m8"): dengan logger tangkapan dan header `x-forwarded-for`, baris log permintaan tidak memuat `remoteAddress`, `remotePort`, alamat klien, atau IP forwarded.
