# T02b: Catatan waktu perkiraan pada butir

**Status:** selesai pada 2026-12-11, commit `2cb5c78` (branch `task/T02b-catatan-waktu`)
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

## Apa yang dibuat

Field opsional `catatanWaktu` (string tidak kosong) pada skema `Butir` di `packages/shared/src/scenario.ts`. UI (T10/T11b) menampilkannya di samping waktu butir.

## Kenapa begini

Butir VEN dari MAGMA hanya punya waktu kejadian, tanpa waktu terbit. `diketahuiPada` diisi bertingkat: (1) waktu terbit eksplisit di payload, (2) timestamp dari nama berkas foto VEN, (3) waktu kejadian + 30 menit. Tingkat 2 dan 3 adalah perkiraan. Constitution Prinsip I melarang perkiraan tampil seolah fakta, jadi butir membawa keterangannya (Prinsip III: aturan diketahui-pada tetap ditegakkan kode).

## File yang terlibat

| File | Isinya |
|---|---|
| `packages/shared/src/scenario.ts` | Field `catatanWaktu` di `Butir` |
| `specs/001-replay-erupsi/plan.md` | Baris `catatanWaktu` di bagian Skema skenario |
| `packages/shared/test/scenario.test.ts` | Tes skema |
| `apps/server/test/scenario.test.ts` | Tes `kontenTahap` meneruskan field |

## Cara kerja

Skema menerima `catatanWaktu` opsional; string kosong ditolak. `kontenTahap` mengembalikan butir utuh, jadi field ikut sampai ke klien. Validator tidak punya aturan baru: asal waktu (VEN atau bukan) tidak bisa dikenali andal dari data, jadi aturan bertingkat ditegakkan lewat checklist T09.

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| butir dengan catatanWaktu lolos dan nilainya terbawa | field diterima dan tidak hilang |
| catatanWaktu kosong ditolak | keterangan tidak boleh kosong |
| fixture lama tanpa catatanWaktu | kompatibel mundur |
| kontenTahap meneruskan catatanWaktu | butir dikembalikan utuh |

## Keputusan yang diambil saat implementasi

Tidak ada aturan validator baru (sesuai arahan koordinator). Risiko: butir VEN perkiraan tanpa catatan lolos validator; ditutup checklist T09.

## Komponen baru

Tidak ada.

## Kemungkinan pertanyaan juri

1. **Bagaimana waktu perkiraan ditandai?** — Butir membawa `catatanWaktu` yang ditampilkan di samping waktu, sehingga perkiraan tidak tampil sebagai fakta.
