# T02: Skema bersama dan util waktu (`packages/shared`)

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T02-skema-bersama.md` (template: `docs/tasks/_TEMPLATE.md`).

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
