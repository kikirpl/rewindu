# Rewindu

**Putar ulang erupsi, latih keputusan.**

Rewindu adalah platform latihan kesiapsiagaan gunung api. Erupsi nyata diputar ulang tahap demi tahap dari catatan resmi. Di setiap tahap, peserta memilih tindakan lewat ponsel, lalu fasilitator membuka rekomendasi resmi yang berlaku saat itu untuk didiskusikan.

> Rewindu menampilkan **replay historis**. Rewindu bukan status gunung api terkini, tidak memprakirakan status, dan **bukan kanal peringatan resmi PVMBG**. Sumber data: MAGMA Indonesia, PVMBG.

## Menjalankan

Syarat: Node.js 22.13 atau lebih baru (disarankan LTS terbaru). Basis data memakai `node:sqlite` bawaan Node tanpa flag, jadi `npm install` tidak perlu Visual Studio atau compiler apa pun.

```bash
npm install
npm run build
npm test
npm start
```

Salin `.env.example` menjadi `.env`. Kredensial MAGMA (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`) hanya diisi di laptop server dan tidak pernah di-commit. Aplikasi tetap berjalan tanpa kredensial.

Node bisa mencetak `ExperimentalWarning: SQLite is an experimental feature and might change at any time`. Itu peringatan status API dari Node, aman diabaikan, dan data tetap tersimpan normal.

## Dokumen

- Spesifikasi: `.specify/memory/constitution.md`, `specs/001-replay-erupsi/`
- Komponen dan lisensi: `docs/KOMPONEN.md`, `docs/DATA_LICENSES.md`
- Penggunaan AI: `docs/AI_USAGE.md`
