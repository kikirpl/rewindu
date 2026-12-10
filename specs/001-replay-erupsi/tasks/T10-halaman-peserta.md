# T10: Halaman ponsel peserta

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T10-halaman-peserta.md` (template: `docs/tasks/_TEMPLATE.md`).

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
