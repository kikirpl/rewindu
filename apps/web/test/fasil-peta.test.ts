import { expect, test } from "vitest";
import type { Feature } from "geojson";
import type { LapisanPeta } from "@rewindu/shared";
import {
  ATRIBUSI_DEM, ATRIBUSI_OSM, DURASI_TERBANG_MS, URL_STYLE_DARING,
  cekBasemap, daftarAtribusi, EXAGGERATION, fiturDasar, labelLapisan, lapisanAktif, opsiKamera, spesifikasiLapisan, styleLuring, styleMedan, tambahMedan,
} from "../src/fasil/gaya-peta.js";
import type { StatusFasil } from "../src/fasil/tampilan.js";

const ORIGIN = "http://192.168.1.5:3000";
const PUNCAK: [number, number] = [112.922, -8.108];
const sumber = { lembaga: "OpenStreetMap", judul: "Alur sungai" };

const zona: LapisanPeta = {
  id: "zona", jenis: "poligon", label: "Zona rekomendasi 1 km + 5 km SSE", sumber, ilustrasi: true,
  geojson: { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[112.9, -8.1], [112.95, -8.1], [112.95, -8.15], [112.9, -8.1]]] } }] },
};
const jalur: LapisanPeta = {
  id: "apg", jenis: "garis", label: "Jalur awan panas 4 km", sumber, ilustrasi: true,
  geojson: { type: "Feature", properties: { label: "ilustrasi" }, geometry: { type: "LineString", coordinates: [PUNCAK, [112.95, -8.15]] } },
};
const terdampak: LapisanPeta = {
  id: "terdampak", jenis: "titik", label: "Curah Kobokan", sumber: { lembaga: "BNPB", judul: "Lokasi terdampak" }, ilustrasi: false,
  geojson: { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [112.922, -8.208] } }] },
};
const kolom: LapisanPeta = {
  id: "kolom", jenis: "kolom", label: "Kolom abu", sumber, ilustrasi: true,
  geojson: { type: "Feature", properties: { tinggiM: 2000 }, geometry: { type: "Polygon", coordinates: [[[112.92, -8.10], [112.925, -8.10], [112.925, -8.105], [112.92, -8.10]]] } },
};

function status(p: Partial<StatusFasil> = {}, lapisan: string[] = ["zona", "apg"]): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 1, jumlahTahap: 3, fase: "pengantar",
    batasWaktu: null, ditutup: false, tanggalKejadian: "4 Des 2021", zonaWaktu: "Asia/Jakarta",
    gunung: { kode: "SMR", nama: "Semeru", lon: PUNCAK[0], lat: PUNCAK[1] },
    tahap: {
      id: "t1", judul: "Tahap", waktu: "2021-12-04T07:50:00Z", tokoh: "Penambang", lokasi: { nama: "Besuk Kobokan", lon: 112.922, lat: -8.148 },
      kamera: { zoom: 12.5, pitch: 65, bearing: 200 }, pertanyaan: "Apa?", pilihan: [], pilihanPerPeran: null, timerDetik: 60,
      lapisan, pertanyaanDiskusi: [],
    },
    konten: { peristiwa: [], info: [], panduan: [] }, infoPembuka: [],
    lapisanPeta: [zona, jalur, terdampak], atribusiPeta: ["Data sungai © OpenStreetMap contributors (ODbL)", "<b>x</b> & y"],
    ...p,
  };
}

test("cekBasemap: luring bila HEAD /basemap.pmtiles 200, daring bila 404 atau galat", async () => {
  const dipanggil: [string, string | undefined][] = [];
  const f = (status: number) => (async (url: string, init?: RequestInit) => { dipanggil.push([url, init?.method]); return new Response(null, { status }); }) as typeof fetch;
  expect(await cekBasemap(ORIGIN, f(200))).toBe("luring");
  expect(dipanggil[0]).toEqual([`${ORIGIN}/basemap.pmtiles`, "HEAD"]);
  expect(await cekBasemap(ORIGIN, f(404))).toBe("daring");
  expect(await cekBasemap(ORIGIN, (async () => { throw new Error("x"); }) as typeof fetch)).toBe("daring");
});

test("styleLuring: PMTiles lewat protokol pmtiles, glyph dan sprite di-host sendiri, label bahasa Indonesia", () => {
  const s = styleLuring(ORIGIN);
  expect(s.version).toBe(8);
  expect(s.glyphs).toBe(`${ORIGIN}/tiles/fonts/{fontstack}/{range}.pbf`);
  expect(s.sprite).toBe(`${ORIGIN}/tiles/sprites/v4/light`);
  expect(s.sources.protomaps).toMatchObject({ type: "vector", url: `pmtiles://${ORIGIN}/basemap.pmtiles`, attribution: ATRIBUSI_OSM });
  expect(s.layers.length).toBeGreaterThan(10);
  expect(JSON.stringify(s)).not.toMatch(/protomaps\.github\.io|api\.protomaps\.com|mapbox\.com|tile\.openstreetmap\.org/);
});

test("URL_STYLE_DARING memakai OpenFreeMap (cadangan)", () => {
  expect(URL_STYLE_DARING).toMatch(/^https:\/\/tiles\.openfreemap\.org\/styles\//);
});

test("tambahMedan: raster-dem Terrarium lokal, exaggeration EXAGGERATION, hillshade di bawah garis dan label", () => {
  const dasar = {
    version: 8 as const, sources: { b: { type: "vector" as const, url: "x" } },
    layers: [
      { id: "bg", type: "background" as const },
      { id: "air", type: "fill" as const, source: "b", "source-layer": "water" },
      { id: "jalan", type: "line" as const, source: "b", "source-layer": "roads" },
      { id: "nama", type: "symbol" as const, source: "b", "source-layer": "places" },
    ],
  };
  const s = tambahMedan(dasar, ORIGIN);
  expect(s.sources.dem).toMatchObject({
    type: "raster-dem", encoding: "terrarium", tileSize: 256, maxzoom: 13,
    tiles: [`${ORIGIN}/tiles/terrarium/{z}/{x}/{y}.png`], attribution: ATRIBUSI_DEM,
  });
  expect(s.terrain).toEqual({ source: "dem", exaggeration: EXAGGERATION });
  expect(EXAGGERATION).toBeGreaterThanOrEqual(1.5); // T14g: relief lebih tegas
  expect(EXAGGERATION).toBeLessThanOrEqual(2); // kamera tahap tetap di atas medan
  expect(s.layers.map((l) => l.id)).toEqual(["bg", "warna-medan", "air", "hillshade", "jalan", "nama"]);
  const hs = s.layers.find((l) => l.id === "hillshade")!;
  expect(hs.type).toBe("hillshade");
  expect(dasar.layers).toHaveLength(4); // masukan tidak diubah
});

test("kolom abu: fitur tanpa tinggiM yang valid (angka > 0) tidak digambar (Minor 12)", () => {
  const geom = (kolom.geojson as Feature).geometry;
  const satu = (props: Record<string, unknown>) => ({ ...kolom, geojson: { type: "Feature", properties: props, geometry: geom } }) as LapisanPeta;
  expect(spesifikasiLapisan(satu({}), PUNCAK)).toBeNull();
  for (const nilai of [0, -5, "2000", Number.NaN, null]) {
    expect(spesifikasiLapisan(satu({ tinggiM: nilai }), PUNCAK), `tinggiM=${String(nilai)}`).toBeNull();
  }
  const campur = {
    ...kolom,
    geojson: { type: "FeatureCollection", features: [
      { type: "Feature", properties: { tinggiM: 1500 }, geometry: geom },
      { type: "Feature", properties: {}, geometry: geom },
    ] },
  } as LapisanPeta;
  const hasil = spesifikasiLapisan(campur, PUNCAK)!;
  expect(hasil.data.features).toHaveLength(1);
  expect(hasil.data.features[0]!.properties!.tinggiM).toBe(1500);
});

test("ATRIBUSI_DEM memuat SRTM/USGS dan ETOPO1/NOAA (Minor 11), tampil lewat daftarAtribusi", () => {
  expect(ATRIBUSI_DEM).toContain("SRTM courtesy of the U.S. Geological Survey");
  expect(ATRIBUSI_DEM).toContain("Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration");
  expect(daftarAtribusi([]).join(" ")).toContain("Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration");
});

test("daftarAtribusi: DEM (SRTM + ETOPO1) dan OSM selalu ada, atribusiPeta skenario di-escape (tanpa HTML), tanpa duplikat", () => {
  const a = daftarAtribusi(["MAGMA Indonesia, PVMBG", "<b>x</b> & y", ATRIBUSI_OSM]);
  expect(a).toContain(ATRIBUSI_DEM);
  expect(a).toContain("© OpenStreetMap contributors");
  expect(a).toContain("MAGMA Indonesia, PVMBG");
  expect(a).toContain("&lt;b&gt;x&lt;/b&gt; &amp; y");
  expect(a.filter((x) => x === ATRIBUSI_OSM)).toHaveLength(1);
});

test("opsiKamera: tahap.kamera + tahap.lokasi [lon, lat], durasi wajar; ikhtisar puncak di lobi/pembuka/debrief", () => {
  expect(opsiKamera(status())).toEqual({ center: [112.922, -8.148], zoom: 12.5, pitch: 65, bearing: 200, duration: DURASI_TERBANG_MS });
  expect(DURASI_TERBANG_MS).toBeGreaterThanOrEqual(2500);
  expect(DURASI_TERBANG_MS).toBeLessThanOrEqual(6000);
  const s = status();
  expect(opsiKamera({ ...s, tahap: { ...s.tahap, kamera: { zoom: 30, pitch: 89, bearing: 10 } } })).toMatchObject({ zoom: 16, pitch: 70 });
  for (const fase of ["lobi", "pembuka", "debrief", "ditutup"] as const) {
    expect(opsiKamera(status({ fase })).center).toEqual(PUNCAK);
  }
});

test("lapisanAktif: dari tahap.lapisan, atau debrief.lapisan di fase debrief; id tak dikenal diabaikan", () => {
  expect(lapisanAktif(status()).map((l) => l.id)).toEqual(["zona", "apg"]);
  expect(lapisanAktif(status({}, ["apg", "tidak-ada"])).map((l) => l.id)).toEqual(["apg"]);
  const d = status({ fase: "debrief", debrief: { butir: [], lapisan: ["terdampak"], pertanyaanDiskusi: [] } });
  expect(lapisanAktif(d).map((l) => l.id)).toEqual(["terdampak"]);
  expect(lapisanAktif(status({ fase: "debrief" })).map((l) => l.id)).toEqual([]);
});

test("labelLapisan: poligon 'perkiraan bentuk', garis/kolom 'ilustrasi', titik resmi tanpa label tambahan", () => {
  expect(labelLapisan(zona)).toBe("Zona rekomendasi 1 km + 5 km SSE (perkiraan bentuk)");
  expect(labelLapisan(jalur)).toBe("Jalur awan panas 4 km (ilustrasi)");
  expect(labelLapisan(kolom)).toBe("Kolom abu (ilustrasi)");
  expect(labelLapisan(terdampak)).toBe("Curah Kobokan");
  expect(labelLapisan({ ...terdampak, ilustrasi: true })).toBe("Curah Kobokan (ilustrasi)");
});

test("spesifikasiLapisan: fitur membawa labelTampil; titik diberi jarak dihitung aplikasi; tipe layer per jenis", () => {
  const z = spesifikasiLapisan(zona, PUNCAK)!;
  expect(z.data.features[0]!.properties!.labelTampil).toBe("Zona rekomendasi 1 km + 5 km SSE (perkiraan bentuk)");
  expect(z.layers.map((l) => l.type)).toEqual(["fill", "line", "symbol"]);
  const j = spesifikasiLapisan(jalur, PUNCAK)!;
  expect(j.data.type).toBe("FeatureCollection");
  expect(j.layers.map((l) => l.type)).toEqual(["line", "symbol"]);
  const t = spesifikasiLapisan(terdampak, PUNCAK)!;
  expect(t.data.features[0]!.properties!.labelTampil).toBe("Curah Kobokan · ±11,1 km (dihitung aplikasi)");
  expect(t.layers.map((l) => l.type)).toEqual(["circle", "symbol"]);
  expect(spesifikasiLapisan(kolom, PUNCAK)!.layers.map((l) => l.type)).toEqual(["fill-extrusion", "symbol"]);
  const tinggi = spesifikasiLapisan(kolom, PUNCAK)!.layers[0] as { paint: Record<string, unknown> };
  expect(tinggi.paint["fill-extrusion-height"]).toEqual(["get", "tinggiM"]); // tanpa nilai bawaan karangan
  expect(spesifikasiLapisan({ ...zona, jenis: "wms", geojson: undefined, wms: { layer: "krb" } }, PUNCAK)).toBeNull();
  expect(spesifikasiLapisan({ ...zona, geojson: undefined }, PUNCAK)).toBeNull();
  for (const l of [...z.layers, ...j.layers, ...t.layers]) expect(l.id.startsWith("lapisan-")).toBe(true);
});

test("fiturDasar: puncak selalu; lokasi tokoh dengan jarak (dihitung aplikasi) hanya saat tahap berjalan", () => {
  const f = fiturDasar(status());
  expect(f.features.map((x) => x.properties!.labelTampil)).toEqual(["Puncak Semeru", "Besuk Kobokan · ±4,4 km (dihitung aplikasi)"]);
  expect(f.features[1]!.geometry).toEqual({ type: "Point", coordinates: [112.922, -8.148] });
  expect(fiturDasar(status({ fase: "lobi" })).features).toHaveLength(1);
  expect(fiturDasar(status({ fase: "debrief" })).features).toHaveLength(1);
});

test("kunciKamera: kamera hanya terbang saat tahap berganti atau masuk/keluar ikhtisar", async () => {
  const { kunciKamera } = await import("../src/fasil/gaya-peta.js");
  expect(kunciKamera(status({ fase: "lobi" }))).toBe(kunciKamera(status({ fase: "pembuka" })));
  expect(kunciKamera(status({ fase: "pengantar" }))).toBe(kunciKamera(status({ fase: "panduan" })));
  expect(kunciKamera(status({ fase: "pengantar" }))).not.toBe(kunciKamera(status({ fase: "pengantar", tahapIndex: 2 })));
  expect(kunciKamera(status({ fase: "panduan" }))).not.toBe(kunciKamera(status({ fase: "debrief" })));
});

test("T14 F1: label lapisan tidak dipaksa saling menimpa; MapLibre memilih posisi yang tidak bertabrakan", () => {
  for (const l of [zona, jalur, terdampak, kolom]) {
    const sym = spesifikasiLapisan(l, PUNCAK)!.layers.find((x) => x.type === "symbol") as { layout: Record<string, unknown> };
    expect(sym.layout["text-allow-overlap"], l.id).not.toBe(true);
    expect(sym.layout["text-ignore-placement"], l.id).not.toBe(true);
    if (l.jenis !== "garis") expect(sym.layout["text-variable-anchor"], l.id).toBeDefined();
  }
});

test("T14b: zona dengan beberapa poligon (lingkaran + sektor) diberi label sekali, bukan berulang", () => {
  const poli = (dx: number): Feature => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[112.9 + dx, -8.1], [112.95 + dx, -8.1], [112.95 + dx, -8.15], [112.9 + dx, -8.1]]] } });
  const ganda: LapisanPeta = { ...zona, geojson: { type: "FeatureCollection", features: [poli(0), poli(0.01)] } };
  const z = spesifikasiLapisan(ganda, PUNCAK)!;
  expect(z.data.features).toHaveLength(2); // kedua bentuk tetap digambar
  expect(z.data.features.map((f) => f.properties!.labelTampil ?? null)).toEqual(["Zona rekomendasi 1 km + 5 km SSE (perkiraan bentuk)", null]);
});

test("T14b: label lapisan disisipkan di atas semua garis/isi (tidak tercoret garis lapisan lain)", async () => {
  const { sisipSebelum } = await import("../src/fasil/gaya-peta.js");
  for (const l of [zona, jalur, terdampak, kolom]) {
    for (const ly of spesifikasiLapisan(l, PUNCAK)!.layers) {
      expect(sisipSebelum(ly), ly.id).toBe(ly.type === "symbol" ? "dasar-label" : "dasar-titik");
    }
  }
});

test("T14b: halo label peta muat dalam buffer glyph SDF (3 px pada 24 px), jadi tidak tampak bergaris", () => {
  for (const l of [zona, jalur, terdampak, kolom]) {
    const sym = spesifikasiLapisan(l, PUNCAK)!.layers.find((x) => x.type === "symbol") as { layout: Record<string, unknown>; paint: Record<string, unknown> };
    const ukuran = sym.layout["text-size"] as number, halo = sym.paint["text-halo-width"] as number;
    expect(halo, l.id).toBeLessThanOrEqual((ukuran * 3) / 24);
    expect(ukuran, l.id).toBeGreaterThanOrEqual(18); // tetap terbaca dari belakang ruangan
  }
});


/** Saturasi HSL (0..1) dari warna #rrggbb. */
function rona(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const maks = Math.max(r, g, b), d = maks - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = maks === r ? ((g - b) / d) % 6 : maks === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
const terang = (hex: string) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0) / (3 * 255);

test("T14g: styleMedan tanpa basemap OSM: hanya latar gelap + glyph lokal; medan dari DEM ditambahkan tambahMedan", () => {
  const s = styleMedan(ORIGIN);
  expect(Object.keys(s.sources)).toEqual([]);
  expect(s.glyphs).toBe(`${ORIGIN}/tiles/fonts/{fontstack}/{range}.pbf`);
  expect(s.layers.map((l) => l.type)).toEqual(["background"]);
  const m = tambahMedan(s, ORIGIN);
  expect(m.layers.map((l) => l.id)).toEqual([s.layers[0]!.id, "warna-medan", "hillshade"]);
  expect(JSON.stringify(m)).not.toContain("pmtiles");
  // Langit dan kabut gelap menyatu dengan dasbor, jadi tepi medan DEM tampak seperti balok (gambar referensi).
  expect(terang(m.sky!["sky-color"] as string)).toBeLessThan(0.25);
  expect(terang(m.sky!["fog-color"] as string)).toBeLessThan(0.25);
});

function saturasi(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const maks = Math.max(r, g, b), min = Math.min(r, g, b), l = (maks + min) / 2;
  return maks === min ? 0 : (maks - min) / (1 - Math.abs(2 * l - 1));
}

test("T14g: medan diwarnai menurut ketinggian (color-relief): lereng hijau segar, puncak pasir abu-abu pucat, tanpa kuning/oranye/merah jenuh", () => {
  const dasar = {
    version: 8 as const, sources: { b: { type: "vector" as const, url: "x" } },
    layers: [
      { id: "background", type: "background" as const },
      { id: "earth", type: "fill" as const, source: "b", "source-layer": "earth" },
      { id: "landcover", type: "fill" as const, source: "b", "source-layer": "landcover" },
      { id: "jalan", type: "line" as const, source: "b", "source-layer": "roads" },
    ],
  };
  const s = tambahMedan(dasar, ORIGIN);
  expect(s.layers.map((l) => l.id)).toEqual(["background", "earth", "warna-medan", "landcover", "hillshade", "jalan"]);
  const relief = s.layers.find((l) => l.id === "warna-medan")!;
  expect(relief.type).toBe("color-relief");
  expect("source" in relief && relief.source).toBe("dem-hillshade");
  const ramp = (relief.paint as Record<string, unknown>)["color-relief-color"] as unknown[];
  expect(ramp.slice(0, 3)).toEqual(["interpolate", ["linear"], ["elevation"]]);
  const henti = ramp.slice(3);
  const tinggi = henti.filter((_, i) => i % 2 === 0) as number[];
  const warna = henti.filter((_, i) => i % 2 === 1) as string[];
  expect(tinggi[0]).toBeLessThanOrEqual(0);
  expect(tinggi.at(-1)).toBeGreaterThanOrEqual(3676); // puncak Semeru
  for (let i = 1; i < tinggi.length; i++) expect(tinggi[i]).toBeGreaterThan(tinggi[i - 1]!);
  // T14g (ketua tim 13 Des): lereng hijau segar seperti gambar referensi; puncak (> 3.300 m) pasir vulkanik abu-abu pucat.
  expect(warna.some((w) => rona(w) >= 80 && rona(w) <= 140 && saturasi(w) >= 0.4), "ada hijau segar").toBe(true);
  for (let i = 0; i < tinggi.length; i++) if (tinggi[i]! >= 3300) expect(saturasi(warna[i]!), warna[i]).toBeLessThanOrEqual(0.2);
  // Tetap bukan warna level Waspada/Siaga/Awas: rona kuning–oranye–merah hanya boleh bila hampir abu-abu (Prinsip II).
  for (const w of warna) if (rona(w) < 65 || rona(w) > 330) expect(saturasi(w), w).toBeLessThanOrEqual(0.2);
});

test("T14d: langit dan kabut cakrawala, bukan bidang abu-abu kosong di belakang gunung", () => {
  const s = tambahMedan({ version: 8, sources: {}, layers: [{ id: "bg", type: "background" }] }, ORIGIN);
  expect(s.sky).toBeDefined();
  for (const k of ["sky-color", "horizon-color", "fog-color", "fog-ground-blend", "horizon-fog-blend", "sky-horizon-blend"]) {
    expect(s.sky, k).toHaveProperty(k);
  }
  const hs = s.layers.find((l) => l.id === "hillshade")!;
  expect((hs.paint as Record<string, unknown>)["hillshade-method"]).toBeDefined();
  // MapLibre menggambar langit lebih dulu; latar yang opaque menutupinya, jadi latar dibuat transparan.
  const bg = s.layers.find((l) => l.type === "background")!;
  expect((bg.paint as Record<string, unknown> | undefined)?.["background-opacity"]).toBe(0);
});

test("T14d: basemap luring berwarna alami: air tidak sian terang, taman nasional dan tutupan lahan tembus pandang", () => {
  const s = styleLuring(ORIGIN);
  const cari = (id: string) => s.layers.find((l) => l.id === id) as { paint?: Record<string, unknown> } | undefined;
  const air = cari("water")!.paint!["fill-color"] as string;
  expect(air).not.toBe("#80deea");
  expect(saturasi(air)).toBeLessThanOrEqual(0.4);
  for (const id of ["landcover", "landuse_park"]) {
    const op = cari(id)!.paint!["fill-opacity"];
    expect(typeof op === "number" && op <= 0.4, `${id} fill-opacity ${JSON.stringify(op)}`).toBe(true);
  }
  // Jalan kecil tidak menutupi bentuk medan pada kamera dekat; jalan besar (Lumajang–Malang, tahap 5) tetap tegas.
  const opasitas = (id: string) => (cari(id)!.paint as Record<string, unknown>)["line-opacity"];
  for (const id of ["roads_minor", "roads_minor_service", "roads_other", "roads_minor_casing"]) expect(opasitas(id), id).toBeLessThanOrEqual(0.6);
  for (const id of ["roads_major", "roads_highway"]) expect(opasitas(id), id).toBeUndefined();
});

test("T14g: garis lapisan (alur sungai, jalur awan panas ilustrasi) terang supaya terbaca di atas medan hijau; bukan merah/oranye", () => {
  const x = spesifikasiLapisan(jalur, PUNCAK)!;
  const garis = x.layers.find((l) => l.type === "line")!;
  const warna = (garis.paint as Record<string, unknown>)["line-color"] as string;
  expect(terang(warna)).toBeGreaterThan(0.85);
  expect(saturasi(warna)).toBeLessThanOrEqual(0.2);
});
