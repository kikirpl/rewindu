# T06: Mesin fase sesi, suara, hasil, ekspor

**Status:** selesai pada 2026-12-11, commit `8070ee2..2099f7c`
**Penanggung jawab di tim (yang menjelaskan ke juri):** <diisi tim>

## Apa yang dibuat

Mesin yang mengatur jalannya satu sesi latihan. Mesin ini membuat kode ruang, mencatat peserta, menerima pilihan, dan memindahkan sesi dari satu fase ke fase berikutnya. Setelah itu mesin menghitung hasil per peran dan mengekspornya ke CSV atau JSON. Kodenya ada di `apps/server/src/session/`. Bagian server dan layar lain memanggil mesin ini.

## Kenapa begini

- **Tanpa skor (Konstitusi Prinsip IV, spec FR-012).** Pilihan peserta tidak punya poin dan tidak ada papan peringkat. Mesin hanya menghitung jumlah pilihan per peran.
- **Peserta anonim (Konstitusi Prinsip VII, spec Q&A).** Yang disimpan hanya ID acak per perangkat dan peran. Tidak ada nama, email, atau nomor HP. Ekspor tidak memuat ID perangkat.
- **Sesi harus pulih setelah restart (tasks.md, Review Focus 2).** Fase, tahap, batas waktu, dan suara disimpan ke SQLite sebelum jawaban dikirim. Dengan begitu, server yang mati di tengah voting tidak menghapus apa pun.
- **Peserta yang masuk terlambat tidak bisa memilih (tasks.md, Review Focus 3).** Pilihan hanya diterima saat fase `voting` dan tahap yang sedang berjalan.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/session/kode-ruang.ts` | Membuat kode ruang 6 huruf acak. Alfabetnya tidak memakai 0, 1, I, L, dan O agar tidak tertukar saat dibaca. |
| `apps/server/src/session/store.ts` | Mesin utama (`SesiStore`). Mengatur fase, peserta, suara, batas waktu, dan hasil. Semua disimpan ke SQLite. |
| `apps/server/src/session/ekspor.ts` | Mengubah hasil per tahap menjadi CSV dan JSON. Memberi awalan `'` pada sel yang bisa dianggap rumus spreadsheet. |
| `apps/server/test/session.test.ts` | 15 tes yang menjaga aturan di atas. |

## Cara kerja

1. Fasilitator membuat sesi. Mesin memberi kode ruang 6 huruf. Sesi mulai di fase `lobi`.
2. Peserta masuk memakai kode ruang dan memilih peran. Satu perangkat hanya bisa jadi satu peserta. Kalau perangkat yang sama masuk lagi, mesin mengembalikan peserta yang lama. Maksimal 60 peserta per ruang.
3. Fasilitator menjalankan aksi, misalnya `mulai`, `tahapBerikutnya`, dan `bukaVoting`. Mesin hanya menerima aksi yang sah untuk fase saat ini. Aksi lain ditolak dengan `TransisiIlegalError`.
4. Saat `bukaVoting`, mesin menghitung batas waktu: waktu sekarang ditambah `timerDetik` tahap (60 detik jika tidak diisi).
5. Peserta memilih. Mesin memeriksa tiga hal: fase harus `voting`, tahap harus tahap yang sedang berjalan, dan pilihan harus ada untuk peran itu. Pilihan baru menimpa pilihan lama, jadi satu peserta hanya punya satu suara per tahap.
6. Setelah batas waktu lewat, suara ditolak. Fungsi `kunciJikaWaktuHabis` lalu memindahkan fase ke `terkunci`. Fungsi ini dipanggil lebih dulu di setiap `pilih`. Timer server juga harus memanggilnya, supaya fase pindah tepat waktu (lihat bagian "Perlu dicek tim").
7. Fasilitator membuka hasil. Mesin menghitung jumlah tiap pilihan per peran dan jumlah peserta yang belum memilih.
8. Sesi lanjut ke rekomendasi, lalu panduan, lalu tahap berikutnya. Setelah tahap terakhir, sesi masuk `debrief`, lalu `ditutup`.
9. Ekspor membaca hasil setiap tahap yang punya pertanyaan. Ada baris "Tidak menjawab" untuk peserta yang tidak memilih. Kolom peran memakai nama yang tampil di layar, misalnya "Guru/Pendidik".

Urutan fase:

```
lobi
  -> pembuka                                  (aksi: mulai)
  -> ulangi untuk setiap tahap:
       pengantar                              (aksi: tahapBerikutnya dari pembuka untuk tahap pertama)
       -> voting                              (aksi: bukaVoting; hanya tahap yang punya pertanyaan)
       -> terkunci                            (aksi: kunci, atau otomatis saat batas waktu habis)
       -> hasil                               (aksi: bukaHasil)
       -> rekomendasi                         (aksi: bukaRekomendasi)
       -> panduan                             (aksi: bukaPanduan)
       -> pengantar tahap berikutnya          (aksi: tahapBerikutnya)
  -> debrief                                  (aksi: tahapBerikutnya setelah tahap terakhir)
  -> ditutup
```

- Tahap tanpa pertanyaan tidak punya voting. Dari `pengantar`, fasilitator langsung menekan `tahapBerikutnya`.
- Aksi `tutup` bisa dipakai dari fase mana pun, kecuali sesi sudah `ditutup`. Ini untuk menghentikan sesi darurat.

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| urutan lengkap satu tahap berjalan | Urutan fase sesuai rancangan. Tahap tanpa pertanyaan melompat. Tahap terakhir menuju `debrief`. `tutup` berhasil. |
| bukaVoting mengisi batasWaktu = now + timerDetik | Batas waktu dihitung dari jam server, bukan dari layar. |
| bukaHasil saat voting ditolak | Fasilitator tidak bisa melompati fase. |
| kunciJikaWaktuHabis mengunci setelah batasWaktu lewat, tidak sebelumnya | Pada detik ke-59 sesi masih `voting`. Pada detik ke-60 sesi sudah `terkunci`. |
| pilih di luar fase voting ditolak | Suara ditolak sebelum voting dibuka dan setelah sesi terkunci. |
| pilih setelah waktu habis ditolak walau belum dikunci manual | Suara yang terlambat tidak diterima, walau fasilitator belum menekan kunci. |
| ganti pilihan menimpa, bukan menambah | Satu peserta hanya punya satu suara per tahap. |
| optionId tidak ada, tahapIndex salah, atau peserta tidak dikenal ditolak | Permintaan yang tidak sah tidak mengubah data. |
| gabung ulang deviceId sama → participantId sama | Satu perangkat tidak bisa masuk dua kali sebagai peserta. |
| peserta ke-61 ditolak RuangPenuhError | Batas 60 peserta. Peserta yang sudah ada tetap bisa masuk lagi. |
| hasil memecah per peran dan menghitung tidakMenjawab | Hitungan per peran dan jumlah yang belum memilih benar. |
| pilihanPerPeran dipakai untuk peran terkait | Pilihan khusus satu peran hanya sah untuk peran itu. |
| store baru pada db yang sama memulihkan fase, tahap, batasWaktu, dan suara | Keadaan sesi tetap sama setelah store dibuat ulang (Review Focus 2). |
| kode ruang tidak memuat 0 O 1 I L | Seribu kode acak tidak memakai huruf dan angka yang mirip. |
| ekspor CSV tanpa deviceId/participantId | ID perangkat dan ID peserta tidak ikut keluar. Koma dan tanda kutip di teks pilihan tertulis dengan benar. |

## Keputusan yang diambil saat implementasi

Dari laporan pelaksana:

- `tutup` diizinkan dari fase mana pun selain `ditutup`: fasilitator harus bisa menghentikan sesi darurat. Risiko: salah klik; UI perlu konfirmasi.
- Aksi `debrief` hanya sah dari `panduan`/`pengantar` tanpa pertanyaan pada tahap terakhir; `tahapBerikutnya` pada tahap terakhir juga menuju `debrief`.
- `pilih` memanggil `kunciJikaWaktuHabis` lebih dulu, sehingga suara setelah `batasWaktu` ditolak walau fasilitator belum menekan kunci.
- Opsi sah per peserta: `pilihanPerPeran[peran]` bila ada, selain itu `pilihan`.
- `SesiStore.skenarioDari(sessionId)` ditambahkan agar ekspor tidak perlu memegang `ambilSkenario`.
- Sel CSV berawalan `= + - @` diberi awalan `'` (cegah injeksi rumus spreadsheet).
- `apps/server/package.json` belum mendeklarasikan `@rewindu/shared`; impor berjalan lewat workspace hoisting. Tidak diubah agar tidak bentrok dengan T05. (Catatan koordinator: kemudian ditambahkan ke dependensi `apps/server`, lihat `PROGRESS.md`.)

Dari `PROGRESS.md` (keputusan koordinator):

- `buat` mengulang sampai 50 kali bila kode ruang bentrok. Risiko: tidak ada.
- `pilih` juga menolak `tahapIndex` yang bukan tahap berjalan (Review Focus 3). Risiko: server belum punya timer; T08 wajib memanggil `kunciJikaWaktuHabis` dari timer.
- Hasil mengisi angka nol untuk semua pilihan dan peran. Ekspor menambah baris `pilihan="-"` dengan teks "Tidak menjawab".

### Perlu dicek tim

- **Jumlah tes.** `PROGRESS.md` mencatat 14 tes sesi, tetapi `apps/server/test/session.test.ts` berisi 15 tes. Koordinator perlu mencocokkan angka ini.
- **Tes ditulis setelah kode.** Pelaksana menulis implementasi lebih dulu. Fase "lihat gagal" dilewati, jadi belum ada bukti bahwa tes ini pernah gagal sebelum kode dibuat. Konstitusi mewajibkan TDD untuk task ini.
- **Tes restart belum restart sungguhan.** Tes "store baru pada db yang sama" memakai satu koneksi database dan satu proses. Ia membuktikan bahwa keadaan dibaca ulang dari SQLite, tetapi belum membuktikan pemulihan setelah proses server mati. Uji itu seharusnya ada di T08.
- **Timer server.** T06 hanya menyediakan `kunciJikaWaktuHabis`. Tidak ada timer di T06. Pemanggilan dari timer harus dibuktikan di T08.
- **Hasil per peran dan peserta anonim.** Bila sebuah peran hanya punya satu peserta, hasil per peran menunjukkan pilihan orang itu. Ini bertentangan dengan semangat Prinsip VII. Tim perlu memutuskan apakah angka per peran disembunyikan di bawah jumlah peserta tertentu. Kode T06 belum punya aturan ini.
- **Rute unduh ekspor.** Diff T06 hanya berisi fungsi `eksporCsv` dan `eksporJson`. Belum ada rute HTTP atau perintah CLI untuk mengunduhnya. Tim perlu memastikan di task mana rute itu dipasang.
- **Zona waktu.** `batasWaktu` disimpan dalam UTC. Tampilan waktu WIB di layar bukan bagian T06.

## Komponen baru

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| (tidak ada paket npm baru) | | | |

## Kemungkinan pertanyaan juri

1. **Apakah ada skor atau ranking untuk peserta?** Tidak. Mesin tidak punya kolom skor atau poin. Hasil hanya berupa jumlah suara per pilihan dan per peran (Konstitusi Prinsip IV).
2. **Apakah peserta diminta nama atau nomor HP?** Tidak. Yang disimpan hanya ID acak per perangkat dan peran. Ekspor tidak memuat ID itu, dan ada tesnya.
3. **Apa yang terjadi kalau server mati di tengah voting?** Fase, tahap, batas waktu, dan suara sudah tersimpan di SQLite. Saat dibaca ulang, sesi kembali ke keadaan yang sama. Catatan: bukti untuk ini masih sebatas tes dalam satu proses (lihat "Perlu dicek tim").
4. **Apakah suara bisa diubah?** Ya, selama fase `voting` masih berjalan. Pilihan terakhir yang menang. Setelah batas waktu atau setelah dikunci, suara ditolak.
5. **Bagaimana kalau peserta mengirim pilihan lewat alat lain, bukan layar?** Mesin tetap memeriksa fase, tahap, peserta, dan pilihan. Pilihan yang tidak ada untuk perannya ditolak.
6. **Apa risiko tombol `tutup`?** Bisa ditekan dari fase mana pun. Salah klik akan menutup sesi. Karena itu UI harus meminta konfirmasi (dicatat sebagai keputusan).
