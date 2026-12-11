# T14b: Layar fasilitator berkartu

Status: selesai pada 12 Des 2026 di branch `task/T14b-kartu-fasil`, menunggu persetujuan merge. Lanjutan T14 (`docs/tasks/T14-tampilan-hidup.md`), atas permintaan ketua tim: beberapa layar fasil terasa tidak rapi karena teks tidak berada di kartu. Ketua tim memberi gambar referensi tata letak dasbor berkartu.

Alat dan model: Claude Code, Opus 5.5 (sesi utama), dengan pedoman Impeccable (`layout`, craft floor).

## Yang diambil dari referensi, dan yang tidak

| Dari referensi | Keputusan |
|---|---|
| Setiap wilayah (peta, panel, pertanyaan) berupa kartu bersudut dengan jarak seragam di atas latar | Diambil |
| Pilihan A–D sebagai baris berbingkai, dengan jumlah di kanan | Diambil, baik saat voting maupun ringkasan hasil |
| Kartu di kanan untuk data resmi dan legenda | Diambil: setiap bagian panel satu kartu |
| Kutipan dengan garis tebal di sisi kiri | Ditolak: garis di satu sisi kartu dilarang DESIGN.md (The Full Frame Rule) |
| Merah dan oranye untuk tombol, batang, dan zona | Ditolak: warna level Waspada/Siaga/Awas (Konstitusi Prinsip II) |
| Tombol "Kunci jawaban" | Ditolak: aplikasi tanpa benar/salah |
| Chip kecil "bukan siaran langsung" di peta sebagai pengganti banner | Ditolak: banner REPLAY HISTORIS tetap di atas setiap layar |
| Label huruf kapital berjarak dan huruf monospace | Ditolak: Impeccable menolak kicker dan monospace sebagai kostum; satu keluarga huruf (Atkinson Hyperlegible Next) |

## Perubahan

- **Tata letak (`apps/web/src/fasil/style.css`)**
  - Peta, setiap bagian panel, dan bilah bawah kini berupa kartu (sudut 14 px, jarak 0.9rem; 0.6rem di layar ≤ 800 px).
  - Butir resmi di dalam kartu bagian berdiri rata dan dipisah garis tipis, tidak bersarang sebagai kartu di dalam kartu.
  - Bingkai biru (rekomendasi) dan bingkai putus-putus (terbit kemudian) pindah ke kartu bagiannya lewat `:has()`.
  - Pilihan A–D dan ringkasan hasil tampil sebagai baris berbingkai. Label ringkasan paling banyak dua baris; teks lengkap ada di panel hasil.
  - Tombol aksi bertumpuk di kanan, sehingga ringkasan hasil mendapat lebar lebih.
  - Pada pembuka dan debrief, yang tidak punya pertanyaan, kartu bawah tidak digambar.
- **Label peta (`gaya-peta.ts`, `peta.ts`)**
  - Label lapisan disisipkan di atas semua garis dan isi (`sisipSebelum`). Sebelumnya alur sungai mencoret label "Zona … (perkiraan bentuk)".
  - Zona yang terdiri dari lingkaran dan sektor diberi label sekali, tidak dua kali.
  - Halo label 2 px dengan blur 0,5 (`CAT_TEKS_PETA`), dan label lapisan 18 px. Halo 2,5 px melebihi buffer glyph SDF pada 17 px, sehingga teks tampak bergaris.
- **Kamera (`main.ts`, `peta.ts`)**
  - Peta diperbarui sesudah panel dan bilah bawah dirender, dan `resize()` dipanggil sebelum `flyTo`.
  - Sebelumnya, pada perpindahan pembuka → tahap 1 bilah bawah membesar ketika kamera sudah mulai terbang, sehingga lokasi tokoh berakhir di bawah atribusi peta dan label "(dihitung aplikasi)" tertutup. Bug ini sudah ada sejak T11b.
- **`DESIGN.md`:** Layout, Elevation, Shapes (aturan baru The One Card Deep Rule), dan Components (kartu bagian, label peta).

## Hasil

| | Sebelum | Sesudah |
|---|---|---|
| Tes lulus | 418 | 421 (+3 tes web di `fasil-peta.test.ts`) |
| Bundle `j` (gzip) | 78,4 KB | 78,4 KB |
| Bundle `fasil` (gzip) | 403,3 KB | 403,7 KB |
| Temuan anti-pattern detektor Impeccable | 0 | 0 (sisa advisory: nilai T14 yang belum tercatat di frontmatter DESIGN.md) |
| `uji-layar` 1600×900 dan 1280×720 | — | 0 galat konsol |

Tangkapan layar di `data/t14b/sesudah/` (1600×900) dan `data/t14b/1280/` (1280×720). Pembandingnya `data/t14/sesudah/fasil/`.

## Sengaja tidak diubah

Teks resmi, banner, atribusi (MAGMA dan peta), `bolehTampil`, penggabungan "Peran lain", isi dan urutan panel, layar ponsel, serta warna.
