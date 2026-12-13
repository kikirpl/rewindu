# Rewindu

**Putar ulang erupsi, latih keputusan.**

Rewindu adalah platform latihan kesiapsiagaan gunung api untuk sesi tatap muka. Erupsi nyata diputar ulang tahap demi tahap dari catatan resmi. Fasilitator menayangkan peta 3D di proyektor, peserta memilih tindakan lewat ponsel, lalu fasilitator membuka rekomendasi resmi yang berlaku pada jam itu untuk didiskusikan. Skenario pertama: erupsi Semeru, 4 Desember 2021.

> Rewindu menampilkan **replay historis**. Rewindu bukan status gunung api terkini, tidak memprakirakan status, dan **bukan kanal peringatan resmi PVMBG**. Sumber data: MAGMA Indonesia, PVMBG.

Dibuat untuk MAGMA API Hackathon 2026 (PVMBG).

## Daftar isi

1. [Masalah yang ingin diselesaikan](#masalah-yang-ingin-diselesaikan)
2. [Fitur utama](#fitur-utama)
3. [Cara menggunakan Rewindu dari awal sampai selesai](#cara-menggunakan-rewindu-dari-awal-sampai-selesai)
   - [A. Persiapan sekali di laptop server](#a-persiapan-sekali-di-laptop-server)
   - [B. Sebelum setiap sesi](#b-sebelum-setiap-sesi)
   - [C. Masuk dan membuat sesi (fasilitator)](#c-masuk-dan-membuat-sesi-fasilitator)
   - [D. Peserta bergabung lewat ponsel](#d-peserta-bergabung-lewat-ponsel)
   - [E. Menjalankan sesi tahap demi tahap](#e-menjalankan-sesi-tahap-demi-tahap)
   - [F. Debrief, unduh hasil, dan menutup sesi](#f-debrief-unduh-hasil-dan-menutup-sesi)
   - [G. Bila ada masalah](#g-bila-ada-masalah)
4. [Pemanfaatan API MAGMA](#pemanfaatan-api-magma)
5. [Teknologi](#teknologi)
6. [Repositori dan dokumen](#repositori-dan-dokumen)

## Masalah yang ingin diselesaikan

Informasi resmi gunung api (tingkat aktivitas, laporan aktivitas, rekomendasi jarak aman) sudah terbit di MAGMA Indonesia, tetapi latihan membaca informasi itu lalu memutuskan tindakan jarang dilakukan bersama warga, pelajar, perangkat desa, dan relawan. Rewindu memakai kejadian nyata supaya peserta berlatih dengan informasi yang benar-benar tersedia saat itu, tanpa melihat apa yang baru diketahui kemudian, lalu membandingkan pilihannya dengan rekomendasi resmi dan pembagian kewenangan (PVMBG memberi rekomendasi teknis; pemerintah daerah/BPBD memerintahkan evakuasi).

## Fitur utama

- **Sesi gaya kuis tanpa skor.** Fasilitator membuat sesi, peserta bergabung dengan memindai QR tanpa akun (hanya memilih peran: warga, pelajar, guru, perangkat desa, BPBD/relawan, lainnya). Setiap tahap: situasi → voting dengan timer → hasil per peran → rekomendasi resmi → kewenangan dan cara bersiap → diskusi. Tidak ada poin dan tidak ada papan peringkat.
- **Tanpa hindsight.** Setiap butir informasi punya waktu terbit (`diketahuiPada`). Server hanya menampilkan butir yang sudah terbit pada jam tahap itu. Angka revisi, perubahan status sesudahnya, dan data korban hanya muncul di debrief dengan label "terbit kemudian". Aturan ini ditegakkan validator dan tes otomatis.
- **Data resmi apa adanya.** Status dan rekomendasi disalin verbatim dari MAGMA, lengkap dengan sumber, waktu terbit, jenis waktunya (terbit/kejadian/periode laporan), dan tautan ke record asli. Informasi lembaga lain (BNPB, Kementerian ESDM) diberi label lembaganya sendiri.
- **Peta 3D luring.** Medan Semeru, zona rekomendasi, dan alur sungai digambar MapLibre dari aset yang disimpan di laptop. Geometri buatan aplikasi berlabel "ilustrasi" atau "perkiraan bentuk", dan jarak berlabel "dihitung aplikasi".
- **Panel status gunung terpisah.** Data cache MAGMA terakhir beserta waktu pengambilannya; diberi lencana "mungkin kedaluwarsa" bila lewat TTL, dan "pembaruan tidak tersedia" bila tanpa kredensial.
- **Ekspor hasil** CSV/JSON (jumlah per pilihan per peran, tanpa data pribadi). Peran dengan kurang dari 3 peserta digabung ke "Peran lain".

Satu laptop menjadi server; peserta tersambung lewat hotspot atau Wi-Fi yang sama. Tidak perlu hosting dan tidak perlu internet saat sesi berjalan.

## Cara menggunakan Rewindu dari awal sampai selesai

Ada tiga peran orang dalam pemakaian Rewindu:

| Peran | Siapa | Memakai apa |
|---|---|---|
| **Admin** | Orang yang menyiapkan laptop server (biasanya ketua tim) | Terminal di laptop server, perintah `npm run admin -- …` |
| **Fasilitator** | Orang yang memandu sesi di depan ruangan | Browser di laptop, halaman `/fasil`, ditayangkan ke proyektor |
| **Peserta** | Warga, pelajar, guru, perangkat desa, relawan | Browser di ponsel, halaman `/j/<kode-ruang>` |

Admin dan fasilitator boleh orang yang sama.

### A. Persiapan sekali di laptop server

Langkah ini cukup dikerjakan sekali per laptop.

**1. Pasang Node.js.** Syarat: Node.js 22.13 atau lebih baru (disarankan LTS terbaru). Tidak perlu compiler atau Visual Studio.

**2. Ambil kode, pasang, build, dan uji.**

```bash
git clone https://github.com/kikirpl/rewindu.git
cd rewindu
npm install
npm run build
npm test
```

`npm test` harus lulus semua. Node bisa mencetak `ExperimentalWarning: SQLite is an experimental feature`; itu peringatan status API dari Node dan aman diabaikan.

**3. Buat berkas `.env`.** Salin `.env.example` menjadi `.env`. Isi bawaannya sudah cukup (port 3000, basis data di `data/app.db`, skenario di `scenarios/`).

- Kredensial MAGMA (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`) **hanya** diisi di laptop server, tidak pernah di-commit, dan tidak pernah dibagikan ke luar tim.
- **Aplikasi berjalan penuh tanpa kredensial.** Replay dibaca dari berkas skenario. Tanpa kredensial, panel status gunung hanya menampilkan lencana "pembaruan tidak tersedia".

**4. Unduh aset peta (butuh internet, sekali saja).** Ikuti [`tools/extract-basemap.md`](tools/extract-basemap.md). Perintah utamanya:

```bash
npx tsx tools/fetch-dem-tiles.ts
```

Ubin elevasi disimpan di `data/` (tidak masuk git). Tanpa aset ini peta tetap tampil, tetapi datar.

**5. Periksa dan terbitkan skenario.**

```bash
npm run admin -- validate --id semeru-2021-12-04     # harus LOLOS
npm run admin -- publish --id semeru-2021-12-04      # terbitkan ke basis data
```

Bila `validate` tidak LOLOS, pesan galatnya menyebut butir mana yang salah. Skenario yang belum diterbitkan tidak muncul di layar fasilitator.

**6. Buat kode akses fasilitator.**

```bash
npm run admin -- code:create --label "Fasilitator 1" --hari 7
```

Kode akses **hanya tampil sekali**. Catat dan berikan ke fasilitator. Perintah lain:

```bash
npm run admin -- code:list                  # lihat nomor, label, dan status setiap kode (isi kodenya tidak ditampilkan)
npm run admin -- code:revoke --id <nomor>   # cabut kode yang bocor atau tidak dipakai lagi
```

**7. (Opsional) Isi panel status gunung dari MAGMA.** Hanya bila kredensial ada di `.env`, dan hanya dijalankan admin di laptop server sesuai [`docs/PANDUAN_DATA_MAGMA.md`](docs/PANDUAN_DATA_MAGMA.md):

```bash
npm run admin -- status:refresh --kode SMR
```

Login ke MAGMA dibatasi satu kali per jam. Bila muncul "login berikutnya diizinkan pukul …", tunggu; jangan mengulang perintah berkali-kali.

### B. Sebelum setiap sesi

Kerjakan sekitar 15 menit sebelum peserta datang.

1. **Nyalakan jaringan.** Aktifkan hotspot di laptop atau ponsel, atau pakai Wi-Fi ruangan. Laptop server dan semua ponsel peserta harus tersambung ke jaringan yang sama.
2. **Jalankan server** di folder repo:

   ```bash
   npm start
   ```

   Server mendengarkan di port 3000. Bila Windows bertanya soal firewall, izinkan untuk **jaringan privat**. Biarkan jendela terminal ini terbuka selama sesi.
3. **Cari alamat IP laptop.** Jalankan `ipconfig` di Command Prompt, lalu catat "IPv4 Address" milik adaptor Wi-Fi/hotspot, misalnya `192.168.137.1`.
4. **Buka layar fasilitator** di browser laptop: `http://<alamat-IP-laptop>:3000/fasil`, misalnya `http://192.168.137.1:3000/fasil`.
   Jangan memakai `localhost`. QR di lobi berisi alamat yang sama dengan alamat di browser, dan ponsel tidak bisa membuka `localhost` milik laptop. Bila terbuka lewat `localhost`, layar lobi menampilkan peringatan.
5. **Sambungkan proyektor** dan tayangkan jendela browser itu. Mode layar penuh (F11) membuat peta lebih besar.

Bila skenario baru saja diterbitkan ulang dengan `publish`, hentikan server (Ctrl+C) lalu jalankan `npm start` lagi. Isi skenario dimuat sekali per proses server.

### C. Masuk dan membuat sesi (fasilitator)

1. **Masuk.** Layar pertama berjudul "Masuk sebagai fasilitator". Ketik kode akses dari admin di kolom "Kode akses dari admin", lalu tekan **Masuk**.
   - Lebih dari lima percobaan masuk dalam satu menit membuat layar meminta menunggu satu menit.
   - Waktu masuk berlaku paling lama 8 jam. Setelah itu layar meminta kode akses lagi.
2. **Pilih skenario.** Layar "Pilih skenario" menampilkan:
   - tombol **Buat sesi baru: Semeru, 4 Des 2021 (6 tahap)**;
   - tombol **Lanjutkan sesi ruang XXXXXX** bila browser ini pernah membuka sesi yang belum selesai (misalnya setelah halaman tidak sengaja dimuat ulang);
   - kotak status Semeru menurut cache MAGMA. Kotak ini terpisah dari replay dan bukan status terkini.
3. Tekan **Buat sesi baru**. Rewindu membuat ruang dengan kode enam karakter dan langsung membuka dasbor sesi di fase **lobi**.

### D. Peserta bergabung lewat ponsel

Di fase lobi, peta di dasbor tertutup layar sambutan berisi **QR**, **kode ruang** besar, dan tiga langkah gabung. Jumlah peserta yang sudah bergabung bertambah otomatis.

Yang dilakukan peserta:

1. Sambungkan ponsel ke Wi-Fi atau hotspot yang sama dengan laptop.
2. Pindai QR di layar depan dengan kamera ponsel. Bila tidak bisa memindai, ketik alamatnya di browser: `http://<alamat-IP-laptop>:3000/j/<kode-ruang>`.
3. Pilih peran: warga, pelajar, guru, perangkat desa, BPBD/relawan, atau lainnya. Tidak ada nama, akun, atau data pribadi.
4. Tunggu. Ponsel menampilkan "Kamu sudah masuk. Tunggu fasilitator memulai sesi ya."

Satu ruang menampung sampai 60 peserta. Peserta yang terlambat tetap bisa bergabung selama sesi belum ditutup.

### E. Menjalankan sesi tahap demi tahap

**Susunan dasbor fasilitator:**

| Bagian | Isi |
|---|---|
| Bilah atas | Merek **REWINDU / VOLCANIC LEARNING**, nama gunung dan tanggal kejadian, status sesi, kode ruang, tombol **Tutup sesi**, serta angka PARTICIPANTS, RESPONSES, dan TIMELINE |
| Simulation environment (kiri) | Peta 3D medan Semeru dengan lapisan tahap ini. Tombol lapisan di bawah peta bisa menyembunyikan atau memunculkan zona, alur sungai, dan titik lokasi. Di bawahnya ada linimasa tahap; jam tahap hanya muncul untuk tahap yang sudah dicapai |
| Panel kanan | Kartu informasi resmi yang sudah terbit pada jam tahap itu, lengkap dengan sumber, waktu terbit, dan tautan. Rekomendasi resmi dan kewenangan muncul di sini setelah dibuka |
| Decision point (bawah) | Lima langkah tahap (Situasi, Voting, Hasil, Rekomendasi resmi, Kewenangan), situasi tahap (siapa "kamu", lokasi dan jaraknya dari puncak, status resmi saat itu), pertanyaan, pilihan jawaban, progres jawaban, dan satu kalimat petunjuk tentang tombol yang perlu ditekan berikutnya |
| Dua tombol besar | **REVEAL RESULTS** dan **CONTINUE**. Keterangan kecil di bawah setiap tombol menyebut apa yang akan terjadi bila ditekan |

Untuk menjalankan sesi, cukup ikuti kalimat petunjuk di dasbor. Urutannya:

| Fase | Yang terlihat | Yang dilakukan fasilitator | Tombol berikutnya |
|---|---|---|---|
| Lobi | QR dan kode ruang | Tunggu peserta bergabung | **CONTINUE** (Mulai sesi) |
| Pembuka | Status gunung saat itu dan rekomendasi yang berlaku di panel kanan, zona di peta | Bacakan bahwa ini replay kejadian nyata, tanpa jawaban benar atau salah, tanpa skor | **CONTINUE** (Mulai tahap 1) |
| 1. Situasi | Jam tahap, tokoh, lokasi, kartu informasi yang sudah terbit | Bacakan situasinya. Sebut sumber dan waktu terbit setiap kartu | **CONTINUE** (Buka voting) |
| 2. Voting | Timer 60 detik; ponsel peserta menampilkan pilihan | Jangan mengomentari pilihan. Hitungan suara dan progres jawaban bergerak langsung | **REVEAL RESULTS** bila semua sudah menjawab atau waktu habis |
| 3. Hasil | Batang jumlah per pilihan, pilihan terbanyak ditandai MOST SELECTED, rincian per peran | Bacakan angkanya saja, tanpa menilai | **CONTINUE** (Buka rekomendasi resmi) |
| 4. Rekomendasi resmi | Rekomendasi resmi yang berlaku pada jam itu, verbatim, di panel kanan dan di ponsel | Bandingkan pilihan peserta dengan rekomendasi | **CONTINUE** (Buka kewenangan dan cara bersiap) |
| 5. Kewenangan | Siapa yang berwenang dan kutipan panduan (Permen ESDM 15/2011) | Jelaskan bahwa PVMBG memberi rekomendasi teknis dan pemerintah daerah memerintahkan evakuasi, lalu ajak diskusi | **CONTINUE** (Lanjut ke tahap berikutnya) |

Langkah 1 sampai 5 berulang untuk keenam tahap. Satu tahap sekitar 5 menit; satu sesi penuh sekitar 40–45 menit.

Catatan:

- Peserta boleh mengganti pilihannya selama voting masih terbuka. Setelah waktu habis atau voting dikunci, pilihan tidak bisa diubah.
- **REVEAL RESULTS** saat voting masih berjalan langsung mengunci voting lalu membuka hasil.
- Tombol menjadi tidak aktif sesaat setelah ditekan sampai server menjawab. Tidak perlu menekan berkali-kali.
- Tahap 2 sengaja tanpa informasi baru, karena laporan terbaru pada jam itu masih laporan 3 Des. Tahap 3 dan 4 menampilkan kejadian yang dicatat pada jam itu tetapi baru terbit sore hari; sebutkan waktu terbitnya.
- Naskah satu halaman untuk fasilitator, termasuk kalimat pembuka dan checklist netralitas: [`docs/PANDUAN_FASILITATOR.md`](docs/PANDUAN_FASILITATOR.md).

### F. Debrief, unduh hasil, dan menutup sesi

1. Setelah tahap 6, tombol **CONTINUE** berketerangan "Lanjut ke debrief".
2. **Debrief.** Panel kanan menampilkan butir yang baru terbit sesudahnya dengan label "terbit kemudian": angka jarak luncur yang direvisi, perubahan status, peta KRB 2022, serta lokasi pencarian dan data korban dari BNPB. Peta menampilkan jalur dan titik lokasinya. Tekankan bahwa semua ini **belum diketahui** pada 4 Des. Ponsel peserta menampilkan ringkasan pilihannya sendiri di setiap tahap.
3. **Unduh hasil.** Di bilah bawah layar ada tautan **Unduh hasil (CSV)** dan **Unduh hasil (JSON)**. Isinya jumlah pilihan per tahap per peran, termasuk yang tidak menjawab, tanpa data pribadi.
4. **Tutup sesi.** Tekan **Tutup sesi** di bilah atas, lalu **Ya, tutup sesi** di dialog konfirmasi. Peserta tidak bisa memilih lagi, dan ponsel mereka menampilkan pesan bahwa sesi sudah selesai. Hasil tetap bisa diunduh setelah sesi ditutup.
5. Hentikan server dengan Ctrl+C di terminal bila tidak ada sesi lagi.

Kalimat penutup yang disarankan: "Informasi resmi terkini selalu ada di MAGMA Indonesia dan kanal PVMBG. Ikuti rekomendasi PVMBG dan arahan pemerintah daerah atau BPBD setempat."

### G. Bila ada masalah

| Gejala | Penyebab dan jalan keluar |
|---|---|
| Ponsel tidak bisa membuka QR | Ponsel belum di jaringan yang sama, layar fasil dibuka lewat `localhost`, atau firewall Windows memblokir. Buka `/fasil` lewat alamat IP laptop dan izinkan Node.js di firewall untuk jaringan privat |
| "Kode akses ini tidak bisa dipakai" | Salah ketik, sudah kedaluwarsa, atau sudah dicabut. Admin membuat kode baru dengan `code:create` |
| "Belum ada skenario yang diterbitkan" | Admin menjalankan `npm run admin -- publish --id semeru-2021-12-04`, lalu menjalankan ulang server |
| Halaman fasil tidak sengaja dimuat ulang atau ditutup | Buka lagi `/fasil`, lalu tekan **Lanjutkan sesi ruang XXXXXX**. Sesi dan suara tersimpan di server |
| "Koneksi ke server terputus" | Wi-Fi putus sebentar atau server dijalankan ulang. Layar menyambung lagi sendiri; ponsel peserta juga |
| Peta datar atau tidak muncul | Aset peta belum diunduh (lihat A.4), atau browser tidak mendukung WebGL. Sesi tetap bisa berjalan tanpa peta |
| "Tombol ditekan terlalu cepat" | Tunggu sebentar, lalu tekan sekali lagi |

## Pemanfaatan API MAGMA

Semua panggilan dilakukan dari backend lewat CLI admin, maksimal satu login per jam, token disimpan dan dipakai ulang, dengan batas laju dan `Retry-After` dihormati. Replay **selalu** dibaca dari snapshot dan berkas skenario, tidak memanggil API saat sesi berjalan.

| Data MAGMA | Dipakai untuk |
|---|---|
| VAR (laporan aktivitas 24 jam dan 6 jam) | Status Level II, rekomendasi yang berlaku, dan catatan kegempaan per hari di setiap tahap |
| VEN (informasi letusan) | Kejadian 4 Des 14.50 dan 23.59, kolom abu 5 Des 05.03, status Level III di debrief |
| Daftar gunung api | Panel status gunung (cache) |

Rincian endpoint, hasil penarikan, dan keputusan go/no-go: [`docs/API_MAGMA.md`](docs/API_MAGMA.md).

## Teknologi

TypeScript, Node.js (≥ 22.13, `node:sqlite` bawaan), Fastify, Socket.IO, zod, Vite, MapLibre GL JS, PMTiles/Protomaps, Turf. Semua komponen open source; daftar nama, versi, sumber, dan lisensi: [`docs/KOMPONEN.md`](docs/KOMPONEN.md), [`docs/DATA_LICENSES.md`](docs/DATA_LICENSES.md), SBOM [`docs/sbom.json`](docs/sbom.json), audit [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md).

Perintah pengembang:

```bash
npm install
npm run build          # shared harus ter-build sebelum server
npm test               # semua workspace
npm run admin -- <perintah>   # CLI admin
```

## Repositori dan dokumen

- Repositori: <https://github.com/kikirpl/rewindu> (privat selama lomba)
- Naskah fasilitator: [`docs/PANDUAN_FASILITATOR.md`](docs/PANDUAN_FASILITATOR.md); panduan demo untuk juri: [`docs/PANDUAN_DEMO_JURI.md`](docs/PANDUAN_DEMO_JURI.md); penarikan data MAGMA: [`docs/PANDUAN_DATA_MAGMA.md`](docs/PANDUAN_DATA_MAGMA.md)
- Prinsip proyek: [`.specify/memory/constitution.md`](.specify/memory/constitution.md); spesifikasi, rencana, dan task: [`specs/001-replay-erupsi/`](specs/001-replay-erupsi/)
- Penjelasan per task untuk juri: [`docs/tasks/`](docs/tasks/)
- Progres dan keputusan: [`PROGRESS.md`](PROGRESS.md)
- Pemakaian asisten AI: [`docs/AI_USAGE.md`](docs/AI_USAGE.md)
