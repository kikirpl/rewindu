import type Database from "better-sqlite3";
import type { Jam } from "../jam.js";
import type { MagmaClient } from "./client.js";
import { simpanSnapshot } from "./snapshot.js";

const PATH = "/v2/volcano/list";

export async function perbaruiStatus(client: MagmaClient, db: Database.Database, jam: Jam): Promise<number> {
  const r = await client.get(PATH, {});
  simpanSnapshot(db, jam, { path: PATH, params: {}, kode: null, ...r });
  return r.status;
}

export function ambilStatusTerkini(
  db: Database.Database,
  kode: string,
  ttlMenit: number,
  jam: Jam,
): { data: unknown | null; diambilPada: string | null; kedaluwarsa: boolean; pembaruanTersedia: boolean } {
  const tidakAktif = db.prepare("select tidak_aktif from magma_token where id = 1").get() as
    | { tidak_aktif: number }
    | undefined;
  const pembaruanTersedia = !tidakAktif?.tidak_aktif;
  const baris = db
    .prepare("select retrieved_at, payload_json, http_status from magma_snapshot where endpoint = ? order by retrieved_at desc limit 1")
    .get(PATH) as { retrieved_at: string; payload_json: string; http_status: number } | undefined;
  if (!baris || baris.http_status < 200 || baris.http_status >= 300) {
    return { data: null, diambilPada: null, kedaluwarsa: true, pembaruanTersedia };
  }
  const payload = JSON.parse(baris.payload_json) as { data?: Record<string, unknown>[] } | Record<string, unknown>[];
  const daftar = Array.isArray(payload) ? payload : (payload.data ?? []);
  const data =
    daftar.find((g) => [g.code, g.kode, g.ga_code, g.volcano_code].some((v) => String(v ?? "").toUpperCase() === kode.toUpperCase())) ??
    null;
  const umurMs = jam.now().getTime() - Date.parse(baris.retrieved_at);
  return { data, diambilPada: baris.retrieved_at, kedaluwarsa: umurMs > ttlMenit * 60_000, pembaruanTersedia };
}
