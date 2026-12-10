import type Database from "better-sqlite3";
import { muatSkenario } from "./loader.js";

const DIR_BAWAAN = () => process.env.SCENARIO_DIR ?? "./scenarios";

/** Id skenario published=1 yang file_hash-nya masih cocok dengan berkas saat ini dan masih lolos validasi. */
export function skenarioTerbit(db: Database.Database, dir: string = DIR_BAWAAN()): string[] {
  const baris = db.prepare("select scenario_id, file_hash from scenario_state where published = 1 order by scenario_id").all() as {
    scenario_id: string;
    file_hash: string;
  }[];
  const dimuat = muatSkenario(dir);
  return baris.filter((r) => {
    const m = dimuat.get(r.scenario_id);
    return m?.skenario !== undefined && m.fileHash === r.file_hash;
  }).map((r) => r.scenario_id);
}

export function terbitkan(db: Database.Database, dir: string, id: string): { ok: true } | { ok: false; galat: string[] } {
  const m = muatSkenario(dir).get(id);
  if (!m) return { ok: false, galat: [`Skenario "${id}" tidak ditemukan di ${dir}`] };
  const now = new Date().toISOString();
  const json = JSON.stringify({ ok: m.galat.length === 0, galat: m.galat });
  if (!m.skenario) {
    db.prepare(
      `insert into scenario_state (scenario_id, file_hash, published, validated_at, validation_json) values (?, ?, 0, ?, ?)
       on conflict(scenario_id) do update set file_hash=excluded.file_hash, published=0, validated_at=excluded.validated_at, validation_json=excluded.validation_json`,
    ).run(id, m.fileHash, now, json);
    return { ok: false, galat: m.galat };
  }
  db.prepare(
    `insert into scenario_state (scenario_id, file_hash, published, validated_at, validation_json) values (?, ?, 1, ?, ?)
     on conflict(scenario_id) do update set file_hash=excluded.file_hash, published=1, validated_at=excluded.validated_at, validation_json=excluded.validation_json`,
  ).run(id, m.fileHash, now, json);
  return { ok: true };
}

export function cabutTerbit(db: Database.Database, id: string): boolean {
  return db.prepare("update scenario_state set published = 0 where scenario_id = ?").run(id).changes > 0;
}
