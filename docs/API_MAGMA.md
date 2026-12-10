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

## Hasil penarikan pertama (11 Des 2026, SMR, 30 Nov 2021 – 1 Jan 2022)

| Jenis | Record tersimpan | Catatan |
|---|---|---|
| VAR | 15 dari total 149 | Berhenti di halaman 1 dari 10 karena format paginasi Laravel polos belum dikenali. Ditarik ulang setelah T04c |
| VEN | 21 | Lengkap |
| VONA | 0 | `data: []`, `meta.total: 0`. **Memang kosong** untuk SMR pada rentang ini, bukan galat |
| Siaran pers | 0 | Kosong, sesuai perkiraan riset. Butir siaran pers ESDM/BNPB diambil dari situs lembaga masing-masing dengan label lembaganya |

## Go/no-go (11 Des 2026)

| # | Pertanyaan (T04 langkah 7) | Jawaban |
|---|---|---|
| 1 | Ada record SMR Desember 2021 di filter VAR/VEN/VONA? | **Ya** untuk VAR (149) dan VEN (21). VONA kosong |
| 2 | `gunung_api.status` di VAR 3–4 Des 2021 = 2? | **Belum dicek.** Menunggu VAR lengkap (tarik ulang setelah T04c) |
| 3 | VAR berpindah ke laporan 6 jam setelah 16 Des 2021 23.00? | **Belum dicek.** Menunggu VAR lengkap |
| 4 | Siaran pers 2021 ada di API? | **Tidak** (0 record). Pakai siaran pers dari situs ESDM/BNPB dengan label lembaga |
| 5 | Pola kalimat APG dan kolom abu | **Belum dicek.** Dilihat dari teks VAR/VEN saat kurasi T09 |
| 6 | CAP VEN by UUID 2021 bisa dibuka? | **Belum dicek** |

**Temuan kunci:** `tingkat_aktivitas` di VEN memuat level historis per kejadian, bukan status hari ini: Level II pada VEN sampai 16 Des 2021 15.42, dan Level III pada VEN sejak 18 Des 2021 (zona waktu mengikuti payload; dicek ulang saat kurasi). Jadi status yang berlaku di tiap tahap bisa diambil dari data MAGMA sendiri.

**Rekomendasi: GO, Semeru 4 Des 2021.** Skenario cadangan Semeru 2025 tidak dipakai. Konfirmasi akhir setelah VAR lengkap: cek `gunung_api.status` di VAR 3–4 Des 2021 (pertanyaan 2). Bila nilainya status hari ini dan bukan historis, status per tahap tetap diambil dari VEN `tingkat_aktivitas` dan siaran pers (plan.md, "Uji go/no-go").
