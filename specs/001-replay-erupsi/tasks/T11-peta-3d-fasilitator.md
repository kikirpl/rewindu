# T11: Aset peta dan layar fasilitator 3D

> Sebelum mulai, baca: `CLAUDE.md`, `.specify/memory/constitution.md`, `specs/001-replay-erupsi/spec.md`, `specs/001-replay-erupsi/plan.md`, dan bagian **Global Constraints** + **Review Focus** di `specs/001-replay-erupsi/tasks.md`. Semua itu ikut menjadi syarat task ini.
> Setelah selesai, tulis penjelasan untuk tim/juri di `docs/tasks/T11-peta-3d-fasilitator.md` (template: `docs/tasks/_TEMPLATE.md`).

**Files:**
- Create: `tools/fetch-dem-tiles.ts`, `tools/extract-basemap.md`
- Create: `apps/web/fasil.html`, `apps/web/src/fasil/main.ts`, `apps/web/src/fasil/peta.ts`, `apps/web/src/fasil/lapisan.ts`, `apps/web/src/fasil/panel.ts`, `apps/web/src/fasil/style.css`
- Modify: `apps/server/src/server.ts` (sajikan `TILES_DIR` di `/tiles/*` dan `data/basemap.pmtiles` di `/basemap.pmtiles`)
- Test: `tools/test/tiles.test.ts`, `apps/web/test/lapisan.test.ts`

**Interfaces:**
- Consumes: event Task 8; `formatWaktu`, `aturTeks`, `pasangBanner`; skema `LapisanPeta`.
- Produces:
  - `daftarUbin(bbox: [number, number, number, number], zMin: number, zMax: number): { z: number; x: number; y: number }[]`
  - `zonaRekomendasi(pusat: [number, number], radiusKm: number, sektorKm: number, bearingDari: number, bearingKe: number): FeatureCollection` (setiap fitur `properties.label = "perkiraan bentuk"`)
  - `jalurApg(garis: Feature<LineString>, km: number): Feature<LineString>` (`properties.label = "ilustrasi"`)
  - `jarakKePuncak(puncak: [number, number], titik: [number, number]): string` (mis. `"±11,2 km (dihitung aplikasi)"`)

Peta: `raster-dem` Terrarium dari `/tiles/terrarium/{z}/{x}/{y}.png`, `terrain: { exaggeration: 1.5 }`, lapisan `hillshade`, basemap PMTiles (protokol `pmtiles`), kontrol atribusi berisi `atribusiPeta` skenario + "SRTM courtesy of the U.S. Geological Survey" + "© OpenStreetMap contributors". Bila `/basemap.pmtiles` tidak ada, pakai style OpenFreeMap daring (plan.md "Peta 3D").

Panel kanan: status saat itu (dari tahap pembuka), kartu `PERISTIWA` dan `INFO SAAT ITU` dengan sumber dan waktu. Bawah: tokoh, pertanyaan, timer, jumlah menjawab, dan tombol aksi sesuai fase. Hasil berupa batang HTML/CSS per pilihan × peran (tanpa library chart). Reveal lapis 1 dan 2, debrief, tombol ekspor CSV/JSON, panel "Status gunung saat ini" terpisah dengan waktu pengambilan.

- [ ] **Step 1: Tulis tes yang gagal**

```ts
test("daftarUbin bbox Semeru z8 berisi ubin yang memuat puncak", () => {
  const u = daftarUbin([112.65, -8.38, 113.20, -7.84], 8, 8);
  expect(u).toContainEqual({ z: 8, x: 208, y: 133 });
});
test("zonaRekomendasi: lingkaran 1 km dan sektor 5 km berlabel perkiraan bentuk", () => {});
test("jalurApg memotong garis sepanjang 4 km (toleransi 50 m)", () => {});
test("jarakKePuncak memakai koma desimal dan label dihitung aplikasi", () => {});
```

Ubin z8 untuk puncak Semeru (-8,108; 112,922) sudah dihitung: x = 208, y = 133.

- [ ] **Step 2: Jalankan, pastikan gagal**

- [ ] **Step 3: Implementasikan `lapisan.ts` dan `tools/fetch-dem-tiles.ts`**

Skrip mengunduh `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` untuk bbox di atas z8–13, dengan jeda 100 ms dan skip berkas yang sudah ada. Tulis `tools/extract-basemap.md` (langkah `pmtiles extract` untuk bbox yang sama).

- [ ] **Step 4: Jalankan tes, pastikan lulus**

- [ ] **Step 5 (manual): unduh aset di laptop server**

`npx tsx tools/fetch-dem-tiles.ts`, lalu ikuti `tools/extract-basemap.md`. Expected: `data/tiles/terrarium/13/...` terisi; `data/basemap.pmtiles` ada.

- [ ] **Step 6: Implementasikan layar fasilitator (`peta.ts`, `panel.ts`, `main.ts`)**

Kamera `flyTo` dari `tahap.kamera` + `tahap.lokasi`. Lapisan aktif dari `tahap.lapisan`. Setiap teks lewat `aturTeks`.

- [ ] **Step 7 (manual): jalankan satu sesi penuh di laptop dengan 2 tab peserta**

Expected: medan Semeru terlihat 3D; label "ilustrasi"/"perkiraan bentuk" tampil; banner dan atribusi selalu terlihat; tidak ada butir terbit-kemudian sebelum debrief.

- [ ] **Step 8: Commit** — `feat(web): layar fasilitator 3D dan aset peta`
