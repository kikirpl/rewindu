// Logika murni peta fasilitator: style MapLibre, atribusi, kamera, dan lapisan.
// Tidak mengimpor MapLibre saat runtime (hanya tipe), jadi bisa diuji tanpa WebGL.
//
// Koordinat selalu [lon, lat] (GeoJSON). Warna replay sengaja biru tinta dan arang (T14), berbeda dari
// warna level status MAGMA (hijau/kuning/oranye/merah) (Prinsip II).

import { layers as layerProtomaps, namedFlavor } from "@protomaps/basemaps";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { LayerSpecification, SourceSpecification, StyleSpecification } from "maplibre-gl";
import type { LapisanPeta } from "@rewindu/shared";
import { jarakKePuncak, LABEL_ILUSTRASI, LABEL_PERKIRAAN_BENTUK } from "./lapisan.js";
import type { StatusFasil } from "./tampilan.js";

/** Atribusi ubin Terrarium (AWS Terrain Tiles): SRTM/USGS (DATA_LICENSES.md) + ETOPO1/NOAA (kalimat resmi joerd, catatan-stack-teknis.md). */
export const ATRIBUSI_DEM_BAGIAN = [
  "SRTM courtesy of the U.S. Geological Survey",
  "Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration",
] as const;
export const ATRIBUSI_DEM = ATRIBUSI_DEM_BAGIAN.join(" · ");
export const ATRIBUSI_OSM = "© OpenStreetMap contributors";
/** Cadangan daring bila `data/basemap.pmtiles` tidak ada (plan.md "Peta 3D"). Host ini diizinkan CSP server. */
export const URL_STYLE_DARING = "https://tiles.openfreemap.org/styles/liberty";
/** Durasi terbang kamera: cukup pelan supaya penonton proyektor tidak pusing. */
export const DURASI_TERBANG_MS = 4000;
/** T14g: relief lebih tegas seperti gambar referensi ketua tim; ≤ 2 supaya kamera tahap tetap di atas medan. */
export const EXAGGERATION = 1.8;
/** Bbox skenario Semeru = cakupan ubin DEM yang diunduh (tools/fetch-dem-tiles.ts). */
const BATAS_DEM: [number, number, number, number] = [112.65, -8.38, 113.2, -7.84];
const FONT = ["Noto Sans Regular"];

export type JenisBasemap = "luring" | "daring";

/** Pilih basemap: luring bila server punya `/basemap.pmtiles` (cek HEAD), selain itu cadangan daring. */
export async function cekBasemap(origin: string, f: typeof fetch = fetch): Promise<JenisBasemap> {
  try {
    const r = await f(`${origin}/basemap.pmtiles`, { method: "HEAD" });
    return r.ok ? "luring" : "daring";
  } catch {
    return "daring";
  }
}

/**
 * Style basemap luring: Protomaps (`@protomaps/basemaps`, BSD-3) di atas `basemap.pmtiles`, dengan
 * glyph dan sprite yang di-host sendiri di bawah `TILES_DIR` (lihat tools/extract-basemap.md).
 */
export function styleLuring(origin: string): StyleSpecification {
  // T14d: air biru keabuan alami (bukan sian terang flavor "light").
  const flavor = { ...namedFlavor("light"), water: WARNA_AIR };
  const layers = (layerProtomaps("protomaps", flavor, { lang: "id" }) as LayerSpecification[]).map((l): LayerSpecification => {
    // Taman nasional (TN Bromo Tengger Semeru menutup seluruh gunung) dan tutupan lahan dibuat tembus pandang,
    // supaya warna medan menurut ketinggian dan bayangan bukit di bawahnya terlihat.
    if (LAPISAN_TEMBUS.has(l.id) && l.type === "fill") return { ...l, paint: { ...l.paint, "fill-opacity": 0.3 } };
    // Jaringan jalan kecil putih penuh tampak seperti coretan di atas medan pada kamera dekat.
    if (JALAN_KECIL.test(l.id) && l.type === "line") return { ...l, paint: { ...l.paint, "line-opacity": 0.5 } };
    return l;
  });
  return {
    version: 8,
    glyphs: `${origin}/tiles/fonts/{fontstack}/{range}.pbf`,
    sprite: `${origin}/tiles/sprites/v4/light`,
    sources: {
      protomaps: { type: "vector", url: `pmtiles://${origin}/basemap.pmtiles`, attribution: ATRIBUSI_OSM },
    },
    layers,
  };
}

/**
 * T14g (ketua tim 13 Des 2026): peta tanpa basemap OSM. Hanya latar gelap dasbor + glyph lokal (Noto Sans, OFL)
 * untuk label skenario; medan seluruhnya dibangun dari DEM lokal oleh `tambahMedan` (warna ketinggian + bayangan bukit).
 * Di luar cakupan DEM tidak ada apa-apa, jadi tepi medan tampak seperti balok di atas latar gelap.
 */
export function styleMedan(origin: string): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/tiles/fonts/{fontstack}/{range}.pbf`,
    sources: {},
    layers: [{ id: "latar", type: "background", paint: { "background-color": "#0b1928" } }],
  };
}

const WARNA_AIR = "#a3c3d4";
const LAPISAN_TEMBUS = new Set(["landcover", "landuse_park", "landuse_urban_green"]);
const JALAN_KECIL = /^roads_(minor|other|pier|link)/;

/**
 * T14g: warna medan menurut ketinggian (m dpl) mengikuti gambar referensi ketua tim: sawah dan hutan lereng hijau
 * segar, semak pegunungan zaitun, lalu pasir dan abu vulkanik abu-abu pucat sampai puncak (3.676 m).
 * Tidak ada kuning/oranye/merah jenuh (warna level Waspada/Siaga/Awas, Prinsip II); tes mengunci aturan ini.
 */
export const WARNA_MEDAN: [number, string][] = [
  [0, "#6aa83a"],
  [250, "#86c043"],
  [500, "#74b23c"],
  [800, "#5a9a33"],
  [1200, "#3f7f2b"],
  [1800, "#2f6626"],
  [2300, "#4f6a35"],
  // Batas vegetasi Semeru ±2.700–3.000 m (Kalimati, Arcopodo): di atasnya pasir dan abu vulkanik.
  [2600, "#78785e"],
  [2900, "#a19d92"],
  [3200, "#cfcbc2"],
  [3700, "#f0efeb"],
];

/** Langit pagi berkabut tipis: cakrawala pucat, kabut menipiskan lereng jauh (kesan kedalaman). */
export const LANGIT = {
  // T14g: langit dan kabut gelap biru dongker, menyatu dengan dasbor (tepi medan memudar ke gelap).
  "sky-color": "#0b1928",
  "horizon-color": "#16304a",
  "fog-color": "#0b1928",
  "sky-horizon-blend": 0.7,
  "horizon-fog-blend": 0.5,
  // 0 = tengah peta, 1 = cakrawala. Kabut mulai di tengah jalan supaya tepi medan yang jauh memudar, tidak terpotong.
  "fog-ground-blend": 0.35,
  "atmosphere-blend": 0.6,
} as const;

/**
 * Tambah medan 3D ke style mana pun (luring atau OpenFreeMap): `raster-dem` Terrarium lokal,
 * `terrain` exaggeration 1.5, dan `hillshade` di bawah garis/label pertama. Masukan tidak diubah.
 */
export function tambahMedan(style: StyleSpecification, origin: string): StyleSpecification {
  const dem = (): SourceSpecification => ({
    type: "raster-dem", encoding: "terrarium", tileSize: 256, minzoom: 8, maxzoom: 13, bounds: BATAS_DEM,
    tiles: [`${origin}/tiles/terrarium/{z}/{x}/{y}.png`], attribution: ATRIBUSI_DEM,
  });
  // T14d: bayangan bukit gaya "igor" (lembut, tidak berkilau di lereng terang), bayangan hijau-arang dan
  // sorot hangat, menggantikan abu-abu netral yang membuat medan tampak kusam.
  const hillshade: LayerSpecification = {
    id: "hillshade", type: "hillshade", source: "dem-hillshade",
    // T14g: bayangan dari tiga arah supaya punggungan dan jurang lereng tampak tajam seperti gambar referensi.
    paint: {
      "hillshade-method": "multidirectional",
      "hillshade-exaggeration": 1,
      "hillshade-illumination-direction": [270, 315, 0],
      "hillshade-illumination-altitude": [35, 35, 35],
      "hillshade-highlight-color": ["rgba(255, 250, 225, 0.55)", "rgba(255, 255, 255, 0.3)", "rgba(255, 255, 255, 0.2)"],
      "hillshade-shadow-color": ["rgba(6, 20, 8, 0.85)", "rgba(6, 20, 8, 0.55)", "rgba(6, 20, 8, 0.4)"],
    },
  };
  const warnaMedan: LayerSpecification = {
    id: "warna-medan", type: "color-relief", source: "dem-hillshade",
    paint: { "color-relief-color": ["interpolate", ["linear"], ["elevation"], ...WARNA_MEDAN.flat()], "color-relief-opacity": 1 },
  };
  // MapLibre menggambar langit sebelum lapisan peta; latar yang opaque menutupinya (bidang abu-abu di belakang gunung).
  // Daratan tetap tertutup "earth" dan warna medan.
  const layers = style.layers.map((l): LayerSpecification =>
    l.type === "background" ? { ...l, paint: { ...l.paint, "background-opacity": 0 } } : l,
  );
  // Warna medan tepat di atas tanah dasar ("earth" Protomaps), atau di atas latar bila tidak ada.
  const iEarth = layers.findIndex((l) => l.id === "earth");
  const iLatar = layers.findIndex((l) => l.type === "background");
  layers.splice(iEarth >= 0 ? iEarth + 1 : iLatar + 1, 0, warnaMedan);
  const i = layers.findIndex((l) => l.type === "line" || l.type === "symbol");
  layers.splice(i < 0 ? layers.length : i, 0, hillshade);
  return {
    ...style,
    sources: { ...style.sources, dem: dem(), "dem-hillshade": dem() },
    terrain: { source: "dem", exaggeration: EXAGGERATION },
    sky: LANGIT,
    layers,
  };
}

/** Escape HTML: kontrol atribusi MapLibre merender HTML, jadi teks skenario di-escape (tanpa innerHTML data). */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Atribusi peta: `atribusiPeta` skenario + SRTM/USGS + OSM, tanpa duplikat, sudah di-escape. */
export function daftarAtribusi(atribusiPeta: string[]): string[] {
  return [...new Set([...atribusiPeta, ATRIBUSI_DEM, ATRIBUSI_OSM])].map(escapeHtml);
}

const batasi = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** Opsi `flyTo` dari `tahap.kamera` + `tahap.lokasi`; di luar tahap: ikhtisar puncak. */
export function opsiKamera(s: StatusFasil): { center: [number, number]; zoom: number; pitch: number; bearing: number; duration: number } {
  if (s.fase === "lobi" || s.fase === "pembuka" || s.fase === "debrief" || s.fase === "ditutup") {
    return { center: [s.gunung.lon, s.gunung.lat], zoom: 11, pitch: 60, bearing: 0, duration: DURASI_TERBANG_MS };
  }
  const k = s.tahap.kamera;
  return {
    center: [s.tahap.lokasi.lon, s.tahap.lokasi.lat],
    zoom: batasi(k.zoom, 8, 16), pitch: batasi(k.pitch, 0, 70), bearing: k.bearing, duration: DURASI_TERBANG_MS,
  };
}

/** Lapisan aktif: `tahap.lapisan`, atau `debrief.lapisan` di fase debrief. Id yang tidak dikirim server diabaikan. */
export function lapisanAktif(s: StatusFasil): LapisanPeta[] {
  const ids = s.fase === "debrief" ? (s.debrief?.lapisan ?? []) : s.tahap.lapisan;
  return ids.flatMap((id) => s.lapisanPeta.filter((l) => l.id === id));
}

/** Label tampil: zona/poligon "perkiraan bentuk", garis/kolom/lainnya "ilustrasi" (Prinsip II, FR-024). */
export function labelLapisan(l: LapisanPeta): string {
  if (!l.ilustrasi) return l.label;
  return `${l.label} (${l.jenis === "poligon" ? LABEL_PERKIRAAN_BENTUK : LABEL_ILUSTRASI})`;
}

function keKoleksi(g: unknown): FeatureCollection | null {
  if (!g || typeof g !== "object") return null;
  const o = g as { type?: string };
  if (o.type === "FeatureCollection") return g as FeatureCollection;
  if (o.type === "Feature") return { type: "FeatureCollection", features: [g as Feature] };
  if (typeof o.type === "string") return { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: g as Geometry }] };
  return null;
}

/** `tinggiM` valid: angka hingga, lebih dari nol. */
function tinggiValid(f: Feature): boolean {
  const t = f.properties?.tinggiM;
  return typeof t === "number" && Number.isFinite(t) && t > 0;
}

// T14 F1: label tidak dipaksa saling menimpa (dulu "Kolom abu … (ilustrasi)" menutupi "Zona … (perkiraan bentuk)").
// MapLibre memilih salah satu posisi di sekitar fitur yang tidak bertabrakan. Label yang tetap tidak muat di
// satu sudut pandang tetap terbaca di legenda "Di peta" pada panel (selalu tampil bila lapisan digambar).
const POSISI_LABEL = ["top", "bottom", "right", "left", "top-right", "top-left", "bottom-right", "bottom-left"];
const teksLabel = (ukuran = 18): LayerSpecification["layout"] => ({
  "text-field": ["get", "labelTampil"], "text-font": FONT, "text-size": ukuran,
  "text-allow-overlap": false, "text-ignore-placement": false, "text-max-width": 18, "text-padding": 4,
});
const labelBergeser = (jarak: number) => ({ "text-variable-anchor": POSISI_LABEL, "text-radial-offset": jarak, "text-justify": "auto" });
// T14: teks gelap berhalo putih, cocok dengan basemap terang dan tema terang layar fasil.
// T14b: halo maks. ±3 px per 24 px huruf (buffer glyph SDF); lebih dari itu halo terpotong dan teks tampak bergaris.
export const CAT_TEKS_PETA = { "text-color": "#1d1729", "text-halo-color": "#ffffff", "text-halo-width": 2, "text-halo-blur": 0.5 };
const catTeks = CAT_TEKS_PETA;

/**
 * Sumber + layer MapLibre untuk satu lapisan skenario. Setiap fitur membawa `labelTampil`
 * (label + "ilustrasi"/"perkiraan bentuk"; titik + jarak "dihitung aplikasi").
 * `wms` (KRB) belum didukung: nama layer belum ada, gambar diambil lewat CLI (`wms:fetch`).
 */
export function spesifikasiLapisan(l: LapisanPeta, puncak: [number, number]): { id: string; data: FeatureCollection; layers: LayerSpecification[] } | null {
  if (l.jenis === "wms") return null;
  const fc = keKoleksi(l.geojson);
  if (!fc) return null;
  const label = labelLapisan(l);
  // Kolom abu wajib punya tinggi resmi (`tinggiM` > 0). Fitur tanpa tinggi tidak digambar, tanpa nilai karangan.
  const fitur = l.jenis === "kolom" ? fc.features.filter(tinggiValid) : fc.features;
  if (l.jenis === "kolom" && fitur.length === 0) return null;
  const data: FeatureCollection = {
    type: "FeatureCollection",
    features: fitur.map((f, i) => {
      // T14b: zona berupa beberapa bentuk (lingkaran + sektor) cukup diberi label sekali; label yang sama dua kali
      // hanya menambah tumpukan teks. Bentuknya tetap digambar semua, dan labelnya juga ada di legenda "Di peta".
      if (l.jenis === "poligon" && i > 0) return { ...f, properties: { ...(f.properties ?? {}) } };
      const titik = f.geometry?.type === "Point" ? (f.geometry.coordinates as [number, number]) : null;
      const labelTampil = titik ? `${label} · ${jarakKePuncak(puncak, titik)}` : label;
      return { ...f, properties: { ...(f.properties ?? {}), labelTampil } };
    }),
  };
  const id = `lapisan-${l.id}`;
  const src = id;
  const sym = (extra: Record<string, unknown> = {}): LayerSpecification =>
    ({ id: `${id}-label`, type: "symbol", source: src, layout: { ...teksLabel(), ...extra }, paint: catTeks }) as LayerSpecification;
  switch (l.jenis) {
    case "poligon":
      return { id, data, layers: [
        { id: `${id}-isi`, type: "fill", source: src, paint: { "fill-color": "#2c5aa0", "fill-opacity": 0.16 } },
        { id: `${id}-tepi`, type: "line", source: src, paint: { "line-color": "#1b4485", "line-width": 3, "line-dasharray": [2, 1.5] } },
        sym(labelBergeser(0.6)),
      ] };
    case "garis":
      return { id, data, layers: [
        // T14g: garis terang (bukan arang) supaya terbaca di atas medan hijau gelap; tetap netral, bukan warna level.
        { id: `${id}-garis`, type: "line", source: src, layout: { "line-cap": "round" }, paint: { "line-color": "#f5f5f5", "line-width": 5, "line-dasharray": [1.5, 1] } },
        sym({ "symbol-placement": "line", "text-offset": [0, -1.2] }),
      ] };
    case "titik":
      return { id, data, layers: [
        { id: `${id}-titik`, type: "circle", source: src, paint: { "circle-radius": 9, "circle-color": "#2b2f3a", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } },
        sym(labelBergeser(1.1)),
      ] };
    case "kolom":
      // Tinggi kolom di atas permukaan dari properti `tinggiM` (angka resmi, ditulis T09). Tanpa nilai bawaan.
      return { id, data, layers: [
        { id: `${id}-kolom`, type: "fill-extrusion", source: src, paint: {
          "fill-extrusion-color": "#6b7a99", "fill-extrusion-opacity": 0.7,
          "fill-extrusion-height": ["get", "tinggiM"], "fill-extrusion-base": 0,
        } },
        sym(labelBergeser(1)),
      ] };
  }
}

/**
 * Posisi sisip layer lapisan (T14b): isi/garis/kolom di bawah titik dasar; semua label di atas semua garis,
 * tepat di bawah label dasar, supaya garis lapisan lain tidak mencoret label "ilustrasi"/"perkiraan bentuk".
 */
export function sisipSebelum(l: LayerSpecification): "dasar-label" | "dasar-titik" {
  return l.type === "symbol" ? "dasar-label" : "dasar-titik";
}

/** Titik dasar: puncak (selalu) + lokasi tokoh dengan jarak "dihitung aplikasi" (hanya saat tahap berjalan). */
export function fiturDasar(s: StatusFasil): FeatureCollection {
  const puncak: [number, number] = [s.gunung.lon, s.gunung.lat];
  const features: Feature[] = [
    { type: "Feature", properties: { jenis: "puncak", labelTampil: `Puncak ${s.gunung.nama}` }, geometry: { type: "Point", coordinates: puncak } },
  ];
  const diTahap = !["lobi", "pembuka", "debrief", "ditutup"].includes(s.fase);
  if (diTahap) {
    const lok: [number, number] = [s.tahap.lokasi.lon, s.tahap.lokasi.lat];
    features.push({
      type: "Feature", properties: { jenis: "tokoh", labelTampil: `${s.tahap.lokasi.nama} · ${jarakKePuncak(puncak, lok)}` },
      geometry: { type: "Point", coordinates: lok },
    });
  }
  return { type: "FeatureCollection", features };
}

/** Kunci target kamera: `flyTo` hanya dipanggil bila kunci berubah (tahap baru, atau masuk/keluar ikhtisar). */
export function kunciKamera(s: StatusFasil): string {
  return ["lobi", "pembuka", "debrief", "ditutup"].includes(s.fase) ? `ikhtisar:${s.fase === "debrief" || s.fase === "ditutup" ? "akhir" : "awal"}` : `tahap:${s.tahapIndex}`;
}
