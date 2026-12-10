import { pathToFileURL } from "node:url";
import { loadConfig } from "../config.js";
import { openDb } from "../db/index.js";
import { jamSistem } from "../jam.js";
import { KredensialTidakAktifError, LoginDitolakError } from "../magma/errors.js";
import type { Konteks, Perintah } from "./konteks.js";
import { perintahMagma } from "./magma.js";

// Perintah task lain (T05 validate/preview/publish, T07 code:*) ditambahkan ke tabel ini.
export const perintah: Record<string, Perintah> = {
  ...perintahMagma,
};

export async function main(argv: string[], k: Konteks): Promise<number> {
  const [nama, ...sisa] = argv;
  const p = nama ? perintah[nama] : undefined;
  if (!p) {
    if (nama) k.cetak(`Perintah tidak dikenal: ${nama}`);
    k.cetak("Perintah yang tersedia:");
    for (const [n, c] of Object.entries(perintah)) k.cetak(`  ${n.padEnd(16)} ${c.ringkas}`);
    return nama ? 1 : 0;
  }
  try {
    await p.jalankan(sisa, k);
    return 0;
  } catch (e) {
    if (e instanceof LoginDitolakError || e instanceof KredensialTidakAktifError) {
      k.cetak(`GAGAL: ${e.message}`);
    } else {
      k.cetak(`GAGAL: ${e instanceof Error ? e.message : String(e)}`);
    }
    return 1;
  }
}

function bukaKonteks(): Konteks {
  try {
    process.loadEnvFile(".env");
  } catch {
    /* .env belum ada: berjalan tanpa kredensial */
  }
  const config = loadConfig(process.env);
  let db: ReturnType<typeof openDb> | undefined;
  return {
    config,
    jam: jamSistem,
    fetch: globalThis.fetch,
    db: () => (db ??= openDb(config.dbPath)),
    cetak: (t) => console.log(t),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2), bukaKonteks()).then((kode) => {
    process.exitCode = kode;
  });
}
