/** Kunci localStorage untuk ID acak per perangkat. Hanya ID ini, tanpa nama atau data pribadi. */
export const KUNCI_DEVICE_ID = "rewindu.deviceId";

const POLA_DEVICE_ID = /^[0-9a-f]{32}$/;

/**
 * ID perangkat acak (16 byte, 32 hex) dari `crypto.getRandomValues`, disimpan di `storage`.
 * Dipakai ulang bila sudah ada dan valid; nilai tidak valid diganti.
 */
export function buatDeviceId(
  storage: Storage,
  rnd: (a: Uint8Array) => Uint8Array = (a) => crypto.getRandomValues(a as Uint8Array<ArrayBuffer>),
): string {
  const tersimpan = storage.getItem(KUNCI_DEVICE_ID);
  if (tersimpan && POLA_DEVICE_ID.test(tersimpan)) return tersimpan;
  const bytes = rnd(new Uint8Array(16));
  const id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  storage.setItem(KUNCI_DEVICE_ID, id);
  return id;
}
