# T07: Akses fasilitator

**Status:** selesai pada 2026-12-11, commit `5d8abb0..fed8d72`, branch `task/T07-akses-fasilitator`
**Penanggung jawab di tim (yang menjelaskan ke juri):** `<diisi tim>`

## Apa yang dibuat

Modul kode akses fasilitator (dibuat lewat CLI, disimpan sebagai hash, bisa kedaluwarsa dan dicabut) dan sesi login 8 jam berbasis token acak. Dipakai oleh route login fasilitator dan middleware auth di task server berikutnya. Saat ini belum ada route atau middleware yang memanggil modul ini. Di kode T07 hanya ada modulnya dan perintah CLI-nya.

## Kenapa begini

Constitution Prinsip VII mewajibkan fungsi fasilitator memakai autentikasi. Spec FR-051 mewajibkan kode akses disimpan dalam bentuk hash, punya masa berlaku, dan bisa dicabut. Spec FR-050 mewajibkan fungsi admin hanya bisa dijalankan dari skrip di laptop server (atau halaman admin yang dilindungi kata sandi, yang belum dibangun). Jadi admin hanya lewat CLI (`npm run admin -- code:create`), dan tidak ada endpoint admin di jaringan. Cookie `Secure` hanya dipasang bila permintaan datang lewat HTTPS, karena hotspot lokal memakai http. Peramban tidak akan menyimpan cookie `Secure` yang datang lewat http.

Cara kerja kriptonya dengan bahasa awam:

- **scrypt**: fungsi untuk mengacak kode yang sengaja dibuat lambat dan memakai memori. Database hanya menyimpan hasil acakannya, bukan kodenya. Orang yang mencuri database harus menebak setiap kode satu per satu, dan tiap tebakan memakan waktu.
- **salt**: 16 byte acak yang dibuat baru untuk setiap kode dan disimpan di sebelah hash-nya. Dua kode yang sama akan menghasilkan hash yang berbeda, sehingga penyerang tidak bisa memakai daftar hash yang sudah dihitung sebelumnya.
- **timingSafeEqual**: membandingkan dua hash dengan waktu yang sama, berapa pun bagian yang berbeda. Perbandingan biasa berhenti di karakter pertama yang beda. Selisih waktu yang kecil itu bisa dipakai penyerang untuk menebak sedikit demi sedikit.
- **Token sesi** memakai sha256, bukan scrypt. Penjelasannya: token sudah 32 byte acak, jadi tidak mungkin ditebak. Yang disimpan hanya hash-nya, sehingga pencuri database tidak bisa memakai token itu untuk masuk. (Penjelasan ini dari tim, perlu dicek tim.)

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/auth/kode-akses.ts` | buat, verifikasi, cabut kode (scrypt + salt 16 byte, `timingSafeEqual`) |
| `apps/server/src/auth/sesi-auth.ts` | token sesi 32 byte (sha256 disimpan), `cekSesiAuth`, `opsiCookie` |
| `apps/server/src/cli/kode.ts` | handler `code:create`, `code:revoke`, `code:list` |
| `apps/server/src/cli/index.ts` | dispatcher berbasis tabel perintah |
| `apps/server/test/auth.test.ts` | tes |

## Cara kerja

1. `code:create --label "Guru SMPN 1" --hari 7` membuat kode 10 karakter, mencetaknya sekali, menyimpan hash scrypt dan salt. Kode dibuat dari alfabet tanpa huruf yang mudah tertukar (0/O, 1/I/L). Kode tidak bisa dilihat lagi lewat `code:list`.
2. Login: `verifikasiKodeAkses` memeriksa kode terhadap semua kode aktif (belum kedaluwarsa, belum dicabut). Bila cocok, `buatSesiAuth` mengembalikan token untuk cookie. Token berlaku 8 jam.
3. Setiap permintaan: `cekSesiAuth` menghitung sha256 token, mencari di `auth_session`, dan menolak bila lewat 8 jam atau kodenya dicabut.
4. Mencabut: `code:revoke --id <n>` mengisi waktu pencabutan di kode itu. Sejak saat itu, login dengan kode itu ditolak, dan sesi yang sudah login dengan kode itu ditolak pada permintaan berikutnya.

## Bukti: tes yang menjaga

Ada 6 tes di `apps/server/test/auth.test.ts` (5 tes fungsi, 1 tes CLI).

| Tes | Yang dibuktikan |
|---|---|
| kode ditampilkan sekali dan disimpan sebagai hash | database tidak memuat kode asli |
| kode kedaluwarsa atau dicabut ditolak | masa berlaku dan pencabutan |
| sesi auth dari kode yang dicabut tidak berlaku lagi | pencabutan memutus sesi yang berjalan |
| sesi auth kedaluwarsa setelah 8 jam | batas sesi |
| opsiCookie | `secure` mengikuti HTTPS |
| CLI code:create/list/revoke | kode dicetak sekali, tidak muncul di list |

## Keputusan yang diambil saat implementasi

- Keputusan: alfabet kode `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (tanpa 0/O/1/I/L), diekspor sebagai `ALFABET_KODE` — alasan: sama dengan alfabet kode ruang di Global Constraints `tasks.md` — risiko: konstanta ini ada dua salinan (juga di `apps/server/src/session/kode-ruang.ts`, tidak saling impor). Bila salah satu diubah, yang lain harus ikut. Perlu dicek tim.
- Keputusan: pencabutan kode langsung memutus sesi auth fasilitator yang sedang berlaku (`cekSesiAuth` mengecek `revoked_at`), sedangkan kedaluwarsa kode tidak memutus sesi yang sudah terbit (maks. 8 jam) — alasan: sesuai berkas T07 dan spec US5 — risiko: fasilitator yang kodenya dicabut di tengah sesi harus login dengan kode baru untuk mengendalikan sesinya.
- Keputusan: sesi replay milik kode yang dicabut tetap berjalan sampai ditutup (spec US5 skenario 3) — alasan: sesuai spec — risiko: T07 sendiri tidak menghentikan sesi replay. Perlu dicek tim bahwa perilaku ini dipasang di modul sesi dan route.
- Keputusan: `verifikasiKodeAkses` memeriksa semua kode aktif tanpa berhenti dini — alasan: supaya waktu tidak membocorkan posisi kode yang cocok — risiko: biaya scrypt naik sesuai jumlah kode aktif (kecil).
- Keputusan: `buatKodeAkses` dan `cabutKodeAkses` menerima `jam` opsional (default `jamSistem`) — alasan: tes bisa berjalan deterministik — risiko: tidak ada.
- Keputusan: `cli/index.ts` dibuat dispatcher tipis (tabel `PERINTAH`), dan handler tiap task ada di modulnya sendiri (`cli/kode.ts`) — alasan: memudahkan merge T04, T05, dan T07 — risiko: tidak ada.

## Komponen baru

Tidak ada paket baru. Hanya modul bawaan `node:crypto` dari Node.js.

## Kemungkinan pertanyaan juri

1. **Kalau database bocor, apakah kode akses terbaca?** Tidak. Yang tersimpan hanya hash scrypt dengan salt per kode, dan hash sha256 untuk token sesi.
2. **Kode dicabut, sesi yang sedang login bagaimana?** Langsung tidak berlaku pada permintaan berikutnya, karena `cekSesiAuth` mengecek kode yang dicabut. Sesi replay yang sudah berjalan tetap jalan sampai ditutup (spec US5). Perlu dicek tim.
3. **Kode sudah kedaluwarsa, sesi yang sudah login ikut berhenti?** Tidak. Sesi tetap berlaku sampai 8 jam sejak login. Kode yang dicabut langsung tidak berlaku, tetapi kode yang hanya kedaluwarsa tidak.
4. **Bagaimana kalau kode lupa dicatat?** Kode tidak bisa dilihat lagi. Buat kode baru dengan `code:create`, lalu cabut kode lama dengan `code:revoke`. `code:list` hanya menampilkan label, status, dan masa berlaku.
5. **Apakah kode mudah ditebak?** Kode 10 karakter dari 32 karakter, jadi ada sekitar 1,1 kuadriliun kemungkinan. Setiap tebakan juga harus melewati scrypt. Pembatasan laju login (rencana 5 per menit per IP di `plan.md`) belum ada di kode T07. Perlu dicek tim saat route login dibuat.
6. **Bisakah peserta membuat kode?** Tidak. Kode hanya dibuat admin lewat CLI di laptop server.
