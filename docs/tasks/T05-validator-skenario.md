# T05: Pemuat, validator, dan filter diketahui-pada skenario

**Status:** selesai (menunggu merge)
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

## Keputusan yang diambil saat implementasi

- `skenarioTerbit(db, dir?)` menerima argumen kedua `dir` (bawaan `SCENARIO_DIR`), karena membandingkan `file_hash` butuh membaca berkas. Risiko: pemanggil yang lupa `dir` memakai `./scenarios`.
- Aturan `ilustrasi:true` hanya untuk lapisan `garis`, `poligon`, `kolom` (sesuai tes di berkas task); `titik` dan `wms` tidak dipaksa.
- Validator juga menolak id lapisan tahap yang tidak ada di `lapisanPeta` dan lapisan `wms` tanpa field `wms`.
- Logika terbit/cabut-terbit ada di `scenario/terbit.ts`; CLI di `cli/skenario.ts` dengan dispatcher tipis `cli/index.ts`.

## Komponen baru

Tidak ada paket baru.
