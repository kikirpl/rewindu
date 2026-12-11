# T13: Kepatuhan dan paket pengumpulan

**Status:** berjalan. Langkah 1–4 dikerjakan lebih awal pada 11 Des 2026 (draf, wajib diulang 13 Des setelah feature freeze 12.00). Langkah 5–7 milik ketua tim.
**Penanggung jawab di tim (yang menjelaskan ke juri):** `<diisi tim>`

## Apa yang dibuat

Bukti kepatuhan yang diminta panitia: hasil audit dependensi, SBOM, daftar komponen dan lisensi yang lengkap, README sesuai Peraturan §6.3, dan uji "clone bersih tanpa `.env`" seperti yang akan dilakukan juri.

## Kenapa begini

- Peraturan §6.3 butir 3 dan 5: dokumentasi singkat (nama, masalah, fitur, pemanfaatan API MAGMA, teknologi, instalasi, tautan repo) dan daftar komponen dengan nama, versi, sumber, dan lisensi.
- Ketentuan Teknis §7.2: hasil pemindaian kerentanan dependensi dilampirkan.
- Konstitusi Prinsip V: kredensial tidak boleh ada di riwayat git, dan aplikasi harus berjalan tanpa kredensial.

## File yang terlibat

| File | Isinya |
|---|---|
| `README.md` | Ditulis ulang mengikuti Peraturan §6.3 |
| `docs/SECURITY_AUDIT.md` | Keluaran `npm audit --omit=dev` dan `npm audit` |
| `docs/sbom.json` | SBOM CycloneDX 1.5 (`npm sbom --omit=dev`) |
| `docs/KOMPONEN.md` | Ringkasan lisensi seluruh paket produksi, versi aset peta |

## Cara kerja dan hasil (11 Des 2026)

| Langkah | Hasil |
|---|---|
| 1. `npm audit --omit=dev`, `npm audit` | 0 kerentanan (keduanya) |
| 1. `npm sbom --omit=dev --sbom-format cyclonedx` | 226 komponen; tidak memuat path pribadi |
| 2. `npm ls --omit=dev --all` dibandingkan `docs/KOMPONEN.md` | Semua dependensi langsung tercatat dengan versi yang cocok. Lisensi 163 paket pihak ketiga: MIT 128, ISC 20, BSD-3-Clause 9, BlueOak-1.0.0 6, BSD-2-Clause 2, 0BSD 1, MIT OR Apache-2.0 1; semuanya open source. Tiga jenis lisensi yang sebelumnya belum disebut sudah ditambahkan |
| 3. README | Ditulis ulang (masalah, fitur, pemanfaatan API MAGMA, teknologi, instalasi, penggunaan dengan hotspot, tautan repo, pernyataan bukan kanal peringatan) |
| 4. Clone bersih tanpa `.env` | Lihat bagian "Uji clone bersih" |
| 4. Pindai riwayat git | `eyJhbGci` hanya muncul 3 kali sebagai teks instruksi di berkas task; tidak ada baris `secret_key`/`app_id` bernilai; `.env` tidak pernah di-commit |

### Uji clone bersih

`git clone` ke folder baru (tanpa `.env` dan tanpa `data/`) dari `main` 11 Des 2026, lalu:

| Perintah | Hasil |
|---|---|
| `npm install`, `npm run build`, `npm test` | Semua berhasil; 397 tes lulus |
| `npm run admin -- validate` / `publish --id semeru-2021-12-04` | LOLOS / TERBIT (db baru dibuat otomatis) |
| `npm run admin -- code:create`, lalu login `/api/fasil/login` | Berhasil |
| `GET /api/fasil/scenarios` | Skenario Semeru, `tanggalKejadian` "4 Des 2021", 7 tahap |
| `GET /api/status-terkini/SMR` | `pembaruanTersedia: false`, tanpa galat |
| `/fasil` | 200; `/basemap.pmtiles` 404 (aset peta memang tidak di repo; peta memakai basemap daring cadangan) |
| Log server | Tidak ada permintaan ke MAGMA; satu-satunya "login" adalah login fasilitator |

Catatan untuk juri di README: tanpa aset `data/`, peta tampil datar dengan basemap daring; aset diunduh mengikuti `tools/extract-basemap.md`.

## Sisa langkah (ketua tim)

- **Langkah 1–4 diulang 13 Des** setelah feature freeze, lalu `docs/SECURITY_AUDIT.md` dan `docs/sbom.json` diperbarui.
- **Langkah 5:** `npm run admin -- status:refresh --kode SMR` di laptop server sebelum 13 Des 23.00 WIB (memakai kredensial; agent tidak menjalankannya).
- **Langkah 6:** video demo 2–3 menit.
- **Langkah 7:** paket pengumpulan dan surat pengalihan hak ekonomi; commit terakhir `docs: paket pengumpulan`.
- **Keputusan tim:** paket `@rewindu/*` belum punya field `license` dan repo belum punya berkas `LICENSE`; ikuti ketentuan pengalihan hak ekonomi ke PVMBG (Peraturan §9).

## Komponen baru

Tidak ada.

## Kemungkinan pertanyaan juri

1. **Bagaimana kalian memastikan tidak ada komponen proprietary?** — `npm ls` dibandingkan dengan `docs/KOMPONEN.md`, lisensi setiap paket dibaca dari `package.json`-nya, dan SBOM CycloneDX dilampirkan. Semua lisensinya open source permisif.
2. **Apakah aplikasi jalan tanpa kredensial MAGMA?** — Ya. Uji clone bersih tanpa `.env` menjalankan replay dari berkas skenario, dan panel status menyatakan "pembaruan tidak tersedia".
