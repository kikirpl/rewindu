/** Zona bawaan hanya bila kontrak `/api/fasil/scenarios` tidak memuat `zonaWaktu` (lihat T11e). */
export const ZONA_CADANGAN = "Asia/Jakarta";

type SkenarioZona = { kodeGunung?: string; zonaWaktu?: string };

/**
 * Zona panel status gunung: `zonaWaktu` skenario pertama dengan `kodeGunung` yang sama,
 * bukan zona tetap (m9: WIB/WITA/WIT mengikuti gunungnya).
 */
export function zonaUntukGunung(daftar: readonly SkenarioZona[], kodeGunung: string): string {
  return daftar.find((s) => s.kodeGunung === kodeGunung && s.zonaWaktu)?.zonaWaktu ?? ZONA_CADANGAN;
}
