# T09: Konten skenario Semeru 4 Des 2021 v1 (kurasi, orang berbeda dari Task 8/11)

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T09-konten-semeru.md` (template: `docs/tasks/_TEMPLATE.md`).

**Files:**
- Create: `scenarios/semeru-2021-12-04.json`
- Create: `docs/PANDUAN_FASILITATOR.md` (maks. 1 halaman: persiapan, pembuka, alur per tahap, kalimat penutup, checklist netralitas)
- Modify: `docs/DATA_LICENSES.md` (sumber setiap butir non-MAGMA)

**Interfaces:**
- Consumes: skema `Skenario` (Task 2); snapshot di `data/app.db` (Task 4); validator CLI (Task 5).
- Produces: skenario dengan `id: "semeru-2021-12-04"`, `zonaWaktu: "Asia/Jakarta"`, `batasRekonstruksi: "2021-12-04T23:00:00Z"` (5 Des 2021 06.00 WIB, Konstitusi 1.1.0), 1 tahap pembuka + 5 tahap bervoting + debrief, sesuai tabel spec.md "Skenario Pertama".

- [ ] **Step 1: Ambil butir MAGMA dari snapshot**

`npm run admin -- snapshot:list --kode SMR`, lalu `snapshot:show --key <request_key>` untuk tiap record yang relevan. Salin teks VAR/VEN/VONA **verbatim** ke butir dengan `sumber.lembaga = "MAGMA Indonesia, PVMBG"`, `sumber.url = share.url`, dan `sumber.rujukanSnapshot = request_key`.

Laporan berperiode (VAR 24 jam 3–4 Des; VAR 6 jam mulai 5 Des 2021) yang dipakai sebagai `peristiwa`: `jenisWaktu: "periode"`, isi `periode.mulai`/`periode.selesai`, `diketahuiPada` = akhir periode (kecuali ada jam terbit yang lebih tepat), dan **`waktuKejadian` = akhir periode** (isinya merangkum kejadian sampai akhir periode). Di layar diberi label "terbit sesudah periode laporan". Akibatnya VAR 24 jam 4 Des (berakhir 5 Des 00.00 WIB) tidak tampil di tahap 1–5 yang jamnya lebih awal; ia tampil di debrief atau di tahap yang jamnya ≥ akhir periode. Status `gunung_api.status` VAR 3–5 Des 2021 = 2 (Level II), cocok dengan status yang berlaku.

- [ ] **Step 2: Tambahkan butir non-MAGMA**

Butir dari siaran pers ESDM (PR 428, 431, 451, 463, 22/2022), BNPB, BPBD, dan Darwin VAAC: teks verbatim tanpa tag HTML, `sumber.url`, `diketahuiPada` = waktu terbit sumber. Bila jam terbit tidak diketahui, pakai akhir hari terbit dan tulis catatannya di `konflikSumber`.

- [ ] **Step 3: Isi tokoh, lokasi (koordinat dicek di peta), pertanyaan, 3–4 pilihan per tahap, `panduan` (lapis 2: kewenangan menurut Permen ESDM 15/2011 + panduan BNPB yang relevan), dan `pertanyaanDiskusi`**

Checklist netralitas sebelum lanjut: tidak ada kalimat yang memvonis pihak mana pun; tidak ada "jawaban benar"; angka korban hanya di debrief.

- [ ] **Step 4: Isi `lapisanPeta`**

Titik puncak; zona rekomendasi (1 km + sektor 5 km SSE, `ilustrasi: true`, label `perkiraan bentuk`); jalur APG per tahap (`ilustrasi: true`) dengan panjang mengikuti angka yang sudah terbit (4 km di tahap 3); kolom abu (`ilustrasi: true`); titik lokasi tokoh; titik lokasi terdampak BNPB (debrief). Plus `atribusiPeta`.

- [ ] **Step 5: Validasi**

Run: `npm run admin -- validate --id semeru-2021-12-04`
Expected: `LOLOS`

- [ ] **Step 6: Pratinjau setiap tahap**

`npm run admin -- preview --id semeru-2021-12-04 --tahap <n>` untuk n = 0..5. Cocokkan bahwa tidak ada angka 11 km, Level III, atau KRB 2022 sebelum debrief.

- [ ] **Step 7: Terbitkan dan commit**

`npm run admin -- publish --id semeru-2021-12-04`, lalu `git commit -m "content: skenario Semeru 4 Des 2021 v1"`. Repo tetap privat (spec.md "Keputusan Sementara").
