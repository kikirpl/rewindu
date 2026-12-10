import { z } from "zod";

const kosongJadiUndefined = (v: unknown) => (v === "" ? undefined : v);

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().default("0.0.0.0"),
  DB_PATH: z.string().default("./data/app.db"),
  SCENARIO_DIR: z.string().default("./scenarios"),
  TILES_DIR: z.string().default("./data/tiles"),
  MAGMA_BASE_URL: z.string().url().default("https://vsi.esdm.go.id/data/api"),
  MAGMA_APP_ID: z.preprocess(kosongJadiUndefined, z.string().optional()),
  MAGMA_SECRET_KEY: z.preprocess(kosongJadiUndefined, z.string().optional()),
  STATUS_TTL_MENIT: z.coerce.number().int().min(1).default(10),
});

export type Config = {
  port: number;
  host: string;
  dbPath: string;
  scenarioDir: string;
  tilesDir: string;
  magma: { baseUrl: string; appId?: string; secretKey?: string };
  statusTtlMenit: number;
};

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const e = EnvSchema.parse(env);
  return {
    port: e.PORT,
    host: e.HOST,
    dbPath: e.DB_PATH,
    scenarioDir: e.SCENARIO_DIR,
    tilesDir: e.TILES_DIR,
    magma: { baseUrl: e.MAGMA_BASE_URL, appId: e.MAGMA_APP_ID, secretKey: e.MAGMA_SECRET_KEY },
    statusTtlMenit: e.STATUS_TTL_MENIT,
  };
}
