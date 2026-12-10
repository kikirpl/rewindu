# T08: Server HTTP + Socket.IO

**Status:** selesai pada 2026-12-11, commit `47892c5` (merge `63a5113`)
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

> Berkas ini baru memuat bagian keputusan dan komponen baru; penjelasan lengkap ditulis `penulis-dokumen-haiku` setelah merge.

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
