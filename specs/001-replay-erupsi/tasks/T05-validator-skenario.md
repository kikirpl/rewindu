# T05: Pemuat, validator, dan filter diketahui-pada skenario

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T05-validator-skenario.md` (template: `docs/tasks/_TEMPLATE.md`).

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
