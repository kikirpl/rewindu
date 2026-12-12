# T14c: teks antarmuka yang lebih manusiawi

Dikerjakan: Claude Code, Opus 5.5 (sesi utama), dengan plugin humanizer. 12 Des 2026, atas permintaan ketua tim ("teks di web masih kaku").

## Cakupan

Hanya teks buatan Rewindu di layar fasilitator dan ponsel peserta. Yang **tidak** disentuh:

- Teks resmi (MAGMA, PVMBG, BNPB, Kementerian ESDM, Permen): tetap verbatim (Konstitusi Prinsip I).
- Banner "REPLAY HISTORIS … bukan status terkini, bukan kanal peringatan resmi PVMBG" dan baris atribusi.
- Label wajib "ilustrasi", "perkiraan bentuk", "dihitung aplikasi", serta lencana "Terbit kemudian".
- Isi skenario (`scenarios/semeru-2021-12-04.json`: pertanyaan, pilihan, pertanyaan diskusi, catatan "Diolah"). Mengubahnya butuh `validate`, `publish`, dan restart server, dan teksnya ditulis ketua tim di T09.

## Pola yang dibuang (humanizer)

| Sebelum | Sesudah | Alasan |
|---|---|---|
| Lapis 1 · Rekomendasi resmi yang berlaku saat itu | Rekomendasi resmi yang berlaku saat itu | "Lapis 1/2" istilah internal spec, tidak berarti bagi peserta |
| Lapis 2 · Kewenangan dan panduan kesiapsiagaan | Kewenangan dan cara bersiap | Istilah internal dan frasa kaku |
| Peristiwa sampai jam ini / Info saat itu | Yang sudah terjadi sampai jam ini / Informasi yang sudah ada saat itu | Kalimat utuh |
| Status saat itu (dari pembuka) | Status gunung saat itu | Keterangan dalam kurung tidak berlaku di lobi |
| Hasil pilihan (N peserta, dipecah per peran) | Hasil pilihan: N peserta, warna menunjukkan peran | Menjelaskan cara membaca batang |
| A. teks — 5 | A. teks: 5 orang | Tanpa tanda pisah |
| Kamu: tokoh di lokasi | Dalam cerita ini kamu: tokoh. Lokasi: … | Sama dengan ponsel; tidak lagi "di … di …" |
| 21/26 menjawab | 21 dari 26 sudah memilih | Dibaca seperti kalimat |
| Tahap 2 ▸ / Buka debrief ▸ | Lanjut ke tahap 2 / Lanjut ke debrief | Panah dekoratif dibuang |
| Ekspor CSV | Unduh hasil (CSV) | Kata sehari-hari |
| Rewindu · Layar fasilitator; "Putar ulang erupsi, latih keputusan." | Masuk sebagai fasilitator; "Latihan membaca informasi resmi dan memutuskan, tahap demi tahap." | Slogan dua potong diganti kalimat yang menyebut isi |
| Basemap: luring (PMTiles lokal) | Peta dasar: tersimpan di laptop ini | Tanpa jargon teknis |
| 0 peserta bergabung | Belum ada yang bergabung | Kalimat khusus saat kosong |

Perbaikan lain: tombol "Buat sesi baru" kini menyebut 6 tahap (tahap voting), bukan 7 (termasuk pembuka), sama dengan label "Tahap 1/6".

## Berkas

- `apps/web/src/fasil/panel.ts`, `tampilan.ts`, `main.ts`; `apps/web/src/peserta/teks.ts`, `main.ts`.
- Tes diperbarui lebih dulu (TDD), lalu kode: `fasil-panel`, `fasil-tampilan`, `peserta-teks`. Tes penjaga (banner, atribusi, verbatim, `bolehTampil`, "Peran lain", "bukan terkini" US6) tidak diubah.
- `tools/konten-semeru/uji-layar.mjs`: pola tombol mengikuti label baru.

## Hasil

- `npm test`: 421 lulus (shared 14, server 311, web 90, tools 6). `npm run build` tanpa galat.
- Bundle `j` 78,4 KB gzip, `fasil` 403,8 KB.
- `uji-layar` 1600×900: semua tombol baru terklik, galat konsol tidak ada. Tangkapan di `data/t14c/`.
