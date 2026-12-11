# T14: Tampilan lebih hidup dan manusiawi

**Status:** selesai pada 12 Des 2026, branch `task/T14-tampilan-hidup` (dari `main` @ `aa77835`), menunggu persetujuan merge.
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

## Hasil

| | Sebelum | Sesudah |
|---|---|---|
| Tes (`npm test`) | 397 (shared 14, server 311, web 66, tools 6) | 418 (shared 14, server 311, web 87, tools 6) |
| Bundle `j` (gzip, termasuk font) | 42,4 KB | 78,4 KB (batas 150 KB) |
| Bundle `fasil` (gzip, tanpa worker MapLibre) | 368,0 KB | 403,3 KB |
| Detektor Impeccable (sumber + URL 390×844 dan 1600×900) | 3 temuan (`side-tab`, `ai-color-palette`, `repeating-stripes-gradient`) | 0 |
| `uji-sesi.mjs` | — | SELESAI: 0 masalah |
| `uji-layar.mjs` dan uji ponsel | 0 galat konsol | 0 galat konsol |

Kenaikan bundle hampir seluruhnya dari font (33,2 KB gzip).

**Tangkapan** (tidak masuk git):
- Sebelum: `data/t14/sebelum/`.
- Per langkah: `data/t14/<langkah>/`.
- Sesudah: `data/t14/sesudah/`.
- Ukuran lain: `data/t14/adapt/`, untuk 1024, 1280, 1920, ponsel 360, dan lanskap 844×390.

## Langkah Impeccable (satu perintah satu commit)

| Perintah | Commit | Isi |
|---|---|---|
| context, init, critique, audit | `fadaced` | PRODUCT.md; critique 18/40 dan audit 11/20 (dua subagent terpisah untuk critique) |
| typeset | `07a6cfd` | Atkinson Hyperlegible Next; ukuran dasar proyektor mengikuti lebar (20 px di 1600, 24 px di 1920); lantai label wajib 1rem; angka tabular |
| layout | `3fd202d` | Peristiwa dan info tahap ini sebelum status pembuka (F3); debrief dimulai dari yang terbit kemudian (F5); ringkasan pilihan ruangan di bilah bawah (F2); panel 50% di fase berteks panjang |
| colorize | `f5ac49d` | Tema terang; token warna bersama; banner polos dengan cap tanggal; kartu berbingkai penuh; teal dihapus dari grafik; galat tanpa merah |
| clarify | `c2f1d77` | Teks ponsel ke `peserta/teks.ts` (diuji); "Peranmu" vs "Dalam cerita ini kamu"; konfirmasi terkirim; galat dengan langkah pemulihan |
| onboard | `04b9d15` | Cara ikut di lobi ponsel; pratinjau pilihan saat pengantar; penunjuk "Baru dibuka"; live region; lobi fasil dengan nama dan langkah gabung |
| animate | `6a5c222` | Gerak 240–420 ms hanya saat fase berganti; reduced-motion mematikan semua |
| delight | `4700e4d` | Tanda "Pilihanmu"; penutup sesi tenang dengan satu kebiasaan untuk dibawa pulang |
| adapt | `9aea51b` | Proyektor 1024–1920, layar pendek ≤ 800 px; ponsel 360 dan lanskap; `uji-layar` menerima `LEBAR`/`TINGGI` |
| harden | `16fc805` | Label peta tanpa tabrakan + legenda di setiap fase (F1); ringkasan akhir verbatim per rekomendasi (F16); fokus tetap (F18); kabar jaringan lambat |
| polish | `6dc20ab` | Ritme ponsel lewat `gap`; panel menggulir ke lapis 2 di fase panduan; gaya tak terpakai dihapus |
| colorize ulang | `44d50bb` | Identitas biru tinta di atas kertas hangat (keputusan ketua tim); token dinamai menurut peran |
| document | commit ini | DESIGN.md ("Arsip yang Dibacakan") dan `.impeccable/design.json` |

`bolder` dan `overdrive` sengaja tidak dijalankan.

## Query UI UX Pro Max

| Query | Diambil | Ditolak |
|---|---|---|
| `"civic emergency education realtime voting" --design-system -p Rewindu` | Gaya "Accessible & Ethical": kontras ≥ 4.5:1, teks ≥ 16 px, cincin fokus 3–4 px, target 44 px, reduced-motion | Palet merah #DC2626 + biru (merah = Awas); font Baloo 2/Comic Neue (kekanak-kanakan, Google Fonts daring); pola "Conversion" (halaman jualan) |
| `--domain typography "readable projector sans tabular numbers"` | Arah: satu sans yang dirancang untuk keterbacaan | Lexend/Source Sans 3 lewat Google Fonts daring; dipilih Atkinson Hyperlegible Next (di-host sendiri) yang lebih kuat alasannya untuk pembaca berpenglihatan rendah |
| `--domain ux "touch target mobile voting buttons"` | ≥ 44 px dan jarak ≥ 8 px antartombol (pilihan 56 px, jarak 12 px; tautan sumber 44 px) | — |
| `--domain ux "loading waiting state reassurance"` | Jelaskan tunggu yang lama, jangan diam (kabar jaringan lambat setelah 8 detik) | Saran streaming teks (bukan konteks ini) |
| `--domain ux "reduced motion"` | Kamera peta tanpa `essential` (sudah); animasi 1–2 elemen per tampilan | — |
| `--domain ux "live region screen reader count update"` | Satu live region berkalimat utuh, bukan angka telanjang | — |
| `--domain color "calm purple accent accessible contrast"` | — | Ketiga hasil (hitam fotografi, biru + oranye SaaS, kios merah) memakai warna level atau tidak cocok |
| `--domain chart "horizontal bar results small counts"` | Label langsung, tidak hanya warna (rincian ber-swatch) | "Urutkan menurun": urutan A–D dipertahankan supaya tidak terkesan peringkat |
| `--stack` | — | Tidak ada pilihan untuk Vite + TypeScript tanpa framework; tidak dipakai. `--persist` tidak dipakai karena palet hasilnya ditolak |

## Komponen baru

| Nama | Versi | Sumber | Lisensi |
|---|---|---|---|
| Atkinson Hyperlegible Next (font variabel wght 200–800, subset latin, woff2) | Google Fonts, diambil 11 Des 2026; sha256 `1e4cea71d75ec427581d6259fc07148a2e60d60d16cabf4b4f5360487b3f9dc3` | github.com/googlefonts/atkinson-hyperlegible-next lewat Google Fonts; berkas `apps/web/src/shared-ui/fonts/` | SIL OFL 1.1 (`apps/web/src/shared-ui/fonts/OFL.txt`) |

Tanpa paket npm baru.

## Kontras (WCAG 2.x, dihitung dari token)

| Pasangan | Rasio |
|---|---|
| Tinta #1a1f2b di kertas / putih / permukaan-2 | 14,99 / 16,47 / 13,58 |
| Tinta-2 #4a5060 (label wajib) di semua permukaan | 6,64–8,05 |
| Aksen-tinta #1b4485 (judul, tautan) | 7,82–9,49 |
| Putih di tombol utama #1f4f99 / pita #13294b | 7,96 / 14,52 |
| Garis kontrol #7a7f8c (tepi tombol, 3:1) | 3,30–4,01 |
| Garis cache #7b8290 (3:1) | 3,18–3,86 |

## Keputusan

- Keputusan: layar fasilitator memakai tema terang — proyektor tidak bisa menampilkan hitam, jadi latar gelap pudar di ruangan terang; basemap sudah terang; ketua tim menilai tema gelap generik — risiko: di ruangan sangat gelap, latar terang lebih menyilaukan (token bisa diganti di `warna.css`).
- Keputusan: identitas replay biru tinta, bukan ungu (ketua tim, 12 Des 2026); kuning dan merah ditolak karena warna level Waspada dan Awas (Permen ESDM 15/2011, Konstitusi Prinsip II) — risiko: biru sering dipakai lembaga pemerintah; dikurangi dengan nada tinta tua, tanpa logo, dan banner REPLAY HISTORIS yang selalu tampil.
- Keputusan: banner tanpa garis diagonal; teks wajib tetap sama persis, tanggal tampil sebagai cap — risiko: tidak ada (tes banner tidak berubah).
- Keputusan: label lapisan peta tidak lagi dipaksa saling menimpa; jaminan keterbacaan label "ilustrasi"/"perkiraan bentuk" dipindah ke legenda "Di peta" yang kini tampil di setiap fase yang menggambar lapisan — risiko: pada sudut pandang tertentu satu label peta bisa tersembunyi; labelnya tetap ada di legenda panel.
- Keputusan: teks antarmuka ponsel dipindah ke `peserta/teks.ts` supaya bisa diuji — risiko: tidak ada.
- Keputusan: ringkasan akhir ponsel membandingkan rekomendasi menurut isi (teks, waktu terbit, sumber), bukan id, karena skenario menyalin butir yang sama ke tiap tahap — risiko: dua rekomendasi berbeda dengan teks dan waktu identik akan digabung (secara isi memang sama).

## Sengaja tidak diubah (batas keras)

- Semua teks resmi (status, rekomendasi, laporan, siaran pers, panduan Permen) dan teks "Diolah" dari skenario: tidak disunting, disingkat, atau diwarnai.
- `bolehTampil`, penggabungan "Peran lain", aturan diketahui-pada, dan semua tes penjaganya: tidak disentuh. Panel tetap memuat blok hasil penuh di fase hasil–panduan; ringkasan di bilah bawah memakai gating yang sama.
- Teks banner wajib dan atribusi "MAGMA Indonesia, PVMBG": teks sama persis; hanya rupa yang berubah.
- Fitur baru dari critique yang tidak dikerjakan: timeline pilihan per tahap di debrief (F5), tombol keyboard/clicker (F11), undo fase (F23), ganti peran (F21), isian kode manual (F19), jumlah tahap di ponsel (F14, perlu data server), `tokohSingkat` (F25, konten).
- `barisRingkasan` di `peserta/logika.ts` tidak lagi dipakai halaman ponsel (diganti `kelompokRingkasan`). Fungsi dan tesnya dibiarkan supaya tes tautan sumber aman tidak hilang; boleh dihapus koordinator.

## Pertanyaan untuk tim

1. Atkinson Hyperlegible Next menampilkan angka nol dengan garis miring (0 dibedakan dari O). Ini ciri keterbacaan font, tetapi ada orang yang menganggapnya aneh. Bila tidak disukai, OpenType `zero` tidak bisa dimatikan pada font ini; alternatifnya mengganti font.
2. Panel cache "Status gunung · data cache MAGMA" masih tampil di lobi yang diproyeksikan. Apakah perlu disembunyikan dari proyektor (F6)? Tidak diubah karena menyangkut US6.
