import { randomInt } from "node:crypto";

export const ALFABET_KODE_RUANG = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function buatKodeRuang(rng?: () => number): string {
  let kode = "";
  for (let i = 0; i < 6; i++) {
    const idx = rng
      ? Math.min(ALFABET_KODE_RUANG.length - 1, Math.floor(rng() * ALFABET_KODE_RUANG.length))
      : randomInt(ALFABET_KODE_RUANG.length);
    kode += ALFABET_KODE_RUANG[idx];
  }
  return kode;
}
