# T03: Basis data SQLite

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T03-basis-data.md` (template: `docs/tasks/_TEMPLATE.md`).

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

- [ ] **Step 4: Jalankan, pastikan lulus. (Diganti T03b, 11 Des: penyimpanan memakai `node:sqlite` bawaan Node ≥ 22.13, tanpa compile native)**

- [ ] **Step 5: Commit** — `feat(server): skema SQLite`
