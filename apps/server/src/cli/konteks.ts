import type Database from "better-sqlite3";
import type { Config } from "../config.js";
import type { Jam } from "../jam.js";

export type Konteks = {
  config: Config;
  jam: Jam;
  fetch: typeof fetch;
  db: () => Database.Database;
  cetak: (teks: string) => void;
};

export type Perintah = {
  ringkas: string;
  jalankan(argv: string[], k: Konteks): Promise<void> | void;
};
