# T12: Uji lapangan di hotspot

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T12-uji-hotspot.md` (template: `docs/tasks/_TEMPLATE.md`).

**Files:**
- Modify: `README.md` (bagian "Menjalankan di hotspot", termasuk firewall Windows)

- [ ] **Step 1: Siapkan laptop server**

Windows Defender Firewall mengizinkan Node.js di jaringan privat; profil jaringan hotspot "Private". `npm run build && npm start` mencetak URL LAN dan QR.

- [ ] **Step 2: Jalankan sesi dengan 3–5 ponsel (Android + iOS bila ada)**

Expected: semua bergabung ≤ 30 detik setelah scan QR (SC-001); jumlah menjawab di layar fasilitator berubah ≤ 2 detik (SC-003).

- [ ] **Step 3: Uji putus-sambung**

Satu ponsel masuk mode pesawat 10 detik saat voting, lalu kembali. Expected: pilihan tetap tercatat satu kali (SC-007).

- [ ] **Step 4: Uji restart server**

Matikan server saat voting, nyalakan lagi. Expected: semua klien kembali ke fase dan sisa waktu yang sama.

- [ ] **Step 5: Uji orang luar tim**

Satu orang di luar tim menjalankan sesi hanya dengan `docs/PANDUAN_FASILITATOR.md` (SC-010). Catat masalahnya dan perbaiki yang kritis.

- [ ] **Step 6: Commit perbaikan dan README** — `fix: hasil uji lapangan hotspot`
