import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";
import { jalankan } from "../src/cli/index.js";
import { openDb } from "../src/db/index.js";
import { createMagmaClient } from "../src/magma/client.js";
import { ambilStatusTerkini } from "../src/magma/status.js";
import { TokenManager } from "../src/magma/token-manager.js";
import { jamPalsu, json } from "./helpers-magma.js";

const TOKEN = "TOKEN-RAHASIA-ABCDEF123456";

describe("I-2 db:salin-tanpa-token", () => {
  function siapkan() {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-salin-"));
    const asli = join(dir, "app.db");
    const db = openDb(asli);
    db.prepare("insert into magma_token (id, token, expired_at, last_login_at, last_login_ok, tidak_aktif) values (1, ?, '2026-12-14', '2026-12-11T10:00:00.000Z', 1, 0)").run(TOKEN);
    db.prepare("insert into magma_snapshot (request_key, endpoint, params_json, volcano_code, http_status, retrieved_at, payload_json) values ('k1','/v2/x','{}','SMR',200,'2026-12-11T10:00:00Z','{\"a\":1}')").run();
    db.prepare("insert into magma_usage (day_utc, request_count) values ('2026-12-11', 3)").run();
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    return { dir, asli, db };
  }
  const jalan = async (db: ReturnType<typeof openDb>, argv: string[]) => {
    const out: string[] = [];
    const kode = await jalankan(argv, { cetak: (s) => out.push(s), db, config: { dbPath: "ignored" } as never });
    return { kode, out: out.join("\n") };
  };

  test("salinan tanpa token; snapshot tetap; db asli utuh", async () => {
    const { dir, asli, db } = siapkan();
    const tujuan = join(dir, "salinan.db");
    const r = await jalan(db, ["db:salin-tanpa-token", tujuan]);
    expect(r.kode).toBe(0);
    const s = openDb(tujuan);
    const t = s.prepare("select token, expired_at, tidak_aktif from magma_token").all() as { token: unknown; expired_at: unknown; tidak_aktif: number }[];
    expect(t.every((b) => b.token === null && b.expired_at === null)).toBe(true);
    expect((s.prepare("select count(*) n from magma_snapshot").get() as { n: number }).n).toBe(1);
    s.close();
    for (const f of [tujuan, `${tujuan}-wal`]) if (existsSync(f)) expect(readFileSync(f).includes(TOKEN)).toBe(false);
    expect((db.prepare("select token from magma_token where id=1").get() as { token: string }).token).toBe(TOKEN);
    expect(existsSync(asli)).toBe(true);
  });

  test("menolak tujuan yang sudah ada atau sama dengan db asli", async () => {
    const { dir, asli, db } = siapkan();
    const tujuan = join(dir, "ada.db");
    expect((await jalan(db, ["db:salin-tanpa-token", tujuan])).kode).toBe(0);
    expect((await jalan(db, ["db:salin-tanpa-token", tujuan])).kode).toBe(1);
    expect((await jalan(db, ["db:salin-tanpa-token", asli])).kode).toBe(1);
    expect((await jalan(db, ["db:salin-tanpa-token"])).kode).toBe(1);
    expect((db.prepare("select token from magma_token where id=1").get() as { token: string }).token).toBe(TOKEN);
  });
});

describe("I-3 pembaruanTersedia mengikuti kedaluwarsa", () => {
  function db0() {
    const db = openDb(":memory:");
    db.prepare("insert into magma_token (id, token, expired_at) values (1, 't', '2026-12-13 00:00:00')").run();
    return db;
  }
  test("false setelah 00.00 UTC sesudah expired_at, walau tidak_aktif belum ditulis", () => {
    const db = db0();
    const j = jamPalsu("2026-12-14T00:00:01Z");
    expect(ambilStatusTerkini(db, "SMR", 60, j.jam).pembaruanTersedia).toBe(false);
    expect((db.prepare("select tidak_aktif from magma_token").get() as { tidak_aktif: number }).tidak_aktif).toBe(0);
  });
  test("true sebelum batas", () => {
    const j = jamPalsu("2026-12-13T23:59:59Z");
    expect(ambilStatusTerkini(db0(), "SMR", 60, j.jam).pembaruanTersedia).toBe(true);
  });
  test("tanpa token tersimpan tetap true (belum pernah login)", () => {
    const j = jamPalsu("2026-12-14T00:00:01Z");
    expect(ambilStatusTerkini(openDb(":memory:"), "SMR", 60, j.jam).pembaruanTersedia).toBe(true);
  });
});

describe("Minor 1 penjaga login atomik", () => {
  test("reservasi last_login_at ditulis sebelum login dipanggil", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu();
    let saatLogin: string | null | undefined;
    const tm = new TokenManager(db, j.jam, async () => {
      saatLogin = (db.prepare("select last_login_at from magma_token where id=1").get() as { last_login_at: string } | undefined)?.last_login_at;
      return { token: "t", expired_at: "2026-12-14" };
    });
    await tm.ambilToken();
    expect(saatLogin).toBe(j.jam.now().toISOString());
  });

  test("Promise.all tiga client.get tanpa token = 1 login", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu();
    let login = 0;
    const f = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("/login/stakeholder")) {
        login++;
        await new Promise((r) => setTimeout(r, 5));
        return json({ token: "tok", expired_at: "2026-12-14" });
      }
      return json({ data: [] });
    });
    const client = createMagmaClient({ config: { baseUrl: "https://magma.test/api", appId: "A", secretKey: "S" }, db, jam: j.jam, fetch: f as unknown as typeof fetch, log: () => undefined });
    await Promise.all([client.get("/v2/a"), client.get("/v2/b"), client.get("/v2/c")]);
    expect(login).toBe(1);
  });

  test("login gagal tetap mengikuti penjaga 60 menit", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu();
    const login = vi.fn(async () => {
      throw new Error("500");
    });
    const tm = new TokenManager(db, j.jam, login);
    await expect(tm.ambilToken()).rejects.toThrow("500");
    await expect(tm.ambilToken()).rejects.toThrow(/ditolak/);
    expect(login).toHaveBeenCalledTimes(1);
  });
});
