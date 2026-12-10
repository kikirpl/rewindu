import { pathToFileURL } from "node:url";
import { loadConfig } from "../config.js";
import { openDb } from "../db/index.js";
import { kodeCreate, kodeList, kodeRevoke, type KonteksCli } from "./kode.js";

export type Perintah = (argv: string[], ctx: KonteksCli) => number | Promise<number>;

// Tabel perintah: branch lain (T04, T05) menambah entri di sini.
export const PERINTAH: Record<string, Perintah> = {
  "code:create": kodeCreate,
  "code:revoke": kodeRevoke,
  "code:list": kodeList,
};

export async function jalankan(argv: string[], ctx: KonteksCli): Promise<number> {
  const [nama, ...sisa] = argv;
  const fn = nama ? PERINTAH[nama] : undefined;
  if (!fn) {
    ctx.cetak(`Perintah tidak dikenal. Tersedia: ${Object.keys(PERINTAH).join(", ")}`);
    return 1;
  }
  return fn(sisa, ctx);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig(process.env);
  const db = openDb(config.dbPath);
  jalankan(process.argv.slice(2), { db, cetak: (s) => console.log(s) }).then(
    (kode) => process.exit(kode),
    (e) => {
      console.error(e instanceof Error ? e.message : e);
      process.exit(1);
    },
  );
}
