import { pathToFileURL } from "node:url";
import type { Db } from "../db/index.js";
import { loadConfig, type Config } from "../config.js";
import { openDb } from "../db/index.js";
import { jamSistem, type Jam } from "../jam.js";
import { kodeCreate, kodeList, kodeRevoke, type KonteksCli } from "./kode.js";
import type { Konteks as KonteksMagma, Perintah as PerintahMagma } from "./konteks.js";
import { perintahDb } from "./db.js";
import { perintahMagma } from "./magma.js";
import { perintahSkenario } from "./skenario.js";

/** Konteks gabungan semua perintah. `db` dan `config` dibuka saat pertama dipakai. */
export type KonteksUmum = KonteksCli & { config: Config; jam: Jam; fetch: typeof fetch };
export type Perintah = (argv: string[], ctx: KonteksUmum) => number | Promise<number>;
type PerintahTulis = (argv: string[], tulis: (s: string) => void) => number | Promise<number>;

// Adaptor: perintah skenario (T05) hanya butuh fungsi cetak.
function dariTulis(tabel: Record<string, PerintahTulis>): Record<string, Perintah> {
  return Object.fromEntries(Object.entries(tabel).map(([n, fn]) => [n, (argv: string[], k: KonteksUmum) => fn(argv, k.cetak)]));
}

// Adaptor: perintah MAGMA (T04) berbentuk objek dan melempar galat; galat dicetak tanpa stack trace.
function dariMagma(tabel: Record<string, PerintahMagma>): Record<string, Perintah> {
  return Object.fromEntries(
    Object.entries(tabel).map(([n, p]) => [
      n,
      async (argv: string[], k: KonteksUmum) => {
        const km: KonteksMagma = { config: k.config, jam: k.jam, fetch: k.fetch, db: () => k.db, cetak: k.cetak };
        try {
          await p.jalankan(argv, km);
          return 0;
        } catch (e) {
          k.cetak(`GAGAL: ${e instanceof Error ? e.message : String(e)}`);
          return 1;
        }
      },
    ]),
  );
}

// Tabel perintah: tiap modul (kode akses, skenario, magma) menyumbang entrinya ke sini.
export const PERINTAH: Record<string, Perintah> = {
  ...dariMagma(perintahMagma),
  ...dariMagma(perintahDb),
  ...dariTulis(perintahSkenario),
  "code:create": kodeCreate,
  "code:revoke": kodeRevoke,
  "code:list": kodeList,
};

function lengkapi(cetak: (s: string) => void, sebagian: Partial<Omit<KonteksUmum, "cetak">> = {}): KonteksUmum {
  let config = sebagian.config;
  let db = sebagian.db;
  return {
    cetak,
    jam: sebagian.jam ?? jamSistem,
    fetch: sebagian.fetch ?? globalThis.fetch,
    get config() {
      return (config ??= loadConfig(process.env));
    },
    get db(): Db {
      return (db ??= openDb(this.config.dbPath));
    },
  };
}

export async function jalankan(
  argv: string[],
  ctx: Partial<KonteksUmum> | ((s: string) => void) = (s) => console.log(s),
): Promise<number> {
  const k =
    typeof ctx === "function" ? lengkapi(ctx) : lengkapi(ctx.cetak ?? ((s) => console.log(s)), ctx);
  const [nama, ...sisa] = argv;
  const fn = nama ? PERINTAH[nama] : undefined;
  if (!fn) {
    if (nama) k.cetak(`Perintah tidak dikenal: ${nama}`);
    k.cetak(`Perintah yang tersedia: ${Object.keys(PERINTAH).join(", ")}`);
    if (!nama) k.cetak("Rincian opsi tiap perintah: lihat specs/001-replay-erupsi/plan.md (Perintah admin) atau docs/PANDUAN_DATA_MAGMA.md");
    return nama ? 1 : 0;
  }
  return fn(sisa, k);
}

/** Bentuk pemanggilan T04 (konteks MAGMA dengan `db()` sebagai fungsi). */
export function main(argv: string[], k: KonteksMagma): Promise<number> {
  let db: Db | undefined;
  const konteks = lengkapi(k.cetak, { config: k.config, jam: k.jam, fetch: k.fetch });
  Object.defineProperty(konteks, "db", { get: () => (db ??= k.db()) });
  return jalankan(argv, konteks);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.loadEnvFile(".env");
  } catch {
    /* .env belum ada: berjalan tanpa kredensial */
  }
  jalankan(process.argv.slice(2)).then(
    (kode) => {
      process.exitCode = kode;
    },
    (e) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    },
  );
}
