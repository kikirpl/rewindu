# Rewindu Implementation Plan (indeks tasks)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Detail setiap task ada di `tasks/Txx-*.md`; aturan kerja paralel ada di `CLAUDE.md`.

**Goal:** Membangun Rewindu MVP: replay erupsi Semeru 4 Des 2021 dalam 6 tahap voting + debrief. Fasilitator menayangkan peta 3D di laptop, peserta memilih lewat ponsel di hotspot yang sama, dan semua informasi tampil dari sumber resmi sesuai aturan diketahui-pada.

**Architecture:** Satu proses Node (Fastify + Socket.IO + SQLite) di laptop tim melayani REST, voting realtime, berkas statis, dan ubin peta. Klien MAGMA dan fungsi admin hanya ada di server (CLI). Skenario adalah berkas JSON tervalidasi; replay hanya membaca skenario + snapshot.

**Tech Stack:** TypeScript, Node LTS, npm workspaces, Fastify 5.12.8, Socket.IO 4.8.4, zod 4.6.7, node:sqlite (bawaan Node ≥ 22.13), MapLibre GL JS 6.22.0, @turf/turf 7.5.1, qrcode 1.5.4, Vite 8.4.2, Vitest.

**Spec:** `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, `.specify/memory/constitution.md`. Baca ketiganya sebelum mulai; tugas di sini mengacu ke nama dan skema di plan.md.

## Global Constraints

- Banner di setiap layar replay (fasilitator dan ponsel): `REPLAY HISTORIS {tanggal kejadian} · bukan status terkini · bukan kanal peringatan resmi PVMBG`.
- Atribusi informasi bahaya: `MAGMA Indonesia, PVMBG` untuk data MAGMA; lembaga masing-masing untuk ESDM/BNPB/BPBD/VAAC. Selalu dengan waktu dan jenis waktunya (`terbit` / `kejadian` / `periode`).
- Teks status dan rekomendasi ditampilkan verbatim. UI merender teks hanya lewat `textContent`, tidak pernah `innerHTML`.
- Geometri non-resmi berlabel `ilustrasi` atau `perkiraan bentuk`; jarak hitungan berlabel `dihitung aplikasi`.
- Login MAGMA ≤ 1 kali per 60 menit; self-limit ≤ 50 req/menit dan jeda ≥ 1000 ms; tidak ada polling < 3 detik; hormati `Retry-After`.
- Kredensial berlaku sampai **14 Des 2026 07.00 WIB**; snapshot final selesai 13 Des sebelum 23.00 WIB; aplikasi wajib jalan tanpa kredensial.
- `MAGMA_SECRET_KEY`, `MAGMA_APP_ID`, dan token tidak pernah masuk repo, log, respons HTTP, atau socket.
- Komponen runtime hanya open source (MIT/BSD/Apache). Dilarang: Cesium ion, Google Maps, Mapbox, EOX Sentinel-2 cloudless, Redis ≥ 7.4, DEMNAS, prefetch dari tile.openstreetmap.org. Setiap paket baru dicatat di `docs/KOMPONEN.md` dalam commit yang sama.
- Tanpa unggah berkas; tanpa push notification/alarm; tanpa skor/poin/papan peringkat; peserta anonim (hanya `deviceId` acak + peran).
- Peran peserta: `warga`, `pelajar`, `guru`, `perangkat_desa`, `bpbd_relawan`, `lainnya` (label UI: Warga, Pelajar, Guru/Pendidik, Perangkat desa, BPBD/Relawan, Lainnya).
- Kode ruang 6 karakter dari alfabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`; maks. 60 peserta per sesi; timer 30–180 detik, bawaan 60.
- Waktu disimpan ISO 8601 UTC; ditampilkan di `skenario.zonaWaktu` (Semeru: `Asia/Jakarta`, label `WIB`), bukan zona waktu sistem.
- UI dan konten Bahasa Indonesia. Tanpa logo PVMBG/Badan Geologi/ESDM.
- Ponsel peserta tidak memuat MapLibre/WebGL.

## Review Focus

1. **Banyak ponsel di belakang satu IP Wi-Fi bergabung bersamaan.** Harapan: 60 peserta dari IP yang sama semuanya bisa masuk tanpa 429. Diuji di Task 8.
2. **Server restart atau fasilitator memuat ulang halaman di tengah voting.** Harapan: sesi pulih di fase dan tahap yang sama, `batasWaktu` tidak di-reset, suara yang sudah masuk tetap ada. Diuji di Task 6 dan Task 8.
3. **Peserta bergabung saat fase `hasil` atau sesudahnya.** Harapan: tidak bisa memilih untuk tahap itu, tapi langsung melihat fase yang sedang berjalan. Diuji di Task 8.
4. **Teks resmi berisi HTML atau karakter `<`** (konten siaran pers memang HTML). Harapan: tampil sebagai teks, tidak dieksekusi. Diuji di Task 10 (`aturTeks`).
5. **Laptop server atau juri memakai zona waktu selain WIB.** Harapan: semua jam tetap tampil `14.50 WIB`. Diuji di Task 2 (`formatWaktu` dijalankan dengan `TZ=UTC`).

---

## Gelombang Kerja, Model, dan Status

Status resmi ada di `PROGRESS.md` (diperbarui koordinator setelah setiap merge). Tabel ini adalah rencananya.

| Task | Berkas | Gelombang | Bergantung pada | Pelaksana (model) |
|---|---|---|---|---|
| T01 | [Kerangka repo](tasks/T01-kerangka-repo.md) | 0 | – | selesai |
| T02 | [Skema bersama](tasks/T02-skema-bersama.md) | 0 | T01 | selesai |
| T03 | [Basis data](tasks/T03-basis-data.md) | 0 | T01 | selesai |
| T04 | [Klien MAGMA + snapshot + CLI](tasks/T04-klien-magma.md) | 1 | T01–T03 | `pelaksana-sonnet`; langkah 6–7 **manusia (ketua tim, kredensial)** |
| T05 | [Validator + filter diketahui-pada](tasks/T05-validator-skenario.md) | 1 | T02, T03 | `pelaksana-sonnet` |
| T06 | [Mesin fase sesi + voting](tasks/T06-mesin-sesi.md) | 1 | T02, T03 | `pelaksana-sonnet` |
| T07 | [Akses fasilitator](tasks/T07-akses-fasilitator.md) | 1 | T03 | `pelaksana-sonnet` |
| T11a | [Peta: langkah 1–5 (fungsi lapisan, skrip ubin)](tasks/T11-peta-3d-fasilitator.md) | 1 | T02 | `pelaksana-3d-opus` |
| T08 | [Server HTTP + Socket.IO](tasks/T08-server-realtime.md) | 2 | T04–T07 | `pelaksana-sonnet` |
| T10 | [Halaman ponsel peserta](tasks/T10-halaman-peserta.md) | 2 | T02, T08 (event) | `pelaksana-haiku` |
| T11b | [Peta: langkah 6–8 (layar fasilitator 3D)](tasks/T11-peta-3d-fasilitator.md) | 2 | T08, T10 (util `aturTeks`) | `pelaksana-3d-opus` |
| T09 | [Konten Semeru 2021](tasks/T09-konten-semeru.md) | 1–2 | T04 (snapshot), T05 (validate) | **manusia**, dibantu `pelaksana-sonnet` |
| T12 | [Uji hotspot](tasks/T12-uji-hotspot.md) | 3 | semua di atas | **manusia** |
| T13 | [Kepatuhan + pengumpulan](tasks/T13-kepatuhan-pengumpulan.md) | 4 | T12 | `pelaksana-haiku` (dokumen) + **manusia** (video, paket) |
| – | Penjelasan per task `docs/tasks/Txx-*.md` | setelah tiap merge | task terkait | `penulis-dokumen-haiku` |
| – | Review akhir seluruh kode | setelah T11b | semua | `peninjau-opus` |

**Eskalasi:** task Sonnet/Haiku yang tesnya gagal tiga kali berturut-turut untuk penyebab yang sama dinaikkan ke `pelaksana-3d-opus` (yang juga dipakai sebagai pelaksana Opus umum).

**Tenggat tetap:**
- 11 Des pukul 11.00: perintah `snapshot` (T04) siap.
- 11 Des pukul 12.00: go/no-go data.
- 12 Des malam: uji hotspot.
- 13 Des pukul 12.00: feature freeze.
- 13 Des pukul 18.00: paket siap.
- 13 Des pukul 23.00: snapshot final (kredensial mati 14 Des pukul 07.00 WIB).

---
## Opsional (hanya jika semua di atas selesai)

- Halaman `/admin` (spec US5 P3).
- Efek kolom abu three.js (constitution Prinsip VIII).
- Skenario kedua Semeru 19 Nov 2025.
- Generator draf linimasa dari snapshot (spec US7).
- Berkas `deploy/` (Dockerfile, docker-compose, Caddyfile), hanya bila final daring.
