// Fungsi murni pembentuk geometri lapisan peta fasilitator.
//
// Semua koordinat memakai urutan GeoJSON: [lon, lat].
// Geometri di sini TIDAK berasal dari data resmi, jadi setiap fitur membawa
// `properties.label` ("perkiraan bentuk" / "ilustrasi") yang wajib tampil di
// layar (constitution Prinsip II, FR-024). Jarak hasil hitungan diberi label
// "dihitung aplikasi".

import { circle } from "@turf/circle";
import { sector } from "@turf/sector";
import { lineSliceAlong } from "@turf/line-slice-along";
import { distance } from "@turf/distance";
import type { Feature, FeatureCollection, LineString, Polygon } from "geojson";

export const LABEL_PERKIRAAN_BENTUK = "perkiraan bentuk";
export const LABEL_ILUSTRASI = "ilustrasi";
export const LABEL_DIHITUNG_APLIKASI = "dihitung aplikasi";

/** Jumlah titik busur lingkaran/sektor; cukup halus untuk proyektor. */
const LANGKAH_BUSUR = 64;

/**
 * Zona rekomendasi: lingkaran `radiusKm` di sekitar `pusat` + sektor `sektorKm`
 * dari `bearingDari` searah jarum jam ke `bearingKe` (derajat, 0 = utara).
 * Bentuk ini hanya perkiraan dari teks rekomendasi resmi, jadi setiap fitur
 * berlabel "perkiraan bentuk". Lebar sudut sektor dipilih tim dan dicatat di skenario.
 */
export function zonaRekomendasi(
  pusat: [number, number],
  radiusKm: number,
  sektorKm: number,
  bearingDari: number,
  bearingKe: number,
): FeatureCollection<Polygon> {
  const lingkaran = circle(pusat, radiusKm, {
    units: "kilometers",
    steps: LANGKAH_BUSUR,
    properties: { label: LABEL_PERKIRAAN_BENTUK, bagian: "lingkaran", radiusKm },
  });
  const busur = sector(pusat, sektorKm, bearingDari, bearingKe, {
    units: "kilometers",
    steps: LANGKAH_BUSUR,
    properties: { label: LABEL_PERKIRAAN_BENTUK, bagian: "sektor", radiusKm: sektorKm, bearingDari, bearingKe },
  });
  return { type: "FeatureCollection", features: [lingkaran, busur] };
}

/**
 * Ilustrasi jalur awan panas: potong `garis` (mis. alur Besuk Kobokan dari OSM)
 * sepanjang `km` dari titik awalnya. Garis harus berurutan dari hulu (dekat
 * puncak) ke hilir. Bila garis lebih pendek dari `km`, hasilnya seluruh garis.
 * Angka `km` wajib angka resmi yang sudah terbit pada tahap itu.
 */
export function jalurApg(garis: Feature<LineString>, km: number): Feature<LineString> {
  if (!Number.isFinite(km) || km <= 0) {
    throw new RangeError(`panjang jalur harus angka positif, didapat ${km}`);
  }
  const potong = lineSliceAlong(garis, 0, km, { units: "kilometers" });
  return {
    type: "Feature",
    properties: {
      ...(garis.properties ?? {}),
      label: LABEL_ILUSTRASI,
      panjangKm: panjangGarisKm(potong.geometry.coordinates),
    },
    geometry: potong.geometry,
  };
}

/** Panjang polilinia (km) dari jumlah jarak antar titik berurutan. */
function panjangGarisKm(titik: number[][]): number {
  let total = 0;
  for (let i = 1; i < titik.length; i++) {
    total += distance(titik[i - 1] as [number, number], titik[i] as [number, number], { units: "kilometers" });
  }
  return total;
}

const formatKm = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Jarak garis lurus `titik` ke `puncak`, mis. "±11,2 km (dihitung aplikasi)". */
export function jarakKePuncak(puncak: [number, number], titik: [number, number]): string {
  const km = distance(puncak, titik, { units: "kilometers" });
  return `±${formatKm.format(km)} km (${LABEL_DIHITUNG_APLIKASI})`;
}
