---
colors:
  kertas: "#f6f4ef"
  permukaan: "#ffffff"
  permukaan-2: "#ece9e1"
  tinta: "#1a1f2b"
  tinta-2: "#4a5060"
  garis: "#dcd8cd"
  garis-kontrol: "#7a7f8c"
  aksen: "#1f4f99"
  aksen-tekan: "#173d78"
  aksen-tinta: "#1b4485"
  aksen-muda: "#e7eefa"
  pita: "#13294b"
  catatan: "#e8eef8"
  cache: "#f1f2f4"
  cache-garis: "#7b8290"
typography:
  proyektor-dasar:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(18px, 1.25vw, 28px)"
    lineHeight: 1.45
  proyektor-judul:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
  proyektor-pertanyaan:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1.6rem"
    fontWeight: 700
    lineHeight: 1.25
  proyektor-kutipan:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1.15rem"
    lineHeight: 1.45
  proyektor-label-wajib:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1rem"
    lineHeight: 1.35
    fontFeature: "tnum"
  proyektor-timer:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  ponsel-badan:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1.0625rem"
    lineHeight: 1.5
  ponsel-judul:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
  ponsel-meta:
    fontFamily: "Atkinson Hyperlegible Next"
    fontSize: "0.875rem"
    lineHeight: 1.4
    fontFeature: "tnum"
rounded:
  cap: "4px"
  batang: "6px"
  kartu-proyektor: "10px"
  kartu-ponsel: "12px"
  dialog: "14px"
  lencana: "999px"
spacing:
  ponsel-blok: "12px"
  ponsel-bagian: "28px"
  ponsel-tepi: "16px"
  proyektor-bagian: "1.5rem"
  proyektor-tepi: "1.25rem"
components:
  tombol-utama:
    backgroundColor: "{colors.aksen}"
    textColor: "#ffffff"
    rounded: "{rounded.kartu-proyektor}"
    padding: "0.65rem 1.15rem"
  tombol-utama-hover:
    backgroundColor: "{colors.aksen-tekan}"
  tombol-sekunder:
    backgroundColor: "{colors.permukaan}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.kartu-proyektor}"
    padding: "0.65rem 1.15rem"
  pita-replay:
    backgroundColor: "{colors.pita}"
    textColor: "#ffffff"
    padding: "0.45rem 1rem"
  kartu-butir:
    backgroundColor: "{colors.permukaan}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.kartu-proyektor}"
    padding: "0.85rem 1.05rem"
  pilihan-ponsel:
    backgroundColor: "{colors.permukaan}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.kartu-ponsel}"
    padding: "14px 16px"
    height: "56px"
  pilihan-ponsel-terpilih:
    backgroundColor: "{colors.aksen-muda}"
  lencana:
    backgroundColor: "{colors.pita}"
    textColor: "#ffffff"
    rounded: "{rounded.lencana}"
    padding: "0.1rem 0.55rem"
  catatan-koneksi:
    backgroundColor: "{colors.catatan}"
    textColor: "{colors.pita}"
    rounded: "{rounded.kartu-ponsel}"
    padding: "14px 16px"
---

# Design System: Rewindu

Sistem ini dicatat dari tampilan yang sudah jadi (T14, 11–12 Des 2026). Fakta produk, pengguna, dan batas keras ada di `PRODUCT.md`; dokumen ini hanya tentang rupa. Sumber kebenaran token: `apps/web/src/shared-ui/warna.css` dan `huruf.css`.

## Overview

**Creative North Star: "Arsip yang Dibacakan"**

Fasilitator membacakan berkas arsip resmi di depan ruangan: kertas terang, tinta biru tua, cap tanggal, kutipan yang disalin utuh, suara yang tenang. Tidak ada yang berteriak di layar. Yang paling menonjol adalah dua hal: bahwa ini **replay historis** (pita dan cap di atas), dan apa yang **baru dibuka** pada fase ini.

Suasana: tenang, serius, terbaca dari belakang ruangan, hormat pada peristiwa nyata. Anti-referensi: dasbor gelap bernuansa neon, kuis bergaya game (warna-warni, skor, konfeti), dan apa pun yang mirip peringatan sungguhan (garis pita bahaya, kedip, merah/kuning).

Ciri utama:
- Kertas hangat dan tinta gelap, satu rona aksen (biru tinta).
- Teks resmi selalu berada di kartu berbingkai penuh bersama sumber, waktu, dan jenis waktunya.
- Satu tombol aksi utama per fase.
- Gerak hanya saat fase berganti.

## Colors

### Primary
- **Biru Tinta** (#1f4f99, `--aksen`): tombol aksi utama, pilihan yang dipilih, cincin fokus, batang hasil total. Putih di atasnya 7,96:1.
- **Biru Tinta Teks** (#1b4485, `--aksen-tinta`): judul bagian, jam tahap, tautan "Buka sumber resmi".
- **Pita Arsip** (#13294b, `--pita`): banner REPLAY HISTORIS, lencana "Terbit kemudian", angka kode ruang, kotak penutup. Putih di atasnya 14,5:1.

### Neutral
- **Kertas** (#f6f4ef, `--kertas`): latar halaman kedua layar.
- **Permukaan** (#ffffff) dan **Permukaan Dua** (#ece9e1): kartu, serta bilah bawah dan atribusi.
- **Tinta** (#1a1f2b) dan **Tinta Dua** (#4a5060): teks utama, serta label wajib (sumber, waktu, catatan waktu, "Diolah"). Tinta Dua ≥ 6,6:1 di semua permukaan.
- **Garis** (#dcd8cd) untuk pemisah dekoratif; **Garis Kontrol** (#7a7f8c) untuk tepi tombol dan isian (≥ 3,2:1).

### Pendukung
- **Catatan** (#e8eef8): pesan buatan aplikasi seperti koneksi putus dan galat. Sengaja biru pucat, bukan merah.
- **Cache** (#f1f2f4, bergaris putus #7b8290): panel status gunung dari cache MAGMA, terpisah jelas dari replay.
- **Peran di grafik hasil:** keluarga biru–indigo + abu (#12305f, #2c5aa0, #7ea4dc, #4b4a8f, #9a98cf, #c3d3ec, #8b8f99), selalu disertai label teks.

### Named Rules
**The Level Colors Belong to MAGMA Rule.** Hijau, kuning, oranye, dan merah adalah warna level aktivitas (Normal, Waspada, Siaga, Awas). Warna itu tidak pernah dipakai untuk banner, aksen, tombol, galat, atau grafik hasil. Uji: cari heksadesimal hijau/kuning/oranye/merah di `apps/web/src`; hasilnya harus kosong.

**The One Ink Rule.** Hanya ada satu rona aksen. Bila sesuatu perlu menonjol, pakai ketebalan, ukuran, atau bingkai, bukan warna baru.

## Typography

**Font:** Atkinson Hyperlegible Next (SIL OFL 1.1, Braille Institute), satu berkas variabel subset latin 34 KB, di-host sendiri. Satu keluarga untuk semua peran. Dipilih karena dirancang untuk pembaca berpenglihatan rendah: huruf yang mirip (I/l/1, 0/O) dibedakan tegas. Angka tabular dipakai untuk waktu, timer, kode ruang, dan hitungan.

### Hierarchy
- **Dasar proyektor** (`clamp(18px, 1.25vw, 28px)`, 1,45): 20 px di 1600, 24 px di 1920. Semua ukuran proyektor dalam rem dari sini.
- **Judul tahap** (700, 1.5rem, 1,2) dan **pertanyaan** (700, 1.6rem, 1,25, `text-wrap: balance`).
- **Kutipan resmi** (400, 1.15rem, 1,45, `white-space: pre-wrap`): jeda baris asli sumber dipertahankan.
- **Label wajib** (400, 1rem, tnum): lantai ukuran untuk sumber, waktu, dan catatan, supaya terbaca dari belakang ruangan.
- **Timer** (800, 3rem, tnum).
- **Ponsel:** badan 17 px (1,5), judul 22 px, subjudul 18 px, meta 14 px.

**The Label Floor Rule.** Label yang diwajibkan aturan (sumber, waktu, "ilustrasi", "dihitung aplikasi") tidak pernah lebih kecil dari 1rem di proyektor atau 14 px di ponsel.

## Layout

- **Proyektor:** grid peta | panel | bilah bawah, setiap wilayah berupa kartu di atas kertas dengan jarak 0.9rem di antara dan di sekelilingnya (0.6rem di layar ≤ 800 px). Peta berupa kartu bersudut 14 px; atribusi peta tetap di dalamnya. Setiap bagian panel adalah satu kartu; judul tahap dan jamnya berdiri di atas kartu, tanpa wadah. Panel 38%, melebar ke 50% pada fase yang berisi teks resmi panjang (pembuka, rekomendasi, panduan, debrief). Di dalam panel, yang baru dibuka di atas: lapis 1, lapis 2, hasil, lalu peristiwa dan info tahap ini, lalu status pembuka. Bilah bawah adalah satu kartu yang selalu memuat pertanyaan; pilihan A–D tampil sebagai baris berbingkai dua kolom, dan sesudah voting dikunci baris tokoh diganti ringkasan pilihan ruangan dengan bentuk baris yang sama. Tombol aksi bertumpuk di kanan (utama di atas). Pada pembuka dan debrief, yang tidak punya pertanyaan, kartu bawah tidak digambar dan tombol berdiri sendiri.
- **Ponsel:** satu kolom, maks. 34rem, tepi 16 px; jarak 12 px antarblok, 28 px sebelum bagian baru (lewat `gap`). Sesudah voting, kepala tahap diringkas, dan penunjuk "Baru dibuka" muncul di atas bila isi baru berada di bawah lipatan.
- **Ukuran yang dicek:** proyektor 1024×768, 1280×720, 1600×900, 1920×1080; ponsel 360, 390, lanskap 844×390. Layar pendek (≤ 800 px) mengecilkan bilah bawah supaya peta tetap lega.

## Elevation & Depth

Datar, dengan pelapisan tonal (kertas → permukaan → bingkai). Bayangan hanya untuk tiga hal yang mengambang: kartu masuk, kartu bilah bawah, dan dialog konfirmasi. Tidak ada bayangan dekoratif pada kartu isi.

## Shapes

Sudut lembut dan konsisten: 14 px untuk wilayah proyektor (peta, kartu bagian panel, kartu bawah), 10 px untuk tombol dan baris pilihan proyektor, 12 px untuk kartu dan pilihan di ponsel, 14 px untuk kartu masuk dan dialog. Lencana berbentuk kapsul. Cap tanggal di banner bersudut 4 px dengan bingkai putih, seperti cap stempel.

**The Full Frame Rule.** Kartu tidak pernah memakai garis tebal di satu sisi. Jenis butir dibedakan dengan bingkai penuh kartu bagiannya (rekomendasi: bingkai biru 2 px; terbit kemudian: bingkai putus-putus + lencana) dan label teks.

**The One Card Deep Rule.** Tidak ada kartu di dalam kartu. Butir resmi di dalam kartu bagian berdiri rata dan dipisah garis tipis; baris pilihan di kartu bawah hanya berbingkai tipis, tanpa latar dan bayangan sendiri.

## Components

- **Pita replay:** biru tinta polos, teks putih tebal, cap "REPLAY HISTORIS [tanggal]". Tidak dibangun ulang bila teksnya sama, supaya live region tidak diumumkan berulang.
- **Kartu bagian (proyektor):** permukaan putih, bingkai garis 1 px, sudut 14 px, judul biru tinta 1.05rem. Butir di dalamnya rata, dipisah garis tipis.
- **Butir resmi:** teks resmi verbatim, lalu lembaga · judul sumber, waktu + jenis waktu + catatan waktu, "Diolah" bila ada, dan "Buka sumber resmi".
- **Tombol:** satu tombol utama (biru penuh, putih tebal) per fase, plus "Tutup sesi" berbingkai. Fokus berupa cincin biru 3 px dengan jarak 3 px.
- **Pilihan ponsel:** kartu tinggi ≥ 56 px, huruf A–D berwarna biru. Saat dipilih: latar biru pucat, bingkai biru, `aria-pressed`, dan tanda teks "Pilihanmu". Saat pilihan sedang dikirim, tombol tidak meredup.
- **Hasil:** di panel, batang per pilihan dengan segmen per peran dan rincian ber-swatch. Di bilah bawah, ringkasan per pilihan (huruf + teks, jumlah, batang total). Urutan A–D, tidak pernah diurutkan seperti peringkat.
- **Catatan koneksi:** kotak biru pucat yang menempel di atas layar ponsel, dengan kalimat yang menenangkan dan langkah berikutnya.

- **Label peta:** Noto Sans 18–20 px, tinta gelap dengan halo putih 2 px + blur 0,5 (halo lebih tebal terpotong oleh buffer glyph SDF dan tampak bergaris). Label lapisan selalu di atas semua garis dan isi; zona berbentuk lebih dari satu poligon diberi label sekali.
- **Medan peta:** warna menurut ketinggian (MapLibre `color-relief` dari DEM lokal), dari hijau sawah pucat di dataran rendah, hijau hutan di lereng, zaitun dan cokelat abu di atas 2.300 m, sampai abu pasir di puncak. Saturasi setiap warna paling tinggi 0,4 (diuji), supaya tidak menyerupai warna level MAGMA dan tidak bersaing dengan garis replay biru tinta. Bayangan bukit gaya `igor`, bayangan hijau arang `#2e3a33`, sorot hangat `#fffaf0`. Air `#a3c3d4`. Taman nasional dan tutupan lahan 30%, jalan kecil 50%.
- **Langit:** gradasi CSS di wadah peta `#a8c4dc` ke `#cbdbe6` ke `#e6ebee`, menyambung ke kabut MapLibre `#e6ebee` yang mulai di tengah jalan menuju cakrawala. Lapisan latar basemap dibuat transparan supaya langit terlihat.

## Motion

Hanya saat fase atau tahap berganti: isi muncul dengan geser 6 px + pudar dalam 240–260 ms (ease-out eksponensial), dan batang hasil tumbuh dari kiri dalam 420 ms. Umpan balik tekan 100–150 ms. `prefers-reduced-motion` mematikan semuanya; kamera peta melompat tanpa terbang.

## Do's and Don'ts

**Do**
- Tampilkan teks resmi utuh di kartu berbingkai, dengan sumber dan waktu di bawahnya.
- Buat yang baru dibuka berada di atas atau ditunjuk dengan jelas.
- Tulis teks antarmuka seperti fasilitator yang ramah: pendek, sehari-hari, selalu menyebut langkah berikutnya.
- Dahulukan label teks daripada warna untuk setiap makna.

**Don't**
- Jangan memakai hijau, kuning, oranye, atau merah di luar tampilan level resmi.
- Jangan memakai garis diagonal, kedip, suara, atau getar: itu bahasa peringatan sungguhan.
- Jangan memberi skor, peringkat, benar/salah, konfeti, maskot, atau emoji.
- Jangan mewarnai, menyingkat, atau merangkum teks resmi.
- Jangan memakai garis tebal di satu sisi kartu, teks gradien, atau tema gelap untuk proyektor.
