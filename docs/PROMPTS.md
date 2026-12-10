# Prompt Claude Code untuk T04 sampai selesai

Semua aturan sudah ada di `CLAUDE.md`, `.claude/agents/`, dan berkas task, jadi prompt di sini sengaja pendek. Tempel satu prompt per langkah, tunggu hasilnya, cek, lalu lanjut.

Ada dua mode. Pilih satu per gelombang:
- **Mode A, laptop:** satu sesi koordinator membuat worktree dan subagent paralel. Butuh `git`, `node`, dan `npm` di laptop.
- **Mode B, cloud:** satu sesi cloud per task, masing-masing push branch-nya sendiri. Merge dilakukan satu sesi koordinator (boleh di laptop atau cloud).

Kalau limit habis kapan pun: tunggu reset, buka sesi baru di folder/repo yang sama, lalu pakai **Prompt L**.

---

## Mode A (laptop, satu sesi koordinator)

### Prompt A1: gelombang 1 (11 Des pagi, target T04 siap pukul 11.00)

```
Kamu koordinator proyek Rewindu. Ikuti CLAUDE.md persis.
Baca semua dokumen di CLAUDE.md §1, lalu jalankan gelombang 1 secara paralel:
- T04 (pelaksana-sonnet) — PRIORITAS: harus selesai dan di-merge sebelum 11.00 WIB
- T05 (pelaksana-sonnet)
- T06 (pelaksana-sonnet)
- T07 (pelaksana-sonnet)
- T11a = T11 langkah 1–5 saja (pelaksana-3d-opus)
Satu worktree + branch per task sesuai CLAUDE.md §4. Push setiap branch setiap kali subagent berhenti.
Merge dengan urutan CLAUDE.md §4 (T04 boleh di-merge lebih dulu kalau sudah hijau, karena tenggatnya paling dekat).
Setelah tiap merge: npm install && npm run build && npm test di main, perbarui PROGRESS.md, commit, push, lalu kirim penulis-dokumen-haiku untuk task itu.
Jangan kerjakan T04 langkah 6–7 (kredensial); ingatkan saya begitu T04 sudah di main.
Laporkan singkat setiap task selesai: hasil tes, keputusan baru, hal yang perlu saya lakukan.
```

### Prompt A2: gelombang 2 (setelah T04–T07 dan T11a di main)

```
Kamu koordinator Rewindu. Ikuti CLAUDE.md. Baca PROGRESS.md dulu dan pastikan T04–T07 dan T11a selesai.
Jalankan gelombang 2:
1. T08 (pelaksana-sonnet). Tunggu sampai di-merge.
2. Setelah T08 di main, jalankan paralel: T10 (pelaksana-haiku) dan T11b = T11 langkah 6–8 (pelaksana-3d-opus).
   T11b memakai aturTeks dari T10. Bila T10 belum di-merge, T11b boleh mulai dari peta dan lapisan dulu.
Aturan merge, PROGRESS.md, push, dan dokumen per task sama seperti CLAUDE.md.
Langkah manual T11 (unduh ubin dan basemap, sesi penuh) tuliskan sebagai daftar perintah untuk saya jalankan di laptop.
```

### Prompt A3: bantuan konten T09 (setelah data ditarik dan repo sudah privat)

```
Kamu membantu T09 (konten Semeru) proyek Rewindu. Ikuti CLAUDE.md, constitution, dan specs/001-replay-erupsi/tasks/T09-konten-semeru.md.
Pastikan dulu: repo GitHub sudah PRIVAT (tanya saya kalau ragu). Jangan commit apa pun sebelum saya konfirmasi.
Saya akan menempel keluaran `npm run admin -- snapshot:list` dan `snapshot:show`. Dari situ:
1. Susun draf scenarios/semeru-2021-12-04.json sesuai tabel tahap di spec.md, teks MAGMA verbatim dengan rujukanSnapshot.
2. Butir non-MAGMA (ESDM, BNPB, BPBD, VAAC) beri label lembaganya dan tandai "PERLU DICEK TIM: buka tautan, cocokkan kata per kata, isi jam terbit".
3. Tokoh, pilihan jawaban, dan pertanyaan diskusi adalah draf untuk kami koreksi; jalankan checklist netralitas di berkas T09.
4. Jalankan `npm run admin -- validate --id semeru-2021-12-04` sampai LOLOS dan preview tiap tahap.
Kerjakan di branch task/T09-konten-semeru; jangan merge ke main sebelum saya setuju.
```

### Prompt A4: kepatuhan T13 (13 Des, setelah feature freeze 12.00)

```
Kamu koordinator Rewindu. Ikuti CLAUDE.md. Baca PROGRESS.md.
Jalankan T13 langkah 1–4 dengan pelaksana-haiku: audit dependensi, SBOM, lengkapi KOMPONEN.md, DATA_LICENSES.md, AI_USAGE.md, README sesuai Peraturan §6.3, dan uji clone bersih tanpa .env.
Pastikan semua berkas docs/tasks/Txx-*.md sudah ada untuk T04–T11.
Langkah 5–7 (snapshot final, video, paket) adalah tugas saya: buatkan checklist dan draf naskah video 2–3 menit.
```

### Prompt A5: review akhir (setelah T11b di main, sebelum T13)

```
Kamu koordinator Rewindu. Kirim peninjau-opus untuk review akhir seluruh branch main (CLAUDE.md §2).
Sertakan Review Focus dari tasks.md dan semua baris "Keputusan:" di PROGRESS.md.
Setelah laporan datang: temuan Critical dan Important diperbaiki dalam SATU putaran, masing-masing dengan tes yang gagal dulu lalu lulus, lalu npm test penuh.
Temuan Minor dicatat di PROGRESS.md sebagai "Minor (ditunda)". Laporkan ringkasannya ke saya.
```

---

## Mode B (cloud, satu sesi per task)

Buka sesi cloud baru di repo `kikirpl/rewindu` untuk setiap task. **Jangan masukkan kredensial MAGMA ke environment cloud.**

### Prompt B: satu task di cloud (ganti `T05` dan nama branch)

```
Kerjakan task T05 proyek Rewindu sendirian di sesi ini.
Baca CLAUDE.md §1 dan §5, lalu specs/001-replay-erupsi/tasks/T05-validator-skenario.md.
Buat branch task/T05-validator-skenario dari main. Kerjakan dengan TDD, commit setiap langkah hijau, push setelah setiap commit.
Jangan ubah PROGRESS.md, docs/KOMPONEN.md, atau main. Paket baru catat di docs/tasks/T05-validator-skenario.md bagian "Komponen baru".
Selesai: laporkan hasil npm test, keputusan di luar berkas task, dan yang belum selesai.
```

Model per sesi cloud mengikuti tabel `tasks.md`: Sonnet untuk T04–T08, Haiku untuk T10, Opus untuk T11. Setelah sesi-sesi cloud selesai, merge dari satu sesi koordinator dengan **Prompt M**.

### Prompt M: merge hasil sesi cloud

```
Kamu koordinator Rewindu. Ikuti CLAUDE.md. Baca PROGRESS.md.
Branch task yang sudah di-push: <isi, mis. task/T05-validator-skenario, task/T07-akses-fasilitator>.
Merge satu per satu dengan urutan CLAUDE.md §4, selesaikan konflik yang sudah diperkirakan, jalankan npm install && npm run build && npm test setiap kali, perbarui PROGRESS.md, commit, push, lalu kirim penulis-dokumen-haiku untuk tiap task yang di-merge.
```

---

## Prompt AG: satu task di Antigravity CLI

Antigravity membaca `AGENTS.md` otomatis. Jalankan `agy` dari folder repo yang sudah di-clone, lalu:

```
Kerjakan task T06 proyek Rewindu sendirian. Ikuti AGENTS.md (§1 dan §5) dan specs/001-replay-erupsi/tasks/T06-mesin-sesi.md persis.
Buat branch task/T06-mesin-sesi dari main. TDD: tulis tes, jalankan dan lihat gagal, implementasi, lihat lulus. Commit setiap langkah hijau, push setelah setiap commit.
Jangan ubah PROGRESS.md, docs/KOMPONEN.md, atau main. Nama fungsi dan tipe harus persis seperti bagian Interfaces.
Selesai: laporkan alat + model yang kamu pakai, hasil npm test, keputusan di luar berkas task, dan yang belum selesai.
```

Task yang cocok untuk Antigravity: yang tesnya sudah rinci dan tidak menyentuh kredensial, yaitu T06, T07, T10, dan dokumen T13. T04 dan T05 (keamanan API dan aturan akurasi), T11 (3D), serta peran koordinator tetap di Claude Code. Setelah selesai, merge lewat **Prompt M** dari koordinator Claude Code.

## Prompt L: lanjut setelah limit habis (kedua mode)

```
Lanjutkan proyek Rewindu dari posisi terakhir sesuai CLAUDE.md §3.
Baca PROGRESS.md, git log --oneline -20, git worktree list, dan git branch -a.
Sebutkan dulu: task yang selesai, task yang berjalan beserta commit terakhirnya, dan rencana langkah berikutnya. Lalu lanjutkan tanpa mengulang task yang sudah selesai.
```

## Prompt G: go/no-go data (11 Des pukul 12.00, setelah ketua tim menarik data)

```
Ini keluaran `npm run admin -- snapshot:list --kode SMR` dan beberapa `snapshot:show` (bukan kredensial):
<tempel keluaran>
Jawab enam pertanyaan go/no-go di specs/001-replay-erupsi/tasks/T04-klien-magma.md langkah 7, beri rekomendasi: lanjut Semeru 2021 atau pindah ke Semeru 19 Nov 2025. Tulis hasilnya ke docs/API_MAGMA.md, commit, dan push.
```
