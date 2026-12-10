# Pemakaian API MAGMA

Ringkasan endpoint yang dipakai Rewindu dan alasannya, termasuk hasil uji go/no-go 11 Des 2026.

- Semua panggilan dari backend (Ketentuan Teknis §2.6). Login maks. 1 kali per jam; token disimpan di `data/app.db` dan dipakai ulang.
- Kredensial hanya di `.env` laptop server, tidak pernah di repo.
- Batas diri: ≤ 50 permintaan/menit, jeda ≥ 1 detik, `Retry-After` dihormati, tanpa polling.
- Dokumen ini hanya memuat struktur respons dan ringkasan jumlah. Payload dan teks verbatim MAGMA tidak di-commit (tetap di `data/app.db`).

## Endpoint yang dipakai

| Endpoint | Dipakai untuk | Format paginasi (dari payload asli, 11 Des 2026) |
|---|---|---|
| `POST /login/stakeholder` | Login sekali, token disimpan | – |
| `GET /v2/volcano/list` | Panel status terkini (cache 10 menit, `status:refresh`) | – |
| `GET /v2/volcano/var/filter?code=&start_date=&end_date=&page=` | VAR (laporan aktivitas berkala) | Paginator Laravel polos di **tingkat atas** body: `current_page`, `last_page`, `total`, `per_page`, `next_page_url`, `prev_page_url`, `data`. Tanpa objek `links`/`meta` |
| `GET /v2/volcano/ven/filter?...` | VEN (kejadian erupsi) | `data` + `links.next` + `meta` (`current_page`, `last_page`, `total`) |
| `GET /v2/volcano/vona/filter?...` | VONA (notice penerbangan) | `data` + `meta` |
| `GET /v2/press-release?volcode=&start_date=&end_date=&limit=100&page=` | Siaran pers | Belum terverifikasi (respons kosong); kode menerima ketiga format |
| `GET /v2/press-release/{route}` | Detail siaran pers | – |

Karena dua format paginasi dipakai sekaligus, `tarikSnapshot` mengikuti halaman berikutnya bila ada salah satu dari `links.next`, `next_page_url`, atau `current_page < last_page` (tingkat atas maupun `meta`). Perbaikan ini ada di T04c.

## Hasil penarikan (11 Des 2026, SMR, 30 Nov 2021 – 1 Jan 2022)

| Jenis | Record tersimpan | Catatan |
|---|---|---|
| VAR | 149 dari 149 | Penarikan pertama berhenti di halaman 1 (15 record) karena format paginasi Laravel polos belum dikenali; lengkap setelah tarik ulang dengan T04c |
| VEN | 21 | Lengkap |
| VONA | 0 | `data: []`, `meta.total: 0`. **Memang kosong** untuk SMR pada rentang ini, bukan galat |
| Siaran pers | 0 | Kosong, sesuai perkiraan riset. Butir siaran pers ESDM/BNPB diambil dari situs lembaga masing-masing dengan label lembaganya |

## VEN SMR 4–6 Des 2021 (halaman 2)

Ringkasan struktur dan jumlah dari keluaran `snapshot:show` yang ditempel ketua tim, 11 Des 2026. Teks verbatim tidak dicatat di sini.

| Tanggal (WIB) | Jumlah VEN | `tingkat_aktivitas` | Catatan isi `visual` |
|---|---|---|---|
| 4 Des 2021 | 2 (14.50 dan 23.59) | Level II (Waspada) | Visual letusan tidak teramati; amplitudo maks. dan durasi sementara dari seismogram. Erupsi 14.50: amplitudo 25 mm, durasi ±5160 detik |
| 5 Des 2021 | 2 (05.03 dan 10.08) | Level II (Waspada) | Hanya 05.03 yang memuat tinggi kolom abu (±500 m di atas puncak) beserta warna dan arah; 10.08 visual tidak teramati |
| 6 Des 2021 | 2 (07.53 dan 08.55) | Level II (Waspada) | Visual letusan tidak teramati |

- Field yang dipakai: `local_datetime` (waktu kejadian, WIB, format `YYYY-MM-DD HH:MM:SS`), `tingkat_aktivitas`, `visual`. Foto record (bila ada) bernama `VEN_SMR<YYYYMMDDHHMMSS>.png`.
- VEN **tidak memiliki waktu terbit**. `diketahui_pada` diisi bertingkat (Konstitusi 1.2.0): waktu terbit eksplisit bila ada, lalu timestamp nama berkas foto, lalu waktu kejadian + 30 menit; dua yang terakhir berlabel perkiraan (`catatanWaktu`).
- VEN tidak memuat APG 1 Des 2021. Tahap 1 memakai VAR 1–3 Des.
- Karakter `±` tampil `┬▒` di keluaran Command Prompt (konsol Windows bukan UTF-8). Untuk kurasi T09, salin teks dari payload dengan `chcp 65001` atau dari berkas UTF-8, dan cek apakah karakter rusak itu ada di payload asli.

## Go/no-go (11 Des 2026)

| # | Pertanyaan (T04 langkah 7) | Jawaban |
|---|---|---|
| 1 | Ada record SMR Desember 2021 di filter VAR/VEN/VONA? | **Ya** untuk VAR (149) dan VEN (21). VONA kosong |
| 2 | `gunung_api.status` di VAR 3–4 Des 2021 = 2? | **Ya.** VAR `202112032400` dan `202112042400` status = 2; VAR 5 Des `0000`/`0600`/`1200`/`1800`/`2400` juga status = 2 |
| 3 | VAR berpindah ke laporan 6 jam setelah 16 Des 2021 23.00? | **Tidak; lebih awal.** Laporan 6 jam mulai 5 Des 2021. 3–4 Des hanya laporan 24 jam (periode 00.00–24.00 WIB) |
| 4 | Siaran pers 2021 ada di API? | **Tidak** (0 record). Pakai siaran pers dari situs ESDM/BNPB dengan label lembaga |
| 5 | Pola kalimat APG dan kolom abu | **Belum dicek.** Dilihat dari teks VAR/VEN saat kurasi T09 |
| 6 | CAP VEN by UUID 2021 bisa dibuka? | **Belum dicek** |

**Temuan kunci:** `tingkat_aktivitas` di VEN memuat level historis per kejadian, bukan status hari ini: Level II pada VEN sampai 16 Des 2021 15.42, dan Level III pada VEN sejak 18 Des 2021 (zona waktu mengikuti payload; dicek ulang saat kurasi). Jadi status yang berlaku di tiap tahap bisa diambil dari data MAGMA sendiri.

**Keputusan akhir: GO, Semeru 4 Des 2021** (11 Des 2026). Skenario cadangan Semeru 2025 tidak dipakai. Status Level II pada tahap 1–5 didukung VAR (`gunung_api.status` = 2 pada 3–5 Des 2021) dan VEN (`tingkat_aktivitas` Level II sampai 16 Des 2021 15.42).

**Akibat untuk konten (T09):** VAR 3–4 Des hanya laporan 24 jam, dengan `diketahui_pada` = akhir periode (5 Des 00.00 WIB). Karena itu `batasRekonstruksi` digeser ke 5 Des 2021 06.00 WIB (`2021-12-04T23:00:00Z`; Konstitusi 1.1.0), dan waktu kejadian laporan berperiode = akhir periode.
