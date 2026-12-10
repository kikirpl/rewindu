import { pathToFileURL } from "node:url";
import type Database from "better-sqlite3";
import { loadConfig } from "../config.js";
import { openDb } from "../db/index.js";
import { kodeCreate, kodeList, kodeRevoke, type KonteksCli } from "./kode.js";
import { perintahSkenario } from "./skenario.js";

export type Perintah = (argv: string[], ctx: KonteksCli) => number | Promise<number>;
type PerintahTulis = (argv: string[], tulis: (s: string) => void) => number | Promise<number>;

// Perintah yang hanya butuh fungsi cetak (mis. skenario) dibungkus agar seragam.
function dariTulis(tabel: Record<string, PerintahTulis>): Record<string, Perintah> {
  return Object.fromEntries(
    Object.entries(tabel).map(([nama, fn]) => [nama, (argv: string[], ctx: KonteksCli) => fn(argv, ctx.cetak)]),
  );
}

// Tabel perintah: tiap modul (kode akses, skenario, magma) menyumbang entrinya ke sini.
export const PERINTAH: Record<string, Perintah> = {
  "code:create": kodeCreate,
  "code:revoke": kodeRevoke,
  "code:list": kodeList,
  ...dariTulis(perintahSkenario),
};

// Basis data dibuka hanya bila perintah memakainya (mis. `validate` tidak butuh).
function konteksBawaan(cetak: (s: string) => void): KonteksCli {
  let db: Database.Database | undefined;
  return {
    cetak,
    get db() {
      db ??= openDb(loadConfig(process.env).dbPath);
      return db;
    },
  };
}

export async function jalankan(
  argv: string[],
  ctx: KonteksCli | ((s: string) => void) = (s) => console.log(s),
): Promise<number> {
  const k = typeof ctx === "function" ? konteksBawaan(ctx) : ctx;
  const [nama, ...sisa] = argv;
  const fn = nama ? PERINTAH[nama] : undefined;
  if (!fn) {
    k.cetak(`Perintah tidak dikenal. Tersedia: ${Object.keys(PERINTAH).join(", ")}`);
    return 1;
  }
  return fn(sisa, k);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  jalankan(process.argv.slice(2)).then(
    (kode) => process.exit(kode),
    (e) => {
      console.error(e instanceof Error ? e.message : e);
      process.exit(1);
    },
  );
}
