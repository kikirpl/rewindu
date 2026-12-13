// Lem MapLibre GL JS untuk layar fasilitator. Logika (style, kamera, lapisan, label) ada di
// gaya-peta.ts dan diuji di sana; berkas ini hanya memasang hasilnya ke peta WebGL.

import { addProtocol, Map as PetaMapLibre, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import urlWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Protocol } from "pmtiles";
import {
  CAT_TEKS_PETA, cekBasemap, daftarAtribusi, fiturDasar, kunciKamera, lapisanAktif, opsiKamera, sisipSebelum, spesifikasiLapisan, styleLuring, tambahMedan,
  URL_STYLE_DARING, type JenisBasemap,
} from "./gaya-peta.js";
import type { StatusFasil } from "./tampilan.js";

// MapLibre 6 mencari worker di sebelah modulnya; setelah dibundel Vite, lokasinya diberikan eksplisit.
setWorkerUrl(urlWorker);

let protokolTerpasang = false;

/** Style cadangan terakhir bila OpenFreeMap juga tidak terjangkau: latar polos + medan lokal. */
function styleMinimal(origin: string): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/tiles/fonts/{fontstack}/{range}.pbf`,
    sources: {},
    layers: [{ id: "latar", type: "background", paint: { "background-color": "#e9e7e1" } }],
  };
}

async function siapkanStyle(origin: string): Promise<{ style: StyleSpecification; basemap: JenisBasemap | "tanpa basemap" }> {
  const basemap = await cekBasemap(origin);
  if (basemap === "luring") {
    if (!protokolTerpasang) {
      addProtocol("pmtiles", new Protocol().tile);
      protokolTerpasang = true;
    }
    return { style: tambahMedan(styleLuring(origin), origin), basemap };
  }
  try {
    const r = await fetch(URL_STYLE_DARING);
    if (!r.ok) throw new Error(String(r.status));
    return { style: tambahMedan((await r.json()) as StyleSpecification, origin), basemap };
  } catch {
    return { style: tambahMedan(styleMinimal(origin), origin), basemap: "tanpa basemap" };
  }
}

export class PetaFasil {
  private kunci = "";
  private lapisanTerpasang = new Set<string>();
  private siap = false;
  private tertunda: StatusFasil | null = null;
  /** T14f: id lapisan skenario yang disembunyikan fasilitator lewat tombol chip. */
  private tersembunyi = new Set<string>();

  private constructor(private peta: PetaMapLibre, readonly basemap: string) {
    peta.on("load", () => {
      this.siap = true;
      this.pasangDasar();
      if (this.tertunda) this.perbarui(this.tertunda);
    });
    peta.on("error", (e) => console.warn("Peta:", e.error?.message ?? e));
  }

  static async buat(wadah: HTMLElement, s: StatusFasil): Promise<PetaFasil> {
    const origin = location.origin;
    const { style, basemap } = await siapkanStyle(origin);
    const kam = opsiKamera(s);
    const peta = new PetaMapLibre({
      container: wadah, style,
      center: kam.center, zoom: kam.zoom, pitch: kam.pitch, bearing: kam.bearing, maxPitch: 70,
      // Atribusi selalu terbuka (compact: false), berisi atribusiPeta skenario + SRTM + OSM.
      attributionControl: { compact: false, customAttribution: daftarAtribusi(s.atribusiPeta) },
    });
    return new PetaFasil(peta, basemap);
  }

  private pasangDasar(): void {
    this.peta.addSource("dasar", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    this.peta.addLayer({
      id: "dasar-titik", type: "circle", source: "dasar",
      paint: {
        "circle-radius": ["match", ["get", "jenis"], "tokoh", 11, 8],
        "circle-color": ["match", ["get", "jenis"], "tokoh", "#ffffff", "#13294b"],
        "circle-stroke-color": ["match", ["get", "jenis"], "tokoh", "#1f4f99", "#ffffff"],
        "circle-stroke-width": 4,
      },
    });
    this.peta.addLayer({
      id: "dasar-label", type: "symbol", source: "dasar",
      layout: {
        "text-field": ["get", "labelTampil"], "text-font": ["Noto Sans Regular"], "text-size": 20,
        "text-offset": [0, -1.6], "text-anchor": "bottom", "text-allow-overlap": true,
        // Puncak dan lokasi tokoh selalu tampil dan menjadi penghalang: label lapisan bergeser menghindarinya (T14 F1).
        "text-ignore-placement": false,
      },
      paint: CAT_TEKS_PETA,
    });
  }

  /** T14f: sembunyikan/tampilkan lapisan skenario (sumber `lapisan-<id>`) tanpa mengubah sesi. */
  aturTersembunyi(ids: Set<string>): void {
    this.tersembunyi = new Set(ids);
    this.terapkanTampil();
  }

  private terapkanTampil(): void {
    if (!this.siap) return;
    for (const l of this.peta.getStyle().layers) {
      const src = "source" in l ? l.source : undefined;
      if (typeof src !== "string" || !src.startsWith("lapisan-")) continue;
      this.peta.setLayoutProperty(l.id, "visibility", this.tersembunyi.has(src.slice("lapisan-".length)) ? "none" : "visible");
    }
  }

  /** Sinkronkan titik dasar, lapisan aktif, dan kamera dengan status sesi. */
  perbarui(s: StatusFasil): void {
    if (!this.siap) {
      this.tertunda = s;
      return;
    }
    this.tertunda = null;
    (this.peta.getSource("dasar") as GeoJSONSource | undefined)?.setData(fiturDasar(s));

    const puncak: [number, number] = [s.gunung.lon, s.gunung.lat];
    const spek = lapisanAktif(s).map((l) => spesifikasiLapisan(l, puncak)).filter((x) => x !== null);
    const baru = new Set(spek.map((x) => x.id));
    for (const id of this.lapisanTerpasang) {
      if (baru.has(id)) continue;
      for (const l of this.peta.getStyle().layers.filter((l) => "source" in l && l.source === id)) this.peta.removeLayer(l.id);
      this.peta.removeSource(id);
      this.lapisanTerpasang.delete(id);
    }
    for (const x of spek) {
      if (this.lapisanTerpasang.has(x.id)) continue;
      this.peta.addSource(x.id, { type: "geojson", data: x.data });
      for (const l of x.layers) this.peta.addLayer(l, sisipSebelum(l)); // label di atas semua garis, di bawah label dasar
      this.lapisanTerpasang.add(x.id);
    }

    this.terapkanTampil();

    const k = kunciKamera(s);
    if (k !== this.kunci) {
      this.kunci = k;
      // T14b: bilah bawah bisa berubah tinggi pada render yang sama (mis. pembuka → tahap 1). flyTo mengunci tujuan ke
      // titik tengah peta saat terbang dimulai; tanpa resize dulu, lokasi tokoh berakhir terlalu rendah, di bawah atribusi.
      this.peta.resize();
      this.peta.flyTo(opsiKamera(s)); // tanpa `essential`: pengguna prefers-reduced-motion langsung melompat
    }
  }
}
