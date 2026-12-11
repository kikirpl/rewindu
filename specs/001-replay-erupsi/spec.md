# Spesifikasi Fitur: Rewindu, Replay Erupsi Interaktif untuk Latihan Kesiapsiagaan

**Feature branch**: `001-replay-erupsi`
**Dibuat**: 2026-12-10
**Status**: Draf, menunggu persetujuan tim
**Konstitusi**: `.specify/memory/constitution.md` v1.2.0

**Input (kata-kata tim)**: "Kami membuat platform edukasi kesiapsiagaan bencana gunung api. Platform ini merekonstruksi erupsi yang pernah terjadi di Indonesia menjadi simulasi 3D interaktif dari data historis API MAGMA Indonesia, dan bisa diperluas ke gunung api serta kejadian lain. Contohnya erupsi Semeru Desember 2021: pengguna memutar ulang kejadian itu tahap demi tahap sesuai catatan resmi, mulai dari aktivitas kegempaan, kolom abu, awan panas, dan zona bahaya, sampai dusun yang masuk zona. Di setiap tahap simulasi berhenti, lalu peserta (warga, siswa, perangkat desa, atau BPBD) memilih tindakan lewat ponsel masing-masing. Setelah semua memilih, fasilitator membuka rekomendasi resmi PVMBG yang berlaku saat itu beserta panduan kesiapsiagaan, dan peserta membahas bedanya dengan pilihan mereka. [...] Semua data tampil apa adanya dari sumber resmi beserta waktu terbitnya. Aplikasi ini tidak memprakirakan status gunung api dan bukan kanal peringatan resmi PVMBG." Tambahan 10 Des: "simpelnya kayak reka ulang erupsi beneran, tapi interaktif [...] jatuhnya kayak Kahoot."

---

## Ringkasan

Sesi latihan tatap muka: satu **fasilitator** menayangkan replay 3D sebuah erupsi nyata di proyektor, dan **peserta** menjawab lewat ponsel. Replay berhenti di setiap tahap. Peserta menjawab "kalau kamu jadi [tokoh] di [lokasi] pada jam ini, apa yang kamu lakukan?" Setelah voting dikunci, fasilitator membuka hasil (dipecah per peran asli peserta), lalu rekomendasi resmi yang berlaku saat itu, lalu siapa yang berwenang bertindak dan panduan kesiapsiagaan, lalu diskusi. **Admin** menyiapkan data (snapshot API MAGMA), menerbitkan skenario, dan membuat akses fasilitator.

Tujuan tunggal latihan: **melatih peserta membaca informasi resmi dan memutuskan tindakan.** Aplikasi tidak mengajar vulkanologi dan tidak menilai benar-salah.

## Clarifications

### Session 2026-12-10

- Q: Konteks pemakaian? → A: Sesi edukasi tatap muka dengan fasilitator dan peserta campuran (warga, pelajar, perangkat desa, BPBD).
- Q: Apa arti "kalau kamu di posisi ini"? → A: **Gabungan 1**: setiap tahap punya satu tokoh dan satu lokasi yang sama untuk semua peserta. Peserta memilih peran aslinya saat bergabung, dan hasil voting dipecah per peran. Pilihan jawaban sama untuk semua peran. Format data disiapkan untuk pilihan per peran di masa depan (Gabungan 2).
- Q: Gaya Kahoot sampai mana? → A: Bergabung dengan kode/QR, timer, grafik jawaban langsung. **Tanpa poin dan tanpa papan peringkat.**
- Q: Identitas peserta? → A: Anonim. Hanya peran yang dicatat.
- Q: Bahasa backend? → A: TypeScript (detail di plan.md).
- Q: Peran apa saja di sistem? → A: Admin, fasilitator, peserta.
- Q: Nama produk? → A: **Rewindu** (rewind + edu + windu). Subjudul: "putar ulang erupsi, latih keputusan".
- Q: Perlu hosting berbayar? → A: **Tidak.** Satu laptop tim menjadi server; peserta bergabung lewat hotspot/Wi-Fi yang sama. Hosting daring hanya dipertimbangkan bila masuk final dan presentasinya daring.
- Q: Siapa yang menulis konten skenario? → A: Anggota tim yang juga menulis kode. Karena itu fungsi admin dikerjakan lewat skrip baris perintah dulu; halaman admin hanya jika ada sisa waktu.

---

## Peran dan Flow per Peran

| Peran | Siapa | Masuk lewat | Yang dilakukan |
|---|---|---|---|
| **Admin** | Tim pengembang sekarang; kelak pengelola di PVMBG/BPBD | **MVP: skrip baris perintah** di laptop server (`npm run admin -- <perintah>`). Halaman `/admin` dengan kata sandi dari environment server hanya jika ada sisa waktu | Menarik snapshot data MAGMA, memvalidasi dan menerbitkan skenario, membuat dan mencabut kode akses fasilitator, memantau kuota API |
| **Fasilitator** | Guru, petugas BPBD, relawan, perangkat desa yang memandu sesi | Halaman `/fasil`, kode akses fasilitator dari admin | Membuat sesi, menayangkan replay 3D, mengendalikan voting dan reveal, memandu diskusi, mengekspor hasil |
| **Peserta** | Warga, pelajar, guru, perangkat desa, BPBD/relawan | Scan QR atau buka `/j/<kode>`. Tanpa akun | Memilih peran, menjawab setiap tahap, melihat rekomendasi resmi dan ringkasan pilihannya |

### Flow admin

Alurnya sama, baik lewat skrip baris perintah (MVP) maupun halaman admin (nanti). Setiap kotak di bawah adalah satu perintah, mis. `admin snapshot`, `admin validate`, `admin preview`, `admin publish`, `admin code:create`, `admin code:revoke`, `admin status`.

```mermaid
flowchart TD
    A0[Buka /admin] --> A1[Login kata sandi admin]
    A1 --> M{Menu admin}

    M --> S1[Tarik snapshot MAGMA<br/>kode gunung + rentang tanggal + jenis data]
    S1 --> S2{Token MAGMA tersimpan<br/>dan masih berlaku?}
    S2 -- ya --> S5
    S2 -- tidak --> S3{Login terakhir<br/>lebih dari 60 menit lalu?}
    S3 -- ya --> S4[Login sekali ke MAGMA<br/>simpan token di server] --> S5
    S3 -- tidak --> S3x[Ditolak: tampilkan jam<br/>login berikutnya diizinkan]
    S5[Ambil VAR, VEN, VONA, siaran pers<br/>per halaman, hormati batas laju] --> S6[Simpan ke snapshot<br/>+ waktu pengambilan]
    S6 --> S7[Ringkasan: jumlah record per jenis,<br/>rentang tanggal, peringatan bila kosong]

    M --> K1[Pustaka skenario]
    K1 --> K2[Lihat hasil validasi tiap file skenario<br/>skema, sumber, aturan diketahui-pada]
    K2 --> K3[Pratinjau tahap demi tahap<br/>persis seperti layar fasilitator]
    K3 --> K4[Terbitkan atau tarik skenario]

    M --> F1[Akses fasilitator]
    F1 --> F2[Buat kode akses<br/>label + masa berlaku, tampil sekali]
    F1 --> F3[Cabut kode akses]

    M --> Q1[Status: kuota API hari ini,<br/>login terakhir, sesi aktif]
```

### Flow fasilitator

```mermaid
flowchart TD
    F0[Buka /fasil] --> F1[Masukkan kode akses]
    F1 --> F2[Pilih skenario yang terbit<br/>+ panel status gunung TERKINI terpisah]
    F2 --> F3[Buat sesi: dapat kode ruang + QR]
    F3 --> F4[Lobi: QR besar di proyektor,<br/>jumlah peserta per peran]
    F4 --> F5[Pembuka: banner replay, tanggal kejadian,<br/>status & rekomendasi yang berlaku saat itu]
    F5 --> T1

    subgraph Tahap["Setiap tahap (diulang)"]
        T1[Kamera 3D terbang ke lokasi tokoh<br/>kartu peristiwa + info saat itu, bersumber] --> T2[Buka voting, timer berjalan<br/>notifikasi bila semua sudah menjawab]
        T2 --> T3{Waktu habis<br/>atau fasilitator klik Kunci}
        T3 --> T4[Voting terkunci]
        T4 --> T5[Buka hasil: grafik per pilihan,<br/>dipecah per peran]
        T5 --> T6[Reveal lapis 1:<br/>rekomendasi resmi yang berlaku, verbatim]
        T6 --> T7[Reveal lapis 2: siapa berwenang<br/>+ panduan kesiapsiagaan]
        T7 --> T8[Diskusi dengan pertanyaan pemantik]
    end

    T8 --> N{Masih ada tahap?}
    N -- ya --> T1
    N -- tidak --> D1[Debrief: yang terbit kemudian,<br/>peta lokasi terdampak, rekap semua tahap]
    D1 --> D2[Ekspor hasil CSV/JSON]
    D2 --> D3[Tutup sesi]
```

### Flow peserta

```mermaid
flowchart TD
    P0[Scan QR / buka /j/kode] --> P1{Kode ruang valid<br/>dan sesi terbuka?}
    P1 -- tidak --> P1x[Pesan: kode salah atau sesi sudah ditutup]
    P1 -- ya --> P2[Pilih peran:<br/>Warga / Pelajar / Guru / Perangkat desa / BPBD-Relawan / Lainnya]
    P2 --> P3[Layar tunggu + banner replay historis]
    P3 --> P4[Tahap dibuka: tokoh, lokasi, jam,<br/>pertanyaan, 3–4 pilihan, sisa waktu]
    P4 --> P5[Pilih jawaban<br/>boleh ganti selama belum dikunci]
    P5 --> P6[Terkunci: menunggu fasilitator]
    P6 --> P7[Reveal: rekomendasi resmi + sumber<br/>dan pilihan saya]
    P7 --> P8{Tahap berikutnya?}
    P8 -- ya --> P4
    P8 -- tidak --> P9[Ringkasan akhir: pilihan saya vs rekomendasi<br/>+ tautan sumber resmi]
```

### Satu tahap dilihat dari ketiga sisi

```mermaid
sequenceDiagram
    participant F as Fasilitator (proyektor)
    participant S as Server
    participant P as Peserta (ponsel)
    F->>S: buka_voting(tahap n)
    S-->>P: status_sesi(tahap n, fase=voting, opsi, batas_waktu)
    S-->>F: status_sesi(... jumlah_jawaban=0/N)
    P->>S: pilih(opsi B)
    S-->>F: jumlah_jawaban (tanpa isi jawaban)
    Note over S: timer habis atau fasilitator klik Kunci
    F->>S: kunci()
    S-->>P: fase=terkunci
    F->>S: buka_hasil()
    S-->>F: grafik per opsi per peran
    F->>S: buka_rekomendasi()
    S-->>P: rekomendasi verbatim + sumber + waktu terbit
    F->>S: buka_panduan()
    S-->>P: lapis 2: kewenangan + panduan
    F->>S: tahap_berikutnya()
```

Selama fase voting, layar fasilitator hanya menampilkan **jumlah** yang sudah menjawab, bukan isi jawabannya, supaya peserta tidak saling ikut.

### Sketsa layar

```
LAYAR FASILITATOR (16:9)
┌──────────────────────────────────────────────────────────────────┐
│ REPLAY HISTORIS 4 Des 2021 · bukan status terkini · bukan kanal  │
│ peringatan resmi PVMBG                                           │
├───────────────────────────────────────────┬──────────────────────┤
│                                           │ Tahap 3/5 · 14.50 WIB│
│      [ peta 3D Semeru ]                   │ Status saat itu:     │
│      ● lokasi tokoh   ╱╱ ilustrasi APG    │ Level II (Waspada)   │
│      ◌ zona rekomendasi (perkiraan bentuk)│ sumber · waktu       │
│                                           │──────────────────────│
│                                           │ PERISTIWA            │
│                                           │ "…" ESDM, terbit …   │
│                                           │ INFO SAAT ITU        │
│                                           │ "…" MAGMA, periode … │
├───────────────────────────────────────────┴──────────────────────┤
│ Kamu: penambang pasir di Besuk Kobokan, ±xx km dari puncak       │
│ Apa yang kamu lakukan sekarang?        ⏱ 0:42   21/26 menjawab  │
│ [Kunci]  [Buka hasil]  [Rekomendasi]  [Panduan]  [Tahap ▸]       │
│ Atribusi: MAGMA Indonesia, PVMBG · © OpenStreetMap · Copernicus  │
└──────────────────────────────────────────────────────────────────┘

PONSEL PESERTA
┌───────────────────────┐
│ REPLAY HISTORIS       │
│ Tahap 3/5 · 14.50 WIB │
│ Kamu: penambang pasir │
│ di Besuk Kobokan      │
│ Apa yang kamu lakukan?│
│ ( A ) …               │
│ ( B ) …               │
│ ( C ) …               │
│ ( D ) …               │
│ ⏱ 0:42  [Kirim]       │
└───────────────────────┘
```

---

## Skenario Pertama: Semeru, 4 Desember 2021 (draf)

Semua fakta di bawah adalah **kandidat** dari riset 10 Des. Setiap butir wajib dicocokkan dengan snapshot MAGMA dan sumber aslinya, lalu diberi `jenis` dan `diketahui_pada` sesuai Konstitusi Prinsip III. `batas_rekonstruksi` = 5 Des 2021 06.00 WIB (`2021-12-04T23:00:00Z`; Konstitusi 1.1.0), supaya VAR 24 jam 4 Des dan VAR 6 jam pertama 5 Des 00.00 WIB boleh menjadi `peristiwa` berlabel "terbit sesudah periode laporan". Waktu kejadian laporan berperiode = akhir periode. Butir VEN (hanya punya waktu kejadian): `diketahui_pada` = waktu terbit eksplisit bila ada, lalu timestamp nama berkas foto, lalu waktu kejadian + 30 menit; dua yang terakhir berlabel perkiraan (`catatanWaktu`, Konstitusi 1.2.0). VEN 4 Des 2021 14.50 WIB (Level II, amplitudo maks. 25 mm, durasi ±5160 detik, visual tidak teramati) menjadi `peristiwa` tahap 3. VEN tidak memuat APG 1 Des; tahap 1 memakai VAR 1–3 Des. Tokoh, lokasi, pertanyaan, dan pilihan jawaban adalah **draf yang ditulis tim**, bukan data resmi.

**Status sepanjang tahap 1–6:** Level II (Waspada), dari kode `gunung_api.status` = 2 VAR 24 jam 3 Des 2021 (berlabel "diolah"; penulisan mengikuti `tingkat_aktivitas` VEN). Tanggal mulai berlaku (2 Mei 2012) hanya ada di media, jadi tidak ditampilkan. **Rekomendasi yang berlaku sepanjang tahap 1–6:** field `rekomendasi` VAR MAGMA, verbatim (VAR 3 Des untuk tahap 0–5, VAR 5 Des 00.00–06.00 untuk tahap 6; teksnya sama).

**Isi skenario v0.1 (T09, disetujui ketua tim 11 Des 2026; tahap 6 ditambahkan atas persetujuan yang sama).** Waktu di bawah adalah waktu tahap; setiap butir tampil hanya bila lolos aturan diketahui-pada.

| # | Waktu tahap (WIB) | Peristiwa / info saat itu (sumber, waktu terbit) | Draf tokoh & lokasi | Draf pertanyaan |
|---|---|---|---|---|
| 0 | Sabtu 4 Des 06.00 | Status dan rekomendasi (VAR 3 Des, terbit 4 Des 00.00) | – (tanpa voting) | – |
| 1 | 4 Des 06.00 | VAR 24 jam 1, 2, 3 Des (info saat itu; VAR 1 Des mencatat 1 gempa awan panas guguran) | Penambang pasir, alur Besuk Kobokan hulu jembatan Gladak Perak | "Apa yang kamu lakukan hari ini?" |
| 2 | 13.30 | VAR 3 Des (laporan resmi terbaru). Getaran banjir 13.30 hanya ada di ESDM PR 428 yang tayang 5 Des tanpa jam, jadi masuk debrief | Penambang yang sedang bekerja di sungai | "Apa yang kamu lakukan sekarang?" |
| 3 | 14.50 | Sinyal mulai 14.47, amplitudo maks. 20 mm, PPGA Pos Gunung Sawur (BNPB, terbit 4 Des 18.31); VEN 14.50, amplitudo maks. 25 mm, visual tidak teramati (MAGMA, terbit ±17.22 perkiraan dari nama foto) | Warga di rumah, Desa Supiturang | "Apa yang kamu lakukan sekarang?" |
| 4 | 15.20 | 15.10 abu awan panas teramati ke Besuk Kobokan, beraroma belerang; 15.20 guguran awan panas mengarah ke Besuk Kobokan (BNPB, terbit 18.31) | Perangkat desa, Desa Sumberwuluh | "Apa yang kamu lakukan untuk warga sekarang?" |
| 5 | 19.00 | Imbauan BPBD Lumajang menjauhi DAS Mujur dan Curah Kobokan; titik pengungsian sektoral Lapangan Kamarkajang (BNPB, terbit 18.31) | Pengendara di jalan Lumajang–Malang dekat jembatan Gladak Perak | "Apa yang kamu lakukan?" |
| 6 | Minggu 5 Des 06.00 | VAR 24 jam 4 Des (getaran banjir, 2 gempa awan panas guguran); VEN 23.59; VEN 05.03 (kolom abu ±500 m di atas puncak); VAR 6 jam 5 Des 00.00–06.00 (semua `peristiwa`, terbit sebelum batas rekonstruksi) | Warga yang semalam di titik pengungsian, Kamarkajang | "Rumahmu di dekat aliran Besuk Kobokan. Apa yang kamu lakukan?" |
| D | Debrief | **Terbit kemudian:** ESDM PR 428 (getaran banjir 13.30, APG 4 km sementara); PR 431 (grup WhatsApp sejak 1 Des, surat 2 Des); BNPB 9 Des (lokasi pencarian dan korban); PR 451 (landaan APG 11 km, lahar 16 km); PR 463 dan VEN 18 Des (Level III sejak 16 Des 23.00); PR 22/2022 (KRB) | Peta: zona rekomendasi, alur Besuk Kobokan, jalur 4 km dan 11 km, kolom abu VEN 5 Des, dua titik lokasi BNPB | Empat pertanyaan diskusi tanpa kalimat prediktif |

Tidak ada data resmi tertaut untuk: Darwin VAAC 4 Des (advisory asli tidak bisa dibuka, hanya relay media), jam putusnya jembatan Gladak Perak, dan koordinat dusun Curah Kobokan, Kajar Kuning, Kebondeli. KRB MAGMA belum digambar karena nama layer WMS belum ada. Durasi: 6 tahap × ±5 menit + pembuka + debrief ≈ 40–45 menit (SC-002).

**Contoh draf pilihan jawaban tahap 2** (ditulis tim, tanpa kunci jawaban):
A. Tetap bekerja, karena belum ada perintah apa pun.
B. Naik ke tempat yang lebih tinggi dan menjauh dari aliran sungai.
C. Cari kabar dulu: tanya pos pengamatan, perangkat desa, atau cek aplikasi resmi.
D. Pulang dan bersiap mengungsi bersama keluarga.

**Pembahasan "dusun yang masuk zona"** dilakukan dengan membandingkan lokasi tokoh dan lokasi terdampak BNPB terhadap **zona rekomendasi yang berlaku** (radius 1 km dan sektor 5 km SSE). Jaraknya dihitung aplikasi dari titik peta dan diberi label "jarak garis lurus, dihitung aplikasi". Tidak ada klaim "dusun X masuk KRB III", karena tidak ada sumber resmi yang menyebutnya.

**Skenario cadangan** (dipakai bila data SMR Desember 2021 tidak tersedia di API): Semeru 19 November 2025, saat status naik dari Level II ke III pukul 16.00 lalu ke IV pukul 17.00 WIB, dan rekomendasinya berubah di tengah kejadian. Keputusan diambil 11 Des 2026 pukul 12.00.

---

## User Scenarios & Testing

### User Story 1: Fasilitator menjalankan satu sesi replay lengkap (Prioritas: P1)

Fasilitator memilih skenario Semeru 2021, membuat sesi, menayangkan QR, lalu memandu 6 tahap dan debrief, sementara peserta menjawab dari ponsel.

**Kenapa P1**: Ini inti produk. Tanpa alur ini tidak ada demo.

**Uji mandiri**: Satu laptop sebagai fasilitator dan tiga ponsel sebagai peserta menyelesaikan sesi dari lobi sampai ekspor tanpa intervensi pengembang.

**Acceptance Scenarios**:

1. **Given** fasilitator sudah login dan skenario sudah terbit, **When** ia membuat sesi, **Then** muncul kode ruang 6 karakter dan QR yang membuka halaman bergabung.
2. **Given** tahap 3 sedang di fase voting, **When** peserta memilih B lalu menggantinya ke C sebelum dikunci, **Then** yang tercatat hanya C, dan layar fasilitator hanya menampilkan jumlah yang sudah menjawab.
3. **Given** timer habis, **When** fasilitator membuka hasil, **Then** tampil grafik jumlah per pilihan, dipecah per peran, dan peserta yang belum menjawab tercatat "tidak menjawab".
4. **Given** hasil sudah dibuka, **When** fasilitator membuka rekomendasi, **Then** layar fasilitator dan ponsel peserta menampilkan teks rekomendasi verbatim yang berlaku pada jam tahap itu, dengan sumber, waktu terbit, dan tautan.
5. **Given** tahap terakhir selesai, **When** fasilitator membuka debrief, **Then** butir `terbit_kemudian` tampil dengan label "terbit kemudian" dan tanggal terbitnya, dan ekspor CSV/JSON bisa diunduh.

### User Story 2: Peserta bergabung dan menjawab dari ponsel (Prioritas: P1)

**Kenapa P1**: Tanpa peserta, sesi tidak interaktif.

**Uji mandiri**: Ponsel Android kelas menengah yang tersambung ke hotspot laptop server bisa bergabung, menjawab semua tahap, dan melihat ringkasan akhir.

**Acceptance Scenarios**:

1. **Given** peserta memindai QR, **When** halaman terbuka, **Then** peserta memilih peran lalu masuk ke layar tunggu tanpa mengisi nama atau data pribadi apa pun.
2. **Given** peserta sudah menjawab, **When** koneksinya putus lalu tersambung lagi atau halaman dimuat ulang, **Then** peserta kembali ke tahap yang sedang berjalan dengan jawabannya tetap tercatat satu kali.
3. **Given** peserta bergabung saat tahap 3 sedang voting, **When** halaman terbuka, **Then** ia langsung bisa menjawab tahap 3.
4. **Given** sesi sudah ditutup, **When** peserta membuka tautan lama, **Then** muncul pesan bahwa sesi sudah selesai.

### User Story 3: Isi replay patuh aturan akurasi (Prioritas: P1)

Setiap tahap menampilkan informasi resmi apa adanya, dengan sumber dan jenis waktunya, tanpa informasi yang belum terbit pada jam itu.

**Kenapa P1**: Pelanggaran membuat karya tidak memenuhi syarat penilaian (Ketentuan Teknis §8.6).

**Uji mandiri**: Validator skenario dan uji otomatis lulus. Pratinjau admin menunjukkan setiap butir berlabel.

**Acceptance Scenarios**:

1. **Given** sebuah butir `info_saat_itu` punya `diketahui_pada` 4 Des 18.00 WIB, **When** tahap 14.50 ditampilkan, **Then** butir itu tidak muncul.
2. **Given** sebuah butir tanpa sumber atau tanpa `diketahui_pada`, **When** skenario divalidasi, **Then** skenario ditolak dan tidak bisa diterbitkan.
3. **Given** layar mana pun di replay, **When** ditampilkan, **Then** banner "REPLAY HISTORIS", atribusi "MAGMA Indonesia, PVMBG", dan keterangan "bukan kanal peringatan resmi PVMBG" terlihat.
4. **Given** geometri jalur awan panas atau bentuk sektor zona, **When** ditampilkan di peta, **Then** ada label "ilustrasi" atau "perkiraan bentuk".

### User Story 4: Admin menyiapkan data dari API MAGMA (Prioritas: P1, lewat skrip baris perintah)

Admin menarik snapshot VAR, VEN, VONA, dan siaran pers untuk kode gunung dan rentang tanggal tertentu, lalu memakainya untuk menyusun skenario.

**Kenapa P1**: Tanpa snapshot tidak ada data MAGMA di replay, dan nilai pemanfaatan API (20%) jatuh. Kredensial mati 14 Des 2026 07.00 WIB, jadi snapshot harus lengkap paling lambat 13 Des.

**Uji mandiri**: Snapshot SMR 30 Nov 2021–1 Jan 2022 tersimpan, dengan waktu pengambilan, memakai paling banyak satu login.

**Acceptance Scenarios**:

1. **Given** token tersimpan dan berlaku, **When** admin menarik snapshot, **Then** tidak ada login baru.
2. **Given** login terakhir 20 menit lalu dan token hilang, **When** admin menarik snapshot, **Then** sistem menolak login dan menyebut jam login berikutnya yang diizinkan.
3. **Given** API membalas 429, **When** penarikan berjalan, **Then** sistem menunggu sesuai `Retry-After` lalu melanjutkan.
4. **Given** rentang tanggal tidak mengembalikan record, **When** penarikan selesai, **Then** ringkasan memperingatkan "0 record VAR untuk SMR pada rentang ini".

### User Story 5: Admin menerbitkan skenario dan mengelola akses fasilitator (Prioritas: P2 lewat skrip; halaman admin P3)

**Acceptance Scenarios**:

1. **Given** file skenario valid di repo, **When** admin menerbitkannya, **Then** skenario muncul di daftar fasilitator.
2. **Given** admin membuat kode akses fasilitator, **When** kode ditampilkan, **Then** kode hanya terlihat sekali dan disimpan dalam bentuk hash.
3. **Given** kode akses dicabut, **When** fasilitator memakai kode itu, **Then** akses ditolak dan sesi aktif milik kode itu tetap berjalan sampai ditutup.

### User Story 6: Panel status terkini dari API (Prioritas: P2)

Fasilitator melihat status gunung **hari ini** di panel terpisah dari replay, supaya peserta tahu bedanya replay dan kondisi sekarang.

**Acceptance Scenarios**:

1. **Given** data status terkini diambil 8 menit lalu, **When** panel ditampilkan, **Then** tampil level apa adanya, sumber, dan "diambil pukul HH.MM WIB".
2. **Given** data melewati TTL, **When** panel ditampilkan, **Then** ada lencana "mungkin kedaluwarsa", dan sistem tidak menyebutnya "terkini".
3. **Given** kredensial sudah tidak aktif (setelah 14 Des 2026 07.00 WIB), **When** panel ditampilkan, **Then** tampil data terakhir beserta waktu pengambilannya dan keterangan "pembaruan tidak tersedia", tanpa galat dan tanpa mencoba login.

### User Story 7: Draf linimasa otomatis dari snapshot (Prioritas: P3, jika sempat)

Admin memilih kode gunung dan rentang tanggal, lalu sistem menyusun draf daftar butir (dari VAR, VEN, VONA, siaran pers) lengkap dengan sumber dan `diketahui_pada` sebagai bahan kurasi skenario baru.

### Edge Cases

- Peserta membuka dua tab atau dua perangkat: masing-masing dihitung sebagai peserta terpisah (diterima, tidak dicegah).
- Fasilitator menutup laptop di tengah sesi: status sesi tersimpan di server. Saat fasilitator login lagi, sesi dilanjutkan dari fase terakhir.
- Peserta lebih dari kapasitas ruang: peserta berikutnya mendapat pesan ruang penuh.
- Jaringan lokasi buruk: aplikasi tetap bisa berjalan di jaringan lokal (laptop sebagai server + hotspot) bila aset peta di-host sendiri (lihat plan.md).
- Fasilitator ingin mengulang voting satu tahap: tidak didukung di MVP. Fasilitator bisa membuat sesi baru.
- Teks resmi sangat panjang: ponsel menampilkan teks lengkap dengan gulir, tidak dipotong.
- Snapshot MAGMA berisi nilai yang bertentangan dengan siaran pers: kedua butir ditampilkan dengan sumber masing-masing. Konflik dicatat di file skenario, tanpa dipilih diam-diam.

---

## Requirements

### Functional Requirements

**Sesi dan voting**

- **FR-001**: Sistem MUST membuat sesi dari skenario terbit, dengan kode ruang 6 karakter (tanpa karakter yang mudah tertukar) dan QR ke `/j/<kode>`.
- **FR-002**: Peserta MUST bisa bergabung tanpa akun, hanya memilih satu peran dari daftar: Warga, Pelajar, Guru/Pendidik, Perangkat desa, BPBD/Relawan, Lainnya.
- **FR-003**: Setiap tahap MUST melewati fase berurutan: `pengantar → voting → terkunci → hasil → rekomendasi → panduan`, dan hanya fasilitator yang bisa memajukan fase.
- **FR-004**: Voting MUST terkunci otomatis saat timer habis (bawaan 60 detik, bisa diatur 30–180 detik per tahap) atau saat fasilitator menguncinya.
- **FR-005**: Peserta MUST bisa mengganti pilihan selama fase voting. Satu peserta tercatat satu suara per tahap.
- **FR-006**: Selama voting, layar fasilitator MUST hanya menampilkan jumlah yang sudah menjawab, bukan distribusinya.
- **FR-007**: Hasil MUST ditampilkan per pilihan dan dipecah per peran, termasuk jumlah yang tidak menjawab.
- **FR-008**: Reveal rekomendasi dan panduan MUST tampil di layar fasilitator dan ponsel peserta.
- **FR-009**: Server MUST menjadi satu-satunya sumber kebenaran status sesi dan mengirim status lengkap setiap kali klien tersambung.
- **FR-010**: Sesi MUST bisa diekspor ke CSV dan JSON (jumlah per pilihan per peran per tahap, tanpa data pribadi).
- **FR-011**: Sesi yang tidak aktif 6 jam MUST ditutup otomatis.
- **FR-012**: Pilihan jawaban MUST tidak punya skor. Tidak ada poin dan tidak ada papan peringkat.

**Konten dan akurasi**

- **FR-020**: Setiap skenario MUST divalidasi terhadap skema sebelum bisa diterbitkan: setiap butir punya teks, sumber, tautan (bila ada), `jenis`, `diketahui_pada`, dan jenis waktu.
- **FR-021**: Sistem MUST menerapkan aturan diketahui-pada (Konstitusi Prinsip III) saat menyusun tampilan setiap tahap.
- **FR-022**: Teks status dan rekomendasi MUST ditampilkan verbatim dari sumbernya.
- **FR-023**: Setiap layar replay MUST menampilkan banner replay historis dan atribusi; peta MUST menampilkan atribusi data peta.
- **FR-024**: Geometri non-resmi MUST berlabel "ilustrasi" atau "perkiraan bentuk". Jarak yang dihitung aplikasi MUST berlabel "dihitung aplikasi".
- **FR-025**: Lapis 2 reveal MUST menyebut pembagian kewenangan (PVMBG memberi rekomendasi teknis; pemerintah daerah/BPBD memerintahkan evakuasi) dan panduan kesiapsiagaan yang relevan dengan sumbernya.
- **FR-026**: Format skenario MUST mendukung pilihan jawaban per peran (opsional), gunung lain, dan zona waktu lain, walaupun UI MVP hanya memakai satu set pilihan.

**Peta 3D**

- **FR-030**: Layar fasilitator MUST menampilkan medan 3D gunung, dan kamera berpindah ke lokasi tokoh di setiap tahap.
- **FR-031**: Peta MUST bisa menampilkan lapisan: titik puncak, lokasi tokoh, zona rekomendasi yang berlaku, ilustrasi jalur awan panas sesuai angka resmi yang sudah terbit, lokasi terdampak (debrief), dan KRB MAGMA saat ini (debrief, berlabel).
- **FR-032**: Ponsel peserta MUST NOT memuat peta 3D.

**Data MAGMA**

- **FR-040**: Semua akses API MAGMA MUST lewat backend; klien tidak pernah menerima secret key atau token.
- **FR-041**: Sistem MUST menyimpan token MAGMA secara persisten dan menolak login kedua dalam 60 menit.
- **FR-042**: Sistem MUST menyimpan setiap respons snapshot beserta endpoint, parameter, waktu pengambilan, dan payload apa adanya.
- **FR-043**: Replay MUST hanya membaca dari snapshot dan file skenario, tidak memanggil API saat sesi berjalan.
- **FR-044**: Penarikan MUST menghormati batas laju (≤ 60 permintaan/menit), `Retry-After`, dan larangan polling di bawah 3 detik.
- **FR-045**: Panel status terkini MUST memakai cache dengan TTL dan menampilkan waktu pengambilan.

**Akses dan keamanan**

- **FR-050**: Fungsi admin MUST hanya bisa dijalankan dari skrip baris perintah di mesin server, atau (jika dibangun) dari halaman admin yang dilindungi kata sandi dari environment server. Halaman fasilitator MUST dilindungi kode akses yang dibuat admin.
- **FR-051**: Kode akses fasilitator MUST disimpan dalam bentuk hash, punya masa berlaku, dan bisa dicabut.
- **FR-052**: Semua payload HTTP dan socket MUST divalidasi skema; payload tidak valid ditolak tanpa mengubah status.
- **FR-053**: Sistem MUST membatasi laju permintaan per peserta dan per IP untuk mencegah spam suara.
- **FR-054**: Sistem MUST NOT menyediakan fungsi unggah berkas.
- **FR-055**: Sistem MUST NOT menyimpan nama, kontak, atau lokasi peserta.

### Key Entities

- **Skenario**: gunung, tanggal kejadian, zona waktu, `batas_rekonstruksi`, status dan rekomendasi pembuka, daftar tahap, debrief, daftar konflik sumber, status terbit.
- **Tahap**: urutan, waktu tahap, tokoh, lokasi (koordinat), kamera, butir konten, pertanyaan, pilihan (bersama atau per peran), timer, lapisan peta, rekomendasi yang berlaku, panduan, pertanyaan diskusi.
- **Butir konten**: teks, `jenis` (peristiwa/info_saat_itu/rekomendasi/terbit_kemudian), sumber (lembaga), tautan, `diketahui_pada`, jenis waktu (terbit/kejadian/periode), waktu kejadian, rujukan snapshot (bila dari MAGMA), catatan "diolah dari teks" (bila ada).
- **Lapisan peta**: jenis, geometri, label, sumber, penanda ilustrasi.
- **Sesi**: kode ruang, skenario, fasilitator, tahap aktif, fase, batas waktu, waktu dibuat dan terakhir aktif.
- **Peserta**: ID acak, peran, waktu bergabung.
- **Suara**: sesi, tahap, peserta, pilihan, waktu.
- **Record snapshot**: endpoint, parameter, waktu pengambilan, payload, kode gunung, rentang tanggal.
- **Kode akses fasilitator**: label, hash, masa berlaku, status cabut.

---

## Success Criteria

- **SC-001**: Peserta bisa bergabung dari pindai QR sampai siap menjawab dalam ≤ 30 detik di ponsel kelas menengah yang tersambung ke hotspot/Wi-Fi server.
- **SC-002**: Satu sesi 6 tahap + debrief selesai dalam 30–45 menit dengan naskah fasilitator.
- **SC-003**: Untuk 50 peserta, perubahan jumlah jawaban sampai ke layar fasilitator dalam ≤ 2 detik untuk 95% suara.
- **SC-004**: 100% butir di skenario terbit punya sumber, `jenis`, `diketahui_pada`, dan jenis waktu (dibuktikan validator).
- **SC-005**: Uji otomatis membuktikan tidak ada butir `info_saat_itu` atau rekomendasi yang tampil sebelum `diketahui_pada`-nya, dan tidak ada butir `terbit_kemudian` yang tampil sebelum debrief.
- **SC-006**: Status dan rekomendasi di replay cocok kata per kata dengan sumber resmi bertanggal; panel status terkini cocok dengan respons API saat diambil.
- **SC-007**: Dalam uji putus-sambung (mode pesawat 10 detik), tidak ada suara yang hilang atau tercatat ganda.
- **SC-008**: Log server membuktikan nol panggilan MAGMA dari klien dan paling banyak satu login MAGMA per jam.
- **SC-009**: `npm audit` tanpa temuan kritis saat pengumpulan.
- **SC-010**: Satu orang di luar tim bisa menjalankan sesi pertama hanya dengan panduan fasilitator satu halaman.

---

## Di Luar Cakupan (MVP)

- Pemodelan fisika erupsi atau prakiraan apa pun.
- Aplikasi native Android/iOS; push notification; bunyi alarm.
- Akun peserta, nama peserta, skor, papan peringkat.
- Editor skenario di UI; unggah berkas apa pun.
- Pilihan jawaban per peran di UI (format datanya sudah disiapkan).
- CCTV dan helicorder di dalam replay (API hanya menyajikan kondisi terkini).
- Mode belajar mandiri tanpa fasilitator.
- Lebih dari satu skenario terbit (skenario kedua hanya jika ada sisa waktu).
- Bahasa selain Bahasa Indonesia.

## Asumsi

- Kredensial API datang 11 Des 2026 setelah NDA, dan data SMR Desember 2021 tersedia. Jika tidak, dipakai skenario cadangan Semeru 2025 (keputusan 11 Des 12.00).
- Fasilitator punya laptop (yang sekaligus menjadi server), proyektor/TV, dan hotspot atau Wi-Fi yang bisa dimasuki ponsel peserta. Peserta punya ponsel dengan peramban modern.
- Tanpa hosting berbayar. Juri menjalankan aplikasi dari README (`npm install && npm start`) dan menonton video demo.
- Satu ruang menampung sampai 60 peserta; paling banyak 5 sesi berjalan bersamaan.
- Teks siaran pers pemerintah boleh ditampilkan verbatim dengan atribusi dan tautan (UU 28/2014 Pasal 43).

## Butuh Keputusan (NEEDS CLARIFICATION)

- [NEEDS CLARIFICATION: koordinat dan deskripsi tokoh per tahap, dicek terhadap sumber]
- [NEEDS CLARIFICATION: nama layer KRB Semeru di WMS (menunggu panitia)]

## Keputusan Sementara (bisa dikoreksi)

- **Sumber di luar MAGMA**: panitia sudah membolehkan data dan layanan di luar API MAGMA selama sesuai ketentuan penyedianya (klinik 10 Des 2026). Butir dari ESDM, BNPB, BPBD, dan VAAC diberi label lembaganya masing-masing, bukan label PVMBG. Konfirmasi satu kalimat ke panitia bersifat opsional.
- **Data MAGMA di repo**: repo GitHub dibuat **privat**. Berkas skenario (berisi kutipan verbatim MAGMA) boleh ada di repo yang dikirim ke panitia, karena penerimanya pemilik data. Snapshot mentah (`data/app.db`) tidak di-commit. Repo baru dibuat publik setelah panitia menyatakan boleh (cek isi NDA).
