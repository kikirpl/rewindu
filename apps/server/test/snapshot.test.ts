import { expect, test, vi } from "vitest";
import { openDb } from "../src/db/index.js";
import { createMagmaClient, requestKey } from "../src/magma/client.js";
import { adaHalamanBerikutnya, tarikSnapshot } from "../src/magma/snapshot.js";
import { ambilStatusTerkini, perbaruiStatus } from "../src/magma/status.js";
import { main } from "../src/cli/index.js";
import { jamPalsu, json } from "./helpers-magma.js";

const config = { baseUrl: "https://magma.test/api", appId: "A", secretKey: "S" };
const loginOk = { token: "tok", type: "Bearer", days_remaining: 3, expired_at: "2026-12-14" };

function siapkan(handler: (u: URL) => Response) {
  const db = openDb(":memory:");
  const j = jamPalsu();
  const f = vi.fn(async (url: string | URL | Request) => {
    const u = new URL(String(url));
    return u.pathname.endsWith("/login/stakeholder") ? json(loginOk) : handler(u);
  });
  const client = createMagmaClient({ config, db, jam: j.jam, fetch: f as unknown as typeof fetch });
  return { db, j, client, f };
}

const tiga = (u: URL) => {
  const p = Number(u.searchParams.get("page") ?? 1);
  return json({ data: [{ id: p }], links: { next: p < 3 ? `x?page=${p + 1}` : null } });
};
const opts = { kode: "SMR", mulai: "2021-11-30", selesai: "2022-01-01" };

test("requestKey stabil terhadap urutan parameter", () => {
  expect(requestKey("/a", { b: 1, a: 2 })).toBe(requestKey("/a", { a: 2, b: 1 }));
  expect(requestKey("/a", { a: 1 })).not.toBe(requestKey("/b", { a: 1 }));
});

test("tarikSnapshot mengikuti links.next dan berhenti di null", async () => {
  const s = siapkan(tiga);
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  expect(r).toEqual({ var: 3 });
  expect((s.db.prepare("select count(*) c from magma_snapshot").get() as { c: number }).c).toBe(3);
});

test("tarik ulang menimpa record dengan request_key sama", async () => {
  const s = siapkan(tiga);
  await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  const a = s.db.prepare("select retrieved_at r from magma_snapshot order by id limit 1").get() as { r: string };
  await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  const b = s.db.prepare("select retrieved_at r from magma_snapshot order by id limit 1").get() as { r: string };
  expect((s.db.prepare("select count(*) c from magma_snapshot").get() as { c: number }).c).toBe(3);
  expect(b.r > a.r).toBe(true);
});

test("press: tarik daftar lalu detail per route", async () => {
  const s = siapkan((u) =>
    u.pathname.endsWith("/press-release") ? json({ data: [{ route: "r1" }], links: { next: null } }) : json({ data: { isi: "<p>x</p>" } }),
  );
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["press"], jam: s.j.jam });
  expect(r.press).toBe(1);
  expect((s.db.prepare("select count(*) c from magma_snapshot where endpoint = '/v2/press-release/r1'").get() as { c: number }).c).toBe(1);
});

test("ambilStatusTerkini: lewat TTL kedaluwarsa; tidak aktif -> pembaruanTersedia false", async () => {
  const s = siapkan(() => json({ data: [{ code: "SMR", status: 2 }] }));
  expect(ambilStatusTerkini(s.db, "SMR", 10, s.j.jam).data).toBeNull();
  await perbaruiStatus(s.client, s.db, s.j.jam);
  const baru = ambilStatusTerkini(s.db, "SMR", 10, s.j.jam);
  expect(baru.data).toEqual({ code: "SMR", status: 2 });
  expect(baru.kedaluwarsa).toBe(false);
  expect(baru.pembaruanTersedia).toBe(true);
  s.j.majukan(11 * 60_000);
  expect(ambilStatusTerkini(s.db, "SMR", 10, s.j.jam).kedaluwarsa).toBe(true);
  s.client.tokenManager.tandaiTidakAktif();
  expect(ambilStatusTerkini(s.db, "SMR", 10, s.j.jam).pembaruanTersedia).toBe(false);
});

test("CLI: snapshot mencetak tabel dan peringatan 0 record; magma:status tanpa kredensial tidak crash", async () => {
  const s = siapkan((u) => (u.pathname.includes("/ven/") ? json({ data: [], links: { next: null } }) : tiga(u)));
  const keluar: string[] = [];
  const k = { config: { magma: config, statusTtlMenit: 10 } as never, jam: s.j.jam, fetch: s.f as unknown as typeof fetch, db: () => s.db, cetak: (t: string) => keluar.push(t) };
  expect(await main(["snapshot", "--kode", "SMR", "--mulai", "2021-11-30", "--selesai", "2022-01-01", "--jenis", "var,ven"], k)).toBe(0);
  expect(keluar.join("\n")).toContain("0 record VEN untuk SMR pada rentang ini");
  keluar.length = 0;
  const k2 = { ...k, config: { magma: { baseUrl: "x" }, statusTtlMenit: 10 } as never };
  expect(await main(["magma:status"], k2)).toBe(0);
  expect(keluar.join("\n")).toContain("kredensial MAGMA belum diisi");
  keluar.length = 0;
  expect(await main(["snapshot:list", "--kode", "SMR"], k)).toBe(0);
  const key = (s.db.prepare("select request_key k from magma_snapshot limit 1").get() as { k: string }).k;
  keluar.length = 0;
  await main(["snapshot:show", "--key", key], k);
  expect(JSON.parse(keluar[0]!)).toBeTruthy();
});

type Gagal = { jenis: string; path: string; page?: number; status: number };
const rusakHal2 = (u: URL) => (Number(u.searchParams.get("page") ?? 1) === 2 ? new Response("err", { status: 500 }) : tiga(u));

test("halaman 2 membalas 500: padaGagal dipanggil dan hitungan parsial tetap", async () => {
  const s = siapkan(rusakHal2);
  const gagal: Gagal[] = [];
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam, padaGagal: (i: Gagal) => gagal.push(i) });
  expect(r).toEqual({ var: 1 });
  expect(gagal).toEqual([{ jenis: "var", path: "/v2/volcano/var/filter", page: 2, status: 500 }]);
});

test("respons 2xx lama tidak ditimpa tarik ulang yang membalas 500; kegagalan baru tetap tercatat bila belum ada", async () => {
  let rusak = false;
  const s = siapkan((u) => (rusak ? new Response("err", { status: 500 }) : tiga(u)));
  await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  const sebelum = s.db.prepare("select * from magma_snapshot order by id").all();
  s.j.majukan(3_600_000);
  rusak = true;
  await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  expect(s.db.prepare("select * from magma_snapshot order by id").all()).toEqual(sebelum);
  const baru = siapkan(() => new Response("err", { status: 500 }));
  await tarikSnapshot(baru.client, baru.db, { ...opts, jenis: ["var"], jam: baru.j.jam });
  expect((baru.db.prepare("select http_status h from magma_snapshot").get() as { h: number }).h).toBe(500);
});

test("jenis lain tetap ditarik setelah satu jenis gagal; press gagal juga dilaporkan", async () => {
  const s = siapkan((u) =>
    u.pathname.includes("/var/") ? new Response("err", { status: 500 }) : u.pathname.endsWith("/press-release") ? new Response("err", { status: 503 }) : tiga(u),
  );
  const gagal: Gagal[] = [];
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var", "ven", "press"], jam: s.j.jam, padaGagal: (i: Gagal) => gagal.push(i) });
  expect(r.ven).toBe(3);
  expect(gagal.map((g) => [g.jenis, g.status])).toEqual([["var", 500], ["press", 503]]);
});

test("CLI: kegagalan dicetak, tanpa peringatan 0 record untuk jenis gagal, exit 1; snapshot:list menampilkan http_status", async () => {
  const s = siapkan((u) => (u.pathname.includes("/var/") ? new Response("err", { status: 500 }) : tiga(u)));
  const keluar: string[] = [];
  const k = { config: { magma: config, statusTtlMenit: 10 } as never, jam: s.j.jam, fetch: s.f as unknown as typeof fetch, db: () => s.db, cetak: (t: string) => keluar.push(t) };
  expect(await main(["snapshot", "--kode", "SMR", "--mulai", "2021-11-30", "--selesai", "2022-01-01", "--jenis", "var,ven"], k)).toBe(1);
  const teks = keluar.join("\n");
  expect(teks).toContain("GAGAL: VAR halaman 1 → HTTP 500");
  expect(teks).not.toContain("0 record VAR");
  expect(teks).toContain("ven\t3");
  keluar.length = 0;
  await main(["snapshot:list", "--kode", "SMR"], k);
  expect(keluar.join("\n")).toMatch(/\t500\t/);
});

const laravel = (total: number) => (u: URL) => {
  const p = Number(u.searchParams.get("page") ?? 1);
  return json({ current_page: p, last_page: total, total, per_page: 1, next_page_url: p < total ? `x?page=${p + 1}` : null, prev_page_url: null, data: [{ id: p }] });
};

test("paginator Laravel polos (tanpa links) ditarik semua halaman", async () => {
  const s = siapkan(laravel(3));
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  expect(r).toEqual({ var: 3 });
  expect((s.db.prepare("select count(*) c from magma_snapshot").get() as { c: number }).c).toBe(3);
});

test("format links.next + meta (VEN) tetap benar", async () => {
  const s = siapkan((u) => {
    const p = Number(u.searchParams.get("page") ?? 1);
    return json({ data: [{ id: p }], links: { next: p < 3 ? "x" : null }, meta: { current_page: p, last_page: 3, total: 3 } });
  });
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["ven"], jam: s.j.jam });
  expect(r).toEqual({ ven: 3 });
});

test("hanya meta (tanpa links.next) lanjut selama current_page < last_page", async () => {
  const s = siapkan((u) => {
    const p = Number(u.searchParams.get("page") ?? 1);
    return json({ data: [{ id: p }], meta: { current_page: p, last_page: 3 } });
  });
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["vona"], jam: s.j.jam });
  expect(r).toEqual({ vona: 3 });
});

test("halaman terakhir berhenti (1 halaman, tidak ada permintaan tambahan)", async () => {
  const s = siapkan(laravel(1));
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam });
  expect(r).toEqual({ var: 1 });
  expect((s.db.prepare("select count(*) c from magma_snapshot").get() as { c: number }).c).toBe(1);
});

test("daftar siaran pers juga mengikuti paginator Laravel polos", async () => {
  const s = siapkan((u) => {
    if (!u.pathname.endsWith("/press-release")) return json({ data: {} });
    const p = Number(u.searchParams.get("page") ?? 1);
    return json({ current_page: p, last_page: 2, next_page_url: p < 2 ? "x" : null, data: [{ route: `r${p}` }] });
  });
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["press"], jam: s.j.jam });
  expect(r.press).toBe(2);
});

test("batas pengaman 200 halaman melapor lewat padaGagal", async () => {
  const s = siapkan((u) => json({ data: [{ id: 1 }], next_page_url: "x", current_page: Number(u.searchParams.get("page")), last_page: 9999 }));
  const gagal: { status: number; page?: number }[] = [];
  const r = await tarikSnapshot(s.client, s.db, { ...opts, jenis: ["var"], jam: s.j.jam, padaGagal: (i) => gagal.push(i) });
  expect(r.var).toBe(200);
  expect(gagal.length).toBe(1);
});

test("adaHalamanBerikutnya", () => {
  expect(adaHalamanBerikutnya(null)).toBe(false);
  expect(adaHalamanBerikutnya("teks")).toBe(false);
  expect(adaHalamanBerikutnya({})).toBe(false);
  expect(adaHalamanBerikutnya({ links: { next: "x" } })).toBe(true);
  expect(adaHalamanBerikutnya({ links: { next: "" } })).toBe(false);
  expect(adaHalamanBerikutnya({ links: { next: null } })).toBe(false);
  expect(adaHalamanBerikutnya({ next_page_url: "x" })).toBe(true);
  expect(adaHalamanBerikutnya({ next_page_url: null, current_page: 10, last_page: 10 })).toBe(false);
  expect(adaHalamanBerikutnya({ current_page: 1, last_page: 10 })).toBe(true);
  expect(adaHalamanBerikutnya({ meta: { current_page: 1, last_page: 2 } })).toBe(true);
  expect(adaHalamanBerikutnya({ meta: { current_page: 2, last_page: 2 } })).toBe(false);
});

test("CLI: magma:status setelah token kedaluwarsa tidak crash; magma:reset-tidak-aktif tidak login dan menghormati penjaga 60 menit", async () => {
  const s = siapkan(() => json({}));
  const keluar: string[] = [];
  const k = { config: { magma: config, statusTtlMenit: 10 } as never, jam: s.j.jam, fetch: s.f as unknown as typeof fetch, db: () => s.db, cetak: (t: string) => keluar.push(t) };
  s.db.prepare("insert into magma_token (id, token, expired_at, last_login_at, last_login_ok) values (1, 'lama', '2026-12-10 00:00:00', '2026-12-11T09:30:00.000Z', 1)").run();
  await expect(s.client.get("/v2/x")).rejects.toThrow("kedaluwarsa");
  expect(await main(["magma:status"], k)).toBe(0);
  expect(keluar.join("\n")).toContain('"tidakAktif": true');
  keluar.length = 0;
  const panggilanSebelum = s.f.mock.calls.length;
  expect(await main(["magma:reset-tidak-aktif"], k)).toBe(0);
  expect(s.f.mock.calls.length).toBe(panggilanSebelum);
  const st = s.client.tokenManager.status();
  expect(st).toMatchObject({ tidakAktif: false, adaToken: false, loginTerakhir: "2026-12-11T09:30:00.000Z" });
  await expect(s.client.get("/v2/x")).rejects.toThrow("60 menit");
  expect(s.f.mock.calls.length).toBe(panggilanSebelum);
});
