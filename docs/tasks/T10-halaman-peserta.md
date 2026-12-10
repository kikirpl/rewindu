# T10: Halaman ponsel peserta

**Status:** selesai pada 2026-12-10, commit `df2f3f3..982d29a` (tes web 11, root 156)
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

> Berkas ini baru memuat bagian keputusan dan komponen baru; penjelasan lengkap ditulis `penulis-dokumen-haiku` setelah merge.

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

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| socket.io-client | 4.8.4 | MIT | Klien Socket.IO di ponsel peserta (dependencies web) |
| vite | 8.4.2 | MIT | Build multi-page halaman web (devDependencies web) |
| happy-dom | 21.0.4 | MIT | Lingkungan DOM untuk tes Vitest (devDependencies web) |

`@rewindu/shared` adalah paket workspace internal (bukan paket baru dari luar).
