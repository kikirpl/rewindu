import Fastify, { type FastifyInstance } from "fastify";
import fastifyCookie from "@fastify/cookie";
import fastifyHelmet from "@fastify/helmet";
import fastifyRateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { Server } from "socket.io";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import type { Skenario } from "@rewindu/shared";
import type { Config } from "./config.js";
import type { Db } from "./db/index.js";
import type { Jam } from "./jam.js";
import type { createMagmaClient } from "./magma/client.js";
import { pasangSocket } from "./realtime/socket.js";
import { daftarkanRouteFasil } from "./routes/fasil.js";
import type { KonteksServer } from "./routes/konteks.js";
import { daftarkanRutePeserta } from "./routes/peserta.js";
import { daftarkanRouteStatus } from "./routes/status.js";
import { muatSkenario } from "./scenario/loader.js";
import { SesiStore } from "./session/store.js";

/** Jalur yang disamarkan pino. URL login MAGMA tidak pernah dicatat utuh (berisi secret_key). */
export const JALUR_REDAKSI = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
  "*.secret_key",
  "*.token",
  "*.app_id",
];

export type DepsServer = {
  config: Config;
  db: Db;
  jam: Jam;
  /** Dipegang untuk kelengkapan antarmuka; server tidak pernah memanggil MAGMA saat melayani request. */
  magma?: ReturnType<typeof createMagmaClient>;
  /** Opsional (tes): tujuan dan tingkat log. Bawaan: stdout, "info". */
  log?: { stream?: Writable; level?: string };
  /** Opsional (tes): folder hasil build web. Bawaan: `apps/web/dist`. */
  dirWeb?: string;
};

/** Satu-satunya host luar yang boleh dihubungi layar fasilitator (cadangan basemap OpenFreeMap, MIT/ODbL). */
export const ORIGIN_OPENFREEMAP = "https://tiles.openfreemap.org";

const DIR_WEB = resolve(dirname(fileURLToPath(import.meta.url)), "../../web/dist");

export async function buildServer(deps: DepsServer): Promise<{ app: FastifyInstance; io: Server; tutup(): Promise<void> }> {
  const { config, db, jam } = deps;

  const cache = new Map<string, Skenario>();
  const ambilSkenario = (id: string): Skenario => {
    let s = cache.get(id);
    if (!s) {
      const m = muatSkenario(config.scenarioDir).get(id);
      if (!m?.skenario) throw new Error(`Skenario "${id}" tidak ditemukan atau tidak valid`);
      cache.set(id, (s = m.skenario));
    }
    return s;
  };
  const store = new SesiStore(db, jam, ambilSkenario);
  const k: KonteksServer = { config, db, jam, store, ambilSkenario };

  const app = Fastify({
    bodyLimit: 16 * 1024,
    logger: {
      level: deps.log?.level ?? "info",
      redact: { paths: JALUR_REDAKSI, censor: "[REDAKSI]" },
      // Privasi peserta: tanpa remoteAddress/remotePort dan tanpa header (termasuk x-forwarded-for).
      serializers: {
        req: (req: { method?: string; url?: string }) => ({ method: req.method, url: req.url }),
      },
      ...(deps.log?.stream ? { stream: deps.log.stream } : {}),
    },
  });

  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        workerSrc: ["'self'", "blob:"],
        // Cadangan basemap daring bila data/basemap.pmtiles tidak ada (plan.md "Peta 3D"): style, ubin, glyph, sprite.
        connectSrc: ["'self'", ORIGIN_OPENFREEMAP],
        imgSrc: ["'self'", "data:", "blob:", ORIGIN_OPENFREEMAP],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
      },
    },
  });
  await app.register(fastifyCookie);
  await app.register(fastifyRateLimit, { global: false });

  // Aset statis: frontend (bila sudah di-build) dan ubin peta.
  let dekorasi = true;
  const daftarStatis = async (opsi: { root: string; prefix?: string }) => {
    await app.register(fastifyStatic, { ...opsi, decorateReply: dekorasi });
    dekorasi = false;
  };
  const dirWeb = deps.dirWeb ?? DIR_WEB;
  const adaWeb = existsSync(dirWeb);
  if (adaWeb) await daftarStatis({ root: dirWeb });
  mkdirSync(config.tilesDir, { recursive: true });
  const tilesRoot = resolve(config.tilesDir);
  await app.register(fastifyStatic, { root: tilesRoot, prefix: "/tiles/", decorateReply: dekorasi });
  dekorasi = false;
  const dirData = dirname(tilesRoot);
  app.get("/basemap.pmtiles", async (req, reply) => {
    if (!existsSync(join(dirData, "basemap.pmtiles"))) return reply.code(404).send({ galat: "basemap.pmtiles belum ada" });
    return reply.sendFile("basemap.pmtiles", dirData);
  });
  if (adaWeb) {
    app.get("/j/:kode", async (_req, reply) => reply.sendFile("j.html", dirWeb));
    app.get("/fasil", async (_req, reply) => reply.sendFile("fasil.html", dirWeb));
  }

  const { wajibFasil } = daftarkanRouteFasil(app, k);
  daftarkanRutePeserta(app, k);
  daftarkanRouteStatus(app, k, wajibFasil);

  const io = new Server(app.server, { serveClient: false });
  const timer = pasangSocket(io, k, app.log);

  return {
    app,
    io,
    async tutup() {
      timer.berhenti();
      await io.close();
      await app.close();
    },
  };
}
