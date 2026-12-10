# T01: Kerangka repo, konfigurasi, dan dokumen wajib

**Status:** selesai, commit `c7178bf..0e4c1d4`
**Penanggung jawab di tim:** <isi nama>

## Apa yang dibuat

Struktur proyek npm workspaces (`apps/server`, `apps/web`, `packages/shared`), pembaca konfigurasi dari environment (`loadConfig`), `.env.example`, `.gitignore`, README, dan kerangka dokumen wajib lomba (`docs/KOMPONEN.md`, `DATA_LICENSES.md`, `AI_USAGE.md`, `API_MAGMA.md`).

## Kenapa begini

- Kredensial MAGMA hanya boleh di environment variable, bukan di kode (Ketentuan Teknis §2.3). `.env` diabaikan git; `.env.example` berisi kunci kosong.
- Aplikasi harus tetap jalan tanpa kredensial (kredensial mati 14 Des 07.00 WIB), jadi `MAGMA_APP_ID` dan `MAGMA_SECRET_KEY` opsional.
- Daftar komponen + lisensi dan pernyataan AI wajib dikumpulkan (Peraturan §6.5, Ketentuan §9–10).

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/config.ts` | `loadConfig(env)`: validasi env dengan zod, nilai bawaan |
| `.env.example` | Daftar kunci konfigurasi, kredensial kosong |
| `docs/*.md` | Kerangka dokumen wajib |

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| `loadConfig memakai default dan tidak mewajibkan kredensial` | App bisa jalan tanpa `.env` |
| `loadConfig menolak PORT bukan angka` | Konfigurasi salah langsung ketahuan |
| `MAGMA_APP_ID kosong dianggap tidak ada` | `.env` hasil salinan `.env.example` tidak dianggap berkredensial |

## Kemungkinan pertanyaan juri

1. **Di mana secret key disimpan?** — Hanya di `.env` laptop server, yang tidak pernah masuk git; kode membacanya lewat `loadConfig`.
2. **Apa yang terjadi kalau kredensial sudah mati?** — Konfigurasi tetap valid; replay jalan dari data tersimpan.
