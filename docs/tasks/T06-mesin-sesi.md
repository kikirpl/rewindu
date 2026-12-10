# T06: Mesin fase sesi, suara, hasil, ekspor

**Status:** selesai (penjelasan lengkap menyusul oleh penulis dokumen)

## Keputusan yang diambil saat implementasi

- `tutup` diizinkan dari fase mana pun selain `ditutup`: fasilitator harus bisa menghentikan sesi darurat. Risiko: salah klik; UI perlu konfirmasi.
- Aksi `debrief` hanya sah dari `panduan`/`pengantar` tanpa pertanyaan pada tahap terakhir; `tahapBerikutnya` pada tahap terakhir juga menuju `debrief`.
- `pilih` memanggil `kunciJikaWaktuHabis` lebih dulu, sehingga suara setelah `batasWaktu` ditolak walau fasilitator belum menekan kunci.
- Opsi sah per peserta: `pilihanPerPeran[peran]` bila ada, selain itu `pilihan`.
- `SesiStore.skenarioDari(sessionId)` ditambahkan agar ekspor tidak perlu memegang `ambilSkenario`.
- Sel CSV berawalan `= + - @` diberi awalan `'` (cegah injeksi rumus spreadsheet).
- `apps/server/package.json` belum mendeklarasikan `@rewindu/shared`; impor berjalan lewat workspace hoisting. Tidak diubah agar tidak bentrok dengan T05.

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| (tidak ada paket npm baru) | | | |
