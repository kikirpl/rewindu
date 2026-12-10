import type { Config } from "../config.js";
import type { Db } from "../db/index.js";
import type { Jam } from "../jam.js";
import type { SesiStore } from "../session/store.js";
import type { Skenario } from "@rewindu/shared";

/** Dependensi bersama semua route dan handler socket. */
export type KonteksServer = {
  config: Config;
  db: Db;
  jam: Jam;
  store: SesiStore;
  /** Skenario tervalidasi dari `config.scenarioDir` (dimuat sekali, dicache per id). */
  ambilSkenario: (id: string) => Skenario;
};

export const NAMA_COOKIE = "rewindu_fasil";
