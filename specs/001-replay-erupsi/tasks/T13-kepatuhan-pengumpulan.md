# T13: Kepatuhan dan paket pengumpulan (13 Des, setelah feature freeze 12.00)

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T13-kepatuhan-pengumpulan.md` (template: `docs/tasks/_TEMPLATE.md`).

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
