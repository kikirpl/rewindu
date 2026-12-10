import { afterEach, expect, test } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BBOX_SEMERU, daftarUbin, unduhUbin, urlUbin } from "../fetch-dem-tiles.js";

const PUNCAK: [number, number] = [112.922, -8.108]; // [lon, lat]

test("daftarUbin bbox Semeru z8 berisi ubin yang memuat puncak", () => {
  const u = daftarUbin([112.65, -8.38, 113.20, -7.84], 8, 8);
  expect(u).toContainEqual({ z: 8, x: 208, y: 133 });
});

test("daftarUbin z8–13 mencakup setiap zoom dan ubin puncak di z13", () => {
  const u = daftarUbin(BBOX_SEMERU, 8, 13);
  expect(new Set(u.map((t) => t.z))).toEqual(new Set([8, 9, 10, 11, 12, 13]));
  expect(u).toContainEqual({ z: 13, x: 6665, y: 4281 });
  // tidak ada duplikat
  expect(new Set(u.map((t) => `${t.z}/${t.x}/${t.y}`)).size).toBe(u.length);
  // setiap ubin z13 berada di dalam rentang bbox
  for (const t of u.filter((t) => t.z === 13)) {
    expect(t.x).toBeGreaterThanOrEqual(6658);
    expect(t.x).toBeLessThanOrEqual(6671);
  }
  expect(BBOX_SEMERU[0]).toBeLessThan(PUNCAK[0]);
  expect(BBOX_SEMERU[2]).toBeGreaterThan(PUNCAK[0]);
});

test("daftarUbin menolak zMin > zMax dan bbox terbalik", () => {
  expect(() => daftarUbin(BBOX_SEMERU, 9, 8)).toThrow();
  expect(() => daftarUbin([113.2, -8.38, 112.65, -7.84], 8, 8)).toThrow();
});

test("urlUbin memakai AWS Terrain Tiles format Terrarium", () => {
  expect(urlUbin({ z: 8, x: 208, y: 133 })).toBe(
    "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/208/133.png",
  );
});

let tmp: string | undefined;
afterEach(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
  tmp = undefined;
});

test("unduhUbin melewati berkas yang sudah ada dan menulis yang belum", async () => {
  tmp = mkdtempSync(join(tmpdir(), "rewindu-ubin-"));
  const ubin = daftarUbin(BBOX_SEMERU, 8, 9);
  expect(ubin.length).toBeGreaterThan(1);
  const [ada, ...sisa] = ubin;
  const pathAda = join(tmp, String(ada!.z), String(ada!.x), `${ada!.y}.png`);
  mkdirSync(join(tmp, String(ada!.z), String(ada!.x)), { recursive: true });
  writeFileSync(pathAda, "lama");

  const dipanggil: string[] = [];
  const fetchPalsu = async (url: string) => {
    dipanggil.push(url);
    return new Response(new Uint8Array([137, 80, 78, 71]), { status: 200 });
  };

  const hasil = await unduhUbin({ bbox: BBOX_SEMERU, zMin: 8, zMax: 9, dir: tmp, fetch: fetchPalsu, jedaMs: 0, log: () => {} });

  expect(hasil).toEqual({ diunduh: sisa.length, dilewati: 1, gagal: 0 });
  expect(dipanggil).not.toContain(urlUbin(ada!));
  expect(dipanggil).toHaveLength(sisa.length);
  expect(readFileSync(pathAda, "utf8")).toBe("lama");
  for (const t of sisa) expect(existsSync(join(tmp, String(t.z), String(t.x), `${t.y}.png`))).toBe(true);
});

test("unduhUbin mencatat kegagalan HTTP tanpa menulis berkas", async () => {
  tmp = mkdtempSync(join(tmpdir(), "rewindu-ubin-"));
  const fetchGagal = async () => new Response("tidak ada", { status: 404 });
  const hasil = await unduhUbin({ bbox: BBOX_SEMERU, zMin: 8, zMax: 8, dir: tmp, fetch: fetchGagal, jedaMs: 0, log: () => {} });
  const n = daftarUbin(BBOX_SEMERU, 8, 8).length;
  expect(hasil).toEqual({ diunduh: 0, dilewati: 0, gagal: n });
  expect(existsSync(join(tmp, "8", "208", "133.png"))).toBe(false);
});
