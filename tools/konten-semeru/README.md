# Alat konten skenario Semeru (T09)

Skrip yang dipakai untuk menyusun dan menguji `scenarios/semeru-2021-12-04.json`. Semuanya dijalankan dari **root repo**, setelah `npm install && npm run build`. Hasil sampingan disimpan di `data/` (tidak masuk git).

| Skrip | Fungsi |
|---|---|
| `siapkan-sumber.mjs` | Mengisi `data/sumber-t09/`: payload snapshot MAGMA lewat CLI lokal `snapshot:show` (membaca `data/app.db`, **tidak memanggil API MAGMA**), halaman BNPB/ESDM, dan dua ruas sungai OSM (Overpass) |
| `susun-skenario.mjs` | Menyusun ulang skenario dari sumber itu. Teks MAGMA disalin langsung dari payload; kutipan BNPB/ESDM dicari per paragraf (skrip berhenti bila paragraf tidak ditemukan tepat satu kali, tanda halaman sumber berubah); geometri dihitung dengan modul turf yang sama dengan layar |
| `uji-sesi.mjs` | Simulasi socket 1 fasilitator + 2 peserta melewati semua tahap dan debrief, lalu memeriksa muatan server (tanpa angka revisi, Level III, KRB, korban, atau `terbit_kemudian` sebelum debrief; rekomendasi tidak bocor ke peserta sebelum fasenya) |
| `uji-layar.mjs` | Menekan semua tombol layar fasilitator di Edge headless (DevTools Protocol), menyimpan tangkapan layar ke `data/uji-layar/`, dan mencatat galat konsol |

## Menyusun ulang skenario

```powershell
node tools/konten-semeru/siapkan-sumber.mjs     # sekali; ulangi bila Overpass tidak menjawab
node tools/konten-semeru/susun-skenario.mjs     # menimpa scenarios/semeru-2021-12-04.json
git diff scenarios/                             # tanpa perubahan konten = hasil identik
npm run admin -- validate --id semeru-2021-12-04
```

Pada 11 Des 2026 hasilnya identik dengan berkas yang ter-commit. Bila halaman sumber atau data OSM berubah, hasilnya bisa berbeda: periksa setiap perubahan sebelum di-commit. Mengubah satu teks kecil (draf pertanyaan, pilihan) boleh langsung di JSON. Tetapi bila JSON lalu disusun ulang dengan skrip ini, ubahan manual tertimpa, jadi pindahkan juga ubahannya ke `susun-skenario.mjs`.

## Menguji sesi penuh tanpa menyentuh data asli

```powershell
New-Item -ItemType Directory -Force data\uji | Out-Null
npm run admin -- db:salin-tanpa-token data/uji/app.db
$env:DB_PATH = "data/uji/app.db"; $env:PORT = "3999"; $env:HOST = "127.0.0.1"
npm run admin -- publish --id semeru-2021-12-04
npm run admin -- code:create --label uji --hari 1      # catat kodenya
npm start                                               # biarkan berjalan di jendela ini
```

Di jendela PowerShell kedua (dari root repo):

```powershell
$env:REWINDU_KODE = "<kode dari code:create>"
node tools/konten-semeru/uji-sesi.mjs                   # harus berakhir "SELESAI: 0 masalah"
node tools/konten-semeru/uji-layar.mjs                  # tangkapan layar di data/uji-layar/
```

Catatan:
- Jalankan server uji dari folder yang **tidak** berisi `.env` bila ingin memastikan tanpa kredensial, atau kosongkan `MAGMA_APP_ID` dan `MAGMA_SECRET_KEY` di environment jendela itu.
- Server memuat isi skenario sekali per proses: setelah `publish` ulang, hentikan lalu jalankan ulang server.
- `REWINDU_BASE` (bawaan `http://127.0.0.1:3999`), `KELUARAN_UJI`, `EDGE_PATH`, `SUMBER_T09`, serta `LEBAR`/`TINGGI` (ukuran layar uji-layar, bawaan 1600×900) bisa diganti lewat environment.
