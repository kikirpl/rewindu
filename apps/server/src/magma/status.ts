import type { Db } from "../db/index.js";
import type { Jam } from "../jam.js";
import type { MagmaClient } from "./client.js";
import { tokenMasihBerlaku } from "./token-manager.js";
import { simpanSnapshot } from "./snapshot.js";

const PATH = "/v2/volcano/list";

export async function perbaruiStatus(client: MagmaClient, db: Db, jam: Jam): Promise<number> {
  const r = await client.get(PATH, {});
  simpanSnapshot(db, jam, { path: PATH, params: {}, kode: null, ...r });
  return r.status;
}

export function ambilStatusTerkini(
  db: Db,
  kode: string,
  ttlMenit: number,
  jam: Jam,
): { data: unknown | null; diambilPada: string | null; kedaluwarsa: boolean; pembaruanTersedia: boolean } {
  const t = db.prepare("select token, expired_at, tidak_aktif from magma_token where id = 1").get() as
    | { token: string | null; expired_at: string | null; tidak_aktif: number }
    | undefined;
  // Token tersimpan yang sudah lewat masa berlaku (aturan T04d) berarti tidak ada pembaruan, tanpa login.
  const kedaluwarsaToken = !!t?.token && !tokenMasihBerlaku(t.expired_at, jam.now());
  const pembaruanTersedia = !t?.tidak_aktif && !kedaluwarsaToken;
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
