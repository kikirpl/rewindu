# Rewindu

**Putar ulang erupsi, latih keputusan.**

Rewindu adalah platform latihan kesiapsiagaan gunung api. Erupsi nyata diputar ulang tahap demi tahap dari catatan resmi. Di setiap tahap, peserta memilih tindakan lewat ponsel, lalu fasilitator membuka rekomendasi resmi yang berlaku saat itu untuk didiskusikan.

> Rewindu menampilkan **replay historis**. Rewindu bukan status gunung api terkini, tidak memprakirakan status, dan **bukan kanal peringatan resmi PVMBG**. Sumber data: MAGMA Indonesia, PVMBG.

## Menjalankan

```bash
npm install
npm run build
npm test
npm start
```

Salin `.env.example` menjadi `.env`. Kredensial MAGMA (`MAGMA_APP_ID`, `MAGMA_SECRET_KEY`) hanya diisi di laptop server dan tidak pernah di-commit. Aplikasi tetap berjalan tanpa kredensial.

## Dokumen

- Spesifikasi: `.specify/memory/constitution.md`, `specs/001-replay-erupsi/`
- Komponen dan lisensi: `docs/KOMPONEN.md`, `docs/DATA_LICENSES.md`
- Penggunaan AI: `docs/AI_USAGE.md`
