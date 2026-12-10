import type { Db } from "../db/index.js";
import type { Config } from "../config.js";
import type { Jam } from "../jam.js";
import { KredensialTidakAktifError, LoginKredensialDitolakError } from "./errors.js";
import { RateLimiter } from "./rate-limiter.js";
import { TokenManager } from "./token-manager.js";

export { requestKey } from "./request-key.js";

export type MagmaClient = {
  get(path: string, params?: Record<string, string | number>): Promise<{ status: number; body: unknown }>;
  tokenManager: TokenManager;
};

export function createMagmaClient(deps: {
  config: Config["magma"];
  db: Db;
  jam: Jam;
  fetch: typeof fetch;
  /** Opsional. Hanya menerima baris tanpa kredensial, token, atau URL login. */
  log?: (baris: string) => void;
}): MagmaClient {
  const { config, db, jam } = deps;
  const log = deps.log ?? (() => undefined);
  const limiter = new RateLimiter(jam, { perMenit: 50, jedaMinMs: 1000 });

  const hitungPakai = () => {
    const hari = jam.now().toISOString().slice(0, 10);
    db.prepare(
      "insert into magma_usage (day_utc, request_count) values (?, 1) on conflict(day_utc) do update set request_count = request_count + 1",
    ).run(hari);
  };

  const login = async () => {
    if (!config.appId || !config.secretKey) throw new KredensialTidakAktifError();
    const url = new URL(`${config.baseUrl}/login/stakeholder`);
    url.searchParams.set("app_id", config.appId);
    url.searchParams.set("secret_key", config.secretKey);
    log("login MAGMA dimulai");
    let res: Response;
    try {
      res = await limiter.jalankan(() => deps.fetch(url.toString(), { method: "POST" }));
    } catch {
      // Pesan galat asli bisa memuat URL (berisi secret_key): jangan diteruskan.
      throw new Error("Login MAGMA gagal: jaringan tidak terjangkau");
    }
    hitungPakai();
    if (res.status === 401 || res.status === 403) throw new LoginKredensialDitolakError(res.status);
    if (!res.ok) throw new Error(`Login MAGMA gagal: HTTP ${res.status}`);
    const j = (await res.json()) as { token?: string; expired_at?: string };
    if (!j.token || !j.expired_at) throw new Error("Login MAGMA gagal: respons tidak memuat token");
    return { token: j.token, expired_at: j.expired_at };
  };

  const tokenManager = new TokenManager(db, jam, login);

  const sekali = async (path: string, params: Record<string, string | number>, token: string) => {
    const url = new URL(`${config.baseUrl}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await limiter.jalankan(() =>
      deps.fetch(url.toString(), { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }),
    );
    hitungPakai();
    return res;
  };

  return {
    tokenManager,
    async get(path, params = {}) {
      const token = await tokenManager.ambilToken();
      log(`GET ${path}`);
      let res = await sekali(path, params, token);
      if (res.status === 429) {
        const detik = Number(res.headers.get("Retry-After") ?? "60");
        log(`429 pada ${path}, menunggu ${detik} detik`);
        await jam.sleep((Number.isFinite(detik) ? detik : 60) * 1000);
        res = await sekali(path, params, token);
      }
      if (res.status === 401 || res.status === 403) {
        tokenManager.tandaiTidakAktif();
        throw new KredensialTidakAktifError(`MAGMA menolak kredensial (HTTP ${res.status}). Kredensial ditandai tidak aktif.`);
      }
      const teks = await res.text();
      let body: unknown = teks;
      try {
        body = JSON.parse(teks);
      } catch {
        /* biarkan teks */
      }
      return { status: res.status, body };
    },
  };
}
