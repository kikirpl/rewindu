import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Skenario } from "@rewindu/shared";
import { validasiSkenario } from "./validator.js";

export type HasilMuat = { skenario?: Skenario; galat: string[]; fileHash: string };

/** Muat semua *.json di dir. Kunci peta = id skenario bila terbaca, selain itu nama berkas tanpa ekstensi. */
export function muatSkenario(dir: string): Map<string, HasilMuat> {
  const hasil = new Map<string, HasilMuat>();
  if (!existsSync(dir)) return hasil;
  for (const nama of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const mentah = readFileSync(join(dir, nama));
    const fileHash = createHash("sha256").update(mentah).digest("hex");
    const kunciBerkas = basename(nama, ".json");
    let json: unknown;
    try {
      json = JSON.parse(mentah.toString("utf8"));
    } catch (e) {
      hasil.set(kunciBerkas, { galat: [`${nama}: bukan JSON valid (${(e as Error).message})`], fileHash });
      continue;
    }
    let v: ReturnType<typeof validasiSkenario>;
    try {
      v = validasiSkenario(json);
    } catch (e) {
      // Satu berkas yang membuat validator melempar tidak boleh menjatuhkan berkas lain (review akhir kedua, I-C).
      v = { ok: false, galat: [`${nama}: validasi gagal tak terduga (${(e as Error).message})`] };
      console.error(`[skenario] ${nama}: validasi melempar: ${(e as Error).message}`);
    }
    if (v.ok) hasil.set(v.skenario.id, { skenario: v.skenario, galat: [], fileHash });
    else hasil.set((json as { id?: unknown })?.id && typeof (json as { id: unknown }).id === "string" ? (json as { id: string }).id : kunciBerkas, { galat: v.galat, fileHash });
  }
  return hasil;
}
