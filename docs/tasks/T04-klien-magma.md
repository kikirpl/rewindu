# T04: Klien MAGMA, snapshot, dan CLI admin data

**Status:** langkah 1-5 selesai (kode); langkah 6-7 manual oleh ketua tim.
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

## Komponen baru

Tidak ada paket npm baru. Hanya `node:util`, `node:crypto`, `fetch` bawaan Node dan paket yang sudah ada.

| Nama | Versi | Lisensi | Dipakai untuk |
|---|---|---|---|

## Keputusan yang diambil saat implementasi

- Handler CLI ada di `cli/magma.ts`, `cli/index.ts` hanya dispatcher berbasis tabel `perintah` supaya merge dengan T05/T07 mudah.
- `.env` dimuat lewat `process.loadEnvFile` (Node 22) di `cli/index.ts`; bila tidak ada, CLI jalan tanpa kredensial.
- Jumlah record per jenis = jumlah item `data` yang tersimpan (bukan jumlah halaman), supaya peringatan "0 record" bermakna.
- Kredensial belum diisi tidak dihitung sebagai percobaan login. Galat jaringan saat login diganti pesan generik agar URL (berisi secret_key) tidak bocor.
- Token dianggap berlaku sampai 00.00 UTC sesudah tanggal `expired_at`.
- `wms:fetch` baru berupa stub berpesan jelas (nama layer KRB belum diberikan).
- Redaksi pino belum dipasang karena Fastify belum ada; klien menerima `log` opsional dan tidak pernah mencatat URL login.
