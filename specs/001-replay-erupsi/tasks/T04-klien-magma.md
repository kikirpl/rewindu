# T04: Klien MAGMA, snapshot, dan CLI admin data (P1, sebelum 11.00)

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T04-klien-magma.md` (template: `docs/tasks/_TEMPLATE.md`).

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

Ikuti `docs/PANDUAN_DATA_MAGMA.md`. Ringkasnya: isi `.env` laptop server dengan kredensial (jangan di laptop lain, jangan di cloud), lalu:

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
