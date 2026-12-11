import { expect, test } from "vitest";
import { distance } from "@turf/distance";
import type { Feature, LineString, Polygon } from "geojson";
import { jalurApg, jarakKePuncak, zonaRekomendasi } from "../src/fasil/lapisan.js";

const PUNCAK: [number, number] = [112.922, -8.108]; // [lon, lat]

function jarakKm(a: number[], b: number[]): number {
  return distance(a as [number, number], b as [number, number], { units: "kilometers" });
}

function panjangKm(garis: Feature<LineString>): number {
  const c = garis.geometry.coordinates;
  let total = 0;
  for (let i = 1; i < c.length; i++) total += jarakKm(c[i - 1]!, c[i]!);
  return total;
}

test("zonaRekomendasi: lingkaran 1 km dan sektor 5 km berlabel perkiraan bentuk", () => {
  const fc = zonaRekomendasi(PUNCAK, 1, 5, 135, 180);
  expect(fc.type).toBe("FeatureCollection");
  expect(fc.features).toHaveLength(2);
  for (const f of fc.features) expect(f.properties?.label).toBe("perkiraan bentuk");

  const [lingkaran, sektor] = fc.features as Feature<Polygon>[];
  for (const titik of lingkaran!.geometry.coordinates[0]!) {
    expect(jarakKm(PUNCAK, titik)).toBeCloseTo(1, 2);
  }

  const jarakSektor = sektor!.geometry.coordinates[0]!.map((t) => jarakKm(PUNCAK, t));
  expect(Math.max(...jarakSektor)).toBeCloseTo(5, 2);
  expect(Math.min(...jarakSektor)).toBeCloseTo(0, 5); // sektor berpangkal di puncak
  // semua titik busur berada di selatan-tenggara puncak (bearing 135–180)
  for (const t of sektor!.geometry.coordinates[0]!) {
    expect(t[1]!).toBeLessThanOrEqual(PUNCAK[1] + 1e-9);
    expect(t[0]!).toBeGreaterThanOrEqual(PUNCAK[0] - 1e-9);
  }
});

test("jalurApg memotong garis sepanjang 4 km (toleransi 50 m)", () => {
  const garis: Feature<LineString> = {
    type: "Feature",
    properties: { nama: "Besuk Kobokan (contoh)" },
    geometry: {
      type: "LineString",
      coordinates: [PUNCAK, [112.925, -8.13], [112.94, -8.16], [112.96, -8.2], [113.0, -8.25]],
    },
  };
  expect(panjangKm(garis)).toBeGreaterThan(10);

  const jalur = jalurApg(garis, 4);
  expect(jalur.geometry.type).toBe("LineString");
  expect(Math.abs(panjangKm(jalur) - 4)).toBeLessThanOrEqual(0.05);
  expect(jalur.geometry.coordinates[0]).toEqual(PUNCAK);
  expect(jalur.properties?.label).toBe("ilustrasi");
  // garis masukan tidak diubah
  expect(garis.properties).toEqual({ nama: "Besuk Kobokan (contoh)" });
});

test("jalurApg menolak panjang tidak positif", () => {
  const garis: Feature<LineString> = {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: [PUNCAK, [112.95, -8.2]] },
  };
  expect(() => jalurApg(garis, 0)).toThrow();
  expect(() => jalurApg(garis, Number.NaN)).toThrow();
});

test("jarakKePuncak memakai koma desimal dan label dihitung aplikasi", () => {
  // 0,1° lintang ≈ 11,12 km (radius bumi turf 6371,0088 km)
  expect(jarakKePuncak(PUNCAK, [112.922, -8.008])).toBe("±11,1 km (dihitung aplikasi)");
  expect(jarakKePuncak(PUNCAK, [112.922, -8.148])).toBe("±4,4 km (dihitung aplikasi)");
  expect(jarakKePuncak(PUNCAK, PUNCAK)).toBe("±0,0 km (dihitung aplikasi)");
});

test("jalurApg: garis ±1 km dengan km=4 → panjangKm mengikuti panjang garis yang dikembalikan", () => {
  const garis: Feature<LineString> = {
    type: "Feature",
    properties: {},
    geometry: { type: "LineString", coordinates: [PUNCAK, [112.922, -8.117]] },
  };
  const panjangGaris = panjangKm(garis);
  expect(panjangGaris).toBeCloseTo(1, 1);

  const jalur = jalurApg(garis, 4);
  expect(jalur.geometry.coordinates).toEqual(garis.geometry.coordinates);
  expect(jalur.properties?.panjangKm as number).toBeCloseTo(panjangGaris, 2);
  expect(jalur.properties?.label).toBe("ilustrasi");
});

test("jalurApg: garis panjang dengan km=4 → panjangKm = 4", () => {
  const garis: Feature<LineString> = {
    type: "Feature",
    properties: {},
    geometry: {
      type: "LineString",
      coordinates: [PUNCAK, [112.925, -8.13], [112.94, -8.16], [112.96, -8.2], [113.0, -8.25]],
    },
  };
  const jalur = jalurApg(garis, 4);
  expect(jalur.properties?.panjangKm as number).toBeCloseTo(4, 6);
});
