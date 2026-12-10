# Konstitusi Proyek Rewindu

*Rewindu: putar ulang erupsi, latih keputusan.* Nama ini gabungan *rewind* + *edu* + *windu* (KBBI: daur; dari Sanskerta *bindu*, "titik").

Platform latihan kesiapsiagaan gunung api: kejadian erupsi nyata diputar ulang tahap demi tahap dari catatan resmi. Peserta memilih tindakan lewat ponsel, lalu fasilitator membuka rekomendasi resmi yang berlaku saat itu. Dibangun untuk MAGMA API Hackathon 2026 (PVMBG). Hak ekonomi karya beralih ke PVMBG, jadi kode harus bisa dipelihara pihak lain.

Prinsip di bawah ini mengikat setiap spec, plan, tugas, dan baris kode. Jika ada konflik, konstitusi ini yang menang. Prinsip bertanda **TIDAK BISA DITAWAR** tidak boleh dilanggar meskipun demi tenggat.

## Prinsip Inti

### I. Data resmi tampil apa adanya (TIDAK BISA DITAWAR)

- Status, tingkat aktivitas, dan rekomendasi gunung api hanya diambil dari sumber resmi dan ditampilkan **verbatim**, tanpa diringkas, diparafrasekan, atau "diperbaiki".
- Setiap butir informasi bahaya membawa tiga hal: **sumber** (mis. "MAGMA Indonesia, PVMBG"), **waktu** beserta **jenis waktunya** (`terbit`, `kejadian`, atau `periode laporan`), dan **tautan** ke record asli bila ada (`share.url`).
- Informasi dari lembaga lain (ESDM, BNPB, BPBD, VAAC) diberi label lembaga masing-masing. Label PVMBG tidak boleh dipinjam untuk informasi yang bukan dari PVMBG.
- Angka yang diolah dari teks resmi (mis. jumlah gempa hasil regex) diberi label "diolah dari teks [sumber]". Teks aslinya tetap bisa dilihat.

Alasan: Ketentuan Teknis §8.1–8.3 dan §8.6. Aplikasi yang menampilkan status tidak sesuai sumber resmi dinyatakan tidak memenuhi syarat penilaian.

### II. Bukan prakiraan, bukan kanal peringatan (TIDAK BISA DITAWAR)

- Aplikasi tidak memprakirakan, memodelkan, atau menafsir ulang status gunung api.
- Semua geometri yang tidak berasal dari data resmi (jalur awan panas, bentuk sektor zona, kolom abu 3D) diberi label **"ilustrasi"** di layar.
- Setiap layar menampilkan banner permanen **"REPLAY HISTORIS [tanggal kejadian], bukan status terkini, bukan kanal peringatan resmi PVMBG"**.
- Warna replay dibedakan dari warna level status MAGMA.
- Tidak ada push notification, bunyi alarm, atau UI yang meniru peringatan sungguhan.
- Status **terkini** (bila ditampilkan) berada di panel terpisah, dengan waktu pengambilan, dan diberi lencana "mungkin kedaluwarsa" jika cache melewati TTL.

Alasan: Ketentuan Teknis §8.1, §8.3, §8.4; pedoman latihan BNPB tentang tanda latihan yang harus berbeda dari peringatan dini.

### III. Tanpa hindsight: aturan "diketahui-pada" (TIDAK BISA DITAWAR)

Setiap butir konten punya `diketahui_pada`, yaitu kapan informasi itu tersedia untuk publik, dan salah satu dari empat jenis:

| Jenis | Isi | Boleh tampil di tahap bila |
|---|---|---|
| `peristiwa` | Catatan resmi tentang apa yang terjadi pada jam itu (mis. "14.50 awan panas teramati 4 km") | Waktu kejadiannya ≤ waktu tahap **dan** `diketahui_pada` ≤ `batas_rekonstruksi` skenario. Diberi label "dicatat [lembaga], terbit [waktu]" |
| `info_saat_itu` | Informasi resmi yang sudah terbit dan bisa diakses pada jam tahap (mis. VAR hari sebelumnya) | `diketahui_pada` ≤ waktu tahap |
| `rekomendasi` | Rekomendasi resmi yang **berlaku** pada jam tahap | Yang terakhir dengan `diketahui_pada` ≤ waktu tahap |
| `terbit_kemudian` | Kajian, revisi, dan keputusan sesudahnya (mis. jarak luncur final 11 km, Level III 16 Des 2021, peta KRB 2022, data korban) | Hanya di debrief, berlabel "terbit kemudian" |

- `batas_rekonstruksi` adalah batas waktu sumber yang boleh dipakai untuk menarasikan peristiwa (untuk Semeru: 5 Des 2021 06.00 WIB = `2021-12-04T23:00:00Z`, supaya laporan resmi berperiode yang menutup hari kejadian, mis. VAR 24 jam 4 Des 00.00–24.00 WIB, boleh dipakai sebagai `peristiwa` berlabel "terbit sesudah periode laporan"). Angka sementara pada hari itu (mis. 4 km) dipakai di tahap. Angka revisi sesudahnya (11 km, Level III 16 Des 2021, peta KRB 2022) tetap `terbit_kemudian` dan hanya muncul di debrief. Data korban tetap hanya di debrief (Prinsip IV), meskipun terbit sebelum batas.
- Untuk laporan berperiode (VAR), `diketahui_pada` = akhir periode laporan, kecuali ada waktu terbit yang lebih tepat.
- Untuk laporan berperiode yang dipakai sebagai `peristiwa`, waktu kejadiannya = **akhir periode**, karena isinya (mis. jumlah gempa sehari) mencakup kejadian sampai akhir periode. Dengan begitu laporan itu tidak tampil di tahap yang jamnya lebih awal dari akhir periode.
- Untuk record yang hanya punya waktu kejadian tanpa waktu terbit (mis. VEN), `diketahui_pada` diisi bertingkat: (1) waktu terbit eksplisit di payload bila ada; (2) timestamp dari nama berkas foto record (zona waktu lokal kejadian); (3) bila keduanya tidak ada, waktu kejadian + 30 menit. Untuk (2) dan (3) waktunya **perkiraan** dan wajib diberi `catatanWaktu` yang tampil di samping waktu, mis. "perkiraan waktu terbit dari nama berkas foto VEN".
- Aturan ini ditegakkan oleh kode (validator + filter + uji otomatis), bukan hanya oleh disiplin penulis konten.

### IV. Netral dan teratribusi

- Setiap pernyataan disertai siapa yang menyatakannya (PVMBG, BPBD, BNPB, warga).
- Aplikasi dan naskah fasilitator tidak memvonis pihak mana pun (mis. "seharusnya status dinaikkan").
- Diskusi diarahkan pada selisih antara pilihan peserta dan rekomendasi resmi, serta pembagian kewenangan: PVMBG memberi rekomendasi teknis, pemerintah daerah/BPBD memerintahkan evakuasi (Permen ESDM 15/2011).
- Pilihan peserta **tidak diberi skor**. Tidak ada poin dan tidak ada papan peringkat.
- Data korban hanya muncul di debrief akhir sebagai data BNPB bertanggal.

### V. Etika dan keamanan akses API MAGMA (TIDAK BISA DITAWAR)

- Semua panggilan ke API MAGMA (termasuk endpoint publik WMS dan Location Awareness) dilakukan dari backend. Klien tidak pernah memegang secret key atau token.
- Secret key dan token hanya ada di environment variable atau penyimpanan server. Tidak boleh ada di kode, riwayat git, log, atau respons ke klien. Repo menyertakan `.env.example`.
- Login API maksimal **1 kali per jam**. Token disimpan dan dipakai ulang lintas restart. Ada penjaga yang menolak login kedua dalam 60 menit.
- Wajib cache. Replay **selalu** dibaca dari snapshot tersimpan, bukan dari panggilan langsung saat sesi berjalan.
- Tidak ada polling dengan interval di bawah 3 detik. Respons 429 dihormati lewat `Retry-After`.
- Hanya endpoint yang tercantum di dokumentasi resmi yang boleh dipanggil. Tidak ada scanning, fuzzing, atau uji penetrasi.
- Satu tim hanya punya satu pasang kredensial, dan kredensial itu dilarang dibagikan ke pihak di luar tim. Kredensial hanya disimpan di `.env` satu laptop server, tidak di environment atau secret layanan cloud mana pun (termasuk sesi Claude Code di cloud).
- Jika kredensial terbuka ke publik, hilang, atau disalahgunakan, laporkan ke panitia lewat kanal resmi hari itu juga. Kredensial tidak pernah ditempel ke chat, issue, atau alat AI.
- Kredensial berlaku sampai **14 Des 2026 pukul 07.00 WIB**. Semua snapshot harus selesai sebelum itu, dan aplikasi wajib tetap berjalan penuh tanpa kredensial (replay dari snapshot; panel status terkini menampilkan data terakhir beserta waktunya dan keterangan bahwa pembaruan tidak tersedia).

Alasan: Ketentuan Teknis §2, §3, §5.

### VI. Hanya komponen open source dengan lisensi tercatat

- Setiap library, framework, layanan runtime, basis data, dataset, dan layanan peta yang dipakai saat runtime harus open source atau berlisensi terbuka yang jelas.
- Setiap komponen dicatat di `docs/KOMPONEN.md` (nama, versi, sumber, lisensi) **pada saat ditambahkan**, bukan di akhir.
- Atribusi data (OSM/ODbL, Copernicus, SRTM/USGS) dicatat di `docs/DATA_LICENSES.md` dan tampil di peta.
- Dilarang: Cesium ion, Google Maps, Mapbox, citra EOX Sentinel-2 cloudless (non-komersial), Redis ≥ 7.4, DEMNAS (lisensi tidak jelas), tile.openstreetmap.org untuk prefetch/offline.
- Komponen proprietary hanya boleh dipakai jika dokumentasinya menyebut alternatif open source, perbedaan yang berpengaruh, dan alasan memakai yang tertutup.

Alasan: Ketentuan Teknis §10; jawaban panitia di klinik 10 Des 2026.

### VII. Privasi peserta dan keamanan aplikasi

- Peserta anonim: tidak ada nama, email, nomor HP, atau lokasi GPS. Yang disimpan hanya ID acak per perangkat dan peran yang dipilih.
- Fungsi admin dan fasilitator wajib autentikasi. Tidak ada fungsi unggah berkas sama sekali.
- Semua input (HTTP dan socket) divalidasi dengan skema. Payload di luar skema ditolak.
- Demo daring wajib memakai HTTPS (dan WSS).
- Hasil `npm audit` dilampirkan di dokumentasi. Temuan kritis diperbaiki sebelum pengumpulan.

Alasan: Ketentuan Teknis §7; UU 27/2022 tentang Pelindungan Data Pribadi.

### VIII. Sederhana dulu

- Fitur yang tidak ada di spec tidak dibangun.
- Ponsel peserta hanya menampilkan HTML ringan tanpa 3D/WebGL.
- Satu skenario yang benar dan teruji lebih berharga daripada tiga skenario setengah jadi.
- Format data skenario dibuat generik (gunung lain, pilihan per peran), tetapi UI hanya untuk yang dibutuhkan MVP.
- Efek visual (three.js, animasi abu) hanya dikerjakan setelah alur inti selesai dan teruji.

## Batasan Tambahan

- **Bahasa:** UI, konten, dan dokumentasi pengguna dalam Bahasa Indonesia. Kode dan komentar boleh bahasa Inggris.
- **Zona waktu:** semua waktu disimpan dalam UTC (ISO 8601) dan ditampilkan dalam zona waktu lokal kejadian (WIB untuk Semeru), dengan label zonanya.
- **Logo:** tidak memakai logo PVMBG, Badan Geologi, atau Kementerian ESDM.
- **Snapshot data MAGMA** tidak di-commit ke repo publik sampai panitia menyatakan boleh (lihat isi NDA).

## Alur Kerja Pengembangan

- Git sejak hari pertama, dengan commit kecil dan pesan jelas. Riwayat commit dinilai panitia.
- Urutan: `constitution.md` → `spec.md` → `plan.md` → `tasks.md` → implementasi. Perubahan arah dicatat di spec/plan sebelum dikodekan.
- Aturan yang menyentuh Prinsip I, III, dan V wajib punya uji otomatis: filter diketahui-pada, validasi skema skenario, penjaga login 60 menit, dan mesin status sesi.
- Setiap pemakaian asisten AI dicatat di `docs/AI_USAGE.md` (alat dan kegunaannya). Tim wajib bisa menjelaskan setiap bagian kode.
- Sebelum pengumpulan, jalankan checklist kepatuhan di `tasks.md` (Peraturan §6, Ketentuan Teknis §7–10).

## Tata Kelola

- Konstitusi ini mengalahkan dokumen lain di repo.
- Perubahan prinsip harus dicatat di bagian Riwayat Perubahan dengan alasannya, lalu semua spec/plan yang terdampak diperiksa ulang.
- Setiap review kode memeriksa kepatuhan pada Prinsip I–VII.

**Versi**: 1.2.0 | **Disahkan**: 2026-12-10 | **Terakhir diubah**: 2026-12-11

### Riwayat Perubahan

- 1.0.0 (2026-12-10): versi awal.
- 1.1.0 (2026-12-11): Prinsip III — `batas_rekonstruksi` Semeru digeser dari akhir 4 Des 2021 WIB ke 5 Des 2021 06.00 WIB (`2021-12-04T23:00:00Z`). Alasan: snapshot asli menunjukkan VAR 3–4 Des 2021 hanya laporan 24 jam (periode 00.00–24.00 WIB, `diketahui_pada` 5 Des 00.00 WIB), sehingga catatan kegempaan resmi hari erupsi tertolak batas lama. Ditambah aturan waktu kejadian laporan berperiode = akhir periode, supaya jumlah sehari tidak bocor ke tahap yang lebih awal. Yang terdampak dan sudah diperiksa: spec.md (Skenario Pertama), berkas task T09. plan.md tidak berubah (filter dan validator membaca nilai dari berkas skenario).
- 1.2.0 (2026-12-11): Prinsip III — aturan `diketahui_pada` bertingkat untuk record tanpa waktu terbit (VEN): waktu terbit eksplisit > timestamp nama berkas foto > waktu kejadian + 30 menit; nilai perkiraan wajib berlabel lewat `catatanWaktu` (Prinsip I). Alasan: payload VEN hanya memuat `local_datetime` kejadian; contoh VEN 31 Des 2021 (erupsi 04.31 WIB, foto `VEN_SMR20211231045120.png` ≈ 04.51.20 WIB) menunjukkan jeda ±20 menit. Terdampak: plan.md (skema `catatanWaktu`, T02b), spec.md (Skenario Pertama), berkas task T09.
