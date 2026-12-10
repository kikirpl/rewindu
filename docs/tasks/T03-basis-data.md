# T03: Basis data SQLite

**Status:** selesai, commit `1cf39a8..d71c0ad`
**Penanggung jawab di tim:** <isi nama>

## Apa yang dibuat

Fungsi `openDb(path)` yang membuka berkas SQLite dan membuat tabel: token MAGMA, snapshot respons API, pemakaian API harian, kode akses fasilitator, sesi login, status skenario, sesi latihan, peserta, dan suara. Juga `Jam` (sumber waktu yang bisa dipalsukan di tes).

## Kenapa begini

- Driver: awalnya better-sqlite3, lalu diganti ke `node:sqlite` bawaan Node (>= 22.13) karena better-sqlite3 harus di-compile node-gyp di Windows tanpa Visual Studio C++ dan `npm install` gagal di laptop server. `node:sqlite` tanpa dependensi native. Node mencetak `ExperimentalWarning` untuk modul ini; aman diabaikan. `openDb` mengembalikan tipe `Db` (= `DatabaseSync`), dengan `PRAGMA journal_mode = WAL` dan `foreign_keys = ON` lewat `db.exec`.
- SQLite cukup satu berkas, tanpa server tambahan, dan open source (public domain).
- Token MAGMA disimpan supaya tidak login ulang setelah restart (login maks. sekali per jam, Ketentuan Teknis §3.1).
- Snapshot menyimpan respons API apa adanya beserta waktu pengambilan (wajib cache, §3.4).
- Suara disimpan satu baris per peserta per tahap, jadi ganti jawaban tidak menggandakan suara. Status sesi disimpan, jadi restart server tidak menghapus sesi.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/db/index.ts` | `openDb` |
| `apps/server/src/db/schema.ts` | Definisi tabel |
| `apps/server/src/jam.ts` | `Jam`, `jamSistem` |

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| `openDb membuat semua tabel` | Skema lengkap |
| `vote: satu baris per (session, tahap, participant)` | Satu peserta = satu suara per tahap |
| `magma_token hanya boleh satu baris` | Hanya ada satu token tersimpan |
| `openDb memakai node:sqlite bawaan Node dengan foreign_keys aktif` | Driver bawaan Node, FK dan WAL aktif |
| `openDb membuat folder induk dan bisa dibuka dua kali` | Aman saat restart |

## Komponen baru

Tidak ada paket npm baru. SQLite kini dari `node:sqlite` (bawaan Node, bukan paket npm).

**Dihapus:** `better-sqlite3` 13.2.0 (MIT) dan `@types/better-sqlite3` 9.6.0 (MIT).

## Kemungkinan pertanyaan juri

1. **Data peserta apa yang kalian simpan?** — Hanya ID acak perangkat dan peran yang dipilih. Tanpa nama, kontak, atau lokasi.
2. **Kalau laptop server mati di tengah sesi?** — Status sesi dan suara ada di SQLite, jadi sesi bisa dilanjutkan.
