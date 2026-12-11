# Panduan Menarik Data MAGMA (khusus ketua tim)

Dokumen ini satu-satunya bagian yang memakai kredensial API. Agent (lokal maupun cloud) **tidak** menjalankan langkah ini.

## Ketentuan panitia dan cara Rewindu memenuhinya

| Ketentuan (Ketentuan Teknis dan Keamanan) | Cara dipenuhi |
|---|---|
| Satu tim satu kredensial, dilarang dibagikan ke luar tim | Kredensial hanya di `.env` laptop ketua tim. Tidak di repo, chat, cloud, atau agent |
| Login dan permintaan API wajib dari backend | Klien MAGMA hanya ada di server/CLI; halaman web tidak pernah memanggil MAGMA |
| Secret Key tidak di kode/repo/klien; pakai environment variable | `.env` diabaikan git; kode membacanya lewat `loadConfig` |
| Login maks. 1 kali per jam; simpan dan pakai ulang token | Token disimpan di `data/app.db`; login kedua dalam 60 menit ditolak (dibuktikan tes T04) |
| Wajib cache; polling < 3 detik dilarang | Data ditarik sekali (snapshot); replay membaca simpanan; tidak ada polling |
| Kredensial bocor harus dilaporkan | Laporkan ke panitia lewat kanal resmi hari itu juga |
| Kredensial berlaku sampai 14 Des 2026 07.00 WIB | Tarik data hari ini; tarik ulang terakhir 13 Des sebelum 23.00 WIB; aplikasi tetap jalan setelahnya |

## Kapan

1. **11 Des, setelah T04 di-merge, sebelum pukul 11.00.** Penarikan pertama + go/no-go pukul 12.00.
2. **13 Des, sebelum pukul 23.00.** Penarikan ulang hanya jika ada data yang kurang, plus `status:refresh`.

## Langkah (Windows, Command Prompt)

1. Ambil kode terbaru:
   ```
   cd %USERPROFILE%\Documents\Rewindu
   git pull
   npm install
   npm run build
   ```
2. Buat `.env`: `copy .env.example .env`, buka dengan Notepad, lalu isi **dengan menyalin dari email panitia**:
   ```
   MAGMA_APP_ID=...
   MAGMA_SECRET_KEY=...
   ```
   Simpan. Jangan commit, jangan kirim ke siapa pun, jangan tempel ke chat atau AI.
3. Cek status (tidak login):
   ```
   npm run admin -- magma:status
   ```
4. Tarik snapshot (login sekali di sini):
   ```
   npm run admin -- snapshot --kode SMR --mulai 2021-11-30 --selesai 2022-01-01 --jenis var,ven,vona,press
   npm run admin -- status:refresh --kode SMR
   ```
   Hasil yang benar: jumlah record per jenis > 0, dan `magma:status` menunjukkan satu login.
5. Bila muncul "login berikutnya diizinkan pukul …", **tunggu**. Jangan mengulang perintah berkali-kali.
6. Bila muncul "kredensial tidak aktif" (termasuk "Token MAGMA sudah kedaluwarsa"), berhenti dan cek email panitia. Jangan mencoba login ulang; aplikasi tidak akan login sendiri setelah masa berlaku habis.
   Hanya bila panitia menyatakan kredensial **diperpanjang** (mis. untuk finalis), jalankan sekali:
   ```
   npm run admin -- magma:reset-tidak-aktif
   ```
   Perintah ini hanya menghapus tanda tidak aktif dan token lama. Ia tidak login; login baru terjadi pada permintaan data berikutnya dan tetap dibatasi 1 kali per 60 menit.

## Setelah menarik data

- Data tersimpan di `data/app.db` (diabaikan git). **Jangan pernah membagikan `data/app.db` itu sendiri**: tabel `magma_token` memuat token MAGMA, dan token adalah kredensial tim (Prinsip V). Buat salinan tanpa token, lalu bagikan hanya salinan itu lewat jalur internal tim, bukan lewat repo:
  ```
  npm run admin -- db:salin-tanpa-token data/untuk-tim.db
  ```
  Perintah ini menyalin seluruh db, mengosongkan `token` dan `expired_at` di salinan saja, dan menolak bila tujuan sudah ada atau sama dengan db asli. Data per peserta (`participant`, `vote`, `stage_lock`) ikut dikosongkan di salinan, karena penulis konten tidak membutuhkannya. Snapshot MAGMA, skenario, dan sesi (tanpa peserta) tetap ikut. Hapus salinan setelah dipakai.
- Untuk go/no-go, jalankan `npm run admin -- snapshot:list --kode SMR` lalu tempel **keluarannya** (bukan `.env`) ke agent untuk dibantu menjawab enam pertanyaan di `specs/001-replay-erupsi/tasks/T04-klien-magma.md` langkah 7. Catat jawabannya di `docs/API_MAGMA.md`.
- Sebelum konten berisi teks MAGMA di-commit (T09), jadikan repo GitHub **privat**.
