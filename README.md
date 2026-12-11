# Rewindu

**Putar ulang erupsi, latih keputusan.**

Rewindu adalah platform latihan kesiapsiagaan gunung api untuk sesi tatap muka. Erupsi nyata diputar ulang tahap demi tahap dari catatan resmi. Fasilitator menayangkan peta 3D di proyektor, peserta memilih tindakan lewat ponsel, lalu fasilitator membuka rekomendasi resmi yang berlaku pada jam itu untuk didiskusikan. Skenario pertama: erupsi Semeru, 4 Desember 2021.

> Rewindu menampilkan **replay historis**. Rewindu bukan status gunung api terkini, tidak memprakirakan status, dan **bukan kanal peringatan resmi PVMBG**. Sumber data: MAGMA Indonesia, PVMBG.

Dibuat untuk MAGMA API Hackathon 2026 (PVMBG).

## Masalah yang ingin diselesaikan

Informasi resmi gunung api (tingkat aktivitas, laporan aktivitas, rekomendasi jarak aman) sudah terbit di MAGMA Indonesia, tetapi latihan membaca informasi itu lalu memutuskan tindakan jarang dilakukan bersama warga, pelajar, perangkat desa, dan relawan. Rewindu memakai kejadian nyata supaya peserta berlatih dengan informasi yang benar-benar tersedia saat itu, tanpa melihat apa yang baru diketahui kemudian, lalu membandingkan pilihannya dengan rekomendasi resmi dan pembagian kewenangan (PVMBG memberi rekomendasi teknis; pemerintah daerah/BPBD memerintahkan evakuasi).

## Fitur utama dan cara kerja

- **Sesi gaya kuis tanpa skor.** Fasilitator membuat sesi, peserta bergabung dengan memindai QR tanpa akun (hanya memilih peran: warga, pelajar, guru, perangkat desa, BPBD/relawan, lainnya). Setiap tahap: pengantar → voting dengan timer → hasil per peran → rekomendasi resmi → kewenangan dan panduan → diskusi. Tidak ada poin dan tidak ada papan peringkat.
- **Tanpa hindsight.** Setiap butir informasi punya waktu terbit (`diketahuiPada`). Server hanya menampilkan butir yang sudah terbit pada jam tahap itu. Angka revisi, perubahan status sesudahnya, dan data korban hanya muncul di debrief dengan label "terbit kemudian". Aturan ini ditegakkan validator dan tes otomatis.
- **Data resmi apa adanya.** Status dan rekomendasi disalin verbatim dari MAGMA, lengkap dengan sumber, waktu terbit, jenis waktunya (terbit/kejadian/periode laporan), dan tautan ke record asli. Informasi lembaga lain (BNPB, Kementerian ESDM) diberi label lembaganya sendiri.
- **Peta 3D luring.** Medan Semeru, zona rekomendasi, dan alur sungai digambar MapLibre dari aset yang disimpan di laptop. Geometri buatan aplikasi berlabel "ilustrasi" atau "perkiraan bentuk", dan jarak berlabel "dihitung aplikasi".
- **Panel status gunung terpisah.** Data cache MAGMA terakhir beserta waktu pengambilannya; diberi lencana "mungkin kedaluwarsa" bila lewat TTL, dan "pembaruan tidak tersedia" bila tanpa kredensial.
- **Ekspor hasil** CSV/JSON (jumlah per pilihan per peran, tanpa data pribadi). Peran dengan kurang dari 3 peserta digabung ke "Peran lain".

Satu laptop menjadi server; peserta tersambung lewat hotspot atau Wi-Fi yang sama. Tidak perlu hosting.

## Pemanfaatan API MAGMA

Semua panggilan dilakukan dari backend lewat CLI admin, maksimal satu login per jam, token disimpan dan dipakai ulang, dengan batas laju dan `Retry-After` dihormati. Replay **selalu** dibaca dari snapshot dan berkas skenario, tidak memanggil API saat sesi berjalan.

| Data MAGMA | Dipakai untuk |
|---|---|
| VAR (laporan aktivitas 24 jam dan 6 jam) | Status Level II, rekomendasi yang berlaku, dan catatan kegempaan per hari di setiap tahap |
| VEN (informasi letusan) | Kejadian 4 Des 14.50 dan 23.59, kolom abu 5 Des 05.03, status Level III di debrief |
| Daftar gunung api | Panel status gunung (cache) |

Rincian endpoint, hasil penarikan, dan keputusan go/no-go: [`docs/API_MAGMA.md`](docs/API_MAGMA.md).

## Teknologi

TypeScript, Node.js (≥ 22.13, `node:sqlite` bawaan), Fastify, Socket.IO, zod, Vite, MapLibre GL JS, PMTiles/Protomaps, Turf. Semua komponen open source; daftar nama, versi, sumber, dan lisensi: [`docs/KOMPONEN.md`](docs/KOMPONEN.md), [`docs/DATA_LICENSES.md`](docs/DATA_LICENSES.md), SBOM [`docs/sbom.json`](docs/sbom.json), audit [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md).

## Instalasi

Syarat: Node.js 22.13 atau lebih baru (disarankan LTS terbaru). `npm install` tidak perlu compiler atau Visual Studio.

```bash
npm install
npm run build
npm test
```

Salin `.env.example` menjadi `.env`. Kredensial MAGMA (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`) hanya diisi di laptop server dan tidak pernah di-commit. **Aplikasi berjalan penuh tanpa kredensial**: replay dibaca dari berkas skenario.

Node bisa mencetak `ExperimentalWarning: SQLite is an experimental feature`. Itu peringatan status API dari Node dan aman diabaikan.

### Aset peta (sekali, butuh internet)

Ikuti [`tools/extract-basemap.md`](tools/extract-basemap.md): ubin elevasi (`npx tsx tools/fetch-dem-tiles.ts`), basemap PMTiles, glyph, dan sprite. Semuanya disimpan di `data/` (tidak masuk git). Tanpa aset ini peta tetap tampil, tetapi datar atau memakai basemap daring.

### Menyiapkan skenario dan akses fasilitator

```bash
npm run admin -- validate --id semeru-2021-12-04     # harus LOLOS
npm run admin -- publish --id semeru-2021-12-04      # terbitkan skenario
npm run admin -- code:create --label "Fasilitator 1" --hari 7   # kode akses tampil sekali, catat
```

## Penggunaan

1. Sambungkan laptop dan ponsel peserta ke hotspot/Wi-Fi yang sama, lalu jalankan `npm start` (port 3000). Bila Windows bertanya soal firewall, izinkan untuk jaringan privat.
2. Di laptop, buka `http://<alamat-IP-laptop>:3000/fasil` (bukan `localhost`, supaya QR berisi alamat yang bisa dibuka ponsel). Alamat IP terlihat dengan `ipconfig`.
3. Masukkan kode akses, pilih skenario, buat sesi, tayangkan QR. Peserta memindai QR atau membuka `http://<alamat-IP-laptop>:3000/j/<kode-ruang>`.
4. Pandu sesi dengan tombol di bawah layar. Naskah satu halaman: [`docs/PANDUAN_FASILITATOR.md`](docs/PANDUAN_FASILITATOR.md).
5. Di debrief, ekspor hasil CSV/JSON, lalu tutup sesi.

Setelah `publish` ulang, jalankan ulang server (isi skenario dimuat sekali per proses).

## Repositori dan dokumen

- Repositori: <https://github.com/kikirpl/rewindu> (privat selama lomba)
- Prinsip proyek: [`.specify/memory/constitution.md`](.specify/memory/constitution.md); spesifikasi, rencana, dan task: [`specs/001-replay-erupsi/`](specs/001-replay-erupsi/)
- Penjelasan per task untuk juri: [`docs/tasks/`](docs/tasks/)
- Progres dan keputusan: [`PROGRESS.md`](PROGRESS.md)
- Pemakaian asisten AI: [`docs/AI_USAGE.md`](docs/AI_USAGE.md)
