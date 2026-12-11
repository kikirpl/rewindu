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

## Prompt U: tampilan lebih hidup dan manusiawi (VS Code, Impeccable + UI UX Pro Max)

Dipakai di Claude Code di VS Code yang sudah memasang plugin **Impeccable** dan **UI UX Pro Max**. Sesi ini mode satu-task: hanya mengubah tampilan, tidak menambah fitur. Selesaikan sebelum feature freeze 13 Des pukul 12.00 (T13 langkah 1–4 diulang sesudahnya), lalu serahkan merge ke koordinator (Prompt M). Jalankan hanya bila T11 langkah 5 (aset peta) sudah ada di laptop, supaya hasil tangkapan layar fasilitator sesuai kenyataan.

```
Kerjakan task T14 "tampilan lebih hidup dan manusiawi" proyek Rewindu di sesi ini, sendirian.
Tujuannya: dua layar yang sudah jadi (fasilitator di laptop/proyektor dan peserta di ponsel) terasa hangat, jelas, dan enak dilihat. Ini perbaikan tampilan (refinement), bukan desain ulang dan bukan fitur baru: struktur, alur, data, dan logika tetap.

== 0. Baca dulu, jangan dilewati ==
CLAUDE.md, AGENTS.md (terutama §5), .specify/memory/constitution.md, specs/001-replay-erupsi/spec.md (termasuk "Di Luar Cakupan"), PROGRESS.md, docs/REVIEW_AKHIR.md, docs/referensi/peraturan-hackathon.md (bagian status/level aktivitas dan atribusi).
Lalu baca kodenya: apps/web/fasil.html, apps/web/j.html, apps/web/src/fasil/{style.css,tampilan.ts,panel.ts,main.ts}, apps/web/src/peserta/{style.css,kartu.ts,main.ts}, apps/web/src/shared-ui/*.
Buat branch task/T14-tampilan-hidup dari main. Jalankan npm install, npm run build, npm test, dan catat jumlah tes lulus sebagai garis awal.

== 1. Pakai Impeccable sebagai pemandu utama ==
a. Jalankan konteks Impeccable dulu (di Windows: scripts\impeccable.cmd context, di folder skill). Baca reference/craft-floor.md sebelum mengubah UI.
b. /impeccable init untuk menulis PRODUCT.md di akar repo. Isi dari spec, bukan karangan: produk = replay historis erupsi Semeru 4 Des 2021 untuk latihan pengambilan keputusan; pengguna = fasilitator (laptop + proyektor, ruangan, dibaca dari jauh) dan peserta anonim (ponsel, satu tangan, sering di jaringan hotspot lemah); nada = tenang, serius, menghormati korban, tidak menakut-nakuti, tidak bergaya game.
   Mode: layar peserta = Operate; layar fasilitator = Experience yang tetap terbaca (Operate untuk panel kontrol).
c. /impeccable critique lalu /impeccable audit untuk fasil.html dan j.html. Tulis hasilnya ringkas ke docs/tasks/T14-tampilan-hidup.md sebelum mengubah apa pun. Prioritaskan temuan yang benar-benar terasa oleh pengguna.
d. Kerjakan perbaikan berurutan, satu perintah satu commit, cek tampilan setelah tiap langkah:
   /impeccable typeset  -> hierarki huruf, ukuran terbaca di proyektor, angka tabular untuk waktu dan hitungan suara
   /impeccable layout   -> jarak, ritme, kartu pilihan di ponsel, panel fasilitator
   /impeccable colorize -> warna aksen dalam batas di bagian 4 (ungu tetap identitas replay)
   /impeccable clarify  -> teks antarmuka buatan kita (tombol, petunjuk, pesan galat, menunggu), bukan teks MAGMA
   /impeccable onboard  -> layar menunggu, sesi belum mulai, sesi ditutup, koneksi putus: beri teks yang menenangkan dan langkah jelas
   /impeccable animate  -> gerak kecil dan bermakna (pergantian tahap, suara masuk, hasil muncul); semua dimatikan saat prefers-reduced-motion
   /impeccable delight  -> sentuhan manusiawi yang sopan (ucapan terima kasih setelah memilih, transisi halus), tanpa emoji berlebihan, tanpa konfeti, tanpa nuansa lomba/skor
   /impeccable adapt    -> ponsel 360 px sampai proyektor 1920 px, mode lanskap ponsel
   /impeccable harden   -> teks panjang, nama peran panjang, nol peserta, banyak pilihan, koneksi lambat
   /impeccable polish   -> lintasan akhir
   Lewati /impeccable bolder dan /impeccable overdrive: tema bencana dengan korban jiwa tidak cocok dibuat ramai.
e. Verifikasi visual sebelum dan sesudah, memakai skenario asli scenarios/semeru-2021-12-04.json di database salinan (jangan data/app.db): ikuti bagian "Menguji sesi penuh tanpa menyentuh data asli" di tools/konten-semeru/README.md (db:salin-tanpa-token ke data/uji/app.db, PORT 3999, publish, code:create, npm start).
   Lalu: impeccable shot untuk /fasil dan /j/<kode sesi> (ponsel 390 px), node tools/konten-semeru/uji-layar.mjs untuk semua tombol fasilitator, dan node tools/konten-semeru/uji-sesi.mjs yang harus tetap berakhir "SELESAI: 0 masalah". Tangkapan disimpan di data/ (tidak masuk git).
f. Terakhir: /impeccable document untuk menulis DESIGN.md dari hasil yang sudah jadi.

== 2. Pakai UI UX Pro Max sebagai sumber data ==
a. Satu kali untuk arah sistem:
   python scripts/search.py "civic emergency education realtime voting" --design-system -p "Rewindu"
   (Windows: py -3 bila python tidak ada). Ambil hanya yang lolos batas di bagian 4; tolak saran yang memakai CDN, Google Fonts daring, atau warna yang mirip level aktivitas.
b. Pencarian terarah, satu kebutuhan satu query, verifikasi hasil teratas cocok sebelum dipakai:
   --domain typography "readable projector sans tabular numbers"
   --domain ux "touch target mobile voting buttons"
   --domain ux "loading waiting state reassurance"
   --domain ux "reduced motion"
   --domain ux "live region screen reader count update"
   --domain color "calm purple accent accessible contrast"
   --domain chart "horizontal bar results small counts" (grafik hasil per peran)
   --stack untuk stack yang terdeteksi (Vite + TypeScript tanpa framework, CSS biasa; bukan Tailwind, bukan React).
c. Bila mau menyimpan: --persist --tokens css --output-dir <akar repo>, lalu pakai variabel CSS hasilnya di kedua style.css. Jangan pakai --force tanpa izin saya.
d. Pegang aturan prioritasnya: kontras teks >= 4.5:1, target sentuh >= 44x44 px, fokus keyboard terlihat, token warna semantik, animasi menghormati reduced-motion.

== 3. Arti "lebih hidup dan manusiawi" di proyek ini ==
- Teks antarmuka bicara seperti fasilitator yang ramah, kalimat pendek bahasa Indonesia sehari-hari, tanpa jargon teknis ("Pilihanmu sudah tercatat. Tunggu tahap berikutnya ya." bukan "Vote submitted").
- Peserta selalu tahu sedang di mana: tahap ke berapa, apa yang diminta, sisa waktu, dan apa yang terjadi setelah memilih.
- Status menunggu dan koneksi putus terasa ditangani, bukan dibiarkan kosong.
- Tipografi dan jarak yang lega; layar proyektor terbaca dari belakang ruangan.
- Gerak halus 150-300 ms untuk memberi umpan balik, bukan hiasan.
- Rasa hormat: ini peristiwa nyata dengan korban. Tidak ada ilustrasi lucu, maskot, atau gaya kuis.

== 4. Batas keras (melanggar = ditolak saat merge) ==
- Teks resmi MAGMA (status, rekomendasi, laporan, press release) tetap verbatim: jangan disunting, disingkat, diberi ulang kata, atau diwarnai seperti peringatan. Sumber dan tanggalnya tetap tampil. Copywriting hanya untuk teks buatan kita.
- Tidak ada prediksi atau tafsir ulang status. Label "ilustrasi", "perkiraan bentuk", "dihitung aplikasi", dan catatan waktu tetap ada dan tetap terbaca.
- Banner "REPLAY HISTORIS ... bukan status terkini, bukan kanal peringatan resmi PVMBG" dan atribusi "MAGMA Indonesia, PVMBG" ada di setiap layar dan tetap menonjol. Atribusi peta selalu terlihat.
- Warna replay dibedakan dari warna level aktivitas MAGMA (constitution): jangan pakai hijau, kuning, oranye, atau merah untuk banner, aksen, tombol utama, atau grafik hasil. Ungu tetap identitas. Warna level hanya boleh muncul di tempat yang memang sudah menampilkan level resmi.
- Tanpa suara, getar, notifikasi, alarm, skor, peringkat, atau benar/salah. Peserta tetap anonim. Aturan penggabungan "Peran lain" dan gating bolehTampil tidak disentuh.
- Teks hanya lewat aturTeks (textContent), tautan hanya lewat tautanAman. Tidak ada innerHTML.
- Offline di LAN dengan CSP 'self': tanpa CDN, tanpa font daring, tanpa gambar dari luar. Font baru harus berlisensi terbuka (OFL), di-host sendiri (woff2 di repo), dicatat beserta versi dan lisensinya di docs/tasks/T14-tampilan-hidup.md bagian "Komponen baru". Utamakan tanpa paket npm baru; bila terpaksa, harus open source dan dicatat juga.
- Bundle halaman peserta (j) <= 150 KB gzip; cek ukuran setelah npm run build. Font untuk ponsel sebaiknya satu berkas subset latin.
- Jangan membaca .env, jangan memanggil API MAGMA, jangan menyalin data snapshot ke dokumen.
- Jangan ubah PROGRESS.md, docs/KOMPONEN.md, atau main.

== 5. Cara kerja ==
- Perubahan CSS/HTML murni: cek visual dengan impeccable shot. Perubahan di berkas .ts (teks, kelas, status): TDD, tulis atau ubah tes dulu, lihat gagal, baru ubah kode. Tes lama yang mencocokkan teks antarmuka boleh diperbarui bersama teksnya, tapi tes yang menjaga banner, atribusi, verbatim, bolehTampil, dan "Peran lain" tidak boleh dilemahkan.
- Setelah tiap langkah: npm run build && npm test hijau, lalu commit dengan pesan "T14: <langkah>". Push setiap commit.
- Bila ragu apakah sesuatu melanggar bagian 4, jangan lakukan; tulis sebagai pertanyaan di laporan.

== 6. Laporan akhir ==
Tulis di awal: alat dan model yang dipakai. Lalu: jumlah tes sebelum/sesudah, ukuran bundle j dan fasil (gzip) sebelum/sesudah, daftar perintah Impeccable dan query UI UX Pro Max yang dipakai beserta apa yang diambil dan ditolak, font/paket baru dan lisensinya, tangkapan sebelum/sesudah, dan hal yang sengaja tidak diubah karena batas di bagian 4.
```

Setelah selesai, koordinator merge dengan Prompt M, mencatat `Keputusan:` tentang perubahan tampilan di `PROGRESS.md`, memindahkan font/paket baru ke `docs/KOMPONEN.md`, dan menambah baris di `docs/AI_USAGE.md`.
