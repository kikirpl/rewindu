# Daftar Komponen Perangkat Lunak

Wajib menurut Peraturan §6.5 dan Ketentuan Teknis §10.7. Perbarui tabel ini **dalam commit yang sama** setiap kali menambah atau mengubah paket, dataset, atau layanan.

## Runtime (ikut dijalankan aplikasi)

| Nama | Versi | Sumber | Lisensi | Dipakai untuk |
|---|---|---|---|---|
| better-sqlite3 | 13.2.0 | https://www.npmjs.com/package/better-sqlite3 | MIT | Basis data SQLite (snapshot, sesi, suara) |
| zod | 4.6.7 | https://www.npmjs.com/package/zod | MIT | Validasi konfigurasi, skema skenario, payload HTTP/socket |

## Alat pengembangan (tidak ikut runtime)

| Nama | Versi | Sumber | Lisensi | Dipakai untuk |
|---|---|---|---|---|
| typescript | 7.0.2 | https://www.npmjs.com/package/typescript | Apache-2.0 | Kompilasi TypeScript |
| vitest | 5.1.2 | https://www.npmjs.com/package/vitest | MIT | Uji otomatis |
| cross-env | 10.1.0 | https://www.npmjs.com/package/cross-env | MIT | Menjalankan tes dengan `TZ=UTC` di semua OS |
| @types/better-sqlite3 | 9.6.0 | https://www.npmjs.com/package/@types/better-sqlite3 | MIT | Tipe better-sqlite3 |
| @types/node | 26.6.12 | https://www.npmjs.com/package/@types/node | MIT | Tipe Node.js |

SQLite sendiri (mesin basis data yang dibundel better-sqlite3) berstatus public domain.

## Data dan layanan eksternal

| Nama | Sumber | Lisensi / ketentuan | Dipakai untuk |
|---|---|---|---|
| API MAGMA Indonesia (PVMBG) | https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW | Akses terbatas peserta MAGMA API Hackathon 2026 | Data VAR, VEN, VONA, siaran pers, status gunung |
