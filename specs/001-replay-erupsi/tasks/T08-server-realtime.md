# T08: Server HTTP + Socket.IO

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T08-server-realtime.md` (template: `docs/tasks/_TEMPLATE.md`).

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
