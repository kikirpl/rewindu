import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Writable } from "node:stream";
import { describe, expect, test, vi } from "vitest";
import { jalankan } from "../src/cli/index.js";
import { openDb } from "../src/db/index.js";
import { createMagmaClient } from "../src/magma/client.js";
import { tarikSnapshot } from "../src/magma/snapshot.js";
import { TokenManager } from "../src/magma/token-manager.js";
import { jamPalsu, json } from "./helpers-magma.js";

const config = { baseUrl: "https://magma.test/api", appId: "A", secretKey: "S" };
const opts = { kode: "SMR", mulai: "2021-11-30", selesai: "2022-01-01" };

describe("m5 route siaran pers aman", () => {
  async function jalan(route: unknown) {
    const db = openDb(":memory:");
    const j = jamPalsu();
    const paths: string[] = [];
    const f = vi.fn(async (url: string | URL | Request) => {
      const u = new URL(String(url));
      if (u.pathname.endsWith("/login/stakeholder")) return json({ token: "tok", expired_at: "2026-12-14" });
      paths.push(u.pathname);
      if (u.pathname.endsWith("/press-release")) return json({ data: [{ route }], links: { next: null } });
      return json({ data: { isi: "x" } });
    });
    const client = createMagmaClient({ config, db, jam: j.jam, fetch: f as unknown as typeof fetch, log: () => undefined });
    const gagal: { jenis: string; path: string; status: number }[] = [];
    await tarikSnapshot(client, db, { ...opts, jenis: ["press"], jam: j.jam, padaGagal: (i) => gagal.push(i) });
    return { paths, gagal };
  }
  test.each(["../../x", "a/b", "%2e%2e", "", "a?b=1", "a b", "..", "a#b"])("menolak %j tanpa permintaan HTTP", async (route) => {
    const r = await jalan(route);
    expect(r.paths).toEqual(["/api/v2/press-release"]);
    expect(r.gagal.length).toBe(1);
  });
  test("nilai sah tetap diminta", async () => {
    const r = await jalan("erupsi-semeru_2021");
    expect(r.paths).toContain("/api/v2/press-release/erupsi-semeru_2021");
    expect(r.gagal).toEqual([]);
  });
});

describe("m4 reservasi login atomik antarproses", () => {
  test("dua TokenManager, dua koneksi ke berkas sama, pembacaan basi: tepat 1 login", async () => {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-login-"));
    const berkas = join(dir, "app.db");
    const dbA = openDb(berkas);
    const dbB = openDb(berkas);
    // Koneksi B membaca keadaan lama (sebelum A mereservasi), seperti proses lain yang berjalan bersamaan.
    const basi = { ...(dbB.prepare("select 1").get() as object) };
    void basi;
    const prepB = dbB.prepare.bind(dbB);
    const dbBPalsu = new Proxy(dbB, {
      get(t, p) {
        if (p === "prepare") {
          return (sql: string) =>
            /^\s*select \* from magma_token/i.test(sql)
              ? { get: () => undefined, all: () => [] }
              : prepB(sql);
        }
        const v = (t as never)[p as never] as unknown;
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
      },
    });
    const j = jamPalsu();
    let login = 0;
    const fn = async () => {
      login++;
      await new Promise((r) => setTimeout(r, 5));
      return { token: "t", expired_at: "2026-12-14" };
    };
    const a = new TokenManager(dbA, j.jam, fn);
    const b = new TokenManager(dbBPalsu as typeof dbB, j.jam, fn);
    const hasil = await Promise.allSettled([a.ambilToken(), b.ambilToken()]);
    expect(login).toBe(1);
    expect(hasil.filter((h) => h.status === "fulfilled").length).toBe(1);
    expect(hasil.filter((h) => h.status === "rejected").length).toBe(1);
  });

  test("pemenang tidak login bila token sudah ada dari proses lain", async () => {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-login-"));
    const db = openDb(join(dir, "app.db"));
    const j = jamPalsu();
    const fn = vi.fn(async () => ({ token: "t", expired_at: "2026-12-14" }));
    const tm = new TokenManager(db, j.jam, fn);
    await tm.ambilToken();
    await tm.ambilToken();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("m7 salinan tanpa data peserta", () => {
  test("participant, vote, stage_lock kosong dan deviceId tidak ada di byte", async () => {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-salin-"));
    const asli = join(dir, "app.db");
    const db = openDb(asli);
    const DEV = "device-RAHASIA-12345678";
    db.prepare("insert into session (id, room_code, scenario_id, phase, created_at, last_active_at) values ('s1','ABCD','sk','voting','2026-12-11T10:00:00Z','2026-12-11T10:00:00Z')").run();
    db.prepare("insert into participant (id, session_id, device_id, role, joined_at) values ('p1','s1',?, 'warga','2026-12-11T10:00:00Z')").run(DEV);
    db.prepare("insert into vote values ('s1',0,'p1','opt-a','2026-12-11T10:00:00Z')").run();
    db.prepare("insert into stage_lock values ('s1',0,'2026-12-11T10:00:00Z')").run();
    db.prepare("insert into magma_snapshot (request_key, endpoint, params_json, volcano_code, http_status, retrieved_at, payload_json) values ('k1','/v2/x','{}','SMR',200,'2026-12-11T10:00:00Z','{\"a\":1}')").run();
    db.prepare("insert into scenario_state (scenario_id, file_hash) values ('sk','h')").run();
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    const tujuan = join(dir, "salinan.db");
    const out: string[] = [];
    const kode = await jalankan(["db:salin-tanpa-token", tujuan], { cetak: (s) => out.push(s), db, config: { dbPath: "x" } as never });
    expect(kode).toBe(0);
    const s = openDb(tujuan);
    for (const t of ["participant", "vote", "stage_lock"]) {
      expect((s.prepare(`select count(*) n from ${t}`).get() as { n: number }).n).toBe(0);
    }
    expect((s.prepare("select count(*) n from magma_snapshot").get() as { n: number }).n).toBe(1);
    expect((s.prepare("select count(*) n from scenario_state").get() as { n: number }).n).toBe(1);
    s.close();
    for (const f of [tujuan, `${tujuan}-wal`]) if (existsSync(f)) expect(readFileSync(f).includes(DEV)).toBe(false);
    expect((db.prepare("select count(*) n from participant").get() as { n: number }).n).toBe(1);
  });
});
