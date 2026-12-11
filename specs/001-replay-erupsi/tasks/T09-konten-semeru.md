# T09: Konten skenario Semeru 4 Des 2021 v1 (kurasi, orang berbeda dari Task 8/11)

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T09-konten-semeru.md` (template: `docs/tasks/_TEMPLATE.md`).

**Files:**
- Create: `scenarios/semeru-2021-12-04.json`
- Create: `docs/PANDUAN_FASILITATOR.md` (maks. 1 halaman: persiapan, pembuka, alur per tahap, kalimat penutup, checklist netralitas)
- Modify: `docs/DATA_LICENSES.md` (sumber setiap butir non-MAGMA)

**Interfaces:**
- Consumes: skema `Skenario` (Task 2); snapshot di `data/app.db` (Task 4); validator CLI (Task 5).
- Produces: skenario dengan `id: "semeru-2021-12-04"`, `zonaWaktu: "Asia/Jakarta"`, `batasRekonstruksi: "2021-12-04T23:00:00Z"` (5 Des 2021 06.00 WIB, Konstitusi 1.1.0), 1 tahap pembuka + 6 tahap bervoting (tahap 6 "5 Des pagi" disetujui ketua tim 11 Des 2026) + debrief, sesuai tabel spec.md "Skenario Pertama".

- [ ] **Step 1: Ambil butir MAGMA dari snapshot**

`npm run admin -- snapshot:list --kode SMR`, lalu `snapshot:show --key <request_key>` untuk tiap record yang relevan. Salin teks VAR/VEN/VONA **verbatim** ke butir dengan `sumber.lembaga = "MAGMA Indonesia, PVMBG"`, `sumber.url = share.url`, dan `sumber.rujukanSnapshot = request_key`.

Laporan berperiode (VAR 24 jam 3–4 Des; VAR 6 jam mulai 5 Des 2021) yang dipakai sebagai `peristiwa`: `jenisWaktu: "periode"`, isi `periode.mulai`/`periode.selesai`, `diketahuiPada` = akhir periode (kecuali ada jam terbit yang lebih tepat), dan **`waktuKejadian` = akhir periode** (isinya merangkum kejadian sampai akhir periode). Di layar diberi label "terbit sesudah periode laporan". Akibatnya VAR 24 jam 4 Des (berakhir 5 Des 00.00 WIB) tidak tampil di tahap 1–5 yang jamnya lebih awal; ia tampil di debrief atau di tahap yang jamnya ≥ akhir periode. Status `gunung_api.status` VAR 3–5 Des 2021 = 2 (Level II), cocok dengan status yang berlaku.

Butir VEN (payload hanya punya `local_datetime` kejadian dalam WIB): `jenisWaktu: "kejadian"`, `waktuKejadian` = `local_datetime` dikonversi ke UTC (WIB − 7 jam). `diketahuiPada` diisi bertingkat (Konstitusi 1.2.0):
1. waktu terbit eksplisit di payload bila ada (cek key payload lengkap lewat `snapshot:show`, mis. field CAP `sent`); tanpa `catatanWaktu`;
2. timestamp nama berkas foto (`VEN_SMR<YYYYMMDDHHMMSS>.png`, dibaca sebagai WIB lalu dikonversi ke UTC), dipakai hanya bila ≥ waktu kejadian dan < waktu kejadian + 24 jam; `catatanWaktu: "perkiraan waktu terbit dari nama berkas foto VEN"`;
3. bila foto `null`: waktu kejadian + 30 menit; `catatanWaktu: "perkiraan: waktu kejadian + 30 menit (waktu terbit tidak tercatat)"`.
Teks `visual` disalin verbatim dari payload di `data/app.db`, **bukan** dari layar Command Prompt: konsol Windows bisa merusak karakter UTF-8 (mis. `±` tampil `┬▒`). Jalankan `chcp 65001` dulu sebelum `snapshot:show`, atau salin dari berkas UTF-8. Bila payload aslinya memang memuat karakter rusak, tampilkan apa adanya dan catat di `konflikSumber`.

- [ ] **Step 2: Tambahkan butir non-MAGMA**

Butir dari siaran pers ESDM (PR 428, 431, 451, 463, 22/2022), BNPB, BPBD, dan Darwin VAAC: teks verbatim tanpa tag HTML, `sumber.url`, `diketahuiPada` = waktu terbit sumber. Bila jam terbit tidak diketahui, pakai akhir hari terbit dan tulis catatannya di `konflikSumber`.

**Opsi konten (keputusan tim T09, bukan kode): tahap 6 "5 Des pagi".** Tahap tambahan sesudah tahap 5 yang menampilkan VAR 24 jam 4 Des dan VAR 6 jam pertama 5 Des sebagai informasi resmi yang baru terbit pagi itu. Bila dipakai:
- `waktu` tahap 6 = `2021-12-04T23:00:00Z` (5 Des 06.00 WIB), sama dengan `batasRekonstruksi`. Kedua VAR baru tampil bila `waktuKejadian` dan `diketahuiPada`-nya (akhir periode) ≤ waktu tahap. Cek dulu periode VAR 6 jam pertama di snapshot: bila berakhir 5 Des 06.00 WIB, `diketahuiPada`-nya tepat `2021-12-04T23:00:00Z` dan masih lolos.
- Jenis butir: `info_saat_itu` (cukup `diketahuiPada` ≤ waktu tahap; label "info saat itu") atau `peristiwa` (label "terbit sesudah periode laporan"). Keduanya wajib `jenisWaktu: "periode"` + `periode`, dan `diketahuiPada` ≥ akhir periode (ditegakkan validator T05b).
- Bervoting atau tidak: tanpa `pertanyaan` = tahap tinjauan tanpa voting. Bila bervoting, wajib 2–4 pilihan dan rekomendasi yang berlaku (Level II, rekomendasi yang sama dengan tahap 1–5).
- Struktur menjadi 1 pembuka + 5 tahap bervoting + tahap 6 (+ debrief). Perbarui tabel "Skenario Pertama" di spec.md dan cek durasi sesi (SC-002: 30–45 menit).
- Checklist netralitas tetap berlaku: data korban (termasuk laporan awal BNPB yang terbit sebelum 06.00 WIB) hanya di debrief; tidak ada angka 11 km, Level III, atau KRB 2022.

- [ ] **Step 3: Isi tokoh, lokasi (koordinat dicek di peta), pertanyaan, 3–4 pilihan per tahap, `panduan` (lapis 2: kewenangan menurut Permen ESDM 15/2011 + panduan BNPB yang relevan), dan `pertanyaanDiskusi`**

Checklist netralitas sebelum lanjut: tidak ada kalimat yang memvonis pihak mana pun; tidak ada "jawaban benar"; angka korban hanya di debrief.

- [ ] **Step 4: Isi `lapisanPeta`**

Titik puncak; zona rekomendasi (1 km + sektor 5 km SSE, `ilustrasi: true`, label `perkiraan bentuk`); jalur APG per tahap (`ilustrasi: true`) dengan panjang mengikuti angka yang sudah terbit (4 km di tahap 3); kolom abu (`ilustrasi: true`); titik lokasi tokoh; titik lokasi terdampak BNPB (debrief). Plus `atribusiPeta`.

- [ ] **Step 5: Validasi**

Run: `npm run admin -- validate --id semeru-2021-12-04`
Expected: `LOLOS`

- [ ] **Step 6: Pratinjau setiap tahap**

`npm run admin -- preview --id semeru-2021-12-04 --tahap <n>` untuk n = 0..6. Cocokkan bahwa tidak ada angka 11 km, Level III, atau KRB 2022 sebelum debrief.

- [ ] **Step 7: Terbitkan dan commit**

`npm run admin -- publish --id semeru-2021-12-04`, lalu `git commit -m "content: skenario Semeru 4 Des 2021 v1"`. Repo tetap privat (spec.md "Keputusan Sementara").
