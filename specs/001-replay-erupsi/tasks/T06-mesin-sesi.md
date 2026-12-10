# T06: Mesin fase sesi, suara, hasil, ekspor

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T06-mesin-sesi.md` (template: `docs/tasks/_TEMPLATE.md`).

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
