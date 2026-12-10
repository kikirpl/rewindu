// Mengunduh ubin DEM Terrarium (AWS Terrain Tiles / Mapzen, data SRTM dkk.)
// untuk bbox skenario ke `${TILES_DIR}/terrarium/{z}/{x}/{y}.png`.
//
// Jalankan SEKALI saat persiapan, di laptop server, dari root repo:
//   npx tsx tools/fetch-dem-tiles.ts
// TILES_DIR bawaan ./data/tiles (sama dengan .env.example). Berkas yang sudah ada
// dilewati, jadi skrip aman dijalankan ulang bila terputus.
// Atribusi wajib di peta: "SRTM courtesy of the U.S. Geological Survey" (lihat docs/DATA_LICENSES.md).

import { existsSync, mkdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type Ubin = { z: number; x: number; y: number };
export type BBox = [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]

/** Bbox skenario Semeru (plan.md "Peta 3D"): lon 112,65–113,20; lat −8,38 – −7,84. */
export const BBOX_SEMERU: BBox = [112.65, -8.38, 113.2, -7.84];
export const Z_MIN = 8;
export const Z_MAX = 13;
export const URL_TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";

function lonKeX(lon: number, n: number): number {
  return Math.floor(((lon + 180) / 360) * n);
}

function latKeY(lat: number, n: number): number {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
}

const jepit = (v: number, n: number) => Math.min(n - 1, Math.max(0, v));

/** Semua ubin XYZ (skema slippy map) yang menutupi `bbox` untuk zoom zMin..zMax. */
export function daftarUbin(bbox: BBox, zMin: number, zMax: number): Ubin[] {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  if (!(minLon < maxLon && minLat < maxLat)) throw new RangeError("bbox harus [minLon, minLat, maxLon, maxLat]");
  if (!(Number.isInteger(zMin) && Number.isInteger(zMax) && 0 <= zMin && zMin <= zMax)) {
    throw new RangeError(`rentang zoom tidak sah: ${zMin}..${zMax}`);
  }
  const hasil: Ubin[] = [];
  for (let z = zMin; z <= zMax; z++) {
    const n = 2 ** z;
    const x0 = jepit(lonKeX(minLon, n), n);
    const x1 = jepit(lonKeX(maxLon, n), n);
    const y0 = jepit(latKeY(maxLat, n), n); // lintang utara = y kecil
    const y1 = jepit(latKeY(minLat, n), n);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) hasil.push({ z, x, y });
  }
  return hasil;
}

export function urlUbin(u: Ubin): string {
  return `${URL_TERRARIUM}/${u.z}/${u.x}/${u.y}.png`;
}

export type OpsiUnduh = {
  bbox: BBox;
  zMin: number;
  zMax: number;
  /** Folder tujuan, mis. data/tiles/terrarium. */
  dir: string;
  fetch?: (url: string) => Promise<Response>;
  /** Jeda antar-unduhan (ms). Bawaan 100. */
  jedaMs?: number;
  log?: (pesan: string) => void;
};

export type HasilUnduh = { diunduh: number; dilewati: number; gagal: number };

const tidur = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function unduhUbin(opsi: OpsiUnduh): Promise<HasilUnduh> {
  const ambil = opsi.fetch ?? ((url: string) => fetch(url));
  const jedaMs = opsi.jedaMs ?? 100;
  const log = opsi.log ?? ((p: string) => console.log(p));
  const ubin = daftarUbin(opsi.bbox, opsi.zMin, opsi.zMax);
  const hasil: HasilUnduh = { diunduh: 0, dilewati: 0, gagal: 0 };

  for (const [i, u] of ubin.entries()) {
    const tujuan = join(opsi.dir, String(u.z), String(u.x), `${u.y}.png`);
    if (existsSync(tujuan) && statSync(tujuan).size > 0) {
      hasil.dilewati++;
      continue;
    }
    const url = urlUbin(u);
    try {
      const res = await ambil(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const isi = new Uint8Array(await res.arrayBuffer());
      mkdirSync(dirname(tujuan), { recursive: true });
      // Tulis ke berkas sementara lalu rename, supaya unduhan yang terputus
      // tidak meninggalkan PNG rusak yang kemudian dilewati.
      const sementara = `${tujuan}.part`;
      writeFileSync(sementara, isi);
      renameSync(sementara, tujuan);
      hasil.diunduh++;
    } catch (e) {
      hasil.gagal++;
      log(`gagal ${url}: ${(e as Error).message}`);
    }
    if ((i + 1) % 100 === 0) log(`${i + 1}/${ubin.length} ubin diperiksa`);
    if (jedaMs > 0) await tidur(jedaMs);
  }
  return hasil;
}

async function utama(): Promise<void> {
  const tilesDir = process.env.TILES_DIR ?? "./data/tiles";
  const dir = resolve(tilesDir, "terrarium");
  const total = daftarUbin(BBOX_SEMERU, Z_MIN, Z_MAX).length;
  console.log(`Ubin Terrarium z${Z_MIN}–${Z_MAX} untuk bbox ${BBOX_SEMERU.join(",")}: ${total} ubin → ${dir}`);
  const hasil = await unduhUbin({ bbox: BBOX_SEMERU, zMin: Z_MIN, zMax: Z_MAX, dir });
  console.log(`Selesai: ${hasil.diunduh} diunduh, ${hasil.dilewati} sudah ada, ${hasil.gagal} gagal.`);
  if (hasil.gagal > 0) {
    console.log("Jalankan ulang perintah yang sama untuk mencoba ubin yang gagal.");
    process.exitCode = 1;
  }
}

// Hanya jalan bila berkas ini dieksekusi langsung (bukan diimpor oleh tes).
// Di Windows huruf drive bisa beda kapital, jadi bandingkan tanpa peka huruf.
const samaPath = (a: string, b: string) =>
  process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
if (process.argv[1] && samaPath(resolve(process.argv[1]), fileURLToPath(import.meta.url))) {
  await utama();
}
