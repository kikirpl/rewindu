# Review akhir kode

Peninjau: Claude Code, subagent `peninjau-opus` (Opus 5.5), satu kali setelah T11b, pada `main` @ `3c4d237` (diff dari `c7178bf`). Repo tidak diubah. Probe dan mutasi dijalankan pada salinan di luar repo.

Hasil `npm run build && npm test`: 192 tes lulus (shared 13, server 130, web 43, tools 6).

Tidak ada temuan Critical. Tidak ada kredensial di repo, riwayat git, log, respons, maupun bundle klien. Repo GitHub sudah privat.

Kolom "Ditangani" diisi koordinator.

## Important

| No | Temuan | Lokasi | Ditangani |
|---|---|---|---|
| I-1 | Satu koneksi socket bisa mematikan proses server bila skenario sesi lama hilang/tidak valid (galat di handler `connection` menjadi `uncaughtException`). `try/catch` timer membungkus seluruh loop, jadi satu sesi rusak menunda penguncian sesi lain | `apps/server/src/realtime/socket.ts:129-137,193-251`, `server.ts:55-63` | T08b (selesai) |
| I-2 | Panduan menyuruh `data/app.db` dibagikan ke anggota tim, padahal tabel `magma_token` memuat token (Prinsip V) | `docs/PANDUAN_DATA_MAGMA.md:57`, `plan.md:380`, `db/schema.ts:3` | T04e (selesai) |
| I-3 | `pembaruanTersedia` tetap true setelah token kedaluwarsa bila `.env` masih terisi dan tidak ada perintah CLI yang dijalankan (US6 #3) | `routes/status.ts:128-134`, `magma/status.ts:139-142` | T04e (selesai) |
| I-4 | FR-011 (sesi tidak aktif 6 jam ditutup otomatis) tidak dibangun; `last_active_at` ditulis tetapi tidak dibaca | `spec.md:323`, `session/store.ts:134` | T08b (selesai) |
| I-5 | Tes mesin fase tidak menutup transisi ilegal; mutasi lolos: debrief dari tahap mana pun, tutup dari `ditutup`, mulai dari fase apa pun, cek ulang cookie dihapus, throttle `sesi:jumlah` dimatikan, kode galat `bukan_fasilitator` tidak diperiksa; `ruang_penuh` lewat socket tidak dites | `session/store.ts:116-128`, `socket.ts:11,238-239` | T08b (selesai) |

## Minor

| No | Temuan | Ditangani |
|---|---|---|
| 1 | Penjaga login tidak atomik: dua `client.get` paralel tanpa token menghasilkan 2 login (`token-manager.ts:67-73`) | T04e (selesai) |
| 2 | Skema menerima tautan `javascript:`/`data:` (klien sudah memfilter) (`shared/src/scenario.ts:8`) | T05d (selesai) |
| 3 | Validator belum memeriksa: id pilihan/butir ganda, kunci `pilihanPerPeran` di luar enum, `zonaWaktu` tak dikenal, `debrief.lapisan` di luar `lapisanPeta`, `waktuKejadian > diketahuiPada` | T05d (selesai) |
| 4 | Panel status selalu menulis "Data terkini dari cache…" walau TTL lewat (US6 #2) (`fasil/panel.ts:212`) | T11c (selesai) |
| 5 | Peserta yang bergabung belakangan dihitung "tidak menjawab" untuk tahap sebelumnya (`session/store.ts:201-207`) | T08b (selesai) |
| 6 | Socket fasil yang kodenya dicabut tetap menerima siaran sampai mencoba aksi (`socket.ts:119-122`) | T08b (selesai) |
| 7 | Tidak ada batas koneksi socket per IP; diterima sebagai keterbatasan (Review Focus 1, LAN) | Diterima, lihat PROGRESS |
| 8 | Halaman peserta macet di layar lama setelah `connect_error` "sudah ditutup" (`peserta/main.ts:325-329`) | T11c (selesai) |
| 9 | CSP tanpa `base-uri`, `object-src 'none'`, `frame-ancestors`, `form-action` (`server.ts:79-85`) | T08b (selesai) |
| 10 | `npm audit`: `ws@8.21.3` di dalam `engine.io-client` (tidak masuk bundle browser; server memakai `ws@8.23.2`) | T04e (selesai, `overrides`) |
| 11 | Atribusi DEM hanya SRTM/USGS; plan dan DATA_LICENSES juga menyebut ETOPO1/NOAA (`fasil/gaya-peta.ts:14`) | T11c (selesai) |
| 12 | Kolom abu tanpa `tinggiM` digambar 1000 m (angka karangan) (`fasil/gaya-peta.ts:172`) | T11c (selesai) |
| 13 | Warna banner ponsel `#7a3e00` bisa terbaca mirip oranye Level III (`peserta/style.css:5`) | T11c (selesai) |
| 14 | Ringkasan akhir peserta tanpa tautan sumber (flow P9) (`peserta/main.ts:189-191`) | T11c (selesai) |
| 15 | `scryptSync` memblokir event loop di setiap percobaan login (`auth/kode-akses.ts:149,186`) | T08b (selesai) |
| 16 | Filter `infoPembuka` tidak dites (mutasi lolos) (`socket.ts:60`) | T08b (selesai) |
| 17 | PROGRESS masih menyebut repo publik | Koordinator (selesai) |
| 18 | Keputusan tim terbuka: privasi hasil per peran di kelompok kecil; rekomendasi di fase pembuka | Menunggu ketua tim |

## Lima butir Review Focus

1. 60 ponsel dari satu IP: lulus (tes memakai transport websocket; polling di ponsel sungguhan dicek di T12).
2. Restart/muat ulang di tengah voting: lulus, kecuali kasus I-1.
3. Gabung saat fase `hasil`: lulus.
4. HTML atau `<` di teks resmi: lulus (`aturTeks`, escape atribusi, `script-src 'self'`).
5. Zona waktu bukan WIB: lulus (lihat Minor 3 untuk zona tak dikenal).

## Penilaian tes T04 dan T06

- T04 cukup kuat. Celah: login paralel, GET 403, 429 dua kali berturut-turut.
- T06 kuat untuk aturan voting, lemah untuk transisi ilegal (I-5).

## Tidak bisa dinilai

- Konten skenario nyata (T09 belum ada).
- Perilaku di ponsel dan hotspot sungguhan (T12), termasuk `ws:` di iOS Safari.
- MapLibre dengan ubin dan basemap asli.
- Nama field `/v2/volcano/list` dan siaran pers pada data asli.
- `docs/SECURITY_AUDIT.md`, SBOM, checklist kepatuhan (T13).
