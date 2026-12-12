# Panduan demo di depan juri

Pegangan tim untuk menjalankan dan menjelaskan Rewindu saat presentasi. Isinya: apa yang dialami pengguna dari awal sampai akhir sesi, apa yang diklik, apa yang muncul di proyektor dan di ponsel, dan apa yang perlu dikatakan. Naskah sesi lengkap untuk fasilitator ada di [`PANDUAN_FASILITATOR.md`](PANDUAN_FASILITATOR.md).

## Rewindu dalam satu napas

Rewindu memutar ulang erupsi Semeru 4 Desember 2021 tahap demi tahap, memakai informasi resmi yang benar-benar sudah terbit pada jam itu. Fasilitator menayangkan peta 3D di proyektor. Peserta memilih tindakan lewat ponsel tanpa akun dan tanpa skor. Sesudah itu, pilihan seisi ruangan disandingkan dengan rekomendasi resmi PVMBG yang berlaku saat itu, lalu dibahas siapa yang berwenang bertindak.

Kalimat pembuka yang bisa dipakai di depan juri:

> "Informasi resmi gunung api sudah ada di MAGMA. Yang jarang dilatih adalah membacanya lalu memutuskan. Rewindu melatih itu dengan kejadian nyata, dan peserta hanya melihat apa yang sudah diketahui pada jam itu."

Yang perlu ditegaskan sejak awal: Rewindu adalah replay historis. Rewindu tidak menampilkan status terkini, tidak memprakirakan apa pun, dan bukan kanal peringatan resmi PVMBG. Banner biru di atas setiap layar menyatakan hal yang sama.

## Siapa memakai apa

Ada tiga peran. Admin menyiapkan data lewat terminal: mengambil snapshot API MAGMA, menerbitkan skenario, dan membuat kode akses. Fasilitator memandu sesi dari laptop yang tersambung ke proyektor, di alamat `/fasil`. Peserta ikut dari ponsel masing-masing dengan memindai QR, tanpa akun dan tanpa nama.

Satu laptop menjadi server untuk semuanya. Ponsel peserta tersambung lewat hotspot atau Wi-Fi yang sama, jadi sesi tetap jalan tanpa internet.

## Persiapan sebelum demo

Lakukan sehari sebelumnya, lalu ulangi singkat 15 menit sebelum tampil.

1. Di folder Rewindu, jalankan `npm install` lalu `npm run build`, kemudian `npm test`. Semua tes harus lulus (saat ini 421).
2. Pastikan skenario sudah terbit: `npm run admin -- validate --id semeru-2021-12-04` harus LOLOS. Kalau skenario belum pernah diterbitkan, jalankan `npm run admin -- publish --id semeru-2021-12-04`.
3. Buat kode akses untuk hari demo: `npm run admin -- code:create --label "Demo juri" --hari 2`. Kodenya hanya tampil sekali, jadi tulis di kertas.
4. Nyalakan hotspot dari ponsel salah satu anggota, atau pakai Wi-Fi ruangan. Sambungkan laptop ke jaringan itu.
5. Jalankan `npm start`. Bila Windows bertanya soal firewall, izinkan untuk jaringan privat.
6. Cari alamat IP laptop dengan `ipconfig` (baris IPv4), lalu buka `http://<IP-laptop>:3000/fasil` di browser. Jangan pakai `localhost`, karena QR-nya akan menunjuk ke ponsel itu sendiri. Layar lobi akan memperingatkan bila ini terjadi.
7. Tekan F11 supaya browser memenuhi layar proyektor.
8. Siapkan dua atau tiga ponsel anggota tim sebagai peserta. Lebih baik lagi kalau juri diajak memindai QR dengan ponselnya sendiri.

Panel "Status Semeru menurut cache MAGMA" di layar pilih skenario menampilkan data cache terakhir beserta waktu ambilnya. Kalau ingin datanya baru, ketua tim menjalankan `npm run admin -- status:refresh --kode SMR` sekali di laptop server sebelum hari demo. Perintah ini login ke MAGMA, dan login dibatasi satu kali per jam, jadi jangan diulang-ulang. Kalau tidak dijalankan, panel tetap tampil dengan lencana "mungkin kedaluwarsa" atau "pembaruan tidak tersedia". Lencana itu justru contoh bagus untuk juri, karena menunjukkan aturan cache dipatuhi.

## Alur pengalaman pengguna, langkah demi langkah

Durasi sesi penuh 40 sampai 45 menit. Untuk juri, pakai versi singkat 8 sampai 10 menit: jalankan tahap 1 dengan lengkap, tahap 3 untuk menunjukkan aturan waktu terbit, lalu lewati tahap lain dengan cepat dan tutup di debrief.

### 1. Masuk sebagai fasilitator

Layar pertama meminta "Kode akses dari admin". Ketik kode yang sudah disiapkan, lalu klik Masuk.

Yang bisa dikatakan: fasilitator tidak perlu akun. Kode akses dibuat admin lewat terminal, punya masa berlaku, dan bisa dicabut. Percobaan yang terlalu banyak ditahan sementara.

### 2. Pilih skenario

Layar ini berisi tombol "Buat sesi baru: Semeru, 4 Des 2021 (6 tahap)" dan panel status gunung dari cache MAGMA.

Tunjuk panel status kepada juri. Datanya berasal dari API MAGMA, waktu pengambilannya tertulis, dan panel ini terpisah dari replay. Klik tombol buat sesi.

### 3. Lobi: peserta bergabung

Proyektor menampilkan QR besar, kode ruang enam huruf, dan tiga langkah gabung. Peserta memindai QR, lalu ponselnya meminta "Pilih peranmu": Warga, Pelajar, Guru/Pendidik, Perangkat desa, BPBD/Relawan, atau Lainnya. Sesudah memilih peran, ponsel menampilkan "Cara ikut sesi ini" dan meminta peserta menunggu fasilitator.

Jumlah peserta yang sudah bergabung bertambah di proyektor. Peran hanya dipakai untuk mengelompokkan hasil, dan tidak ada nama atau data pribadi yang diminta. Peran yang pesertanya kurang dari tiga digabung menjadi "Peran lain", supaya tidak ada orang yang bisa dikenali dari pilihannya.

Klik "Mulai sesi".

### 4. Pembuka

Panel kanan menampilkan status gunung dan rekomendasi resmi yang berlaku Sabtu pagi itu, kata per kata dari MAGMA, dengan sumber, waktu terbit, dan tautan "Buka sumber resmi". Peta menampilkan zona rekomendasi berlabel "perkiraan bentuk".

Yang bisa dikatakan: teks resmi tidak kami sunting sedikit pun. Setiap butir menyebut lembaganya dan kapan ia terbit. Bentuk zona di peta adalah gambaran aplikasi, jadi labelnya "perkiraan bentuk", bukan peta resmi.

Klik "Mulai tahap 1".

### 5. Satu tahap lengkap (pakai tahap 1)

Tahap 1 berlatar Sabtu pagi, 06.00 WIB. Tokohnya penambang pasir di alur Besuk Kobokan. Setiap tahap berjalan dengan urutan yang sama.

1. **Pengantar.** Bilah bawah menampilkan "Dalam cerita ini kamu: …", lokasi, jarak dari puncak berlabel "dihitung aplikasi", pertanyaan, dan pilihan A sampai D. Panel kanan menampilkan yang sudah terjadi dan informasi yang sudah ada sampai jam itu. Peta terbang ke lokasi tokoh.
2. **Buka voting.** Ponsel peserta menampilkan pilihan dan hitung mundur. Setelah memilih, ponsel menulis "Pilihanmu sudah terkirim. Masih bisa diganti sampai waktu habis." Proyektor hanya menampilkan berapa orang yang sudah memilih, bukan isi pilihannya.
3. **Kunci voting.** Pilihan tidak bisa diubah lagi. Penguncian dilakukan server, jadi jam ponsel yang meleset tidak berpengaruh.
4. **Buka hasil.** Batang per pilihan, diwarnai per peran, termasuk yang tidak menjawab. Tidak ada tanda benar atau salah.
5. **Buka rekomendasi resmi.** Rekomendasi yang berlaku saat itu muncul di panel kanan dan di ponsel. Ringkasan pilihan ruangan tetap terlihat di bawah, jadi keduanya bisa dibandingkan.
6. **Buka kewenangan dan cara bersiap.** Siapa memberi rekomendasi teknis (PVMBG) dan siapa memerintahkan evakuasi (pemerintah daerah atau BPBD), beserta kutipan Permen ESDM 15/2011. Pertanyaan diskusi muncul di sini.
7. **Lanjut ke tahap 2.**

Yang bisa dikatakan saat hasil dibuka: "Kami tidak memberi skor karena ini bukan ujian. Yang dibahas adalah selisih antara pilihan dan rekomendasi, bukan siapa yang salah."

### 6. Tahap 3: aturan waktu terbit

Tahap 3 berlatar Sabtu 14.47 sampai 14.50 WIB. Tokohnya warga yang sedang di rumah di Dusun Curah Kobokan. Di sini juri bisa melihat bahwa setiap kartu informasi mencantumkan dua waktu: kapan kejadiannya dicatat dan kapan informasinya terbit.

Yang bisa dikatakan: "Ada kejadian yang dicatat pada jam itu, tetapi laporannya baru terbit sore hari. Aplikasi menampilkan keduanya, supaya peserta paham bahwa orang di lokasi belum tentu sudah menerima informasinya." Server hanya mengirim butir yang sudah terbit pada jam tahap itu. Aturan ini diuji otomatis, jadi tidak bergantung pada ketelitian fasilitator.

Tahap 2 sengaja tanpa informasi baru, karena laporan terbaru pada jam itu masih laporan 3 Desember. Tahap 4 sampai 6 bisa dilewati cepat: buka voting, kunci, buka hasil, buka rekomendasi, buka kewenangan, lalu lanjut.

### 7. Debrief

Klik "Lanjut ke debrief" sesudah tahap 6. Panel kanan dimulai dengan "Yang baru terbit sesudahnya": angka jarak luncur yang direvisi, perubahan status pada 16 Desember, dan data BNPB. Setiap butir berlencana "Terbit kemudian" dan menyebut tanggal terbitnya.

Yang bisa dikatakan: angka-angka ini belum diketahui siapa pun pada 4 Desember, jadi baru ditampilkan di akhir. Inilah yang kami maksud dengan replay tanpa hindsight.

Di ponsel, peserta melihat ringkasan pilihannya per tahap, disandingkan dengan rekomendasi resmi pada jam itu dan tautan ke sumbernya.

### 8. Unduh hasil dan tutup

Tombol "Unduh hasil (CSV)" dan "Unduh hasil (JSON)" berisi jumlah per pilihan per peran, tanpa data pribadi. Klik "Tutup sesi" lalu konfirmasi. Ponsel peserta menampilkan "Sesi sudah selesai" dan kalimat penutup.

Kalimat penutup untuk juri: "Informasi resmi terkini selalu ada di MAGMA Indonesia dan kanal PVMBG. Rewindu dipakai untuk berlatih membacanya, bukan untuk menggantikannya."

## Mengaitkan demo dengan kriteria penilaian

| Kriteria (bobot) | Yang ditunjukkan |
|---|---|
| Relevansi dan dampak terhadap ketangguhan masyarakat (25%) | Peserta berlatih membaca informasi resmi dan memutuskan, dengan peran nyata: warga, pelajar, guru, perangkat desa, relawan. Diskusi kewenangan PVMBG dan pemerintah daerah ada di setiap tahap. Cukup satu laptop dan hotspot, jadi bisa dipakai di balai desa atau sekolah. |
| Inovasi dan kreativitas (20%) | Replay kejadian nyata dengan aturan waktu terbit yang ditegakkan kode. Peta 3D luring. Hasil dipecah per peran tanpa skor. |
| Pemanfaatan dan integrasi API MAGMA (20%) | VAR untuk status dan rekomendasi per hari, VEN untuk kejadian letusan, daftar gunung api untuk panel status. Semua diambil lewat CLI admin di backend dan disimpan sebagai snapshot. Rinciannya di [`API_MAGMA.md`](API_MAGMA.md). |
| Fungsionalitas dan kualitas teknis (20%, keamanan 7% di dalamnya) | 421 tes otomatis. Audit dependensi 0 kerentanan. Kredensial hanya di `.env` laptop server. Teks hanya dirender sebagai teks. CSP membatasi sumber ke server sendiri, dengan satu pengecualian untuk peta dasar cadangan OpenFreeMap. Tidak ada fitur unggah berkas. |
| Keberlanjutan dan potensi pengembangan (15%) | Skenario baru cukup berupa berkas JSON yang dicek validator (`validate`) lalu diterbitkan (`publish`). Gunung dan kejadian lain bisa ditambah tanpa mengubah kode. Semua komponen open source dan tercatat lisensinya. |

## Pertanyaan yang mungkin diajukan juri

**Kenapa tidak ada skor atau jawaban benar?**
Keputusan di lapangan bergantung pada posisi dan informasi yang dimiliki saat itu. Kami ingin peserta membandingkan pilihannya dengan rekomendasi resmi lalu berdiskusi, bukan berlomba. Skor juga bisa membuat peserta menganggap rekomendasi resmi sebagai kunci jawaban kuis.

**Apakah aplikasi memanggil API MAGMA saat sesi berjalan?**
Tidak. Data diambil lebih dulu lewat CLI admin, maksimal satu login per jam, token disimpan dan dipakai ulang. Saat sesi, replay dibaca dari snapshot dan berkas skenario. Karena itu sesi tetap jalan tanpa internet dan tidak membebani API.

**Bagaimana memastikan peserta tidak melihat informasi yang belum terbit?**
Setiap butir informasi menyimpan waktu terbitnya. Server menyaring butir berdasarkan jam tahap sebelum mengirimnya ke layar. Validator menolak skenario yang melanggar aturan ini, dan ada tes otomatis untuknya. Layar fasilitator juga menahan rekomendasi sampai fasenya tiba.

**Status yang ditampilkan sesuai sumber resmi?**
Ya. Status dan rekomendasi disalin kata per kata dari laporan MAGMA, lengkap dengan sumber, waktu terbit, dan tautan ke record aslinya. Kami tidak menafsirkan ulang atau memprakirakan status. Bila ada teks yang kami olah, misalnya label level dari kode status, ada catatan "Diolah" yang menjelaskan caranya.

**Bagaimana dengan data pribadi peserta?**
Peserta tidak memasukkan nama. Yang disimpan hanya peran dan pilihan. Peran dengan kurang dari tiga peserta digabung ke "Peran lain" di layar dan di berkas ekspor.

**Bagaimana kalau ingin menambah gunung lain?**
Buat berkas skenario baru dari snapshot MAGMA gunung itu, jalankan `validate` sampai lolos, lalu `publish`. Layar fasilitator dan ponsel tidak perlu diubah.

**Bagaimana pemakaian AI dalam pengembangan?**
Semuanya dicatat di [`AI_USAGE.md`](AI_USAGE.md), per task, termasuk alat dan modelnya. Setiap task dikerjakan dengan tes lebih dulu, dan setiap anggota tim harus bisa menjelaskan bagian kodenya. Penjelasan per task ada di [`docs/tasks/`](tasks/).

## Kalau ada masalah saat demo

| Gejala | Penyebab dan cara mengatasi |
|---|---|
| Browser menampilkan `Route GET:/ not found` | Alamatnya kurang `/fasil`. Buka `http://<IP-laptop>:3000/fasil`. |
| Lobi memperingatkan soal localhost | Layar dibuka lewat `localhost`. Buka ulang lewat alamat IP laptop. |
| Ponsel tidak bisa membuka QR | Ponsel belum di jaringan yang sama, atau firewall Windows memblokir. Sambungkan ke hotspot yang sama, lalu izinkan Node.js untuk jaringan privat. |
| Kode akses ditolak | Kode salah ketik atau kedaluwarsa. Buat yang baru dengan `code:create`. |
| Daftar skenario kosong | Skenario belum diterbitkan. Jalankan `publish`, lalu matikan dan nyalakan ulang server. |
| Peta datar atau kosong | Aset peta belum diunduh ke `data/`. Ikuti `tools/extract-basemap.md` sebelum hari demo. Sesi tetap bisa jalan tanpa peta 3D. |
| Layar fasilitator ter-refresh tanpa sengaja | Buka lagi `/fasil`, lalu klik "Lanjutkan sesi ruang …". Sesi melanjutkan dari fase terakhir. |
| Tidak ada ponsel | Buka `http://<IP-laptop>:3000/j/<kode-ruang>` di jendela penyamaran browser. Satu jendela dihitung satu peserta. |

## Yang jangan diucapkan

Aturan netralitas ini juga berlaku saat menjawab juri.

- Jangan menyebut pihak mana pun salah, terlambat, atau "seharusnya".
- Jangan menyebut pilihan tertentu sebagai jawaban benar.
- Jangan menyebut angka korban, jarak luncur 11 km, Level III, atau peta KRB 2022 sebelum debrief.
- Jangan memprakirakan keadaan Semeru hari ini. Bila ditanya, tunjukkan panel status dari cache MAGMA dan arahkan ke kanal resmi.
- Jangan menyebut Rewindu sebagai layanan atau kanal peringatan PVMBG.
