# Rewindu: aturan kerja untuk semua coding agent

Berlaku untuk Claude Code, Antigravity CLI, dan agent lain. Aturan khusus Claude Code (subagent per model) ada di `CLAUDE.md`.

Rewindu adalah aplikasi lomba MAGMA API Hackathon 2026 (PVMBG): replay erupsi Semeru 4 Des 2021 per tahap, fasilitator di laptop (peta 3D), peserta memilih lewat ponsel. Batas waktu: paket siap 13 Des 2026 pukul 18.00 WIB.

## 1. Wajib dibaca sebelum mengerjakan apa pun

Urutan baca (semuanya, jangan dilewati):
1. `PROGRESS.md`: apa yang sudah selesai, sedang berjalan, dan keputusan yang sudah diambil.
2. `.specify/memory/constitution.md`: aturan yang tidak boleh dilanggar.
3. `specs/001-replay-erupsi/spec.md`: apa yang dibangun, termasuk **Di Luar Cakupan**.
4. `specs/001-replay-erupsi/plan.md`: arsitektur, skema, kontrak API/socket.
5. `specs/001-replay-erupsi/tasks.md`: Global Constraints, Review Focus, tabel gelombang dan model.
6. Berkas task yang sedang dikerjakan: `specs/001-replay-erupsi/tasks/Txx-*.md`.

Bahan sumber (peraturan lomba, jawaban klinik panitia, ketentuan kredensial, catatan API MAGMA, riset Semeru) ada di `docs/referensi/` (lihat `docs/referensi/README.md`). Baca bila berkas task merujuk "Peraturan §x", "Ketentuan Teknis §x", atau butuh fakta sumber.

Dokumen-dokumen ini adalah satu-satunya sumber keputusan. Jangan membangun apa pun yang tidak ada di spec/plan/task. Bila ada yang tidak jelas atau bertentangan, ikuti urutan kewenangan: constitution > spec > plan > berkas task. Catat keputusan di `PROGRESS.md` sebagai `Keputusan: <apa> — <alasan> — <risiko bila salah>`.

## 2. Peran sesi utama (koordinator)

Sesi agent yang dibuka pengguna sebagai koordinator (disarankan Claude Code) adalah **koordinator**. Hanya boleh ada **satu** koordinator pada satu waktu. Koordinator tidak menulis kode fitur sendiri. Tugasnya:
1. Membaca `PROGRESS.md`, lalu menentukan task berikutnya dari tabel gelombang di `tasks.md`. Task gelombang yang sama dan tidak saling bergantung dijalankan paralel.
2. Untuk setiap task, membuat worktree dan branch sendiri (lihat §4), lalu mengirim pelaksana sesuai kolom "Pelaksana" di `tasks.md` (nama agent di bawah adalah definisi Claude Code; alat lain memakai model setaranya):
   - `pelaksana-sonnet`: T04–T08, bantuan T09.
   - `pelaksana-haiku`: T10, dokumen T13.
   - `pelaksana-3d-opus`: T11 (peta 3D), dan eskalasi task yang gagal tiga kali.
   - `penulis-dokumen-haiku`: `docs/tasks/Txx-*.md` setelah task di-merge.
   - `peninjau-opus`: review akhir seluruh kode, sekali, setelah T11b.
3. Memberi tahu setiap subagent: nomor task, path berkas task, path worktree, dan nama branch.
4. Setelah subagent selesai: menjalankan tes di worktree itu, merge ke `main`, menjalankan `npm install && npm run build && npm test` di `main`, memperbarui `PROGRESS.md`, commit, lalu push.
5. Mengirim `penulis-dokumen-haiku` untuk task yang baru di-merge.

Task berlabel **manusia** (langkah kredensial T04, konten T09, uji T12, video T13) tidak dikerjakan agent. Koordinator mengingatkan pengguna dan menunggu.

## 3. Melanjutkan setelah limit habis atau sesi baru

Bila pengguna berkata "lanjutkan" atau sesi baru dimulai:
1. Baca `PROGRESS.md` dan jalankan `git log --oneline -20` serta `git worktree list`.
2. Task berstatus `selesai` tidak dikerjakan ulang.
3. Task berstatus `berjalan` dilanjutkan dari commit terakhir di branch-nya (`git log task/Txx-...`). Baca berkas task-nya lagi dan lanjutkan dari langkah pertama yang belum tercentang di commit.
4. Jangan pernah menghapus worktree atau branch yang belum di-merge.

## 4. Git: simpan sesering mungkin

- Satu task = satu branch `task/Txx-<slug>` = satu worktree di `../rewindu-wt/Txx` (`git worktree add ../rewindu-wt/T04 -b task/T04-klien-magma`). Jalankan `npm install` di worktree baru.
- Subagent commit **setiap kali satu langkah selesai** dengan tes hijau (pesan sesuai berkas task). Bila harus berhenti di tengah langkah, commit dengan awalan `wip:`.
- Koordinator push branch task ke `origin` setiap kali subagent selesai atau berhenti (`git push -u origin task/Txx-<slug>`). Ini cadangan kalau limit habis.
- Hanya koordinator yang mengubah `PROGRESS.md`, `docs/KOMPONEN.md`, dan `main`.
- Urutan merge gelombang 1: T07 → T05 → T06 → T04 → T11a. Konflik yang sudah diperkirakan:
  - `apps/server/src/cli/index.ts` (T04, T05, T07 menambah perintah): gabungkan semua perintah.
  - `package-lock.json`: ambil versi `main`, lalu `npm install` untuk membuat ulang.
  - `docs/KOMPONEN.md`: subagent menulis paket barunya di bagian "Komponen baru" berkas `docs/tasks/Txx`; koordinator memindahkannya ke `docs/KOMPONEN.md` saat merge.

### Mode satu-task (sesi cloud Claude Code, Antigravity, atau alat lain)

Bila sebuah sesi hanya mengerjakan satu task (sesi cloud, atau task yang diserahkan ke Antigravity): satu sesi = satu task = satu branch `task/Txx-<slug>`, tanpa worktree. Sesi task tidak mengubah `PROGRESS.md`, `docs/KOMPONEN.md`, atau `main`; merge dilakukan satu sesi koordinator. Prompt siap pakai ada di `docs/PROMPTS.md`.

## 5. Aturan keras (dari constitution, jangan dilanggar)

- **Kredensial MAGMA hanya di `.env` laptop server.** Agent tidak pernah membaca, menampilkan, menyalin, atau meng-commit `.env`. Jangan menempel kredensial ke chat. Repo ini **publik**: sebelum skenario berisi teks MAGMA (T09) atau snapshot apa pun di-commit, pastikan pengguna sudah menjadikan repo **privat** di GitHub (Settings → General → Change visibility).
- Satu tim satu kredensial, dilarang dibagikan ke luar tim. Jangan pernah memasukkan kredensial ke environment variable, secret, atau konfigurasi alat AI mana pun (Claude Code cloud, Antigravity, dll.).
- Agent tidak memanggil API MAGMA asli. Tes T04 memakai `fetch` palsu. Login dan snapshot dijalankan ketua tim di laptop server lewat CLI, mengikuti `docs/PANDUAN_DATA_MAGMA.md` (T04 langkah 6–7).
- Agent boleh membantu menganalisis **keluaran** CLI (mis. hasil `snapshot:list`) yang ditempel pengguna, karena itu data publik, bukan kredensial.
- Teks resmi verbatim, bersumber, bertanggal; aturan diketahui-pada ditegakkan kode dan tes.
- Hanya komponen open source; setiap paket baru dicatat beserta lisensinya.
- Tanpa unggah berkas, tanpa skor, peserta anonim, tanpa push notification/alarm.
- Setiap task TDD: tulis tes, lihat gagal, implementasi, lihat lulus, commit.
- Pemakaian AI dicatat di `docs/AI_USAGE.md` (koordinator menambah baris saat merge, termasuk alat dan model yang mengerjakan task itu).
- Pelaksana selain koordinator menulis di awal laporannya alat dan model yang dipakai (mis. "Antigravity CLI, Gemini …"), supaya koordinator bisa mencatatnya.

## 6. Perintah

```bash
npm install
npm run build          # shared harus ter-build sebelum server
npm test               # semua workspace
npm run admin -- <perintah>   # CLI admin (setelah T04)
```

Laptop server memakai Windows. Tes paket shared dijalankan dengan `TZ=UTC` lewat `cross-env`.
