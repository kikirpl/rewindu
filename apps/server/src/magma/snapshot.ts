import type Database from "better-sqlite3";
import type { Jam } from "../jam.js";
import type { MagmaClient } from "./client.js";
import { requestKey } from "./request-key.js";

export type JenisSnapshot = "var" | "ven" | "vona" | "press";

export type InfoGagal = { jenis: string; path: string; page?: number; status: number };

type Body = { data?: unknown[]; links?: { next?: string | null } } | null;

export function simpanSnapshot(
  db: Database.Database,
  jam: Jam,
  r: { path: string; params: Record<string, string | number>; kode: string | null; status: number; body: unknown },
): string {
  const key = requestKey(r.path, r.params);
  db.prepare(
    `insert into magma_snapshot (request_key, endpoint, params_json, volcano_code, http_status, retrieved_at, payload_json)
     values (?, ?, ?, ?, ?, ?, ?)
     on conflict(request_key) do update set http_status = excluded.http_status,
       retrieved_at = excluded.retrieved_at, payload_json = excluded.payload_json
     where excluded.http_status between 200 and 299 or magma_snapshot.http_status not between 200 and 299`,
  ).run(key, r.path, JSON.stringify(r.params), r.kode, r.status, jam.now().toISOString(), JSON.stringify(r.body));
  return key;
}

/** Jumlah record per jenis = jumlah item `data` yang tersimpan (halaman kosong dihitung 0). */
export async function tarikSnapshot(
  client: MagmaClient,
  db: Database.Database,
  opts: { kode: string; mulai: string; selesai: string; jenis: JenisSnapshot[]; jam?: Jam; padaGagal?: (info: InfoGagal) => void },
): Promise<Record<string, number>> {
  const jam: Jam = opts.jam ?? { now: () => new Date(), sleep: async () => undefined };
  const hasil: Record<string, number> = {};
  const ok = (status: number) => status >= 200 && status < 300;
  const gagal = (info: InfoGagal) => opts.padaGagal?.(info);

  const halaman = async (path: string, dasar: Record<string, string | number>, kunci: string) => {
    let jumlah = 0;
    for (let page = 1; ; page++) {
      const params = { ...dasar, page };
      const r = await client.get(path, params);
      simpanSnapshot(db, jam, { path, params, kode: opts.kode, ...r });
      if (!ok(r.status)) {
        gagal({ jenis: kunci, path, page, status: r.status });
        break;
      }
      const b = r.body as Body;
      jumlah += Array.isArray(b?.data) ? b.data.length : 0;
      if (b?.links?.next == null) break;
    }
    hasil[kunci] = (hasil[kunci] ?? 0) + jumlah;
    return jumlah;
  };

  for (const j of opts.jenis) {
    if (j === "press") {
      const params = { volcode: opts.kode, start_date: opts.mulai, end_date: opts.selesai, limit: 100 };
      hasil.press = 0;
      for (let page = 1; ; page++) {
        const p = { ...params, page };
        const r = await client.get("/v2/press-release", p);
        simpanSnapshot(db, jam, { path: "/v2/press-release", params: p, kode: opts.kode, ...r });
        if (!ok(r.status)) {
          gagal({ jenis: "press", path: "/v2/press-release", page, status: r.status });
          break;
        }
        const b = r.body as Body;
        const items = Array.isArray(b?.data) ? (b.data as Record<string, unknown>[]) : [];
        hasil.press += items.length;
        for (const it of items) {
          const route = it.route ?? it.slug;
          if (typeof route !== "string") continue;
          const path = `/v2/press-release/${route}`;
          const d = await client.get(path, {});
          simpanSnapshot(db, jam, { path, params: {}, kode: opts.kode, ...d });
          if (!ok(d.status)) gagal({ jenis: "press", path, status: d.status });
        }
        if (b?.links?.next == null) break;
      }
    } else {
      await halaman(
        `/v2/volcano/${j}/filter`,
        { code: opts.kode, start_date: opts.mulai, end_date: opts.selesai },
        j,
      );
    }
  }
  return hasil;
}
