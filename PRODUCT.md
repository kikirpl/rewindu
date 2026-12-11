# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Fasilitator**: guru, petugas BPBD, relawan, atau perangkat desa yang memandu sesi latihan tatap muka. Memakai laptop yang sekaligus menjadi server, layarnya diproyeksikan ke ruangan (kelas, balai desa, aula). Layar dibaca dari jauh oleh seluruh ruangan, sementara fasilitator menekan satu tombol aksi per langkah.
- **Peserta**: warga, pelajar, guru, perangkat desa, BPBD/relawan. Anonim (hanya peran yang dicatat), bergabung lewat QR atau `/j/<kode>`, memakai ponsel sendiri dengan satu tangan, sering di hotspot atau Wi-Fi laptop yang lemah. Ponsel beragam, kebanyakan Android dan iPhone 2 sampai 4 tahun terakhir (jawaban ketua tim, 11 Des 2026).
- **Admin**: tim pengembang lewat skrip baris perintah. Tidak punya layar web.

## Product Purpose

Rewindu ("putar ulang erupsi, latih keputusan") memutar ulang erupsi Semeru 4 Des 2021 tahap demi tahap dari catatan resmi. Di setiap tahap peserta menjawab "kalau kamu jadi [tokoh] di [lokasi] pada jam ini, apa yang kamu lakukan?", lalu fasilitator membuka hasil per peran, rekomendasi resmi yang berlaku saat itu (verbatim), kewenangan dan panduan, lalu diskusi. Tujuan tunggal: melatih peserta membaca informasi resmi dan memutuskan tindakan. Aplikasi tidak mengajar vulkanologi dan tidak menilai benar-salah.

Sukses berarti peserta selalu tahu sedang di tahap mana, apa yang diminta, dan apa yang terjadi sesudah memilih, dan diskusi berpusat pada selisih antara pilihan mereka dan rekomendasi resmi.

## Positioning

Replay historis dari catatan resmi MAGMA Indonesia, PVMBG dengan aturan "diketahui-pada" yang ditegakkan kode: setiap tahap hanya menampilkan informasi yang benar-benar tersedia pada jam itu, dan semua yang terbit kemudian (angka revisi, data korban) hanya muncul di debrief. Gaya sesinya mirip kuis kelas (kode/QR, timer, grafik langsung), tetapi tanpa skor, tanpa peringkat, dan tanpa kunci jawaban.

## Operating Context

- Sesi tatap muka, satu laptop server di jaringan lokal (hotspot/Wi-Fi), tanpa internet. CSP `'self'`: tanpa CDN, tanpa font daring, tanpa gambar luar.
- Layar fasilitator: peta 3D MapLibre (medan + basemap luring) di kiri, panel konten di kanan, bilah aksi di bawah. Diproyeksikan; ruangan bisa terang (siang, lampu menyala) atau redup.
- Layar peserta: HTML ringan tanpa WebGL, bundle ≤ 150 KB gzip.
- Ketua tim (11 Des 2026) menilai tema gelap yang sekarang terasa generik/"buatan AI" dan meminta alternatif dipertimbangkan.

## Capabilities and Constraints

- Fase sesi: lobi → pembuka → (pengantar → voting → terkunci → hasil → rekomendasi → panduan) × 6 tahap → debrief → ditutup.
- Teks resmi (status, rekomendasi, laporan, siaran pers) tampil verbatim dengan sumber, waktu dan jenis waktunya (terbit/kejadian/periode laporan), serta tautan. Tidak boleh disunting, disingkat, atau diwarnai seperti peringatan.
- Label "ilustrasi", "perkiraan bentuk", "dihitung aplikasi", dan catatan waktu wajib terbaca.
- Banner "REPLAY HISTORIS [tanggal] · bukan status terkini · bukan kanal peringatan resmi PVMBG" dan atribusi "MAGMA Indonesia, PVMBG" ada di setiap layar. Atribusi peta selalu terlihat.
- Warna replay dibedakan dari warna level aktivitas MAGMA (hijau, kuning, oranye, merah): warna itu tidak dipakai untuk banner, aksen, tombol utama, atau grafik hasil. Identitas replay: biru tinta di atas kertas hangat (keputusan ketua tim 12 Des 2026, menggantikan ungu; kuning dan merah ditolak karena warna level Waspada dan Awas).
- Tanpa suara, getar, notifikasi, alarm, skor, peringkat, atau benar/salah. Peran dengan kurang dari 3 peserta digabung ke "Peran lain" oleh server.
- Teks hanya lewat `textContent` (`aturTeks`), tautan hanya http/https (`tautanAman`). Tanpa `innerHTML`.
- Font baru hanya berlisensi terbuka (OFL), di-host sendiri.
- Bahasa antarmuka: Bahasa Indonesia.

## Brand Commitments

- Nama: Rewindu (rewind + edu + windu), subjudul "putar ulang erupsi, latih keputusan".
- Nada: tenang, serius, menghormati korban, tidak menakut-nakuti, tidak bergaya game. Teks antarmuka bicara seperti fasilitator yang ramah: kalimat pendek, bahasa sehari-hari, tanpa jargon teknis.
- Tidak memakai logo PVMBG, Badan Geologi, atau Kementerian ESDM. Tanpa maskot, ilustrasi lucu, konfeti, atau emoji berlebihan.

## Evidence on Hand

- Skenario asli `scenarios/semeru-2021-12-04.json` (pembuka, 6 tahap, debrief) dengan kutipan verbatim MAGMA, BNPB, ESDM.
- Aset peta luring di `data/` (tidak di repo): DEM terrarium, basemap PMTiles, glyph Noto Sans, sprite Protomaps light.
- Tidak ada foto, testimoni, atau data pemakaian. Jangan dikarang.

## Product Principles

1. Data resmi tampil apa adanya; antarmuka buatan kita yang melayani, bukan sebaliknya.
2. Selalu jelas ini latihan dari masa lalu, bukan peringatan hari ini.
3. Peserta tidak pernah bingung atau sendirian: setiap layar menyatakan di mana mereka, apa yang diminta, dan apa yang terjadi berikutnya.
4. Hormat pada peristiwa nyata dengan korban: tenang, tanpa sensasi, tanpa gamifikasi.
5. Ringan dan luring: harus jalan di hotspot lemah tanpa internet.

## Accessibility & Inclusion

- Target WCAG 2.2 AA: kontras teks ≥ 4.5:1, target sentuh ≥ 44×44 px, fokus keyboard terlihat, `prefers-reduced-motion` dihormati.
- Layar proyektor harus terbaca dari belakang ruangan.
- Pembaca layar: perubahan fase dan sisa waktu diumumkan secukupnya, tanpa membanjiri.
