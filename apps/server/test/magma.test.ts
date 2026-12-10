import { describe, expect, test, vi } from "vitest";
import { openDb } from "../src/db/index.js";
import { createMagmaClient } from "../src/magma/client.js";
import { KredensialTidakAktifError, LoginDitolakError, TokenManager } from "../src/magma/token-manager.js";
import { RateLimiter } from "../src/magma/rate-limiter.js";
import { jamPalsu, json } from "./helpers-magma.js";

const config = { baseUrl: "https://magma.test/api", appId: "APP123", secretKey: "RAHASIA-XYZ" };
const loginOk = { token: "tok", type: "Bearer", days_remaining: 3, expired_at: "2026-12-14" };

function siapkan(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const db = openDb(":memory:");
  const j = jamPalsu();
  const logs: string[] = [];
  const panggilan: string[] = [];
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    panggilan.push(String(url));
    return handler(String(url), init);
  });
  const client = createMagmaClient({ config, db, jam: j.jam, fetch: f as unknown as typeof fetch, log: (b) => logs.push(b) });
  const logins = () => panggilan.filter((u) => u.includes("/login/stakeholder")).length;
  return { db, j, client, logs, panggilan, logins, f };
}

describe("TokenManager", () => {
  test("tidak login bila token tersimpan masih berlaku", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu();
    db.prepare("insert into magma_token (id, token, expired_at) values (1, 'lama', '2026-12-14')").run();
    const login = vi.fn();
    const tm = new TokenManager(db, j.jam, login);
    expect(await tm.ambilToken()).toBe("lama");
    expect(login).toHaveBeenCalledTimes(0);
  });

  test("menolak login kedua dalam 60 menit", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu("2026-12-11T10:00:00Z");
    const login = vi.fn(async () => ({ token: "t", expired_at: "2026-12-14" }));
    const tm = new TokenManager(db, j.jam, login);
    await tm.ambilToken();
    db.prepare("update magma_token set token = null where id = 1").run();
    j.majukan(20 * 60_000);
    const err = await tm.ambilToken().catch((e) => e);
    expect(err).toBeInstanceOf(LoginDitolakError);
    expect((err as LoginDitolakError).bolehLoginPada.toISOString()).toBe("2026-12-11T11:00:00.000Z");
    expect(login).toHaveBeenCalledTimes(1);
  });

  test("percobaan login gagal juga dicatat dan dihitung", async () => {
    const db = openDb(":memory:");
    const j = jamPalsu();
    const tm = new TokenManager(db, j.jam, async () => {
      throw new Error("jaringan");
    });
    await expect(tm.ambilToken()).rejects.toThrow("jaringan");
    expect(tm.status().loginTerakhir).toBe("2026-12-11T10:00:00.000Z");
    await expect(tm.ambilToken()).rejects.toBeInstanceOf(LoginDitolakError);
  });
});

describe("RateLimiter", () => {
  test("3 panggilan berjarak >= 1000 ms", async () => {
    const j = jamPalsu();
    const rl = new RateLimiter(j.jam, { perMenit: 50, jedaMinMs: 1000 });
    const waktu: number[] = [];
    await Promise.all([1, 2, 3].map(() => rl.jalankan(async () => waktu.push(j.jam.now().getTime()))));
    expect(waktu[1]! - waktu[0]!).toBeGreaterThanOrEqual(1000);
    expect(waktu[2]! - waktu[1]!).toBeGreaterThanOrEqual(1000);
  });

  test("batas per menit ditegakkan", async () => {
    const j = jamPalsu();
    const rl = new RateLimiter(j.jam, { perMenit: 2, jedaMinMs: 0 });
    const waktu: number[] = [];
    for (let i = 0; i < 3; i++) await rl.jalankan(async () => waktu.push(j.jam.now().getTime()));
    expect(waktu[2]! - waktu[0]!).toBeGreaterThanOrEqual(60_000);
  });
});

describe("createMagmaClient", () => {
  test("login sekali, token dipakai ulang, Bearer terkirim", async () => {
    const s = siapkan((url, init) =>
      url.includes("/login/") ? json(loginOk) : (init?.headers as Record<string, string>).Authorization === "Bearer tok" ? json({ ok: 1 }) : json({}, { status: 500 }),
    );
    expect((await s.client.get("/v2/x")).body).toEqual({ ok: 1 });
    await s.client.get("/v2/x");
    expect(s.logins()).toBe(1);
  });

  test("401 menandai tidak aktif tanpa login ulang", async () => {
    const s = siapkan((url) => (url.includes("/login/") ? json(loginOk) : json({}, { status: 401 })));
    await expect(s.client.get("/v2/x")).rejects.toBeInstanceOf(KredensialTidakAktifError);
    expect(s.client.tokenManager.status().tidakAktif).toBe(true);
    await expect(s.client.get("/v2/x")).rejects.toBeInstanceOf(KredensialTidakAktifError);
    expect(s.logins()).toBe(1);
  });

  test("429 menunggu Retry-After lalu mengulang", async () => {
    let n = 0;
    const s = siapkan((url) => {
      if (url.includes("/login/")) return json(loginOk);
      return ++n === 1 ? json({}, { status: 429, headers: { "Retry-After": "5" } }) : json({ ok: true });
    });
    const r = await s.client.get("/v2/x");
    expect(r.status).toBe(200);
    expect(s.j.tidur).toContain(5000);
  });

  test("secret_key tidak pernah muncul di log, juga saat login gagal", async () => {
    const s = siapkan((url) => {
      if (url.includes("/login/")) throw new Error(`gagal ${url}`);
      return json({});
    });
    const err = await s.client.get("/v2/x").catch((e) => e as Error);
    await s.client.get("/v2/x").catch(() => undefined);
    const semua = s.logs.join("\n") + String((err as Error).message);
    expect(semua).not.toContain("RAHASIA-XYZ");
    expect(semua).not.toContain("APP123");
  });

  test("tanpa kredensial: pesan jelas dan tidak dihitung sebagai login", async () => {
    const db = openDb(":memory:");
    const client = createMagmaClient({ config: { baseUrl: "x" }, db, jam: jamPalsu().jam, fetch: vi.fn() as unknown as typeof fetch });
    await expect(client.get("/v2/x")).rejects.toBeInstanceOf(KredensialTidakAktifError);
    expect(client.tokenManager.status().loginTerakhir).toBeNull();
  });

  test("magma_usage menghitung per hari UTC", async () => {
    const s = siapkan((url) => (url.includes("/login/") ? json(loginOk) : json({})));
    await s.client.get("/v2/x");
    const row = s.db.prepare("select request_count c from magma_usage where day_utc = '2026-12-11'").get() as { c: number };
    expect(row.c).toBe(2);
  });
});
