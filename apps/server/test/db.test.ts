import { expect, test } from "vitest";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDb } from "../src/db/index.js";
import { jamSistem } from "../src/jam.js";

test("openDb membuat semua tabel", () => {
  const db = openDb(":memory:");
  const names = (db.prepare("select name from sqlite_master where type='table'").all() as { name: string }[]).map((r) => r.name);
  expect(names).toEqual(expect.arrayContaining([
    "magma_token", "magma_snapshot", "magma_usage", "facilitator_code", "auth_session",
    "scenario_state", "session", "participant", "vote",
  ]));
});

test("vote: satu baris per (session, tahap, participant)", () => {
  const db = openDb(":memory:");
  const up = db.prepare(`insert into vote(session_id, stage_index, participant_id, option_id, updated_at)
    values (?, ?, ?, ?, ?)
    on conflict(session_id, stage_index, participant_id) do update set option_id = excluded.option_id, updated_at = excluded.updated_at`);
  up.run("s1", 1, "p1", "A", "2021-12-04T07:50:00Z");
  up.run("s1", 1, "p1", "C", "2021-12-04T07:50:10Z");
  const rows = db.prepare("select option_id from vote").all() as { option_id: string }[];
  expect(rows).toEqual([{ option_id: "C" }]);
});

test("magma_token hanya boleh satu baris (id = 1)", () => {
  const db = openDb(":memory:");
  db.prepare("insert into magma_token(id) values (1)").run();
  expect(() => db.prepare("insert into magma_token(id) values (2)").run()).toThrow();
});

test("openDb membuat folder induk dan bisa dibuka dua kali pada berkas yang sama", () => {
  const path = join(mkdtempSync(join(tmpdir(), "rewindu-")), "baru", "app.db");
  openDb(path).close();
  const db = openDb(path);
  expect((db.prepare("select count(*) as n from session").get() as { n: number }).n).toBe(0);
  db.close();
});

test("jamSistem.now mengembalikan Date dan sleep selesai", async () => {
  expect(jamSistem.now()).toBeInstanceOf(Date);
  await expect(jamSistem.sleep(1)).resolves.toBeUndefined();
});

test("openDb memakai node:sqlite bawaan Node dengan foreign_keys aktif", () => {
  const dir = mkdtempSync(join(tmpdir(), "rewindu-db-"));
  const path = join(dir, "x.db");
  const db = openDb(path);
  expect(db.constructor.name).toBe("DatabaseSync");
  const fk = db.prepare("PRAGMA foreign_keys").get() as { foreign_keys: number };
  expect(fk.foreign_keys).toBe(1);
  const jm = db.prepare("PRAGMA journal_mode").get() as { journal_mode: string };
  expect(jm.journal_mode).toBe("wal");
  expect(existsSync(path)).toBe(true);
});
