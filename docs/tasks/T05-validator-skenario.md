# T05: Pemuat, validator, dan filter diketahui-pada skenario

**Status:** selesai pada 2026-12-11, commit `8070ee2..540ca96`
**Penanggung jawab di tim (yang menjelaskan ke juri):** `<diisi tim>`

## Apa yang dibuat

Modul yang membaca berkas skenario (JSON), memeriksanya, lalu menyaring isinya per tahap. Skenario yang lolos bisa diterbitkan lewat CLI admin, dan hanya skenario terbit yang dipakai replay. Tahap tidak boleh menampilkan informasi yang belum diketahui publik pada jam tahap itu.

## Kenapa begini

Constitution Prinsip III: setiap butir konten punya `diketahui_pada`, yaitu kapan informasi itu tersedia untuk publik. Peserta hanya boleh melihat apa yang sudah diketahui pada jam tahap itu. Aturan ini ditegakkan oleh kode dan tes, bukan hanya oleh disiplin penulis konten.

Contoh dari tes, skenario Semeru 4 Des 2021:

- Tahap ada di **14.50 WIB**. Batas rekonstruksi adalah **akhir 4 Des 2021 pukul 23.59 WIB**.
- Informasi yang terbit pukul **18.00 WIB** tidak muncul di tahap 14.50.
- Catatan kejadian pukul **15.20 WIB** tidak muncul di tahap 14.50, karena kejadiannya belum terjadi.
- Catatan kejadian pukul 14.40 WIB yang terbit pukul 17.00 WIB tetap muncul. Kejadiannya sudah lewat, dan terbitnya masih sebelum batas.
- Catatan yang terbit pukul 09.00 WIB tanggal 5 Des tidak muncul, karena melewati batas rekonstruksi.
- Rekomendasi yang berlaku adalah yang terakhir terbit sebelum 14.50. Dalam tes, itu rekomendasi yang terbit pukul 13.00 WIB, bukan yang terbit pukul 16.00 WIB.
- Kajian atau revisi yang terbit kemudian (mis. angka revisi jarak luncur) hanya muncul di debrief, tidak pernah di tahap.

Dengan begitu, angka sementara pada hari kejadian dipakai di tahap, dan angka revisi yang terbit setelahnya hanya ditampilkan saat debrief.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/scenario/validator.ts` | `validasiSkenario`: cek skema, lalu aturan tambahan. Pesan galat dalam Bahasa Indonesia dan menyebut lokasi, misalnya `tahap[0].butir[1].id` |
| `apps/server/src/scenario/filter.ts` | `kontenTahap` (filter diketahui-pada per tahap) dan `kontenDebrief` (semua butir, termasuk `terbit_kemudian`) |
| `apps/server/src/scenario/loader.ts` | `muatSkenario`: membaca semua `*.json` di folder skenario, menghitung hash SHA-256 tiap berkas, lalu memvalidasi |
| `apps/server/src/scenario/terbit.ts` | `terbitkan`, `cabutTerbit`, `skenarioTerbit`: mencatat status terbit di tabel `scenario_state` |
| `apps/server/src/cli/skenario.ts` | Perintah `validate`, `preview`, `publish`, `unpublish` |
| `apps/server/src/cli/index.ts` | Dispatcher CLI yang mendaftarkan perintah di atas |
| `apps/server/test/scenario.test.ts` | 19 tes untuk filter, validator, loader, terbit, dan CLI |

## Cara kerja

1. **Muat.** `muatSkenario` membaca setiap berkas `.json` di folder skenario dan menghitung hash isinya. Berkas yang bukan JSON valid dicatat sebagai galat, dan tidak ikut diterbitkan.
2. **Validasi.** `validasiSkenario` memeriksa dua hal:
   - Bentuk data (skema). Misalnya sumber, waktu, dan jenis butir wajib diisi.
   - Aturan tambahan:
     - Butir `terbit_kemudian` tidak boleh ada di dalam tahap.
     - Butir `peristiwa` wajib punya `waktuKejadian`, dan `diketahuiPada`-nya tidak boleh melewati `batasRekonstruksi`.
     - Lapisan `garis`, `poligon`, dan `kolom` wajib `ilustrasi: true`. Lapisan `wms` wajib punya field `wms`.
     - Id lapisan di tahap harus ada di daftar `lapisanPeta`.
     - Tahap bervoting harus punya 2 sampai 4 pilihan, dan harus punya rekomendasi yang berlaku pada waktu tahap.
     - Butir `peristiwa` di debrief wajib punya `waktuKejadian`.
3. **Filter.** `kontenTahap(skenario, i)` menyaring isi tahap ke-`i` dengan aturan berikut.

   | Jenis butir | Tampil di tahap bila |
   |---|---|
   | `peristiwa` | Waktu kejadian tidak lebih dari waktu tahap, dan `diketahuiPada` tidak lebih dari batas rekonstruksi |
   | `info_saat_itu` | `diketahuiPada` tidak lebih dari waktu tahap |
   | `rekomendasi` | Yang terbaru dengan `diketahuiPada` tidak lebih dari waktu tahap |
   | `terbit_kemudian` | Tidak pernah. Hanya muncul di debrief |

   Panduan fasilitator juga disaring dengan aturan `diketahuiPada`.
4. **Terbit.** `publish` menjalankan validasi. Skenario yang lolos dicatat dengan `published = 1` beserta hash berkasnya. Skenario yang gagal dicatat dengan `published = 0`, dan CLI menampilkan galatnya.
5. **Pakai.** `skenarioTerbit` hanya mengembalikan skenario yang memenuhi tiga syarat: `published = 1`, hash berkas masih sama, dan berkas masih lolos validasi. Jika berkas diedit setelah diterbitkan, skenario otomatis tidak terbit sampai diterbitkan ulang.

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| info_saat_itu yang terbit 18.00 WIB tidak muncul di tahap 14.50 | Informasi dari masa depan tidak bocor ke tahap |
| peristiwa dengan waktuKejadian 15.20 WIB tidak muncul di tahap 14.50 | Kejadian yang belum terjadi tidak ditampilkan |
| peristiwa terbit 5 Des (lewat batas) tidak muncul | Batas rekonstruksi dipatuhi |
| rekomendasi = yang terakhir berlaku sebelum waktu tahap | Rekomendasi yang dipilih adalah yang berlaku pada jam itu |
| panduan disaring diketahui-pada | Panduan fasilitator ikut aturan yang sama |
| terbit_kemudian tidak pernah muncul di kontenTahap, muncul di kontenDebrief | Revisi hanya tampil saat debrief |
| validator menolak terbit_kemudian di dalam tahap | Aturan debrief-only ditegakkan saat validasi |
| validator menolak peristiwa tanpa waktuKejadian | Peristiwa wajib punya waktu kejadian |
| validator menolak peristiwa yang diketahuiPada lewat batas | Batas rekonstruksi ditegakkan saat validasi |
| validator menolak tahap bervoting tanpa rekomendasi yang berlaku | Tahap voting selalu punya rekomendasi resmi untuk dibandingkan |
| validator menolak jumlah pilihan bukan 2-4 | Jumlah pilihan dibatasi |
| validator menolak lapisan garis/poligon/kolom (bukan wms) dengan ilustrasi:false | Geometri buatan aplikasi wajib berlabel ilustrasi. Lapisan wms lolos |
| validator menolak lapisan tahap yang tidak ada | Referensi lapisan harus valid |
| galat skema berbahasa Indonesia dan menyebut path | Hanya memastikan ada galat untuk skema yang rusak (lihat catatan di bawah) |
| T05b: peristiwa berperiode dengan waktuKejadian sebelum akhir periode ditolak dan menyebut id | VAR 24 jam tidak bisa tampil di tahap sebelum periodenya selesai (hindsight) |
| T05b: waktuKejadian = akhir periode lolos; kontenTahap tidak menampilkannya di 14.50 WIB tetapi di tahap 5 Des 06.00 WIB | Laporan berperiode hanya muncul sesudah akhir periodenya |
| T05b: peristiwa jenisWaktu periode tanpa periode ditolak | Laporan berperiode wajib menyebut periodenya |
| T05b: periode.mulai setelah periode.selesai ditolak; diketahuiPada sebelum akhir periode ditolak (peristiwa dan info_saat_itu) | Periode konsisten dan tidak diketahui sebelum selesai |
| T05b: aturan juga berlaku di debrief.butir dan tahap.panduan | Penegakan tidak bisa dilewati lewat bagian lain skenario |
| T05b: info_saat_itu berperiode yang benar tetap lolos | Regresi: butir berperiode yang sah tidak ditolak |
| T05c: butir info_saat_itu, rekomendasi, terbit_kemudian (tahap.butir, tahap.panduan, debrief.butir) dengan jenisWaktu periode tanpa periode ditolak | Prinsip III berlaku untuk semua jenis butir, bukan hanya peristiwa |
| T05c: rekomendasi dan terbit_kemudian berperiode dengan diketahuiPada sebelum akhir periode ditolak; butir terbit/kejadian tanpa periode dan butir berperiode yang benar tetap lolos | Aturan diketahui-pada terbukti untuk semua jenis; regresi |
| muatSkenario memuat yang valid dan melaporkan yang rusak | Berkas rusak tidak diam-diam hilang |
| skenario yang berkasnya berubah setelah publish tidak dianggap terbit | Edit berkas setelah terbit mencabut status terbit |
| publish menolak skenario yang tidak lolos | Skenario rusak tidak bisa terbit |
| CLI: validate exit 1 bila ada yang gagal, preview mencetak JSON | Perintah CLI bekerja dan kodenya sesuai |

Catatan: dokumen ini disusun dari membaca kode dan tes. Angka 19 tes dan hasil lulus tercatat di `PROGRESS.md`. Perlu dicek tim: tes "galat skema berbahasa Indonesia dan menyebut path" hanya memeriksa bahwa ada galat, belum memeriksa isi pesannya.

## Keputusan yang diambil saat implementasi

- `skenarioTerbit(db, dir?)` menerima argumen kedua `dir` (bawaan `SCENARIO_DIR`), karena membandingkan `file_hash` butuh membaca berkas. Risiko: pemanggil yang lupa `dir` memakai `./scenarios`.
- Aturan `ilustrasi:true` hanya untuk lapisan `garis`, `poligon`, `kolom` (sesuai tes di berkas task); `titik` dan `wms` tidak dipaksa.
- Validator juga menolak id lapisan tahap yang tidak ada di `lapisanPeta` dan lapisan `wms` tanpa field `wms`.
- Logika terbit/cabut-terbit ada di `scenario/terbit.ts`; CLI di `cli/skenario.ts` dengan dispatcher tipis `cli/index.ts`.
- `skenarioTerbit` mensyaratkan berkas saat ini lolos validasi, bukan hanya hash yang cocok.
- `publish` tanpa `--id` menerbitkan semua skenario. Skenario yang tidak lolos disimpan dengan `published = 0`.
- T05b (Konstitusi 1.1.0, Prinsip III): validator menegakkan laporan berperiode di `tahap[i].butir`, `tahap[i].panduan`, dan `debrief.butir`. Peristiwa `jenisWaktu: "periode"` wajib punya `periode`; peristiwa yang punya `periode` wajib `waktuKejadian` >= `periode.selesai`; semua butir berperiode wajib `periode.mulai` <= `periode.selesai` dan `diketahuiPada` >= `periode.selesai`. Alasan: jumlah gempa sehari mencakup kejadian sesudah jam tahap, jadi tanpa aturan ini VAR 24 jam bisa tampil di tahap 13.30/14.50 WIB. `filter.ts` tidak diubah. Risiko: bila sumber punya waktu terbit lebih awal dari akhir periode, validator tetap menolak (sengaja, mengikuti konstitusi).
- T05c (Prinsip III): `cekPeriode` kini mewajibkan `periode` untuk SETIAP butir berjenisWaktu `periode`, semua jenis (peristiwa, info_saat_itu, rekomendasi, terbit_kemudian), di tahap.butir, tahap.panduan, dan debrief.butir. Satu pesan umum untuk semua jenis: `<path> "<id>": butir <jenis> dengan jenisWaktu "periode" wajib punya periode (mulai dan selesai)`. Alasan: butir periode tanpa periode lolos dari aturan diketahuiPada >= periode.selesai. Risiko: skenario yang memberi jenisWaktu periode tanpa mengisi periode kini ditolak (sengaja).

## T05d (perbaikan review)

Dari `docs/REVIEW_AKHIR.md` Minor 2 dan 3. Tes shared 14 (+1), tes server skenario +12 (total server 142). TDD nyata: 1 tes shared dan 9 tes server terlihat gagal dulu (commit `wip:`); 3 tes lain adalah kasus "tetap lolos".

- Keputusan: `Sumber.url` di skema shared diberi `.refine` protokol `http:`/`https:`; `javascript:`, `data:`, `file:`, `ftp:` ditolak — alasan: tautan sumber dirender sebagai `<a href>` — risiko: tautan non-web yang sah (mis. `mailto:`) ditolak (sengaja). `Sumber.url` satu-satunya URL di skema.
- Keputusan: id butir harus unik di seluruh skenario (tahap.butir, tahap.panduan, debrief.butir), bukan hanya dalam satu tahap — alasan: id dipakai sebagai kunci rujukan dan butir yang sama tidak lagi boleh disalin antartahap dengan id sama — risiko: T09 harus memberi id berbeda bila butir serupa muncul di dua tahap.
- Keputusan: id pilihan harus unik dalam `pilihan` dan dalam tiap daftar `pilihanPerPeran`; bila `pilihan` ada, id di `pilihanPerPeran` harus ada di sana; kunci `pilihanPerPeran` harus anggota enum `Peran` — risiko: `pilihanPerPeran` tanpa `pilihan` tidak diperiksa silang.
- Keputusan: `zonaWaktu` diperiksa memakai `labelZona` (shared), jadi hanya Asia/Jakarta, Pontianak, Makassar, Jayapura — alasan: `formatWaktu` melempar untuk zona lain — risiko: zona IANA lain ditolak.
- Keputusan: `debrief.lapisan` harus ada di `lapisanPeta` (aturan `tahap[i].lapisan` sudah ada sejak T05, tidak digandakan).
- Keputusan: butir mana pun dengan `waktuKejadian` > `diketahuiPada` ditolak — risiko: butir `peristiwa` berperiode (waktuKejadian = akhir periode, T05b) dan VEN dengan waktu terbit perkiraan harus punya `diketahuiPada` >= `waktuKejadian`.
- Fixture tes lama diperbaiki satu tempat: tes T05b "akhir periode lolos" menyalin butir dengan id sama ke tahap kedua; kini id dibedakan.

Tes baru: shared `sumber.url hanya menerima http dan https`; server (`describe "aturan tambahan review (T05d)"`) id pilihan ganda, id pilihanPerPeran ganda, id butir ganda (tahap, debrief, antartahap), kunci peran di luar enum, id pilihanPerPeran tak ada di pilihan, pilihanPerPeran sah lolos, zona tak dikenal, zona WITA lolos, debrief.lapisan tak dikenal, waktuKejadian > diketahuiPada, waktuKejadian = diketahuiPada lolos.

## Catatan untuk tim konten T09 (T06c)

- **Tahap 0 wajib pembuka tanpa voting:** `tahap[0]` tidak boleh punya `pertanyaan`, `pilihan`, atau `pilihanPerPeran`; validator menolaknya ("tahap 0 adalah pembuka tanpa voting"). Voting dimulai dari `tahap[1]`. Rekomendasi yang berlaku saat itu diisi di `butir` tahap 0 (tampil di layar pembuka).
- `sumber.url` harus URL lengkap `http://` atau `https://`; nilai kosong atau tanpa skema (mis. `esdm.go.id/x`) ditolak dengan galat berlokasi. Hilangkan field `url` bila tidak ada tautan.

## Catatan untuk tim konten T09 (T06d)

- Urutan `tahap[i].waktu` tidak boleh menurun: tiap tahap harus sama atau lebih akhir daripada tahap sebelumnya (galat: `tahap[i].waktu (…) lebih awal dari tahap[i-1].waktu (…)`). Tahap 0 (pembuka) paling awal.
- Penomoran di layar: tahap 0 = pembuka tanpa nomor, tahap voting pertama = "Tahap 1".

## Komponen baru

Tidak ada paket baru. Satu baris di `package-lock.json` (`hasInstallScript` untuk better-sqlite3) hanya penanda untuk paket yang sudah dipakai sejak T03.

## Kemungkinan pertanyaan juri

1. **Apakah sistem menjamin teks butir sama persis dengan sumber resmi?** — Tidak. Validator hanya memastikan sumber, waktu, dan jenis waktu ada dan konsisten. Kesesuaian teks dengan sumber resmi dicek tim saat menyusun konten (T09).
2. **Kenapa info yang terbit 18.00 WIB tidak boleh muncul di tahap 14.50?** — Karena pada jam 14.50 informasi itu belum diketahui publik. Menampilkannya berarti peserta melihat masa depan (Prinsip III).
3. **Bagaimana kalau tim lupa mengisi `diketahuiPada`?** — Skema menolak berkas itu, sehingga tidak bisa diterbitkan.
4. **Bagaimana dengan angka revisi, misalnya jarak luncur final?** — Angka itu masuk sebagai `terbit_kemudian` dan hanya tampil di debrief. Tahap tetap memakai angka sementara yang berlaku pada hari itu.
5. **Apa yang terjadi kalau berkas skenario diedit setelah diterbitkan?** — Skenario tidak lagi dianggap terbit, sampai tim menerbitkannya ulang lewat `publish`.
6. **Kenapa hanya `garis`, `poligon`, dan `kolom` yang dipaksa berlabel ilustrasi?** — Itu keputusan sempit yang diambil saat implementasi. Lapisan `titik` dan `wms` tidak dipaksa. Perlu dicek tim: Prinsip II meminta semua geometri non-resmi berlabel ilustrasi, jadi titik buatan aplikasi perlu dipertimbangkan.
7. **Bagaimana kalau dua rekomendasi punya waktu terbit yang sama?** — Aturan yang ada tidak mengatur kasus ini. Pilihan yang diambil bergantung pada urutan data. Perlu dicek tim.
8. **Siapa yang menjalankan validasi dan publish?** — Perintah `validate`, `preview`, dan `publish` dijalankan lewat CLI admin. Siapa di tim yang memegangnya perlu dicek tim.
