# T01: Kerangka repo, konfigurasi, dan dokumen wajib

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T01-kerangka-repo.md` (template: `docs/tasks/_TEMPLATE.md`).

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
