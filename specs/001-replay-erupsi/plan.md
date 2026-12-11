# Implementation Plan: Rewindu

**Branch**: `001-replay-erupsi` | **Tanggal**: 2026-12-10 | **Spec**: `specs/001-replay-erupsi/spec.md`
**Konstitusi**: `.specify/memory/constitution.md` v1.2.0

## Ringkasan

Satu aplikasi web TypeScript:

- Backend Fastify melayani REST, Socket.IO (voting realtime), berkas statis (frontend dan ubin peta), serta klien API MAGMA yang aman. Datanya disimpan di SQLite.
- Layar fasilitator memakai MapLibre GL JS untuk medan 3D Semeru.
- Ponsel peserta hanya memuat halaman HTML ringan.
- Skenario disimpan sebagai berkas JSON tervalidasi di repo. Replay hanya membaca snapshot MAGMA dan berkas skenario, tidak pernah memanggil API saat sesi berjalan.
- **Tanpa hosting berbayar.** Satu laptop tim (Windows) menjadi server. Ponsel peserta bergabung lewat hotspot/Wi-Fi yang sama. Semua aset peta di-host sendiri, jadi sesi bisa berjalan tanpa internet.
- Fungsi admin (snapshot, validasi, terbit, kode akses) dijalankan lewat skrip baris perintah di laptop server.

## Rujukan

- Peraturan dan Ketentuan Teknis & Keamanan MAGMA API Hackathon 2026 (dokumen panitia). Pasal yang dikutip di sini mengacu ke dokumen itu.
- Tanya-jawab klinik teknis 10 Des 2026 (grup WhatsApp panitia).
- Dokumentasi resmi API: https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW. Ringkasan endpoint yang dipakai ditulis ke `docs/API_MAGMA.md`.
- Laporan riset "Kelayakan platform simulasi erupsi MAGMA" (10 Des 2026): sumber fakta Semeru dan lisensi komponen.

## Konteks Pengumpulan

- Kumpul sebelum 14 Des 2026. Jam batas belum diumumkan, jadi targetnya paket siap 13 Des pukul 18.00 WIB.
- Isi paket: kode sumber + folder `.git` (commit valid sejak 6 Des), aplikasi yang bisa dijalankan, dokumentasi (Peraturan §6.3), video demo singkat untuk orang awam, daftar komponen dan lisensinya, hasil audit dependensi, pernyataan penggunaan AI, dan surat pengalihan hak ekonomi.
- Juri menilai dari karya yang dikumpulkan. Juri menjalankan aplikasi dari README dan menonton video demo yang direkam di laptop server dengan beberapa ponsel di hotspot. Kewajiban HTTPS (Ketentuan Teknis §7.1) hanya berlaku untuk demo **daring**, jadi tidak masuk jalur kritis.
- Enam finalis diminta presentasi dan demo (luring di Bandung atau daring). Hosting daring baru diputuskan bila tim masuk final dan presentasinya daring (lihat Deploy).
- Saat presentasi, banyak ponsel bisa berbagi satu IP Wi-Fi tempat acara. Karena itu batas laju gabung dan suara dihitung per `deviceId`/koneksi, sedangkan batas per IP dibuat longgar (lihat Akses dan Keamanan).

---

## Pendekatan yang Ditimbang

| Keputusan | Opsi | Untung-rugi | Dipilih |
|---|---|---|---|
| Rendering 3D | **MapLibre GL JS** (BSD-3) | Medan 3D dari ubin DEM Terrarium bawaan; hillshade, kamera `flyTo`, GeoJSON, dan `fill-extrusion` siap pakai; zona dalam km akurat. Tampilan "peta 3D", kurang sinematik | **Ya** |
| | three.js custom (MIT) | Paling sinematik, tapi kamera, label, dan proyeksi koordinat dibangun sendiri. Risiko molor tertinggi | Tidak (opsional untuk efek abu, P3) |
| | CesiumJS tanpa ion (Apache-2.0) | Globe 3D bagus, tapi terrain tanpa ion butuh provider kustom, bundel berat. Ion tidak boleh (proyek pemerintah butuh lisensi komersial) | Tidak |
| Bahasa backend | **TypeScript / Node** | Satu bahasa ujung ke ujung, skema dipakai bersama, Socket.IO asli Node, satu `npm audit`. Tim nyaman TS | **Ya** |
| | Python / FastAPI | Unggul untuk olah data/GIS, tapi dua ekosistem dan skema ganda | Tidak (boleh untuk skrip `tools/` di masa depan) |
| Realtime | **Socket.IO** (MIT) | Sambung ulang otomatis, room, fallback polling | **Ya** |
| | `ws` mentah / SSE | Lebih ringan, tapi reconnect dan room dibuat sendiri | Tidak |
| Penyimpanan | **SQLite** (`node:sqlite` bawaan Node ≥ 22.13; sebelumnya better-sqlite3, diganti 11 Des karena butuh compiler C++ di Windows) | Satu berkas, tanpa server, cukup untuk ≤ 5 sesi × 60 peserta | **Ya** |
| | Postgres / Redis | Berlebihan; Redis ≥ 7.4 lisensinya bermasalah | Tidak |
| Hosting | **Laptop tim sebagai server + hotspot** | Gratis, jalan tanpa internet, cocok untuk sesi di desa/sekolah. Tanpa HTTPS, jadi hanya untuk jaringan lokal | **Ya** |
| | VPS + Docker Compose + Caddy | HTTPS otomatis dan bisa diakses dari mana saja, tapi berbayar (± €5,49/bulan) | Hanya jika final daring |
| | PaaS proprietary | Lebih cepat setup, tapi harus mendokumentasikan alternatif (Coolify/Dokku); perilaku sleep/WebSocket belum dicek | Tidak |
| Antarmuka admin | **Skrip baris perintah** | Cepat dibuat, tidak membuka permukaan serangan web, cukup untuk tim yang sekaligus menulis konten | **Ya** |
| | Halaman `/admin` | Lebih ramah untuk pengelola non-teknis, tapi butuh auth, form, dan validasi tambahan | P3 |

---

## Technical Context

**Language/Version**: TypeScript (versi stabil terbaru) di Node.js LTS (≥ 22).
**Primary Dependencies** (versi dicek di registry npm 10 Des 2026):

| Paket | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|
| fastify | 5.12.8 | MIT | HTTP server |
| @fastify/static, @fastify/cookie, @fastify/rate-limit, @fastify/helmet | terbaru kompatibel Fastify 5 | MIT | aset statis, cookie sesi, batas laju, header keamanan |
| socket.io, socket.io-client | 4.8.4 | MIT | voting realtime |
| zod | 4.6.7 | MIT | skema skenario, payload HTTP dan socket |
| `node:sqlite` (bawaan Node ≥ 22.13) | – | MIT (Node.js); SQLite public domain | penyimpanan, tanpa dependensi native |
| maplibre-gl | 6.22.0 | BSD-3-Clause | peta 3D |
| @turf/turf | 7.5.1 | MIT | lingkaran, sektor, jarak, potong garis |
| qrcode | 1.5.4 | MIT | QR kode ruang |
| vite | 8.4.2 | MIT | build frontend |
| vitest | terbaru | MIT | uji otomatis |
| pmtiles (CLI + lib) | terbaru | BSD-3-Clause | basemap luring |

Hashing kata sandi dan kode akses memakai `node:crypto` (`scrypt`, `timingSafeEqual`), tanpa dependensi tambahan. Log memakai pino bawaan Fastify dengan redaksi.

**Storage**: SQLite (`data/app.db`), plus berkas statis ubin peta (`data/tiles/`). Keduanya di luar git.
**Testing**: Vitest untuk unit dan integrasi (filter diketahui-pada, validator skenario, penjaga login, mesin fase sesi, alur socket dengan klien sungguhan). Uji manual multi-ponsel.
**Target Platform**: Server = laptop Windows tim (Node LTS), juga harus jalan di Linux/macOS untuk juri. Fasilitator: Chrome/Edge/Firefox desktop terbaru dengan WebGL2. Peserta: peramban ponsel modern (Android Chrome, iOS Safari).
**Project Type**: Web app (satu backend yang juga melayani frontend).
**Performance Goals**: ≤ 2 detik dari suara ke layar fasilitator (p95, 50 peserta). Halaman peserta ≤ 150 KB terkompresi tanpa peta.
**Constraints**: Login MAGMA ≤ 1/jam; ≤ 60 req/menit dan ≤ 5.000 req/hari per app_id; tidak ada polling < 3 detik; kredensial mati 14 Des 2026 07.00 WIB (snapshot selesai 13 Des); HTTPS hanya untuk demo daring; tanpa hosting berbayar; semua komponen open source; tanpa unggah berkas.
**Scale/Scope**: 1 skenario terbit, ≤ 5 sesi bersamaan, ≤ 60 peserta per sesi.

---

## Constitution Check

| Prinsip | Cara rencana ini memenuhinya | Status |
|---|---|---|
| I. Data resmi apa adanya | Butir skenario menyimpan teks verbatim + sumber + tautan + jenis waktu; validator menolak butir tanpa atribusi; label "diolah dari teks" untuk angka regex | Lulus |
| II. Bukan prakiraan / bukan peringatan | Tidak ada model fisika; geometri non-resmi berbendera `ilustrasi`; banner global di layout; palet replay terpisah dari warna level MAGMA; tanpa push/alarm | Lulus |
| III. Diketahui-pada | Fungsi murni `kontenTahap(skenario, indeksTahap)` menyaring per jenis; diuji Vitest; validator memeriksa `diketahui_pada` vs `batas_rekonstruksi` | Lulus |
| IV. Netral | Tanpa skor; naskah fasilitator ditinjau dengan checklist netralitas; korban hanya di debrief | Lulus |
| V. Etika API | `MagmaClient` hanya di server; `TokenManager` persisten + penjaga 60 menit; snapshot; limiter + `Retry-After`; redaksi log | Lulus |
| VI. Open source | Semua dependensi MIT/BSD/Apache; data DEM AWS Terrain Tiles/Copernicus; basemap OSM; `KOMPONEN.md` diperbarui setiap menambah paket | Lulus |
| VII. Privasi & keamanan | Peserta anonim; scrypt + cookie httpOnly; zod di semua batas; rate limit; helmet/CSP; tanpa unggah | Lulus |
| VIII. Sederhana | Satu proses, satu basis data berkas; ponsel tanpa WebGL; three.js ditunda | Lulus |

---

## Arsitektur

```mermaid
flowchart LR
    subgraph Klien
        FA[Layar fasilitator<br/>Vite + MapLibre]
        PE[Ponsel peserta<br/>HTML ringan]
    end
    AD[Skrip admin CLI<br/>di laptop server]
    subgraph Server["Server Node (satu proses)"]
        HTTP[Fastify REST<br/>+ statis + ubin]
        IO[Socket.IO<br/>ruang sesi]
        SES[Mesin fase sesi]
        SCN[Pemuat & validator skenario<br/>+ filter diketahui-pada]
        MC[MagmaClient<br/>TokenManager + limiter]
        DB[(SQLite)]
    end
    MAGMA[(API MAGMA<br/>vsi.esdm.go.id)]
    FA <--> HTTP
    FA <--> IO
    PE <--> IO
    PE --> HTTP
    AD --> MC
    AD --> SCN
    AD --> DB
    IO --> SES --> DB
    HTTP --> SCN
    SES --> SCN
    HTTP --> MC --> MAGMA
    MC --> DB
```

Satu proses Node menjalankan semuanya. Status sesi ditulis ke SQLite pada setiap perubahan fase dan setiap suara, jadi server yang restart bisa melanjutkan sesi.

---

## Project Structure

### Dokumentasi

```
.specify/memory/constitution.md
specs/001-replay-erupsi/
├── spec.md
├── plan.md        ← berkas ini
└── tasks.md       ← dibuat setelah plan disetujui
```

### Kode sumber (npm workspaces)

```
apps/
├── server/
│   ├── src/
│   │   ├── index.ts              # bootstrap Fastify + Socket.IO
│   │   ├── config.ts             # baca & validasi env (zod)
│   │   ├── db/                   # skema SQLite, migrasi sederhana, query
│   │   ├── auth/                 # kode akses fasilitator, cookie sesi
│   │   ├── magma/                # MagmaClient, TokenManager, limiter, snapshot
│   │   ├── scenario/             # loader, validator, filter diketahui-pada
│   │   ├── session/              # mesin fase, suara, ekspor
│   │   ├── realtime/             # handler Socket.IO
│   │   ├── routes/               # REST fasil, peserta, status terkini
│   │   └── cli/                  # `npm run admin -- <perintah>`
│   └── test/
└── web/
    ├── src/
    │   ├── fasil/                # layar fasilitator + peta 3D
    │   ├── peserta/              # halaman ponsel
    │   └── shared-ui/            # banner, kartu butir, atribusi
    └── index.html, fasil.html, j.html
packages/
└── shared/                       # skema zod skenario & event socket, tipe bersama
scenarios/
└── semeru-2021-12-04.json
tools/
├── fetch-dem-tiles.ts            # unduh ubin Terrarium untuk bbox skenario
└── extract-basemap.md            # langkah `pmtiles extract`
data/                             # .gitignore: app.db, tiles/, basemap.pmtiles
deploy/                           # opsional, hanya jika final daring
├── Dockerfile
├── docker-compose.yml
└── Caddyfile
docs/
├── KOMPONEN.md  DATA_LICENSES.md  AI_USAGE.md  SECURITY_AUDIT.md
├── PANDUAN_FASILITATOR.md        # satu halaman
└── API_MAGMA.md                  # endpoint yang dipakai & alasannya
.env.example
```

---

## Model Data

### SQLite

```sql
-- MAGMA
magma_token(id INTEGER PRIMARY KEY CHECK (id = 1), token TEXT, expired_at TEXT,
            last_login_at TEXT, last_login_ok INTEGER)
magma_snapshot(id INTEGER PRIMARY KEY, request_key TEXT UNIQUE, endpoint TEXT,
               params_json TEXT, volcano_code TEXT, http_status INTEGER,
               retrieved_at TEXT, payload_json TEXT)
magma_usage(day_utc TEXT PRIMARY KEY, request_count INTEGER)

-- Akses
facilitator_code(id INTEGER PRIMARY KEY, label TEXT, code_hash TEXT, salt TEXT,
                 expires_at TEXT, revoked_at TEXT, created_at TEXT)
auth_session(token_hash TEXT PRIMARY KEY, role TEXT CHECK (role IN ('admin','fasil')),
             facilitator_code_id INTEGER, expires_at TEXT)

-- Skenario & sesi
scenario_state(scenario_id TEXT PRIMARY KEY, file_hash TEXT, published INTEGER,
               validated_at TEXT, validation_json TEXT)
session(id TEXT PRIMARY KEY, room_code TEXT UNIQUE, scenario_id TEXT,
        facilitator_code_id INTEGER, stage_index INTEGER, phase TEXT,
        phase_deadline TEXT, created_at TEXT, last_active_at TEXT, closed_at TEXT)
participant(id TEXT PRIMARY KEY, session_id TEXT, device_id TEXT, role TEXT,
            joined_at TEXT, UNIQUE(session_id, device_id))
vote(session_id TEXT, stage_index INTEGER, participant_id TEXT, option_id TEXT,
     updated_at TEXT, PRIMARY KEY(session_id, stage_index, participant_id))
```

Semua waktu disimpan sebagai ISO 8601 UTC.

### Skema skenario (zod, `packages/shared`)

```ts
const Sumber = z.object({
  lembaga: z.string(),                 // "MAGMA Indonesia, PVMBG", "Kementerian ESDM", "BNPB", ...
  judul: z.string(),
  url: z.string().url().optional(),
  rujukanSnapshot: z.string().optional(), // request_key magma_snapshot, bila dari API
});

const Butir = z.object({
  id: z.string(),
  jenis: z.enum(["peristiwa", "info_saat_itu", "rekomendasi", "terbit_kemudian"]),
  teks: z.string(),                    // verbatim
  sumber: Sumber,
  diketahuiPada: z.string().datetime(),     // UTC
  jenisWaktu: z.enum(["terbit", "kejadian", "periode"]),
  waktuKejadian: z.string().datetime().optional(),
  periode: z.object({ mulai: z.string().datetime(), selesai: z.string().datetime() }).optional(),
  diolah: z.string().optional(),       // mis. "jumlah gempa diolah dari teks VAR"
  catatanWaktu: z.string().optional(), // keterangan waktu perkiraan, ditampilkan di samping waktu
});

const Pilihan = z.object({ id: z.string(), teks: z.string() });

const LapisanPeta = z.object({
  id: z.string(),
  jenis: z.enum(["titik", "garis", "poligon", "kolom", "wms"]),
  geojson: z.any().optional(),
  wms: z.object({ layer: z.string() }).optional(),
  label: z.string(),
  sumber: Sumber,
  ilustrasi: z.boolean(),              // true → label "ilustrasi"/"perkiraan bentuk"
});

const Tahap = z.object({
  id: z.string(),
  judul: z.string(),
  waktu: z.string().datetime(),
  tokoh: z.string(),
  lokasi: z.object({ nama: z.string(), lon: z.number(), lat: z.number() }),
  kamera: z.object({ zoom: z.number(), pitch: z.number(), bearing: z.number() }),
  butir: z.array(Butir),
  pertanyaan: z.string().optional(),   // kosong = tahap tanpa voting (pembuka)
  pilihan: z.array(Pilihan).max(4).optional(),
  pilihanPerPeran: z.record(z.string(), z.array(Pilihan)).optional(), // disiapkan untuk Gabungan 2
  timerDetik: z.number().int().min(30).max(180).default(60),
  lapisan: z.array(z.string()),        // id LapisanPeta yang aktif
  panduan: z.array(Butir),             // lapis 2 reveal: kewenangan + panduan
  pertanyaanDiskusi: z.array(z.string()),
});

const Skenario = z.object({
  id: z.string(),
  versi: z.string(),
  gunung: z.object({ kode: z.string(), nama: z.string(), lon: z.number(), lat: z.number() }),
  tanggalKejadian: z.string(),
  zonaWaktu: z.string(),               // "Asia/Jakarta"
  batasRekonstruksi: z.string().datetime(),
  tahap: z.array(Tahap).min(1),
  debrief: z.object({ butir: z.array(Butir), lapisan: z.array(z.string()), pertanyaanDiskusi: z.array(z.string()) }),
  lapisanPeta: z.array(LapisanPeta),
  konflikSumber: z.array(z.object({ hal: z.string(), versi: z.array(z.string()), dipakai: z.string() })),
  atribusiPeta: z.array(z.string()),
});
```

### Filter diketahui-pada (inti Prinsip III)

```ts
function kontenTahap(s: Skenario, i: number) {
  const t = s.tahap[i];
  const w = Date.parse(t.waktu);
  const batas = Date.parse(s.batasRekonstruksi);
  const pada = (b: Butir) => Date.parse(b.diketahuiPada);
  const kejadian = (b: Butir) => Date.parse(b.waktuKejadian ?? b.diketahuiPada);
  const peristiwa = t.butir.filter(b => b.jenis === "peristiwa" && kejadian(b) <= w && pada(b) <= batas);
  const info = t.butir.filter(b => b.jenis === "info_saat_itu" && pada(b) <= w);
  const rekomendasi = t.butir
    .filter(b => b.jenis === "rekomendasi" && pada(b) <= w)
    .sort((a, b) => pada(b) - pada(a))[0];          // yang terakhir berlaku
  // butir "terbit_kemudian" tidak pernah dikembalikan di sini
  return { peristiwa, info, rekomendasi, panduan: t.panduan.filter(b => pada(b) <= w) };
}
```

Validator saat terbit juga **menolak** skenario jika: ada butir `peristiwa` tanpa `waktuKejadian`; ada butir tanpa sumber; ada `terbit_kemudian` di dalam tahap; ada `peristiwa` dengan `diketahuiPada` > `batasRekonstruksi`; ada tahap bervoting tanpa rekomendasi yang berlaku; ada lapisan `ilustrasi` tanpa label; jumlah pilihan bukan 2–4.

---

## Kontrak

### REST

### Perintah admin (CLI)

Dijalankan di laptop server: `npm run admin -- <perintah>`. Perintah membaca `.env` dan `data/app.db` langsung, tanpa lewat HTTP.

| Perintah | Isi |
|---|---|
| `snapshot --kode SMR --mulai 2021-11-30 --selesai 2022-01-01 --jenis var,ven,vona,press` | tarik snapshot, cetak ringkasan jumlah record per jenis |
| `magma:status` | login terakhir, jam login berikutnya diizinkan, kuota hari ini, `expired_at` token |
| `status:refresh --kode SMR` | perbarui cache status terkini (sekali, bukan polling) |
| `wms:fetch --layer <nama> --bbox ...` | ambil satu gambar KRB untuk debrief |
| `validate [--id <skenario>]` | validasi skema + aturan diketahui-pada, cetak laporan |
| `preview --id <skenario> --tahap <n>` | cetak konten tahap hasil filter |
| `publish` · `unpublish --id <skenario>` | ubah status terbit |
| `code:create --label <nama> --hari 7` · `code:revoke --id <n>` · `code:list` | kelola kode akses fasilitator (kode ditampilkan sekali) |

### REST

| Metode & path | Peran | Isi |
|---|---|---|
| `POST /api/fasil/login` | publik | `{kode}` → cookie sesi fasilitator |
| `GET /api/fasil/scenarios` | fasil | skenario terbit |
| `POST /api/fasil/sessions` | fasil | `{scenarioId}` → `{sessionId, roomCode, joinUrl}` |
| `GET /api/fasil/sessions/:id/export.csv` · `.json` | fasil | hasil tanpa data pribadi |
| `GET /api/status-terkini/:kode` | fasil | status gunung saat ini dari cache (`/v2/volcano/list`), dengan `retrieved_at` dan `kedaluwarsa` |
| `GET /api/join/:roomCode` | publik | apakah ruang ada dan terbuka |
| `GET /tiles/...`, `/basemap.pmtiles` | publik | aset peta statis |

### Socket.IO

Handshake membawa `auth: {peran: "fasil"}` (cookie sesi fasilitator wajib valid) atau `auth: {peran: "peserta", roomCode, deviceId}`. Room: `sesi:<id>` (semua) dan `sesi:<id>:fasil`.

| Arah | Event | Payload |
|---|---|---|
| peserta → server | `peserta:gabung` | `{peran}` |
| peserta → server | `peserta:pilih` | `{tahapIndex, optionId}` (ditolak di luar fase voting atau opsi tak dikenal) |
| fasil → server | `fasil:mulai` · `fasil:bukaVoting` · `fasil:kunci` · `fasil:bukaHasil` · `fasil:bukaRekomendasi` · `fasil:bukaPanduan` · `fasil:tahapBerikutnya` · `fasil:debrief` · `fasil:tutup` | `{}` |
| server → semua | `sesi:status` | status lengkap untuk peran itu: tahap, fase, batas waktu, konten tahap hasil filter, pilihan saya (peserta) |
| server → fasil | `sesi:jumlah` | `{menjawab, total}` (dibatasi maks. 4×/detik) |
| server → fasil | `sesi:hasil` | `{perPilihan: {A: {Warga: 3, ...}}, tidakMenjawab}` |

`sesi:status` dikirim penuh setiap kali klien tersambung dan setiap kali fase berubah, jadi klien tidak bergantung pada pemulihan koneksi Socket.IO. Peserta yang bergabung saat fase `hasil` atau sesudahnya tidak bisa memilih untuk tahap itu.

### Mesin fase

```
lobi → pembuka → [tahap i: pengantar → voting → terkunci → hasil → rekomendasi → panduan] × N → debrief → ditutup
```

Transisi hanya maju dan hanya dari fasilitator, kecuali `voting → terkunci` yang juga dipicu timer server. Setiap transisi ditulis ke SQLite sebelum disiarkan.

---

## Klien API MAGMA

- **Basis**: `https://vsi.esdm.go.id/data/api`. Login: `POST /login/stakeholder?app_id=…&secret_key=…`. Endpoint ber-token: `/v2/...`. Endpoint publik: `/public/geohazard/...`, `/public/cap/...`.
- **Fakta kuota dari dokumentasi**:
  - Batas 60 req/menit dan 5.000 req/hari berlaku per `app_id` untuk endpoint ber-token `/v2`. Reset harian pukul 00.00 UTC.
  - Endpoint publik punya batasnya sendiri: Location Awareness 60 req/detik per IP; WMS GetMap di-cache 1 jam oleh server MAGMA; GetFeatureInfo tidak di-cache.
  - Token berlaku sepanjang masa langganan `app_id` sampai `expired_at`, bukan TTL tetap.
  - Kredensial dinonaktifkan setelah masa pengembangan, kecuali untuk finalis.
- **Siapa yang login**: login pertama dan semua penarikan snapshot dijalankan dari **satu laptop server** saja. Kredensial (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`) hanya dimasukkan ke `.env` laptop itu oleh ketua tim. Anggota lain bekerja dengan salinan db dari laptop server (dibagikan di dalam tim, tidak di-commit), bukan dengan kredensial sendiri. **Hanya salinan hasil `db:salin-tanpa-token <tujuan>` yang boleh dibagikan; `data/app.db` asli memuat token di tabel `magma_token` dan tidak boleh keluar dari laptop server.** Perintah `snapshot` harus siap **11 Des pagi**, sebelum uji go/no-go pukul 12.00.
- **Setelah kredensial mati** (14 Des 07.00 WIB): `MagmaClient` mendeteksi kredensial tidak aktif dari `expired_at` atau respons 401/403, berhenti mencoba, dan aplikasi tetap berjalan dari snapshot.
- **TokenManager**:
  - Baca token dari `magma_token`. Login hanya jika token tidak ada atau kedaluwarsa, **dan** `last_login_at` > 60 menit lalu.
  - Percobaan login (berhasil atau gagal) dicatat. Gagal berulang tidak dicoba otomatis.
  - 401/403 tidak memicu login ulang otomatis. Admin diberi tahu.
  - Seluruh anggota tim memakai satu server bersama untuk menarik data, bukan laptop masing-masing.
- **Limiter**: maks. 50 req/menit (di bawah batas 60), jeda minimal 1 detik antarpermintaan; `magma_usage` menghitung per hari UTC; 429 → tunggu `Retry-After`.
- **Rencana tarik untuk skenario Semeru 2021** (rentang dilebihkan sehari karena filter memakai UTC):

```
GET /v2/volcano/list
GET /v2/volcano/var/filter?code=SMR&start_date=2021-11-30&end_date=2022-01-01&page=n
GET /v2/volcano/ven/filter?code=SMR&start_date=2021-11-30&end_date=2022-01-01&page=n
GET /v2/volcano/vona/filter?code=SMR&start_date=2021-11-30&end_date=2022-01-01&page=n
GET /v2/press-release?volcode=SMR&start_date=2021-11-30&end_date=2022-01-31&limit=100
GET /v2/press-release/:route   (untuk tiap hasil)
```

- **Snapshot**: `request_key` = hash(endpoint + params). Penarikan ulang menimpa record yang sama dan memperbarui `retrieved_at`. Payload disimpan apa adanya.
- **Redaksi log**: `secret_key`, `app_id`, header `authorization`, dan token di-redaksi di pino. Karena login memakai query string, URL login tidak pernah dicatat utuh.
- **Status terkini**: `/v2/volcano/list`, cache TTL 10 menit. Lewat TTL tetap boleh ditampilkan dengan lencana "mungkin kedaluwarsa". Diambil hanya saat diminta, tanpa polling latar.
- **Uji go/no-go 11 Des 12.00** (dari laporan riset):
  1. Ada record SMR Desember 2021 di ketiga filter.
  2. Nilai `gunung_api.status` di VAR 3–4 Des 2021 = 2. Jika malah status hari ini, status historis diambil dari VEN `tingkat_aktivitas` dan siaran pers.
  3. VAR berpindah ke laporan 6 jam setelah 16 Des 2021 23.00.
  4. Siaran pers 2021 tersedia.
  5. Pola kalimat APG dan kolom abu (untuk regex).
  6. CAP VEN by UUID untuk 2021.

---

## Peta 3D

- **Medan**: sumber `raster-dem` berformat Terrarium. `tools/fetch-dem-tiles.ts` mengunduh ubin AWS Terrain Tiles untuk bbox skenario (Semeru: lon 112,65–113,20; lat −8,38 – −7,84; zoom 8–13) ke `data/tiles/terrarium/{z}/{x}/{y}.png`, lalu Fastify menyajikannya. Atribusi: "SRTM … courtesy of the U.S. Geological Survey" + ETOPO1/NOAA. Alternatif yang lisensinya paling jelas: Copernicus GLO-30 dipotong dan dikonversi ke Terrarium (notice Art. 6 wajib).
- **Basemap**: ekstrak Protomaps PMTiles untuk wilayah Lumajang–Malang (`pmtiles extract`), di-host sendiri. Cadangan daring: OpenFreeMap. Atribusi © OpenStreetMap contributors (ODbL).
- **Hillshade**: lapisan `hillshade` dari DEM yang sama.
- **Lapisan**:
  - Zona rekomendasi: `turf.circle` 1 km + `turf.sector` 5 km arah SSE, berlabel "perkiraan bentuk". Lebar sudut sektor dipilih tim dan dicatat di skenario.
  - Jalur awan panas: garis aliran Besuk Kobokan (dari OSM, ODbL) dipotong `turf.lineSliceAlong` sepanjang angka resmi yang sudah terbit pada tahap itu (4 km di tahap 3), berlabel "ilustrasi".
  - Kolom abu: `fill-extrusion` lingkaran kecil di puncak setinggi nilai resmi (VONA/VAAC), berlabel "ilustrasi".
  - Lokasi tokoh dan lokasi terdampak: titik + label; jarak `turf.distance` ke puncak berlabel "dihitung aplikasi".
  - KRB MAGMA saat ini: hanya di debrief, berlabel "peta KRB saat ini, bukan yang berlaku Des 2021". Satu gambar GetMap untuk bbox debrief diambil **sekali** lewat backend saat persiapan, disimpan beserta `retrieved_at`, lalu ditampilkan sebagai `image` source. Tidak ada permintaan ubin WMS selama sesi. Bila nama layer belum diberikan, lapisan ini dilewati.
- **Kamera**: `map.flyTo({center, zoom, pitch, bearing})` dari data tahap. Terrain exaggeration ±1,5 supaya kerucut terlihat di proyektor.
- **Lisensi peta** tampil di kontrol atribusi MapLibre dan di `docs/DATA_LICENSES.md`.

---

## Akses dan Keamanan

- **Admin**: hanya lewat CLI di laptop server, jadi tidak ada endpoint admin di jaringan. Jika halaman admin dibangun (P3): kata sandi `ADMIN_PASSWORD_HASH` (scrypt) di env.
- **Fasilitator**:
  - Kode akses 10 karakter dibuat lewat `code:create`, disimpan scrypt + salt, punya masa berlaku, bisa dicabut.
  - Login → token acak 32 byte, hash-nya di `auth_session`. Cookie `HttpOnly; SameSite=Strict`, berlaku 8 jam.
  - Atribut `Secure` dipasang hanya bila permintaan datang lewat HTTPS. Di hotspot lokal (http) cookie `Secure` tidak akan disimpan peramban.
- **Peserta**: `deviceId` acak di `localStorage`, tanpa cookie autentikasi. Dibuat dengan `crypto.getRandomValues`, bukan `crypto.randomUUID`, karena `randomUUID` tidak tersedia di halaman http (bukan secure context).
- **Validasi**: zod di setiap route dan event socket. Body maks. 16 KB.
- **Batas laju**:
  - `@fastify/rate-limit`: login admin/fasilitator 5/menit/IP; endpoint gabung peserta 300/menit/IP (longgar karena Wi-Fi tempat acara bisa berbagi satu IP).
  - Socket: 5 event/detik per koneksi (token bucket), satu peserta per `deviceId` per sesi.
  - Maks. 60 peserta per sesi.
- **Header**: `@fastify/helmet` dengan CSP `default-src 'self'`. `worker-src blob:` untuk MapLibre. Tanpa CDN pihak ketiga.
- **Rahasia**: `.env` (git-ignored), `.env.example` lengkap. Pemindai rahasia sebelum commit bersifat opsional (cek lisensi alatnya dulu).
- **Audit**: `npm audit --omit=dev` dan `npm sbom --sbom-format cyclonedx` disimpan di `docs/SECURITY_AUDIT.md` dan `docs/sbom.json`.

---

## Menjalankan dan Deploy

**Utama: laptop sebagai server (gratis)**

- `npm install && npm run build && npm start`. Server mendengarkan di `0.0.0.0:3000`. Saat start, server mencetak URL LAN (`http://<ip-laptop>:3000`) dan QR-nya di terminal.
- Ponsel peserta tersambung ke hotspot laptop (atau Wi-Fi yang sama). Layar fasilitator dibuka di laptop yang sama atau laptop lain di jaringan itu.
- **Windows**: izinkan Node.js di Windows Defender Firewall untuk jaringan privat (port 3000), dan set profil jaringan hotspot ke "Private". Ini paling sering bikin ponsel tidak bisa tersambung.
- Penyimpanan memakai `node:sqlite` bawaan Node (≥ 22.13), jadi `npm install` tidak meng-compile apa pun dan tidak butuh Visual Studio C++. Node bisa mencetak `ExperimentalWarning` untuk SQLite; aman diabaikan (lihat README).
- README menjelaskan langkah yang sama untuk juri. Tanpa kredensial, replay tetap jalan dari skenario; panel status terkini menampilkan "pembaruan tidak tersedia".
- Uji 3–5 ponsel di hotspot paling lambat 12 Des.

**Opsional: hanya jika masuk final dan presentasinya daring**

- Dockerfile multi-stage + docker-compose (`app` + `caddy`) di VPS, dengan Caddyfile `<ip>.nip.io { reverse_proxy app:3000 }`. Caddy menerbitkan sertifikat HTTPS otomatis, dan WebSocket ikut ter-proxy. Berkas ini disiapkan di folder `deploy/` tapi tidak dijalankan sebelum dibutuhkan.

---

## Pengujian

| Uji | Jenis | Membuktikan |
|---|---|---|
| Filter diketahui-pada | unit | SC-005; butir tidak bocor sebelum waktunya |
| Validator skenario | unit | SC-004; skenario cacat ditolak |
| TokenManager | unit (jam dipalsukan) | SC-008; tidak ada login kedua < 60 menit; 401 tidak memicu login |
| Limiter + Retry-After | unit | FR-044 |
| Mesin fase | unit | FR-003/004; transisi ilegal ditolak |
| Alur socket (1 fasil + 3 peserta, putus-sambung) | integrasi | SC-007; satu suara per peserta per tahap |
| Ekspor | integrasi | FR-010; tanpa data pribadi |
| Uji 3–5 ponsel (Android + iOS bila ada) di hotspot laptop server | manual | SC-001, SC-003 |
| Jalankan dari clone bersih tanpa `.env` (simulasi juri) | manual | replay jalan tanpa kredensial |
| Uji orang luar tim dengan panduan 1 halaman | manual | SC-010 |

---

## Risiko dan Jalur Cadangan

| Risiko | Jalur cadangan |
|---|---|
| Kredensial terlambat (lewat 11 Des 12.00) | Tetap Semeru 2021. Bangun dengan fixture dari contoh respons Postman (format saja, bukan data sejarah). Skenario diisi dulu dari siaran pers ESDM dan BNPB dengan label lembaga. Butir MAGMA ditambahkan begitu snapshot ada. Pindah ke Semeru 2025 hanya jika API terbukti tidak punya data 2021 **dan** punya data 2025 |
| Data SMR 2021 kosong/bolong | Skenario cadangan Semeru 19 Nov 2025 (keputusan 11 Des 12.00) |
| Nama layer KRB tidak datang | Debrief tanpa KRB; zona rekomendasi dari teks resmi tetap tampil |
| Ubin DEM/basemap gagal diunduh | OpenFreeMap daring + AWS Terrain Tiles langsung (atribusi tetap) |
| Ponsel tidak bisa tersambung ke laptop | Cek firewall Windows dan profil jaringan "Private"; cadangan: ponsel anggota tim sebagai hotspot dan laptop ikut tersambung ke situ |
| Socket bermasalah di jaringan peserta | Socket.IO fallback long-polling sudah bawaan; uji di 12 Des |
| Snapshot belum lengkap saat kredensial mati | Snapshot dijadwalkan 11 Des siang; cek kelengkapan 12 Des; tarik ulang terakhir 13 Des sebelum 23.00 |

## Complexity Tracking

Tidak ada pelanggaran konstitusi yang perlu dibenarkan. npm workspaces dipakai hanya agar skema zod bisa dipakai bersama server dan web. Itu satu-satunya struktur tambahan.

## Diserahkan ke Pembangun

- Gaya visual, palet replay (asal beda dari warna level MAGMA), tipografi.
- Nama berkas dan pembagian modul di dalam folder yang sudah ditentukan.
- Panjang kode ruang dan format QR (asal memenuhi FR-001).
- Nilai exaggeration medan, sudut kamera per tahap.
- Lebar sudut sektor 5 km SSE (dicatat di skenario sebagai pilihan tim).
