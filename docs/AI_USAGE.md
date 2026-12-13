# Penggunaan Asisten AI

Wajib menurut Ketentuan Teknis §9. Tim bertanggung jawab penuh atas seluruh kode, termasuk yang dibantu AI, dan wajib bisa menjelaskannya.

| Asisten | Kegunaan |
|---|---|
| Claude (Anthropic) | Riset kelayakan, penyusunan spesifikasi Spec Kit (constitution, spec, plan, tasks), kerangka kode Task 1–3 (konfigurasi, skema bersama, basis data) beserta tesnya |
| Claude Code (subagent Sonnet, Haiku, Opus) | Implementasi task gelombang 1–4 sesuai `CLAUDE.md`; setiap task dicatat di `PROGRESS.md` dan `docs/tasks/` |

## Per task

| Task | Alat dan model | Kegunaan |
|---|---|---|
| T07 Akses fasilitator | Claude Code, subagent Sonnet 5.5 (koordinator Claude Code Opus 5.5) | Implementasi kode akses, sesi auth, perintah CLI `code:*` beserta tes (TDD) |
| T05 Validator skenario | Claude Code, subagent Sonnet 5.5 | Validator, filter diketahui-pada, pemuat, perintah CLI `validate/preview/publish/unpublish` beserta tes |
| T06 Mesin sesi | Claude Code, subagent Sonnet 5.5 | Mesin fase sesi, suara, hasil per peran, ekspor CSV/JSON beserta tes |
| T04 Klien MAGMA | Claude Code, subagent Sonnet 5.5 | TokenManager, RateLimiter, klien MAGMA, snapshot, status terkini, perintah CLI data beserta tes (fetch dan jam palsu; tanpa kredensial) |
| T11a Peta: fungsi lapisan + skrip ubin | Claude Code, subagent Opus 5.5 | Fungsi `zonaRekomendasi`, `jalurApg`, `jarakKePuncak`, `daftarUbin`, skrip unduh ubin DEM, panduan ekstrak basemap beserta tes |
| T04b Perbaikan snapshot gagal | Claude Code, subagent Sonnet 5.5 | Kegagalan HTTP saat snapshot terlihat di CLI; respons gagal tidak menimpa data bagus; tes |
| Penjelasan T04–T07, T11a | Claude Code, subagent Haiku 5.5 | `docs/tasks/Txx-*.md` untuk anggota tim dan juri |
| T03b SQLite bawaan Node | Claude Code, subagent Sonnet 5.5 | Mengganti better-sqlite3 dengan `node:sqlite` di semua modul server, tes, README |
| T04c Paginasi snapshot | Claude Code, subagent Sonnet 5.5 | Mengikuti paginator Laravel polos dan `meta` saat snapshot, beserta tes |
| Go/no-go `docs/API_MAGMA.md` | Claude Code (koordinator, Opus 5.5) | Menyusun ringkasan go/no-go dari diagnosis payload yang ditulis ketua tim |
| T04d Token kedaluwarsa | Claude Code, subagent Sonnet 5.5 | Token kedaluwarsa dan login 401/403 menandai kredensial tidak aktif tanpa login ulang; perintah `magma:reset-tidak-aktif`; tes |
| Keputusan batas rekonstruksi | Claude Code (koordinator, Opus 5.5) | Menerapkan keputusan ketua tim ke constitution 1.1.0, spec, berkas T09, `docs/API_MAGMA.md` |
| T05b Validator laporan berperiode | Claude Code, subagent Sonnet 5.5 | Validator menegakkan waktu kejadian laporan berperiode = akhir periode; tes |
| T05c Periode semua jenis butir | Claude Code, subagent Sonnet 5.5 | Kewajiban isian `periode` untuk semua jenis butir berjenis waktu periode; tes |
| T02b Catatan waktu butir | Claude Code, subagent Sonnet 5.5 | Field `catatanWaktu` di skema butir; tes |
| Keputusan diketahuiPada VEN | Claude Code (koordinator, Opus 5.5) | Constitution 1.2.0, spec, berkas T09, ringkasan VEN di `docs/API_MAGMA.md` |
| T08 Server realtime | Claude Code, subagent Sonnet 5.5 | Server Fastify, route REST, Socket.IO, timer, rate limit, redaksi log beserta 22 tes integrasi |
| Penjelasan T08 | Claude Code, subagent Haiku 5.5 | `docs/tasks/T08-server-realtime.md` untuk anggota tim dan juri |
| T10 Halaman peserta | Claude Code, subagent Haiku 5.5 | Halaman ponsel peserta, util `aturTeks`/`buatDeviceId`/`pasangBanner`, konfigurasi Vite beserta tes |
| Penjelasan T10 | Claude Code, subagent Haiku 5.5 | `docs/tasks/T10-halaman-peserta.md` untuk anggota tim dan juri |
| T10b Perbaikan halaman peserta | Claude Code, subagent Sonnet 5.5 | Banner di setiap layar, label jenis waktu, pesan sesi selesai, tombol nonaktif saat waktu habis, kontrak `/api/join` beserta tes |
| T11b Layar fasilitator 3D | Claude Code, subagent Opus 5.5 | Layar fasilitator (peta MapLibre, panel, alur sesi), logika tampilan per fase, perubahan kecil server beserta tes; smoke test Playwright |
| Review akhir | Claude Code, subagent Opus 5.5 | `docs/REVIEW_AKHIR.md`: review seluruh kode, uji mutasi dan probe di salinan |
| T04e Token dan salinan db | Claude Code, subagent Sonnet 5.5 | Perintah `db:salin-tanpa-token`, status setelah token kedaluwarsa, penjaga login atomik, override `ws` beserta tes |
| T05d Validator tambahan | Claude Code, subagent Sonnet 5.5 | Aturan validator tambahan dari review beserta tes |
| T11c Perbaikan review web | Claude Code, subagent Haiku 5.5 | Teks panel status, layar sesi selesai, atribusi DEM, kolom abu, warna ponsel, tautan sumber di ringkasan beserta tes |
| T08b Perbaikan review server | Claude Code, subagent Sonnet 5.5 | Server tahan skenario hilang, tutup otomatis 6 jam, tabel transisi fase, cek ulang auth fasil, CSP, scrypt async beserta tes |
| Penjelasan T11 | Claude Code, subagent Haiku 5.5 | `docs/tasks/T11-peta-3d-fasilitator.md` untuk anggota tim dan juri |
| T11d PanjangKm jalur APG | Claude Code, subagent Haiku 5.5 | Perbaikan `panjangKm` di `jalurApg` beserta tes |
| T06b Pembuka dan privasi peran | Claude Code, subagent Sonnet 5.5 | Rekomendasi berlaku di layar pembuka, penggabungan peran < 3 peserta ke "Peran lain" di hasil dan ekspor beserta tes |
| Review akhir kedua | Claude Code, subagent Opus 5.5 | Verifikasi review pertama dan review penuh kedua, uji mutasi dan probe di salinan |
| T06c Perbaikan review kedua | Claude Code, subagent Sonnet 5.5 | Ambang peran per tahap, larangan tahap 0 bervoting, URL buruk tidak menjatuhkan skenario lain beserta tes |
| T04f Endpoint dan privasi | Claude Code, subagent Sonnet 5.5 | Route siaran pers aman, login atomik antarproses, salinan db tanpa data peserta, log tanpa IP beserta tes |
| T11e Waktu terbit dan zona | Claude Code, subagent Sonnet 5.5 | Tanggal terbit di kartu ponsel, satu fungsi teks waktu, zona panel status beserta tes dan uji mutasi |
| T06d Alur tahap dan urutan waktu | Claude Code, subagent Sonnet 5.5 | Pembuka langsung ke tahap voting pertama, penomoran tahap, validasi urutan waktu tahap, tes siarkan beserta tes |
| T09 Konten Semeru | Claude Code, Opus 5.5 (sesi utama) | Menyalin butir VAR/VEN dari snapshot dan kutipan BNPB/ESDM/Permen 15/2011 secara terprogram, menghitung geometri zona dan alur sungai (turf + OSM), draf tokoh/pertanyaan/pilihan untuk dikoreksi tim, verifikasi otomatis verbatim, hindsight, dan kata prediktif |
| T09b dan uji sesi penuh | Claude Code, Opus 5.5 (sesi utama) | Reverse geocoding koordinat lewat OSM, perbaikan label peta, simulasi sesi lewat socket, uji layar fasil dengan Edge headless (DevTools Protocol) dan pemeriksaan tangkapan layar |
| T11a langkah 5 | Claude Code, Opus 5.5 (sesi utama) | Menjalankan unduh ubin DEM, ekstrak basemap `pmtiles`, dan salin glyph/sprite di laptop server |
| T13 langkah 1–4 (draf) | Claude Code, Opus 5.5 (sesi utama) | Audit dependensi, SBOM, pemeriksaan lisensi dari `npm ls`, penulisan ulang README, uji clone bersih, pindai kredensial di riwayat git |
| T09c Alat konten | Claude Code, Opus 5.5 (sesi utama) | Memindahkan skrip kurasi dan uji konten ke `tools/konten-semeru/`, membuat skrip penyiap sumber, membuktikan hasil susun ulang identik |
| T14 Tampilan hidup | Claude Code, Opus 5.5 (sesi utama) dengan plugin Impeccable dan UI UX Pro Max; dua penilaian critique sebagai subagent Opus 5.5 | Critique dan audit desain, PRODUCT.md dan DESIGN.md, tema terang biru tinta, tipografi, tata letak, teks antarmuka ponsel, animasi, adaptasi ukuran layar, label peta tanpa tabrakan beserta tes; verifikasi tangkapan layar Edge headless di db salinan |
| T14b Kartu layar fasil | Claude Code, Opus 5.5 (sesi utama) dengan plugin Impeccable | Tata letak berkartu layar fasil dari gambar referensi pengguna, label peta (urutan lapisan, halo, label zona sekali) beserta tes, perbaikan kamera tahap 1; verifikasi tangkapan layar Edge headless 1600×900 dan 1280×720 di db salinan |
| T14c Teks manusiawi | Claude Code, Opus 5.5 (sesi utama) dengan plugin humanizer | Penulisan ulang teks antarmuka buatan Rewindu (fasil dan ponsel) beserta pembaruan tes; teks resmi tetap verbatim; verifikasi tangkapan layar Edge headless |
| T14d Peta segar | Claude Code, Opus 5.5 (sesi utama) dengan pedoman plugin Impeccable | Gaya peta 3D (warna medan menurut ketinggian, bayangan bukit, langit dan kabut, basemap alami) beserta tes; verifikasi tangkapan layar Edge headless 1600×900 dan 1280×720 |
| T14e Dasbor MUARA | Claude Code, Opus 5.5 (sesi utama) | Dasbor fasilitator gelap dari spesifikasi dan gambar referensi ketua tim (kepala, statistik, titik keputusan, REVEAL RESULTS/CONTINUE), hitungan suara langsung untuk fasil di server, beserta tes; verifikasi tangkapan layar Edge headless 1600×900 dan 1920×1080 dengan 28 peserta tiruan di db salinan |
| T14f Dasbor MUARA V2 | Claude Code, Opus 5.5 (sesi utama) | Ruang kerja dua kolom, linimasa tahap, pemilih lapisan peta, panel kontekstual dengan pengungkapan bertahap, ulasan keputusan, `linimasa` di status server, beserta tes; verifikasi tangkapan layar Edge headless 1600×900 sampai debrief dengan 28 peserta tiruan |
| T14g Medan mandiri | Claude Code, Opus 5.5 (sesi utama) | Style peta tanpa basemap OSM (medan dari DEM lokal, warna ketinggian, bayangan tiga arah, langit gelap, garis lapisan terang) beserta tes; verifikasi tangkapan layar Edge headless 1600×900 sampai debrief |
| T14h Alur jelas dan README | Claude Code, Opus 5.5 (sesi utama) | Langkah tahap, blok situasi, dan petunjuk tombol di dasbor fasil beserta tes; README panduan pemakaian ditulis dari kode (label tombol, batas login, kapasitas ruang dicek ke kode); penggantian merek MUARA menjadi Rewindu |
