# T02: Skema bersama dan format waktu

**Status:** selesai, commit `0e4c1d4..1cf39a8`
**Penanggung jawab di tim:** <isi nama>

## Apa yang dibuat

Paket `@rewindu/shared` berisi skema zod untuk skenario (Skenario, Tahap, Butir, Sumber, Pilihan, LapisanPeta), event socket (peran peserta, fase sesi, aksi fasilitator, payload gabung dan pilih), dan fungsi `formatWaktu`. Skema ini dipakai bersama server dan web, supaya bentuk datanya cuma ditulis sekali.

## Kenapa begini

- Setiap butir informasi wajib punya sumber, `diketahuiPada`, dan jenis waktu (terbit / kejadian / periode). Ini dasar aturan "data resmi apa adanya" dan "tanpa hindsight" di constitution.
- Jenis butir dibatasi empat: `peristiwa`, `info_saat_itu`, `rekomendasi`, `terbit_kemudian`.
- Waktu selalu tampil di zona waktu kejadian (WIB untuk Semeru), bukan zona waktu laptop. Jadi juri di zona waktu lain tetap melihat "14.50 WIB".

## File yang terlibat

| File | Isinya |
|---|---|
| `packages/shared/src/scenario.ts` | Skema skenario |
| `packages/shared/src/events.ts` | Peran, fase, aksi, payload socket |
| `packages/shared/src/waktu.ts` | `formatWaktu`, `labelZona` |

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| `butir tanpa sumber ditolak` | Tidak ada informasi tanpa atribusi |
| `pilihan lebih dari 4 ditolak`, `timerDetik 20 ditolak, default 60` | Batas di spec ditegakkan |
| `jenis butir di luar empat jenis ditolak` | Tidak ada kategori "prakiraan" |
| `formatWaktu menampilkan WIB walau TZ proses UTC` | Jam tidak bergeser di laptop berzona lain |

## Kemungkinan pertanyaan juri

1. **Bagaimana kalian memastikan setiap data ada sumbernya?** — Skemanya menolak butir tanpa sumber; skenario yang tidak lolos tidak bisa diterbitkan.
2. **Kenapa ada `diketahuiPada`?** — Supaya replay hanya menampilkan informasi yang memang sudah terbit pada jam tahap itu.
