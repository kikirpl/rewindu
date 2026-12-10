# T07: Akses fasilitator

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T07-akses-fasilitator.md` (template: `docs/tasks/_TEMPLATE.md`).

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
