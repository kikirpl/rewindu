# T14: Tampilan lebih hidup dan manusiawi

**Status:** berjalan, branch `task/T14-tampilan-hidup` (dari `main` @ `aa77835`).
**Alat dan model:** Claude Code, Opus 5.5, sesi tunggal. Plugin Impeccable (critique, audit, typeset, dst.) sebagai pemandu, UI UX Pro Max sebagai sumber data. Dua penilaian critique dijalankan sebagai subagent terpisah (Opus 5.5).
**Penanggung jawab di tim (yang menjelaskan ke juri):** `<diisi tim>`

Perbaikan tampilan (refinement) untuk layar fasilitator (`/fasil`) dan ponsel peserta (`/j/<kode>`). Struktur, alur, data, dan logika sesi tidak berubah.

## Garis awal

- Tes: 397 lulus (shared 14, server 311, web 66, tools 6).
- Bundle gzip (aset yang dirujuk halaman, tanpa worker MapLibre): `j` 42,4 KB, `fasil` 368,0 KB.
- Tangkapan "sebelum": `data/t14/sebelum/fasil/` (1600×900, lewat `tools/konten-semeru/uji-layar.mjs`) dan `data/t14/sebelum/ponsel/` (390×844, Edge headless). Tidak masuk git.

## Hasil critique dan audit (sebelum perubahan)

**Critique Impeccable: 18/40 (Poor).** Isi peta dan aturan waktu sudah khas produk ini, tetapi bingkainya generik:
- latar ungu-hitam;
- kartu dengan garis tebal di sisi kiri;
- label bagian huruf kapital ungu;
- pasangan aksen neon sian/magenta;
- font sistem;
- banner bergaris seperti pita bahaya.

Detektor menangkap tiga hal: `side-tab` (`.butir`), `ai-color-palette` (banner ungu), dan `repeating-stripes-gradient` (banner).

**Audit teknis: 11/20 (Acceptable).**

| Dimensi | Skor | Temuan utama |
|---|---|---|
| Aksesibilitas | 2 | Ponsel tanpa gaya fokus, tanpa `aria-pressed`, fokus hilang karena DOM dibangun ulang, segmen hasil hanya dibedakan warna, garis tombol pilihan 1,54:1, tautan sumber ±20 px |
| Performa | 3 | Bundle `j` jauh di bawah batas 150 KB; kamera peta sudah melompat saat reduced-motion |
| Tema | 2 | Dua palet terpisah; ponsel tanpa token; warna kode keras di banyak tempat |
| Responsif | 2 | Judul lobi terpotong pada tinggi 900 px; peringatan localhost menimpa atribusi peta; lanskap ponsel dan 1920 px belum dicek |
| Integritas implementasi | 2 | Temuan detektor di atas, ditambah warna peran guru (teal) yang mirip hijau level MAGMA |

**Prioritas yang terasa oleh pengguna** (kode F dari critique):

| Kode | P | Layar | Masalah | Perintah |
|---|---|---|---|---|
| F1 | P0 | fasil | Label peta saling menimpa, sehingga label wajib "ilustrasi"/"perkiraan bentuk" tidak terbaca (debrief, pembuka) | harden/layout |
| F12 | P1 | j | Setelah memilih tidak ada kalimat "terkirim / masih bisa diganti"; semua tombol meredup 60% saat menunggu, terlihat seperti galat | clarify, delight |
| F13 | P1 | j | Saat pembuka, ponsel masih menulis "Menunggu fasilitator memulai sesi" | onboard |
| F16 | P1 | j | Ringkasan akhir menampilkan rekomendasi resmi kecil, abu-abu, tanpa baris baru, dan tanpa waktu | harden |
| F2 | P1 | fasil | Hasil dan rekomendasi resmi tidak pernah terlihat bersamaan; pilihan A–D hilang setelah dikunci | layout |
| F3 | P1 | fasil | Kartu status pembuka yang sama selalu di atas, sehingga peristiwa baru tahap itu terdorong ke bawah | layout |
| F4 | P1 | fasil | Label wajib (sumber, waktu, "Diolah") 17 px, tidak terbaca dari belakang ruangan | typeset |
| F7 | P2 | keduanya | Banner bergaris diagonal terkesan pita bahaya, bertentangan dengan nada tenang | colorize |
| F8/F9 | P2 | fasil | Warna peran di grafik hasil 7 rona tanpa legenda, ada teal; hanya dibedakan warna | colorize |
| F10 | P2 | fasil | Lobi tanpa nama Rewindu dan tanpa langkah gabung; judul terpotong | onboard, adapt |
| F15 | P2 | j | Yang baru dibuka (rekomendasi/panduan) muncul di bawah lipatan, tanpa pengumuman | onboard |
| F17 | P2 | j | "Kamu:" dipakai untuk peran asli dan tokoh cerita | clarify |
| F18 | P2 | j | Fokus keyboard/pembaca layar hilang setiap status masuk | harden |
| F19, F20 | P2 | j | Kode salah tanpa langkah lanjut; pesan koneksi putus ikut tergulir dan tidak menenangkan | onboard |
| F26 | P3 | j | Kotak galat memakai merah | colorize |
| F27 | P3 | keduanya | Tanpa identitas huruf | typeset |

**Tema fasilitator:** dipindah ke tema terang. Alasan: proyektor tidak bisa menampilkan hitam, jadi di ruangan terang latar gelap memudar menjadi abu-abu ungu; basemap peta sudah terang; teks resmi yang panjang lebih mudah dibaca sebagai tinta gelap di atas kertas. Ketua tim juga menilai tema gelap terasa generik.

**Sengaja tidak dikerjakan (fitur baru atau menyentuh data/logika):**
- timeline pilihan ruangan per tahap di debrief (F5);
- tombol keyboard/clicker (F11);
- undo fase (F23);
- ganti peran (F21);
- isian kode manual (F19);
- jumlah tahap di ponsel (F14, server belum mengirim jumlah tahap);
- teks "Diolah" dan nama tokoh (F6, F25: konten skenario).
