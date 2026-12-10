# Rewindu Implementation Plan (tasks.md)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun Rewindu MVP: replay erupsi Semeru 4 Des 2021 dalam 5 tahap voting + debrief. Fasilitator menayangkan peta 3D di laptop, peserta memilih lewat ponsel di hotspot yang sama, dan semua informasi tampil dari sumber resmi sesuai aturan diketahui-pada.

**Architecture:** Satu proses Node (Fastify + Socket.IO + SQLite) di laptop tim melayani REST, voting realtime, berkas statis, dan ubin peta. Klien MAGMA dan fungsi admin hanya ada di server (CLI). Skenario adalah berkas JSON tervalidasi; replay hanya membaca skenario + snapshot.

**Tech Stack:** TypeScript, Node LTS, npm workspaces, Fastify 5.12.8, Socket.IO 4.8.4, zod 4.6.7, better-sqlite3 13.2.0, MapLibre GL JS 6.22.0, @turf/turf 7.5.1, qrcode 1.5.4, Vite 8.4.2, Vitest.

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

## Jadwal dan Checkpoint

| Kapan | Task | Checkpoint |
|---|---|---|
| 11 Des dini hari | 1 | `git init`, commit pertama, `.env.example` |
| 11 Des pagi | 2, 3, 4 | **CLI `snapshot` siap sebelum 11.00** |
| 11 Des 11.00–12.00 | 4 (langkah manual) | **Go/no-go data pukul 12.00** (jawab 6 pertanyaan) |
| 11 Des siang–malam | 5, 6, 7, 8, 9 (paralel) | Alur ujung ke ujung dengan skenario contoh |
| 11 Des malam | 9 | Skenario Semeru v1 lolos `validate` |
| 12 Des | 10, 11, 12 | **Uji 3–5 ponsel di hotspot paling lambat 12 Des malam** |
| 13 Des s.d. 12.00 | 12 (perbaikan) | **Feature freeze 12.00** |
| 13 Des 12.00–18.00 | 13 | Paket pengumpulan siap; snapshot final sebelum 23.00 |

Task 5, 6, 7 hanya bergantung pada Task 1–2 dan bisa dikerjakan paralel. Task 9 (konten) dikerjakan orang berbeda dari Task 8/11.

---

### Task 1: Kerangka repo, konfigurasi, dan dokumen wajib

**Files:**
- Create: `package.json` (workspaces `apps/*`, `packages/*`; scripts `build`, `start`, `dev`, `test`, `admin`), `tsconfig.base.json`, `.gitignore`, `.env.example`, `README.md`
- Create: `apps/server/package.json`, `apps/server/tsconfig.json`, `apps/server/src/config.ts`
- Create: `apps/web/package.json`, `packages/shared/package.json`
- Create: `docs/KOMPONEN.md`, `docs/DATA_LICENSES.md`, `docs/AI_USAGE.md`, `docs/API_MAGMA.md`
- Test: `apps/server/test/config.test.ts`

**Interfaces:**
- Produces: `loadConfig(env: NodeJS.ProcessEnv): Config` dengan `Config = { port: number; host: string; dbPath: string; scenarioDir: string; tilesDir: string; magma: { baseUrl: string; appId?: string; secretKey?: string }; statusTtlMenit: number }`.

- [ ] **Step 1: `git init` di folder Rewindu, lalu commit spesifikasi yang sudah ada**

```bash
git init
git add .specify specs
git commit -m "docs: constitution, spec, plan, tasks Rewindu"
```

- [ ] **Step 2: Buat `.gitignore` dan `.env.example`**

`.gitignore` minimal: `node_modules/`, `dist/`, `.env`, `data/`, `*.db`, `*.db-*`.
`.env.example` berisi persis kunci ini (nilai kosong untuk kredensial):

```
PORT=3000
HOST=0.0.0.0
DB_PATH=./data/app.db
SCENARIO_DIR=./scenarios
TILES_DIR=./data/tiles
MAGMA_BASE_URL=https://vsi.esdm.go.id/data/api
MAGMA_APP_ID=
MAGMA_SECRET_KEY=
STATUS_TTL_MENIT=10
```

- [ ] **Step 3: Tulis tes `config.test.ts` yang gagal**

```ts
test("loadConfig memakai default dan tidak mewajibkan kredensial", () => {
  const c = loadConfig({});
  expect(c.port).toBe(3000);
  expect(c.host).toBe("0.0.0.0");
  expect(c.magma.appId).toBeUndefined();
  expect(c.statusTtlMenit).toBe(10);
});
test("loadConfig menolak PORT bukan angka", () => {
  expect(() => loadConfig({ PORT: "abc" })).toThrow();
});
```

- [ ] **Step 4: Jalankan `npm test -w apps/server`, pastikan gagal karena `loadConfig` belum ada**

- [ ] **Step 5: Implementasikan `loadConfig` di `apps/server/src/config.ts` dengan zod**

- [ ] **Step 6: Jalankan tes, pastikan lulus**

- [ ] **Step 7: Isi kerangka dokumen**

`docs/KOMPONEN.md` berisi tabel `Nama | Versi | Sumber | Lisensi | Dipakai untuk`, diisi untuk setiap paket yang sudah terpasang. `docs/AI_USAGE.md` mencatat asisten AI yang dipakai dan kegunaannya. `README.md` minimal berisi nama, subjudul "putar ulang erupsi, latih keputusan", dan langkah `npm install`, `npm run build`, `npm start`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: kerangka repo, config, dokumen wajib"
```

---

### Task 2: Skema bersama dan util waktu (`packages/shared`)

**Files:**
- Create: `packages/shared/src/scenario.ts`, `packages/shared/src/events.ts`, `packages/shared/src/waktu.ts`, `packages/shared/src/index.ts`
- Test: `packages/shared/test/scenario.test.ts`, `packages/shared/test/waktu.test.ts`

**Interfaces:**
- Produces (zod schema + `type X = z.infer<typeof X>`): `Sumber`, `Butir`, `Pilihan`, `LapisanPeta`, `Tahap`, `Skenario` (field persis seperti plan.md bagian "Skema skenario").
- Produces: `Peran = z.enum(["warga","pelajar","guru","perangkat_desa","bpbd_relawan","lainnya"])`, `LABEL_PERAN: Record<Peran, string>`.
- Produces: `Fase = z.enum(["lobi","pembuka","pengantar","voting","terkunci","hasil","rekomendasi","panduan","debrief","ditutup"])`.
- Produces: `AksiFasil = z.enum(["mulai","bukaVoting","kunci","bukaHasil","bukaRekomendasi","bukaPanduan","tahapBerikutnya","debrief","tutup"])`.
- Produces: `GabungPayload = z.object({ peran: Peran })`, `PilihPayload = z.object({ tahapIndex: z.number().int().min(0), optionId: z.string().max(8) })`.
- Produces: `formatWaktu(iso: string, zona: string): string` (contoh keluaran `"4 Des 2021, 14.50 WIB"`), `labelZona(zona: string): "WIB" | "WITA" | "WIT"`.

- [ ] **Step 1: Tulis tes skema yang gagal**

```ts
test("skenario minimal valid lolos", () => {
  expect(Skenario.safeParse(fixtureMinimal).success).toBe(true);
});
test("butir tanpa sumber ditolak", () => { /* hapus fixture.tahap[0].butir[0].sumber → success false */ });
test("pilihan lebih dari 4 ditolak", () => { /* 5 pilihan → success false */ });
test("timerDetik 20 ditolak, default 60", () => {
  /* timerDetik: 20 → false; tanpa timerDetik → parsed.tahap[0].timerDetik === 60 */
});
test("PilihPayload menolak optionId panjang", () => {
  expect(PilihPayload.safeParse({ tahapIndex: 0, optionId: "x".repeat(9) }).success).toBe(false);
});
```

Simpan `fixtureMinimal` di `packages/shared/test/fixtures/minimal.json`: 1 tahap pembuka tanpa voting + 1 tahap voting dengan 1 butir `peristiwa`, 1 butir `rekomendasi`, 3 pilihan. Fixture ini dipakai ulang Task 5, 6, dan 8.

- [ ] **Step 2: Tulis tes waktu yang gagal**

```ts
test("formatWaktu menampilkan WIB walau TZ proses UTC", () => {
  expect(formatWaktu("2021-12-04T07:50:00Z", "Asia/Jakarta")).toBe("4 Des 2021, 14.50 WIB");
});
```

Script tes paket ini dijalankan dengan `TZ=UTC` (pakai `cross-env`, MIT, dan catat di KOMPONEN.md) supaya Review Focus 5 terbukti.

- [ ] **Step 3: Jalankan `npm test -w packages/shared`, pastikan gagal**

- [ ] **Step 4: Implementasikan skema dan `formatWaktu`**

Pakai `Intl.DateTimeFormat("id-ID", { timeZone: zona, ... })` dengan format bulan singkat, lalu ganti `:` jam menjadi `.`.

- [ ] **Step 5: Jalankan tes, pastikan lulus**

- [ ] **Step 6: Commit**

```bash
git commit -am "feat(shared): skema skenario, event socket, format waktu"
```

---

### Task 3: Basis data SQLite

**Files:**
- Create: `apps/server/src/db/index.ts`, `apps/server/src/db/schema.sql`, `apps/server/src/jam.ts`
- Test: `apps/server/test/db.test.ts`

**Interfaces:**
- Produces: `type Jam = { now(): Date; sleep(ms: number): Promise<void> }` dan `jamSistem: Jam` di `apps/server/src/jam.ts`. Dipakai Task 4–8; tes memakai jam palsu yang bisa dimajukan.
- Produces: `openDb(path: string): Database.Database`. Membuat folder induk bila belum ada, `PRAGMA journal_mode=WAL`, lalu menjalankan `schema.sql` (idempoten, `CREATE TABLE IF NOT EXISTS`). Tabel persis seperti plan.md bagian "Model Data" (tanpa `auth_session.role='admin'` karena admin lewat CLI; kolom `role` tetap ada).

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("openDb membuat semua tabel", () => {
  const db = openDb(":memory:");
  const names = db.prepare("select name from sqlite_master where type='table'").all().map(r => r.name);
  expect(names).toEqual(expect.arrayContaining([
    "magma_token","magma_snapshot","magma_usage","facilitator_code","auth_session",
    "scenario_state","session","participant","vote"]));
});
test("vote: satu baris per (session, tahap, participant)", () => {
  /* insert ... on conflict(session_id, stage_index, participant_id) do update → count tetap 1 */
});
test("openDb dua kali pada berkas yang sama tidak gagal", () => { /* pakai tmpdir */ });
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `openDb` dan `schema.sql`**

- [ ] **Step 4: Jalankan, pastikan lulus. Di Windows, pastikan `npm install` better-sqlite3 memakai binary prebuilt (Node LTS)**

- [ ] **Step 5: Commit** — `feat(server): skema SQLite`

---

### Task 4: Klien MAGMA, snapshot, dan CLI admin data (P1, sebelum 11.00)

**Files:**
- Create: `apps/server/src/magma/token-manager.ts`, `apps/server/src/magma/rate-limiter.ts`, `apps/server/src/magma/client.ts`, `apps/server/src/magma/snapshot.ts`, `apps/server/src/magma/status.ts`
- Create: `apps/server/src/cli/index.ts` (perintah `snapshot`, `snapshot:list`, `snapshot:show`, `magma:status`, `status:refresh`, `wms:fetch`)
- Test: `apps/server/test/magma.test.ts`, `apps/server/test/snapshot.test.ts`

**Interfaces:**
- Consumes: `openDb`, `Jam`, `loadConfig`.
- Produces:
  - `class LoginDitolakError extends Error { bolehLoginPada: Date }`; `class KredensialTidakAktifError extends Error {}`.
  - `class TokenManager { constructor(db, jam: Jam, login: () => Promise<{ token: string; expired_at: string }>); ambilToken(): Promise<string>; tandaiTidakAktif(): void; status(): { adaToken: boolean; loginTerakhir: string | null; bolehLoginPada: string | null; expiredAt: string | null; tidakAktif: boolean } }`
  - `class RateLimiter { constructor(jam: Jam, opts: { perMenit: number; jedaMinMs: number }); jalankan<T>(fn: () => Promise<T>): Promise<T> }`
  - `createMagmaClient(deps: { config: Config["magma"]; db; jam: Jam; fetch: typeof fetch }): { get(path: string, params?: Record<string, string | number>): Promise<{ status: number; body: unknown }>; tokenManager: TokenManager }`
  - `requestKey(path: string, params: Record<string, string | number>): string` (sha256 dari path + params terurut)
  - `tarikSnapshot(client, db, opts: { kode: string; mulai: string; selesai: string; jenis: ("var"|"ven"|"vona"|"press")[] }): Promise<Record<string, number>>` (jumlah record per jenis)
  - `ambilStatusTerkini(db, kode: string, ttlMenit: number, jam: Jam): { data: unknown | null; diambilPada: string | null; kedaluwarsa: boolean; pembaruanTersedia: boolean }`

Aturan yang dipatok (dari dokumentasi API):
- Login: `POST {baseUrl}/login/stakeholder?app_id=…&secret_key=…`. Respons berisi `token`, `type: "Bearer"`, `days_remaining`, `expired_at` (token mati pukul 00.00 UTC sesudah tanggal `expired_at`).
- Endpoint: `/v2/volcano/list`, `/v2/volcano/{var|ven|vona}/filter?code=&start_date=&end_date=&page=`, `/v2/press-release?volcode=&start_date=&end_date=&limit=100&page=`, `/v2/press-release/{route}`.
- Pagination: lanjut selama `links.next` bukan `null`.
- 401/403: jangan login ulang; panggil `tandaiTidakAktif()` dan lempar `KredensialTidakAktifError`.
- 429: tunggu `Retry-After` detik lewat `jam.sleep`, lalu ulangi sekali.

- [ ] **Step 1: Tulis tes yang gagal (jam dan fetch palsu)**

```ts
test("tidak login bila token tersimpan masih berlaku", async () => { /* login mock dipanggil 0 kali */ });
test("menolak login kedua dalam 60 menit", async () => {
  /* login sukses jam 10.00, token dihapus, ambilToken() jam 10.20
     → LoginDitolakError dengan bolehLoginPada = 11.00 */
});
test("percobaan login gagal juga dicatat dan dihitung", async () => { /* login melempar → loginTerakhir terisi */ });
test("401 menandai tidak aktif tanpa login ulang", async () => { /* get() → KredensialTidakAktifError; login 1x saja */ });
test("RateLimiter: 3 panggilan berjarak ≥ 1000 ms", async () => { /* cek jam palsu */ });
test("429 menunggu Retry-After lalu mengulang", async () => { /* sleep dipanggil 5000 */ });
test("secret_key tidak pernah muncul di log", async () => {
  /* logger palsu menangkap semua baris; expect(gabungan).not.toContain(secret) */
});
test("tarikSnapshot mengikuti links.next dan berhenti di null", async () => { /* 3 halaman → 3 record snapshot */ });
test("tarik ulang menimpa record dengan request_key sama", async () => { /* count tetap, retrieved_at baru */ });
test("ambilStatusTerkini: lewat TTL → kedaluwarsa true; tidak aktif → pembaruanTersedia false", () => {});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan modul `magma/` sesuai Interfaces**

Logger pino Fastify memakai `redact: ["req.headers.authorization", "*.secret_key", "*.token"]`. Klien tidak pernah mencatat URL login.

- [ ] **Step 4: Implementasikan CLI `apps/server/src/cli/index.ts`**

Pakai `node:util` `parseArgs`. `npm run admin -- snapshot --kode SMR --mulai 2021-11-30 --selesai 2022-01-01 --jenis var,ven,vona,press` mencetak tabel jumlah record dan peringatan `0 record VAR untuk SMR pada rentang ini` bila kosong. `magma:status` mencetak `status()`. `snapshot:list --kode SMR` mencetak `request_key`, endpoint, parameter, dan `retrieved_at`. `snapshot:show --key <request_key>` mencetak payload JSON apa adanya (bahan kurasi Task 9; tidak perlu sqlite3 CLI di Windows).

- [ ] **Step 5: Jalankan tes, pastikan lulus. Commit** — `feat(server): klien MAGMA aman, snapshot, CLI admin`

- [ ] **Step 6 (manual, laptop server, ketua tim): tarik snapshot sungguhan**

Isi `.env` laptop server dengan kredensial (jangan di laptop lain), lalu:

```bash
npm run admin -- magma:status
npm run admin -- snapshot --kode SMR --mulai 2021-11-30 --selesai 2022-01-01 --jenis var,ven,vona,press
npm run admin -- status:refresh --kode SMR
```

Expected: ringkasan jumlah record > 0 per jenis, dan hanya satu login di `magma:status`.

- [ ] **Step 7 (manual, sebelum 12.00): go/no-go, catat jawaban di `docs/API_MAGMA.md`**

1. Ada record SMR Desember 2021 di filter VAR/VEN/VONA?
2. `gunung_api.status` di VAR 3–4 Des 2021 = 2?
3. VAR berpindah ke laporan 6 jam setelah 16 Des 2021 23.00?
4. Siaran pers 2021 ada?
5. Bagaimana pola kalimat APG dan kolom abu?
6. Apakah CAP VEN by UUID 2021 bisa dibuka?

Keputusan: jika (1) tidak ada, jalankan ulang Step 6 untuk `--mulai 2025-11-17 --selesai 2025-12-01` dan beralih ke skenario Semeru 19 Nov 2025 (plan.md "Risiko"). Commit `docs/API_MAGMA.md`.

---

### Task 5: Pemuat, validator, dan filter diketahui-pada skenario

**Files:**
- Create: `apps/server/src/scenario/loader.ts`, `apps/server/src/scenario/validator.ts`, `apps/server/src/scenario/filter.ts`
- Modify: `apps/server/src/cli/index.ts` (perintah `validate`, `preview`, `publish`, `unpublish`)
- Test: `apps/server/test/scenario.test.ts`

**Interfaces:**
- Consumes: `Skenario`, `Butir` dari `packages/shared`; `openDb`.
- Produces:
  - `validasiSkenario(input: unknown): { ok: true; skenario: Skenario } | { ok: false; galat: string[] }`
  - `muatSkenario(dir: string): Map<string, { skenario?: Skenario; galat: string[]; fileHash: string }>`
  - `kontenTahap(s: Skenario, i: number): { peristiwa: Butir[]; info: Butir[]; rekomendasi: Butir | undefined; panduan: Butir[] }` (algoritma persis plan.md "Filter diketahui-pada")
  - `kontenDebrief(s: Skenario): { butir: Butir[]; lapisan: string[]; pertanyaanDiskusi: string[] }`
  - `skenarioTerbit(db): string[]` (id skenario dengan `published = 1` dan `file_hash` cocok dengan berkas saat ini)

- [ ] **Step 1: Tulis tes yang gagal**

```ts
// tahap.waktu = 2021-12-04T07:50:00Z (14.50 WIB), batasRekonstruksi = 2021-12-04T16:59:59Z
test("info_saat_itu yang terbit 18.00 WIB tidak muncul di tahap 14.50", () => {});
test("peristiwa dengan waktuKejadian 15.20 WIB tidak muncul di tahap 14.50", () => {});
test("peristiwa terbit 5 Des (lewat batas) tidak muncul", () => {});
test("rekomendasi = yang terakhir berlaku sebelum waktu tahap", () => { /* dua rekomendasi, ambil yang lebih baru tapi ≤ waktu tahap */ });
test("terbit_kemudian tidak pernah muncul di kontenTahap, muncul di kontenDebrief", () => {});
test("validator menolak terbit_kemudian di dalam tahap", () => {});
test("validator menolak peristiwa tanpa waktuKejadian", () => {});
test("validator menolak tahap bervoting tanpa rekomendasi yang berlaku", () => {});
test("validator menolak lapisan garis/poligon/kolom (bukan wms) dengan ilustrasi:false", () => {});
test("skenario yang berkasnya berubah setelah publish tidak dianggap terbit", () => {});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `validator.ts`, `filter.ts`, `loader.ts`**

Validator = `Skenario.safeParse` + aturan tambahan di atas. Pesan galat berbahasa Indonesia dan menyebut `tahap[i].butir[j].id`.

- [ ] **Step 4: Tambahkan perintah CLI**

`validate` mencetak per skenario `LOLOS` atau daftar galat (exit code 1 bila ada yang gagal). `preview --id --tahap` mencetak JSON hasil `kontenTahap`. `publish` menolak skenario yang tidak lolos.

- [ ] **Step 5: Jalankan tes, pastikan lulus. Commit** — `feat(server): validator dan filter diketahui-pada`

---

### Task 6: Mesin fase sesi, suara, hasil, ekspor

**Files:**
- Create: `apps/server/src/session/kode-ruang.ts`, `apps/server/src/session/store.ts`, `apps/server/src/session/ekspor.ts`
- Test: `apps/server/test/session.test.ts`

**Interfaces:**
- Consumes: `openDb`, `Fase`, `AksiFasil`, `Peran`, `Skenario`.
- Produces:
  - `buatKodeRuang(rng?: () => number): string` (6 karakter dari alfabet Global Constraints)
  - `type Sesi = { id: string; kodeRuang: string; scenarioId: string; tahapIndex: number; fase: Fase; batasWaktu: string | null; ditutup: boolean }`
  - `class SesiStore { constructor(db, jam: Jam, ambilSkenario: (id: string) => Skenario);`
    `buat(scenarioId: string, facilitatorCodeId: number): Sesi;`
    `ambil(id: string): Sesi | undefined; ambilDariKode(kode: string): Sesi | undefined;`
    `transisi(id: string, aksi: AksiFasil): Sesi;` (lempar `TransisiIlegalError`)
    `kunciJikaWaktuHabis(id: string): Sesi | undefined;`
    `gabung(sessionId: string, deviceId: string, peran: Peran): { participantId: string; baru: boolean };` (lempar `RuangPenuhError` bila 60)
    `pilih(sessionId: string, participantId: string, tahapIndex: number, optionId: string): void;` (lempar `PilihanDitolakError`)
    `jumlahMenjawab(sessionId: string): { menjawab: number; total: number };`
    `hasil(sessionId: string, tahapIndex: number): { perPilihan: Record<string, Record<Peran, number>>; tidakMenjawab: Record<Peran, number> } }`
  - `eksporCsv(store: SesiStore, sessionId: string): string` (kolom `tahap,judul,pilihan,teks_pilihan,peran,jumlah`), `eksporJson(...)`

Urutan fase: `lobi → pembuka → [pengantar → voting → terkunci → hasil → rekomendasi → panduan] × N → debrief → ditutup`. Tahap tanpa `pertanyaan` melompat dari `pengantar` langsung ke `tahapBerikutnya`. `bukaVoting` mengisi `batasWaktu = now + timerDetik`. Setiap transisi ditulis ke SQLite sebelum dikembalikan.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("urutan lengkap satu tahap berjalan", () => {});
test("bukaHasil saat voting ditolak (TransisiIlegalError)", () => {});
test("kunciJikaWaktuHabis mengunci setelah batasWaktu lewat, tidak sebelumnya", () => {});
test("pilih di luar fase voting ditolak", () => {});
test("ganti pilihan menimpa, bukan menambah", () => { /* hasil total tetap 1 */ });
test("optionId yang tidak ada di tahap aktif ditolak", () => {});
test("gabung ulang deviceId sama → participantId sama, baru=false", () => {});
test("peserta ke-61 ditolak RuangPenuhError", () => {});
test("hasil memecah per peran dan menghitung tidakMenjawab", () => {});
test("store baru pada db yang sama memulihkan fase, tahap, batasWaktu, dan suara", () => {}); // Review Focus 2
test("kode ruang tidak memuat 0 O 1 I L", () => { /* 1000 kali */ });
test("ekspor CSV tanpa deviceId/participantId", () => {});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `kode-ruang.ts`, `store.ts`, `ekspor.ts`**

- [ ] **Step 4: Jalankan tes, pastikan lulus. Commit** — `feat(server): mesin fase sesi dan voting`

---

### Task 7: Akses fasilitator

**Files:**
- Create: `apps/server/src/auth/kode-akses.ts`, `apps/server/src/auth/sesi-auth.ts`
- Modify: `apps/server/src/cli/index.ts` (`code:create`, `code:revoke`, `code:list`)
- Test: `apps/server/test/auth.test.ts`

**Interfaces:**
- Produces:
  - `buatKodeAkses(db, label: string, hari: number): { id: number; kode: string }` (kode 10 karakter, alfabet sama dengan kode ruang; disimpan `scrypt` + salt 16 byte)
  - `verifikasiKodeAkses(db, kode: string, jam: Jam): number | null` (id, atau null bila salah/kedaluwarsa/dicabut; bandingkan dengan `timingSafeEqual`)
  - `cabutKodeAkses(db, id: number): void`
  - `buatSesiAuth(db, codeId: number, jam: Jam): string` (token 32 byte base64url; simpan sha256-nya; berlaku 8 jam)
  - `cekSesiAuth(db, token: string, jam: Jam): { codeId: number } | null` (null juga bila kodenya sudah dicabut)
  - `opsiCookie(isHttps: boolean): { httpOnly: true; sameSite: "strict"; secure: boolean; path: "/"; maxAge: 28800 }`

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("kode ditampilkan sekali dan disimpan sebagai hash", () => { /* kolom code_hash !== kode */ });
test("kode kedaluwarsa atau dicabut ditolak", () => {});
test("sesi auth dari kode yang dicabut tidak berlaku lagi", () => {});
test("opsiCookie(false).secure === false; opsiCookie(true).secure === true", () => {});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan, plus perintah CLI** (`code:create --label "Guru SMPN 1" --hari 7` mencetak kode sekali)

- [ ] **Step 4: Jalankan tes, pastikan lulus. Commit** — `feat(server): kode akses fasilitator`

---

### Task 8: Server HTTP + Socket.IO

**Files:**
- Create: `apps/server/src/server.ts`, `apps/server/src/index.ts`, `apps/server/src/routes/fasil.ts`, `apps/server/src/routes/peserta.ts`, `apps/server/src/routes/status.ts`, `apps/server/src/realtime/socket.ts`
- Test: `apps/server/test/server.test.ts` (memakai `socket.io-client` sungguhan terhadap server di port acak)

**Interfaces:**
- Consumes: semua modul Task 3–7.
- Produces: `buildServer(deps: { config: Config; db; jam: Jam; magma?: ReturnType<typeof createMagmaClient> }): Promise<{ app: FastifyInstance; io: Server; tutup(): Promise<void> }>`.
- REST persis plan.md "Kontrak → REST". Socket persis plan.md "Kontrak → Socket.IO". Nama event server→klien: `sesi:status`, `sesi:jumlah`, `sesi:hasil`, `galat`.
- `sesi:status` untuk **fasilitator** berisi status sesi + `kontenTahap()` lengkap (peristiwa, info, rekomendasi, panduan) di setiap fase; UI fasilitator yang menahan rekomendasi/panduan sampai fasenya.
- `sesi:status` untuk **peserta** berisi `{ tahapIndex, fase, batasWaktu, judul, tokoh, lokasiNama, waktuTahap, pertanyaan, pilihan, pilihanSaya, rekomendasi?, panduan? }`. `rekomendasi` baru dikirim mulai fase `rekomendasi`, `panduan` mulai fase `panduan`. Data peserta lain tidak pernah dikirim ke peserta.
- Timer: `setInterval` 1 detik di server memanggil `kunciJikaWaktuHabis` untuk sesi berfase `voting` (ini timer server, bukan polling klien).
- `@fastify/rate-limit`: `/api/fasil/login` 5/menit/IP; `/api/join/:kode` 300/menit/IP. Socket: maks. 5 event/detik per koneksi.
- `@fastify/helmet` CSP `default-src 'self'; worker-src 'self' blob:; img-src 'self' data: blob:`.
- `GET /api/status-terkini/:kode` memakai `ambilStatusTerkini`; tidak pernah memanggil MAGMA saat request (pembaruan hanya lewat CLI `status:refresh`).
- `index.ts`: `loadConfig(process.env)` → `buildServer` → listen `host:port`, lalu cetak `http://<setiap IPv4 LAN>:<port>` dan QR terminal (`qrcode.toString(url, { type: "terminal" })`).

- [ ] **Step 1: Tulis tes integrasi yang gagal**

```ts
test("alur: fasil buat sesi, 3 peserta gabung, voting, kunci timer, hasil, rekomendasi", async () => {});
test("peserta mengirim fasil:kunci → galat, status tidak berubah", async () => {});
test("payload pilih tidak valid ditolak tanpa mengubah suara", async () => {});
test("putus-sambung dengan deviceId sama tidak menggandakan suara", async () => {}); // SC-007
test("selama voting, fasil hanya menerima sesi:jumlah, bukan distribusi", async () => {});
test("60 peserta dari IP yang sama bisa gabung", async () => {}); // Review Focus 1
test("peserta yang gabung saat fase hasil tidak bisa memilih tahap itu", async () => {}); // Review Focus 3
test("server dibangun ulang di db yang sama → klien tersambung lagi menerima fase dan batasWaktu yang sama", async () => {}); // Review Focus 2
test("tanpa kredensial MAGMA, server tetap start dan /api/status-terkini menyatakan pembaruan tidak tersedia", async () => {});
test("cookie fasil tanpa Secure pada http", async () => {});
```

Pakai `timerDetik` 30 di fixture dan jam palsu yang dimajukan untuk tes timer.

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `server.ts`, route, dan `realtime/socket.ts`**

- [ ] **Step 4: Jalankan semua tes server, pastikan lulus**

- [ ] **Step 5: Smoke test manual** — `npm run dev`, buka `http://localhost:3000/api/join/XXXXXX`. Expected: `{"ada":false}`.

- [ ] **Step 6: Commit** — `feat(server): REST, Socket.IO, timer, rate limit`

---

### Task 9: Konten skenario Semeru 4 Des 2021 v1 (kurasi, orang berbeda dari Task 8/11)

**Files:**
- Create: `scenarios/semeru-2021-12-04.json`
- Create: `docs/PANDUAN_FASILITATOR.md` (maks. 1 halaman: persiapan, pembuka, alur per tahap, kalimat penutup, checklist netralitas)
- Modify: `docs/DATA_LICENSES.md` (sumber setiap butir non-MAGMA)

**Interfaces:**
- Consumes: skema `Skenario` (Task 2); snapshot di `data/app.db` (Task 4); validator CLI (Task 5).
- Produces: skenario dengan `id: "semeru-2021-12-04"`, `zonaWaktu: "Asia/Jakarta"`, `batasRekonstruksi: "2021-12-04T16:59:59Z"`, 1 tahap pembuka + 5 tahap bervoting + debrief, sesuai tabel spec.md "Skenario Pertama".

- [ ] **Step 1: Ambil butir MAGMA dari snapshot**

`npm run admin -- snapshot:list --kode SMR`, lalu `snapshot:show --key <request_key>` untuk tiap record yang relevan. Salin teks VAR/VEN/VONA **verbatim** ke butir dengan `sumber.lembaga = "MAGMA Indonesia, PVMBG"`, `sumber.url = share.url`, dan `sumber.rujukanSnapshot = request_key`.

- [ ] **Step 2: Tambahkan butir non-MAGMA**

Butir dari siaran pers ESDM (PR 428, 431, 451, 463, 22/2022), BNPB, BPBD, dan Darwin VAAC: teks verbatim tanpa tag HTML, `sumber.url`, `diketahuiPada` = waktu terbit sumber. Bila jam terbit tidak diketahui, pakai akhir hari terbit dan tulis catatannya di `konflikSumber`.

- [ ] **Step 3: Isi tokoh, lokasi (koordinat dicek di peta), pertanyaan, 3–4 pilihan per tahap, `panduan` (lapis 2: kewenangan menurut Permen ESDM 15/2011 + panduan BNPB yang relevan), dan `pertanyaanDiskusi`**

Checklist netralitas sebelum lanjut: tidak ada kalimat yang memvonis pihak mana pun; tidak ada "jawaban benar"; angka korban hanya di debrief.

- [ ] **Step 4: Isi `lapisanPeta`**

Titik puncak; zona rekomendasi (1 km + sektor 5 km SSE, `ilustrasi: true`, label `perkiraan bentuk`); jalur APG per tahap (`ilustrasi: true`) dengan panjang mengikuti angka yang sudah terbit (4 km di tahap 3); kolom abu (`ilustrasi: true`); titik lokasi tokoh; titik lokasi terdampak BNPB (debrief). Plus `atribusiPeta`.

- [ ] **Step 5: Validasi**

Run: `npm run admin -- validate --id semeru-2021-12-04`
Expected: `LOLOS`

- [ ] **Step 6: Pratinjau setiap tahap**

`npm run admin -- preview --id semeru-2021-12-04 --tahap <n>` untuk n = 0..5. Cocokkan bahwa tidak ada angka 11 km, Level III, atau KRB 2022 sebelum debrief.

- [ ] **Step 7: Terbitkan dan commit**

`npm run admin -- publish --id semeru-2021-12-04`, lalu `git commit -m "content: skenario Semeru 4 Des 2021 v1"`. Repo tetap privat (spec.md "Keputusan Sementara").

---

### Task 10: Halaman ponsel peserta

**Files:**
- Create: `apps/web/vite.config.ts` (multi-page: `fasil.html`, `j.html`), `apps/web/j.html`, `apps/web/src/peserta/main.ts`, `apps/web/src/peserta/style.css`
- Create: `apps/web/src/shared-ui/dom.ts`, `apps/web/src/shared-ui/banner.ts`, `apps/web/src/shared-ui/device-id.ts`
- Test: `apps/web/test/dom.test.ts`, `apps/web/test/device-id.test.ts` (Vitest + `happy-dom`, MIT)

**Interfaces:**
- Consumes: `GabungPayload`, `PilihPayload`, `LABEL_PERAN`, `formatWaktu` dari shared; event Task 8.
- Produces:
  - `aturTeks(el: HTMLElement, teks: string): void` (hanya `textContent`)
  - `buatDeviceId(storage: Storage, rnd?: (a: Uint8Array) => Uint8Array): string` (32 hex dari `crypto.getRandomValues`, disimpan di `localStorage["rewindu.deviceId"]`)
  - `pasangBanner(root: HTMLElement, tanggalKejadian: string): void`

Layar: kode ruang (dari URL `/j/<kode>`) → pilih peran → tunggu → pertanyaan + tombol pilihan + sisa waktu (dihitung dari `batasWaktu`) → terkunci → reveal (teks resmi + sumber + waktu) → ringkasan akhir. Tanpa MapLibre. Bundle `j.html` ≤ 150 KB terkompresi.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("aturTeks tidak mengeksekusi HTML", () => {
  aturTeks(el, "<img src=x onerror=alert(1)>");
  expect(el.querySelector("img")).toBeNull();
  expect(el.textContent).toBe("<img src=x onerror=alert(1)>");
}); // Review Focus 4
test("buatDeviceId stabil di storage yang sama dan tidak memakai crypto.randomUUID", () => {});
```

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan util dan halaman peserta**

- [ ] **Step 4: Jalankan tes, pastikan lulus**

- [ ] **Step 5: Cek ukuran bundle**

Run: `npm run build -w apps/web` lalu lihat ukuran gzip `j-*.js` di output Vite. Expected: ≤ 150 KB.

- [ ] **Step 6: Commit** — `feat(web): halaman ponsel peserta`

---

### Task 11: Aset peta dan layar fasilitator 3D

**Files:**
- Create: `tools/fetch-dem-tiles.ts`, `tools/extract-basemap.md`
- Create: `apps/web/fasil.html`, `apps/web/src/fasil/main.ts`, `apps/web/src/fasil/peta.ts`, `apps/web/src/fasil/lapisan.ts`, `apps/web/src/fasil/panel.ts`, `apps/web/src/fasil/style.css`
- Modify: `apps/server/src/server.ts` (sajikan `TILES_DIR` di `/tiles/*` dan `data/basemap.pmtiles` di `/basemap.pmtiles`)
- Test: `tools/test/tiles.test.ts`, `apps/web/test/lapisan.test.ts`

**Interfaces:**
- Consumes: event Task 8; `formatWaktu`, `aturTeks`, `pasangBanner`; skema `LapisanPeta`.
- Produces:
  - `daftarUbin(bbox: [number, number, number, number], zMin: number, zMax: number): { z: number; x: number; y: number }[]`
  - `zonaRekomendasi(pusat: [number, number], radiusKm: number, sektorKm: number, bearingDari: number, bearingKe: number): FeatureCollection` (setiap fitur `properties.label = "perkiraan bentuk"`)
  - `jalurApg(garis: Feature<LineString>, km: number): Feature<LineString>` (`properties.label = "ilustrasi"`)
  - `jarakKePuncak(puncak: [number, number], titik: [number, number]): string` (mis. `"±11,2 km (dihitung aplikasi)"`)

Peta: `raster-dem` Terrarium dari `/tiles/terrarium/{z}/{x}/{y}.png`, `terrain: { exaggeration: 1.5 }`, lapisan `hillshade`, basemap PMTiles (protokol `pmtiles`), kontrol atribusi berisi `atribusiPeta` skenario + "SRTM courtesy of the U.S. Geological Survey" + "© OpenStreetMap contributors". Bila `/basemap.pmtiles` tidak ada, pakai style OpenFreeMap daring (plan.md "Peta 3D").

Panel kanan: status saat itu (dari tahap pembuka), kartu `PERISTIWA` dan `INFO SAAT ITU` dengan sumber dan waktu. Bawah: tokoh, pertanyaan, timer, jumlah menjawab, dan tombol aksi sesuai fase. Hasil berupa batang HTML/CSS per pilihan × peran (tanpa library chart). Reveal lapis 1 dan 2, debrief, tombol ekspor CSV/JSON, panel "Status gunung saat ini" terpisah dengan waktu pengambilan.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("daftarUbin bbox Semeru z8 berisi ubin yang memuat puncak", () => {
  const u = daftarUbin([112.65, -8.38, 113.20, -7.84], 8, 8);
  expect(u).toContainEqual({ z: 8, x: 208, y: 133 });
});
test("zonaRekomendasi: lingkaran 1 km dan sektor 5 km berlabel perkiraan bentuk", () => {});
test("jalurApg memotong garis sepanjang 4 km (toleransi 50 m)", () => {});
test("jarakKePuncak memakai koma desimal dan label dihitung aplikasi", () => {});
```

Ubin z8 untuk puncak Semeru (-8,108; 112,922) sudah dihitung: x = 208, y = 133.

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `lapisan.ts` dan `tools/fetch-dem-tiles.ts`**

Skrip mengunduh `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` untuk bbox di atas z8–13, dengan jeda 100 ms dan skip berkas yang sudah ada. Tulis `tools/extract-basemap.md` (langkah `pmtiles extract` untuk bbox yang sama).

- [ ] **Step 4: Jalankan tes, pastikan lulus**

- [ ] **Step 5 (manual): unduh aset di laptop server**

`npx tsx tools/fetch-dem-tiles.ts`, lalu ikuti `tools/extract-basemap.md`. Expected: `data/tiles/terrarium/13/...` terisi; `data/basemap.pmtiles` ada.

- [ ] **Step 6: Implementasikan layar fasilitator (`peta.ts`, `panel.ts`, `main.ts`)**

Kamera `flyTo` dari `tahap.kamera` + `tahap.lokasi`. Lapisan aktif dari `tahap.lapisan`. Setiap teks lewat `aturTeks`.

- [ ] **Step 7 (manual): jalankan satu sesi penuh di laptop dengan 2 tab peserta**

Expected: medan Semeru terlihat 3D; label "ilustrasi"/"perkiraan bentuk" tampil; banner dan atribusi selalu terlihat; tidak ada butir terbit-kemudian sebelum debrief.

- [ ] **Step 8: Commit** — `feat(web): layar fasilitator 3D dan aset peta`

---

### Task 12: Uji lapangan di hotspot

**Files:**
- Modify: `README.md` (bagian "Menjalankan di hotspot", termasuk firewall Windows)

- [ ] **Step 1: Siapkan laptop server**

Windows Defender Firewall mengizinkan Node.js di jaringan privat; profil jaringan hotspot "Private". `npm run build && npm start` mencetak URL LAN dan QR.

- [ ] **Step 2: Jalankan sesi dengan 3–5 ponsel (Android + iOS bila ada)**

Expected: semua bergabung ≤ 30 detik setelah scan QR (SC-001); jumlah menjawab di layar fasilitator berubah ≤ 2 detik (SC-003).

- [ ] **Step 3: Uji putus-sambung**

Satu ponsel masuk mode pesawat 10 detik saat voting, lalu kembali. Expected: pilihan tetap tercatat satu kali (SC-007).

- [ ] **Step 4: Uji restart server**

Matikan server saat voting, nyalakan lagi. Expected: semua klien kembali ke fase dan sisa waktu yang sama.

- [ ] **Step 5: Uji orang luar tim**

Satu orang di luar tim menjalankan sesi hanya dengan `docs/PANDUAN_FASILITATOR.md` (SC-010). Catat masalahnya dan perbaiki yang kritis.

- [ ] **Step 6: Commit perbaikan dan README** — `fix: hasil uji lapangan hotspot`

---

### Task 13: Kepatuhan dan paket pengumpulan (13 Des, setelah feature freeze 12.00)

**Files:**
- Modify: `README.md`, `docs/KOMPONEN.md`, `docs/DATA_LICENSES.md`, `docs/AI_USAGE.md`, `docs/API_MAGMA.md`
- Create: `docs/SECURITY_AUDIT.md`, `docs/sbom.json`

- [ ] **Step 1: Audit dependensi dan SBOM**

```bash
npm audit --omit=dev > docs/SECURITY_AUDIT.md
npm sbom --sbom-format cyclonedx > docs/sbom.json
```

Expected: tidak ada temuan `critical`. Bila ada, perbarui paketnya lalu ulangi.

- [ ] **Step 2: Lengkapi `docs/KOMPONEN.md`**

Cocokkan dengan `npm ls --omit=dev --all` (nama, versi, sumber, lisensi), plus dataset (AWS Terrain Tiles/SRTM, OSM/Protomaps, Copernicus bila dipakai) dan API eksternal (MAGMA).

- [ ] **Step 3: Lengkapi README sesuai Peraturan §6.3**

Nama dan deskripsi, masalah, fitur dan cara kerja, pemanfaatan API MAGMA (rujuk `docs/API_MAGMA.md`), teknologi, instalasi dan penggunaan (termasuk hotspot), tautan repo, dan pernyataan "bukan kanal peringatan resmi PVMBG".

- [ ] **Step 4: Uji clone bersih tanpa `.env` (simulasi juri)**

Clone ke folder baru, `npm install && npm run build && npm start`. Expected: replay jalan dari skenario; panel status menampilkan "pembaruan tidak tersedia"; `git log --all -p | findstr /i "secret_key eyJhbGci"` (Windows) tidak menemukan apa pun.

- [ ] **Step 5: Snapshot final (sebelum 13 Des 23.00 WIB)**

`npm run admin -- status:refresh --kode SMR`. Tarik ulang snapshot hanya bila ada data yang kurang.

- [ ] **Step 6: Rekam video demo 2–3 menit untuk orang awam**

Isi: masalah → pembuka → satu tahap penuh (voting di ponsel, hasil, reveal) → debrief → penegasan "replay historis, bukan peringatan".

- [ ] **Step 7: Paket pengumpulan**

Isinya: folder repo + `.git`, video, dokumen di `docs/`, dan surat pengalihan hak ekonomi (ikuti panduan submission panitia). Commit terakhir: `docs: paket pengumpulan`.

---

## Opsional (hanya jika semua di atas selesai)

- Halaman `/admin` (spec US5 P3).
- Efek kolom abu three.js (constitution Prinsip VIII).
- Skenario kedua Semeru 19 Nov 2025.
- Generator draf linimasa dari snapshot (spec US7).
- Berkas `deploy/` (Dockerfile, docker-compose, Caddyfile), hanya bila final daring.
