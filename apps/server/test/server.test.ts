import { afterEach, describe, expect, test } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Writable } from "node:stream";
import { io as klien, type Socket } from "socket.io-client";
import type { Butir, Skenario } from "@rewindu/shared";
import { loadConfig } from "../src/config.js";
import { openDb, type Db } from "../src/db/index.js";
import type { Jam } from "../src/jam.js";
import { buatKodeAkses, cabutKodeAkses } from "../src/auth/kode-akses.js";
import { terbitkan } from "../src/scenario/terbit.js";
import { buildServer } from "../src/server.js";

const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "Laporan" };
const W = "2021-12-04T07:50:00Z";
const butir = (p: Partial<Butir> & Pick<Butir, "id" | "jenis">): Butir =>
  ({ teks: `teks ${p.id}`, sumber, diketahuiPada: "2021-12-04T05:00:00Z", jenisWaktu: "terbit", ...p }) as Butir;

const tahapDasar = {
  waktu: W, tokoh: "Bu Sari", lokasi: { nama: "Desa X", lon: 112.9, lat: -8.1 },
  kamera: { zoom: 10, pitch: 60, bearing: 0 }, timerDetik: 30, lapisan: [], pertanyaanDiskusi: [],
};
const skenario: Skenario = {
  id: "semeru-uji", versi: "1",
  gunung: { kode: "SMR", nama: "Semeru", lon: 112.92, lat: -8.11 },
  tanggalKejadian: "4 Des 2021", zonaWaktu: "Asia/Jakarta", batasRekonstruksi: "2021-12-04T16:59:59Z",
  tahap: [
    { ...tahapDasar, id: "t0", judul: "Pembuka", butir: [], panduan: [] }, // tahap 0 = pembuka tanpa voting (plan.md, review akhir kedua I-B)
    {
      ...tahapDasar, id: "t1", judul: "Tahap Satu", pertanyaan: "Apa yang dilakukan?",
      pilihan: [{ id: "A", teks: "Pilihan A" }, { id: "B", teks: "Pilihan B" }],
      butir: [
        butir({ id: "p1", jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:40:00Z", diketahuiPada: "2021-12-04T10:00:00Z" }),
        butir({ id: "i1", jenis: "info_saat_itu" }),
        butir({ id: "r1", jenis: "rekomendasi", teks: "REKOMENDASI-RESMI", diketahuiPada: "2021-12-04T03:00:00Z" }),
      ],
      panduan: [butir({ id: "g1", jenis: "info_saat_itu", teks: "PANDUAN-RESMI" })],
    },
    { ...tahapDasar, id: "t2", judul: "Tahap Dua", butir: [], panduan: [] },
  ],
  debrief: {
    butir: [butir({ id: "k1", jenis: "terbit_kemudian", teks: "RAHASIA-KEMUDIAN", diketahuiPada: "2021-12-06T00:00:00Z" })],
    lapisan: [], pertanyaanDiskusi: ["Apa pelajarannya?"],
  },
  lapisanPeta: [], konflikSumber: [], atribusiPeta: [],
};

function jamPalsu() {
  const j = { t: Date.parse("2026-12-10T00:00:00Z"), now: () => new Date(j.t), sleep: async () => {} } as Jam & { t: number };
  return j;
}

type Rekam = { events: { ev: string; data: any }[]; socket: Socket; tunggu(ev: string, pred?: (d: any) => boolean, ms?: number): Promise<any>; semua(ev: string): any[] };

function rekam(socket: Socket): Rekam {
  const r: Rekam = {
    events: [], socket,
    semua: (ev) => r.events.filter((e) => e.ev === ev).map((e) => e.data),
    tunggu(ev, pred = () => true, ms = 4000) {
      return new Promise((resolve, reject) => {
        const cari = () => r.events.find((e) => e.ev === ev && pred(e.data));
        const ada = cari();
        if (ada) return resolve(ada.data);
        const t0 = Date.now();
        const iv = setInterval(() => {
          const f = cari();
          if (f) { clearInterval(iv); resolve(f.data); }
          else if (Date.now() - t0 > ms) { clearInterval(iv); reject(new Error(`timeout menunggu ${ev}; ada: ${r.events.map((e) => e.ev + ":" + (e.data?.fase ?? e.data?.pesan ?? "")).join(",")}`)); }
        }, 10);
      });
    },
  };
  socket.onAny((ev, data) => r.events.push({ ev, data }));
  return r;
}

const soket: Socket[] = [];
const tutups: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const s of soket.splice(0)) s.close();
  for (const t of tutups.splice(0)) await t();
});

async function mulai(opsi: { db?: Db; jam?: ReturnType<typeof jamPalsu>; env?: Record<string, string>; magma?: any; dir?: string; log?: Writable; dirWeb?: string } = {}) {
  const dir = opsi.dir ?? mkdtempSync(join(tmpdir(), "rewindu-sk-"));
  if (!opsi.dir) writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(skenario));
  const db = opsi.db ?? openDb(":memory:");
  const jam = opsi.jam ?? jamPalsu();
  const config = loadConfig({ SCENARIO_DIR: dir, TILES_DIR: join(dir, "tiles"), ...opsi.env });
  const srv = await buildServer({ config, db, jam, magma: opsi.magma, dirWeb: opsi.dirWeb, log: opsi.log ? { stream: opsi.log, level: "info" } : { level: "silent" } });
  await srv.app.listen({ port: 0, host: "127.0.0.1" });
  const port = (srv.app.server.address() as { port: number }).port;
  tutups.push(() => srv.tutup());
  return { ...srv, db, jam, dir, config, base: `http://127.0.0.1:${port}` };
}
type Srv = Awaited<ReturnType<typeof mulai>>;

async function siapkanFasil(s: Srv) {
  terbitkan(s.db, s.dir, "semeru-uji");
  const { kode } = buatKodeAkses(s.db, "uji", 7, s.jam);
  const r = await fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) });
  expect(r.status).toBe(200);
  const cookie = r.headers.get("set-cookie")!.split(";")[0]!;
  return { cookie, kode };
}
async function buatSesi(s: Srv, cookie: string, scenarioId = "semeru-uji") {
  const r = await fetch(`${s.base}/api/fasil/sessions`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ scenarioId }) });
  expect(r.status).toBe(200);
  return (await r.json()) as { sessionId: string; roomCode: string; joinUrl: string };
}
function sambung(base: string, auth: object, headers?: Record<string, string>): Rekam {
  const s = klien(base, { autoConnect: false, transports: ["websocket"], auth, extraHeaders: headers, reconnection: false });
  soket.push(s);
  const r = rekam(s);
  s.connect();
  return r;
}
const fasilSock = (s: Srv, cookie: string, sessionId: string) => sambung(s.base, { peran: "fasil", sessionId }, { cookie });
const pesertaSock = (s: Srv, roomCode: string, deviceId: string) => sambung(s.base, { peran: "peserta", roomCode, deviceId });

async function kirimFasil(f: Rekam, aksi: string, fase: string, tahapIndex?: number) {
  await new Promise((r) => setTimeout(r, 210)); // fasilitator manusia: di bawah batas 5 event/detik
  f.socket.emit(`fasil:${aksi}`, {});
  // tahapIndex (T06d): cocokkan juga indeks tahap, supaya status lama dengan fase sama tidak dianggap jawaban.
  await f.tunggu("sesi:status", (d) => d.fase === fase && (tahapIndex === undefined || d.tahapIndex === tahapIndex));
}
async function keVoting(f: Rekam) {
  await kirimFasil(f, "mulai", "pembuka");
  await kirimFasil(f, "tahapBerikutnya", "pengantar", 1); // T06d: dari pembuka langsung ke pengantar tahap 1 (voting pertama)
  await kirimFasil(f, "bukaVoting", "voting");
}

describe("alur dan keamanan peran", () => {
  test("alur: fasil buat sesi, 3 peserta gabung, voting, kunci timer, hasil, rekomendasi", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode, joinUrl } = await buatSesi(s, cookie);
    expect(roomCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    expect(joinUrl).toBe(`${s.base}/j/${roomCode}`);
    const f = fasilSock(s, cookie, sessionId);
    const ps = ["d1", "d2", "d3"].map((d) => pesertaSock(s, roomCode, `device-${d}-xxxxxxxx`));
    for (const p of ps) { await p.tunggu("sesi:status"); p.socket.emit("peserta:gabung", { peran: "warga" }); }
    await f.tunggu("sesi:jumlah", (d) => d.total === 3);
    await keVoting(f);
    const st = await ps[0]!.tunggu("sesi:status", (d) => d.fase === "voting");
    expect(st.batasWaktu).toBe(new Date(s.jam.t + 30_000).toISOString());
    ps[0]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    ps[1]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    ps[2]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "B" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 3 && d.total === 3);
    // timer server: jam dimajukan, interval 1 detik mengunci
    s.jam.t += 30_000;
    await f.tunggu("sesi:status", (d) => d.fase === "terkunci");
    await ps[0]!.tunggu("sesi:status", (d) => d.fase === "terkunci");
    await kirimFasil(f, "bukaHasil", "hasil");
    // T14e: sesi:hasil juga datang selama voting; tunggu hitungan akhir.
    const h = await f.tunggu("sesi:hasil", (d) => d.perPilihan.A?.warga === 2 && d.perPilihan.B?.warga === 1);
    expect(h.perPilihan.A.warga).toBe(2);
    expect(h.perPilihan.B.warga).toBe(1);
    await kirimFasil(f, "bukaRekomendasi", "rekomendasi");
    const p0 = await ps[0]!.tunggu("sesi:status", (d) => d.fase === "rekomendasi");
    expect(p0.rekomendasi.teks).toBe("REKOMENDASI-RESMI");
    expect(p0.pilihanSaya).toBe("A");
    expect(p0.panduan).toBeUndefined();
    await kirimFasil(f, "bukaPanduan", "panduan");
    const p1 = await ps[0]!.tunggu("sesi:status", (d) => d.fase === "panduan");
    expect(p1.panduan[0].teks).toBe("PANDUAN-RESMI");
  });

  test("sesi:hasil ke fasil menggabungkan peran < 3 peserta ke peran_lain dan tidak memuat nama peran kecil (T06b)", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const peran = ["warga", "warga", "warga", "guru", "pelajar", "pelajar"];
    const ps = peran.map((_, i) => pesertaSock(s, roomCode, `device-privasi-${i}-xxxx`));
    for (const [i, p] of ps.entries()) { await p.tunggu("sesi:status"); p.socket.emit("peserta:gabung", { peran: peran[i] }); }
    await f.tunggu("sesi:jumlah", (d) => d.total === 6);
    await keVoting(f);
    ps[0]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    ps[3]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "B" });
    ps[4]!.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "B" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 3);
    await kirimFasil(f, "kunci", "terkunci");
    await kirimFasil(f, "bukaHasil", "hasil");
    // T14e: sesi:hasil juga datang selama voting; tunggu hitungan akhir.
    const h = await f.tunggu("sesi:hasil", (d) => d.perPilihan.A?.warga === 1 && d.perPilihan.B?.peran_lain === 2);
    expect(h.perPilihan.A).toEqual({ warga: 1, peran_lain: 0 });
    expect(h.perPilihan.B).toEqual({ warga: 0, peran_lain: 2 });
    expect(h.tidakMenjawab).toEqual({ warga: 2, peran_lain: 1 });
    for (const hasil of f.semua("sesi:hasil")) {
      const t = JSON.stringify(hasil);
      expect(t).not.toContain("guru");
      expect(t).not.toContain("pelajar");
    }
  });

  test("peserta mengirim fasil:kunci → galat, status tidak berubah", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-aaaaaaaa");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    p.socket.emit("fasil:kunci", {});
    await p.tunggu("galat");
    expect(s.app.server.listening).toBe(true);
    expect((await fetch(`${s.base}/api/join/${roomCode}`).then((r) => r.json())).ada).toBe(true);
    expect(s.db.prepare("select phase from session where id = ?").get(sessionId)).toEqual({ phase: "voting" });
  });

  test("payload pilih tidak valid ditolak tanpa mengubah suara", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-bbbbbbbb");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    for (const bad of [{ tahapIndex: "0", optionId: "A" }, { tahapIndex: 1, optionId: "ZZ" }, { tahapIndex: 7, optionId: "A" }, { tahapIndex: 0 }, null, "x"]) {
      p.socket.emit("peserta:pilih", bad);
      await new Promise((r) => setTimeout(r, 220)); // di bawah batas 5 event/detik
    }
    expect(p.semua("galat").length).toBe(6);
    expect((s.db.prepare("select count(*) as n from vote").get() as { n: number }).n).toBe(0);
  });

  test("putus-sambung dengan deviceId sama tidak menggandakan suara", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-cccccccc");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "guru" });
    await keVoting(f);
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 1);
    p.socket.close();
    const p2 = pesertaSock(s, roomCode, "device-cccccccc");
    const st = await p2.tunggu("sesi:status", (d) => d.fase === "voting");
    expect(st.pilihanSaya).toBe("A");
    expect(st.peran).toBe("guru");
    p2.socket.emit("peserta:gabung", { peran: "guru" });
    p2.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "B" });
    await new Promise((r) => setTimeout(r, 300));
    expect((s.db.prepare("select count(*) as n from participant").get() as { n: number }).n).toBe(1);
    expect(s.db.prepare("select count(*) as n, min(option_id) as o from vote").get()).toEqual({ n: 1, o: "B" });
  });

  test("T14e (keputusan ketua tim 13 Des, menggantikan FR-006): selama voting, fasil menerima hitungan per pilihan secara langsung; peserta tidak", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-dddddddd");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 1);
    const h = await f.tunggu("sesi:hasil", (d) => Object.values(d.perPilihan?.A ?? {}).some((n) => n === 1));
    expect(h.perPilihan.A).toBeDefined();
    expect(f.semua("sesi:jumlah").at(-1)).toEqual({ menjawab: 1, total: 1 });
    expect(p.semua("sesi:hasil")).toHaveLength(0); // ponsel peserta tetap tidak menerima distribusi
    const semuaJson = JSON.stringify(p.events.filter((e) => e.ev === "sesi:status"));
    expect(semuaJson).not.toContain("perPilihan");
  });

  test("T14f: linimasa fasil hanya memuat waktu tahap voting yang sudah dicapai (tanpa tahap mendatang)", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await kirimFasil(f, "mulai", "pembuka");
    expect(f.semua("sesi:status").at(-1).linimasa).toEqual([]);
    await kirimFasil(f, "tahapBerikutnya", "pengantar", 1);
    const st = f.semua("sesi:status").at(-1);
    expect(st.linimasa).toEqual([st.tahap.waktu]);
  });

  test("60 peserta dari IP yang sama bisa gabung", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    for (let i = 0; i < 60; i++) {
      const r = await fetch(`${s.base}/api/join/${roomCode}`);
      expect(r.status).toBe(200);
    }
    const ps = Array.from({ length: 60 }, (_, i) => pesertaSock(s, roomCode, `device-${String(i).padStart(3, "0")}-zzzz`));
    for (const p of ps) await p.tunggu("sesi:status");
    for (const p of ps) p.socket.emit("peserta:gabung", { peran: "warga" });
    await f.tunggu("sesi:jumlah", (d) => d.total === 60, 8000);
    for (const p of ps) expect(p.semua("galat")).toHaveLength(0);
  }, 20000);

  test("peserta yang gabung saat fase hasil tidak bisa memilih tahap itu", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await keVoting(f);
    await kirimFasil(f, "kunci", "terkunci");
    await kirimFasil(f, "bukaHasil", "hasil");
    const p = pesertaSock(s, roomCode, "device-eeeeeeee");
    const st = await p.tunggu("sesi:status", (d) => d.fase === "hasil");
    expect(st.pilihanSaya).toBeNull();
    p.socket.emit("peserta:gabung", { peran: "pelajar" });
    await p.tunggu("sesi:status", (d) => d.peran === "pelajar");
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await p.tunggu("galat");
    expect((s.db.prepare("select count(*) as n from vote").get() as { n: number }).n).toBe(0);
  });

  test("server dibangun ulang di db yang sama → klien tersambung lagi menerima fase dan batasWaktu yang sama", async () => {
    const dirDb = mkdtempSync(join(tmpdir(), "rewindu-db-"));
    const jam = jamPalsu();
    const s1 = await mulai({ db: openDb(join(dirDb, "app.db")), jam });
    const { cookie } = await siapkanFasil(s1);
    const { sessionId, roomCode } = await buatSesi(s1, cookie);
    const f = fasilSock(s1, cookie, sessionId);
    const p = pesertaSock(s1, roomCode, "device-ffffffff");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "B" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 1);
    const sebelum = await p.tunggu("sesi:status", (d) => d.fase === "voting");
    await s1.tutup();
    jam.t += 5_000;
    const s2 = await mulai({ db: openDb(join(dirDb, "app.db")), jam, dir: s1.dir });
    const p2 = pesertaSock(s2, roomCode, "device-ffffffff");
    const sesudah = await p2.tunggu("sesi:status");
    expect(sesudah.fase).toBe("voting");
    expect(sesudah.batasWaktu).toBe(sebelum.batasWaktu);
    expect(sesudah.pilihanSaya).toBe("B");
    const f2 = fasilSock(s2, cookie, sessionId);
    const sf = await f2.tunggu("sesi:status");
    expect(sf.fase).toBe("voting");
    expect(sf.batasWaktu).toBe(sebelum.batasWaktu);
    await f2.tunggu("sesi:jumlah", (d) => d.menjawab === 1 && d.total === 1);
  });
});

describe("REST dan konfigurasi", () => {
  test("tanpa kredensial MAGMA, server tetap start dan /api/status-terkini menyatakan pembaruan tidak tersedia", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const r = await fetch(`${s.base}/api/status-terkini/SMR`, { headers: { cookie } });
    expect(r.status).toBe(200);
    const j = (await r.json()) as { pembaruanTersedia: boolean; data: unknown; kedaluwarsa: boolean };
    expect(j.pembaruanTersedia).toBe(false);
    expect(j.data).toBeNull();
    expect(j.kedaluwarsa).toBe(true);
    expect((await fetch(`${s.base}/api/status-terkini/SMR`)).status).toBe(401);
  });

  test("/api/status-terkini tidak pernah memanggil MAGMA atau login", async () => {
    let dipanggil = 0;
    const magma = { get: async () => { dipanggil++; throw new Error("tidak boleh"); }, tokenManager: { tokenAktif: async () => { dipanggil++; return "x"; } } };
    const s = await mulai({ magma, env: { MAGMA_APP_ID: "id-rahasia", MAGMA_SECRET_KEY: "kunci-rahasia" } });
    const { cookie } = await siapkanFasil(s);
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${s.base}/api/status-terkini/SMR`, { headers: { cookie } });
      expect(r.status).toBe(200);
    }
    expect(dipanggil).toBe(0);
  });

  test("cookie fasil tanpa Secure pada http", async () => {
    const s = await mulai();
    terbitkan(s.db, s.dir, "semeru-uji");
    const { kode } = buatKodeAkses(s.db, "uji", 7, s.jam);
    const r = await fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) });
    const c = r.headers.get("set-cookie")!;
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=Strict/i);
    expect(c).not.toMatch(/Secure/i);
    expect(c).toMatch(/Max-Age=28800/);
  });

  test("login: kode salah 401, 5/menit/IP lalu 429, route fasil tanpa cookie 401", async () => {
    const s = await mulai();
    const post = (kode: string) => fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) });
    for (let i = 0; i < 5; i++) expect((await post("SALAHSALAH")).status).toBe(401);
    expect((await post("SALAHSALAH")).status).toBe(429);
    for (const [m, p] of [["GET", "/api/fasil/scenarios"], ["POST", "/api/fasil/sessions"], ["GET", "/api/fasil/sessions/x/export.csv"], ["GET", "/api/fasil/sessions/x/export.json"]] as const) {
      expect((await fetch(`${s.base}${p}`, { method: m })).status).toBe(401);
    }
  });

  test("hanya skenario terbit yang terdaftar dan bisa dipakai membuat sesi", async () => {
    const s = await mulai();
    const { kode } = buatKodeAkses(s.db, "uji", 7, s.jam);
    const r = await fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) });
    const cookie = r.headers.get("set-cookie")!.split(";")[0]!;
    expect(await fetch(`${s.base}/api/fasil/scenarios`, { headers: { cookie } }).then((x) => x.json())).toEqual([]);
    const bikin = await fetch(`${s.base}/api/fasil/sessions`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ scenarioId: "semeru-uji" }) });
    expect(bikin.status).toBe(404);
    terbitkan(s.db, s.dir, "semeru-uji");
    const daftar = (await fetch(`${s.base}/api/fasil/scenarios`, { headers: { cookie } }).then((x) => x.json())) as { id: string; zonaWaktu?: string }[];
    expect(daftar.map((d) => d.id)).toEqual(["semeru-uji"]);
    expect(daftar[0]!.zonaWaktu).toBe(skenario.zonaWaktu);
    expect((await fetch(`${s.base}/api/fasil/sessions`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ scenarioId: 5 }) })).status).toBe(400);
  });

  test("I-C: satu berkas skenario ber-url rusak tidak mematikan daftar skenario fasilitator", async () => {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-sk-"));
    writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(skenario));
    const rusak = structuredClone(skenario);
    rusak.id = "rusak";
    rusak.tahap[1]!.butir[0]!.sumber = { ...sumber, url: "esdm.go.id/x" } as Butir["sumber"];
    writeFileSync(join(dir, "rusak.json"), JSON.stringify(rusak));
    const s = await mulai({ dir });
    const { cookie } = await siapkanFasil(s);
    const r = await fetch(`${s.base}/api/fasil/scenarios`, { headers: { cookie } });
    expect(r.status).toBe(200);
    expect(((await r.json()) as { id: string }[]).map((d) => d.id)).toEqual(["semeru-uji"]);
    expect(terbitkan(s.db, dir, "rusak").ok).toBe(false);
  });

  test("kode akses dicabut → cookie lama ditolak di REST dan socket", async () => {
    const s = await mulai();
    const { cookie, kode } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const id = (s.db.prepare("select id from facilitator_code").get() as { id: number }).id;
    expect(kode).toBeTruthy();
    cabutKodeAkses(s.db, id, s.jam);
    expect((await fetch(`${s.base}/api/fasil/scenarios`, { headers: { cookie } })).status).toBe(401);
    const f = fasilSock(s, cookie, sessionId);
    await new Promise<void>((res) => f.socket.once("connect_error", () => res()));
    expect(f.socket.connected).toBe(false);
  });

  test("/api/join: ada hanya untuk ruang yang ada dan terbuka", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    expect(await fetch(`${s.base}/api/join/XXXXXX`).then((r) => r.text())).toBe('{"ada":false}');
    expect(await fetch(`${s.base}/api/join/${roomCode}`).then((r) => r.json())).toEqual({ ada: true, tanggalKejadian: "4 Des 2021", zonaWaktu: "Asia/Jakarta" });
    s.db.prepare("update session set phase='ditutup', closed_at='x' where id = ?").run(sessionId);
    // ruang tertutup: hanya penanda, tanpa data lain
    expect(await fetch(`${s.base}/api/join/${roomCode}`).then((r) => r.text())).toBe('{"ada":false,"ditutup":true}');
  });

  test("ekspor csv dan json hanya untuk fasil", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-gggggggg");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 1);
    const csv = await fetch(`${s.base}/api/fasil/sessions/${sessionId}/export.csv`, { headers: { cookie } });
    expect(csv.headers.get("content-type")).toMatch(/text\/csv/);
    const teks = await csv.text();
    expect(teks.split("\n")[0]).toBe("tahap,judul,pilihan,teks_pilihan,peran,jumlah");
    expect(teks).toContain("Peran lain,1"); // satu warga < 3 peserta: digabung (T06b)
    expect(teks).not.toContain("Warga");
    expect(teks).not.toContain("device-gggggggg");
    const js = (await fetch(`${s.base}/api/fasil/sessions/${sessionId}/export.json`, { headers: { cookie } }).then((r) => r.json())) as { kodeRuang: string };
    expect(js.kodeRuang).toBe(roomCode);
    expect((await fetch(`${s.base}/api/fasil/sessions/tidak-ada/export.csv`, { headers: { cookie } })).status).toBe(404);
  });

  test("header CSP dan batas body 16 KB", async () => {
    const s = await mulai();
    const r = await fetch(`${s.base}/api/join/XXXXXX`);
    const csp = r.headers.get("content-security-policy")!;
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).toContain("img-src 'self' data: blob:");
    const besar = await fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: "x".repeat(20_000) }) });
    expect(besar.status).toBe(413);
  });

  test("logger menyamarkan cookie, token, secret_key, app_id", async () => {
    let log = "";
    const stream = new Writable({ write(c, _e, cb) { log += c.toString(); cb(); } });
    const s = await mulai({ log: stream });
    s.app.log.info({ req: { headers: { cookie: "rewindu_fasil=COOKIE-RAHASIA", authorization: "Bearer BEARER-RAHASIA" } }, magma: { secret_key: "SECRET-RAHASIA", token: "TOKEN-RAHASIA", app_id: "APPID-RAHASIA" } }, "uji redaksi");
    await new Promise((r) => setTimeout(r, 50));
    expect(log).toContain("uji redaksi");
    for (const v of ["COOKIE-RAHASIA", "BEARER-RAHASIA", "SECRET-RAHASIA", "TOKEN-RAHASIA", "APPID-RAHASIA"]) expect(log).not.toContain(v);
  });

  test("m8: log permintaan tidak mencatat IP, port, atau x-forwarded-for", async () => {
    let log = "";
    const stream = new Writable({ write(c, _e, cb) { log += c.toString(); cb(); } });
    const s = await mulai({ log: stream });
    await fetch(`${s.base}/api/health`, { headers: { "x-forwarded-for": "203.0.113.77" } });
    await fetch(`${s.base}/tidak-ada-rute`, { headers: { "x-forwarded-for": "203.0.113.77" } });
    await new Promise((r) => setTimeout(r, 50));
    expect(log).toContain('"method":"GET"');
    expect(log).not.toContain("remoteAddress");
    expect(log).not.toContain("remotePort");
    expect(log).not.toContain("203.0.113.77");
    // Baris "Server listening" memuat alamat server sendiri; baris permintaan tidak boleh memuat IP klien.
    const baris = log.split("\n").filter((l) => l.includes('"reqId"'));
    expect(baris.length).toBeGreaterThan(0);
    for (const l of baris) expect(l).not.toContain("127.0.0.1");
  });
});

describe("konten dan siklus hidup", () => {
  test("butir terbit_kemudian dan rekomendasi/panduan tidak bocor sebelum fasenya", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-hhhhhhhh");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    await kirimFasil(f, "kunci", "terkunci");
    await kirimFasil(f, "bukaHasil", "hasil");
    await p.tunggu("sesi:status", (d) => d.fase === "hasil");
    const pesertaSemua = JSON.stringify(p.events);
    expect(pesertaSemua).not.toContain("REKOMENDASI-RESMI");
    expect(pesertaSemua).not.toContain("PANDUAN-RESMI");
    expect(pesertaSemua).not.toContain("RAHASIA-KEMUDIAN");
    const sf = await f.tunggu("sesi:status", (d) => d.fase === "voting");
    expect(sf.konten.rekomendasi.teks).toBe("REKOMENDASI-RESMI");
    expect(sf.konten.panduan[0].teks).toBe("PANDUAN-RESMI");
    expect(JSON.stringify(f.events)).not.toContain("RAHASIA-KEMUDIAN");
    await kirimFasil(f, "bukaRekomendasi", "rekomendasi");
    await kirimFasil(f, "bukaPanduan", "panduan");
    await kirimFasil(f, "tahapBerikutnya", "pengantar");
    await kirimFasil(f, "tahapBerikutnya", "debrief");
    const d = await f.tunggu("sesi:status", (x) => x.fase === "debrief");
    expect(d.debrief.butir[0].teks).toBe("RAHASIA-KEMUDIAN");
    const pd = await p.tunggu("sesi:status", (x) => x.fase === "debrief");
    expect(pd.debrief.butir[0].teks).toBe("RAHASIA-KEMUDIAN");
  });

  test("T06d (m2): pembuka langsung ke pengantar tahap 1, tidak ada pengantar tahap 0, nomor tahap tidak bergeser; alur lengkap sampai debrief", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    await kirimFasil(f, "mulai", "pembuka", 0);
    await kirimFasil(f, "tahapBerikutnya", "pengantar", 1);
    for (const [aksi, fase] of [["bukaVoting", "voting"], ["kunci", "terkunci"], ["bukaHasil", "hasil"], ["bukaRekomendasi", "rekomendasi"], ["bukaPanduan", "panduan"]] as const) {
      await kirimFasil(f, aksi, fase, 1);
    }
    await kirimFasil(f, "tahapBerikutnya", "pengantar", 2); // tahap 2 tanpa pertanyaan
    await kirimFasil(f, "tahapBerikutnya", "debrief", 2);
    // urutan (fase, tahapIndex) yang pernah dikirim: pembuka hanya sekali, tidak pernah pengantar pada index 0
    const urut = f.semua("sesi:status").map((d) => `${d.fase}:${d.tahapIndex}`);
    expect(urut).not.toContain("pengantar:0");
    expect(urut.filter((u) => u.startsWith("pembuka")).every((u) => u === "pembuka:0")).toBe(true);
    expect(urut.indexOf("pembuka:0")).toBeLessThan(urut.indexOf("pengantar:1"));
    // transisi hanya maju: dari pengantar tahap 1 (bervoting) tahapBerikutnya ditolak
    expect(s.db.prepare("select phase, stage_index from session where id = ?").get(sessionId)).toEqual({ phase: "debrief", stage_index: 2 });
  });

  test("fasil:tutup dari fase voting, dan tutup() menghentikan timer", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await keVoting(f);
    await kirimFasil(f, "tutup", "ditutup");
    await s.tutup();
    expect(s.app.server.listening).toBe(false);
  });

  test("socket: lebih dari 5 event per detik per koneksi ditolak", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { roomCode } = await buatSesi(s, cookie);
    const p = pesertaSock(s, roomCode, "device-iiiiiiii");
    await p.tunggu("sesi:status");
    for (let i = 0; i < 15; i++) p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await new Promise((r) => setTimeout(r, 300));
    expect(p.semua("galat").some((g) => /terlalu/i.test(g.pesan))).toBe(true);
  });

  test("peserta dengan roomCode tidak dikenal atau deviceId buruk ditolak saat handshake", async () => {
    const s = await mulai();
    for (const auth of [{ peran: "peserta", roomCode: "XXXXXX", deviceId: "device-jjjjjjjj" }, { peran: "peserta" }, { peran: "lain" }, {}]) {
      const p = sambung(s.base, auth);
      await new Promise<void>((res) => p.socket.once("connect_error", () => res()));
      expect(p.socket.connected).toBe(false);
    }
  });
});

describe("rekomendasi di layar pembuka (T06b)", () => {
  const skBaru = (tahap0: Butir[], tahap1: Butir[]): Skenario => ({
    ...skenario,
    tahap: [
      { ...skenario.tahap[0]!, butir: tahap0 }, // tahap 0 = pembuka tanpa voting
      { ...skenario.tahap[2]!, waktu: "2021-12-04T09:00:00Z", butir: tahap1 },
    ],
  });
  async function pembuka(sk: Skenario) {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-sk-"));
    writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(sk));
    const s = await mulai({ dir });
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    await kirimFasil(f, "mulai", "pembuka");
    return { f, status: await f.tunggu("sesi:status", (d) => d.fase === "pembuka") };
  }

  test("di pembuka hanya rekomendasi yang diketahui pada jam tahap pembuka; yang terbit sesudahnya dan milik tahap berikutnya tidak terkirim", async () => {
    const { f, status } = await pembuka(skBaru(
      [
        butir({ id: "r-awal", jenis: "rekomendasi", teks: "REK-PEMBUKA-SAH", diketahuiPada: "2021-12-04T05:00:00Z" }),
        butir({ id: "r-nanti", jenis: "rekomendasi", teks: "REK-TERBIT-SETELAH-PEMBUKA", diketahuiPada: "2021-12-04T08:30:00Z" }),
      ],
      [butir({ id: "r2", jenis: "rekomendasi", teks: "REK-TAHAP-BERIKUTNYA", diketahuiPada: "2021-12-04T08:50:00Z" })],
    ));
    expect(status.konten.rekomendasi.teks).toBe("REK-PEMBUKA-SAH");
    const semua = JSON.stringify(f.events);
    expect(semua).not.toContain("REK-TERBIT-SETELAH-PEMBUKA");
    expect(semua).not.toContain("REK-TAHAP-BERIKUTNYA");
  });

  test("bila satu-satunya rekomendasi tahap pembuka terbit setelah jamnya, tidak ada rekomendasi di pembuka", async () => {
    const { f, status } = await pembuka(skBaru(
      [butir({ id: "r-nanti", jenis: "rekomendasi", teks: "REK-TERBIT-SETELAH-PEMBUKA", diketahuiPada: "2021-12-04T08:30:00Z" })],
      [],
    ));
    expect(status.konten.rekomendasi).toBeUndefined();
    expect(JSON.stringify(f.events)).not.toContain("REK-TERBIT-SETELAH-PEMBUKA");
  });
});

describe("data peta untuk layar fasilitator (T11b)", () => {
  const titik = (lon: number, lat: number) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [lon, lat] } });
  const skenarioPeta: Skenario = {
    ...skenario,
    tahap: [
      { ...skenario.tahap[0]!, lapisan: ["zona"], butir: [butir({ id: "i0", jenis: "info_saat_itu" })] },
      skenario.tahap[1]!, skenario.tahap[2]!,
    ],
    debrief: { ...skenario.debrief, lapisan: ["terdampak"] },
    lapisanPeta: [
      { id: "zona", jenis: "poligon", label: "Zona rekomendasi", sumber, ilustrasi: true,
        geojson: { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[112.9, -8.1], [112.95, -8.1], [112.95, -8.15], [112.9, -8.1]]] } }] } },
      { id: "terdampak", jenis: "titik", label: "Lokasi terdampak", sumber, ilustrasi: false,
        geojson: { type: "FeatureCollection", features: [titik(113.0, -8.2)] } },
    ],
    atribusiPeta: ["Data sungai © OpenStreetMap contributors"],
  };

  async function mulaiPeta() {
    const dir = mkdtempSync(join(tmpdir(), "rewindu-sk-"));
    writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(skenarioPeta));
    return mulai({ dir });
  }

  test("sesi:status fasil memuat atribusiPeta, lapisan aktif saja, dan info pembuka", async () => {
    const s = await mulaiPeta();
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const awal = await f.tunggu("sesi:status");
    expect(awal.atribusiPeta).toEqual(["Data sungai © OpenStreetMap contributors"]);
    expect(awal.lapisanPeta.map((l: { id: string }) => l.id)).toEqual(["zona"]);
    expect(JSON.stringify(awal)).not.toContain("Lokasi terdampak"); // lapisan debrief belum dikirim
    expect(awal.infoPembuka.map((b: Butir) => b.id)).toEqual(["i0"]);

    await kirimFasil(f, "mulai", "pembuka");
    await kirimFasil(f, "tahapBerikutnya", "pengantar", 1);
    await kirimFasil(f, "bukaVoting", "voting");
    await kirimFasil(f, "kunci", "terkunci");
    await kirimFasil(f, "bukaHasil", "hasil");
    await kirimFasil(f, "bukaRekomendasi", "rekomendasi");
    await kirimFasil(f, "bukaPanduan", "panduan");
    await new Promise((r) => setTimeout(r, 210));
    f.socket.emit("fasil:tahapBerikutnya", {});
    const t2 = await f.tunggu("sesi:status", (d) => d.fase === "pengantar" && d.tahapIndex === 2);
    expect(t2.tahapIndex).toBe(2);
    expect(t2.lapisanPeta).toEqual([]);
    expect(t2.infoPembuka.map((b: Butir) => b.id)).toEqual(["i0"]);
    await kirimFasil(f, "debrief", "debrief");
    const d = await f.tunggu("sesi:status", (x) => x.fase === "debrief");
    expect(d.lapisanPeta.map((l: { id: string }) => l.id)).toEqual(["terdampak"]);
  });

  test("daftar skenario fasil memuat kode gunung untuk panel status terkini", async () => {
    const s = await mulaiPeta();
    const { cookie } = await siapkanFasil(s);
    const daftar = (await fetch(`${s.base}/api/fasil/scenarios`, { headers: { cookie } }).then((x) => x.json())) as { kodeGunung: string }[];
    expect(daftar[0]!.kodeGunung).toBe("SMR");
  });

  test("glyph dan sprite basemap disajikan dari TILES_DIR; CSP mengizinkan cadangan OpenFreeMap", async () => {
    const s = await mulai();
    const { mkdirSync } = await import("node:fs");
    mkdirSync(join(s.config.tilesDir, "fonts", "Noto Sans Regular"), { recursive: true });
    writeFileSync(join(s.config.tilesDir, "fonts", "Noto Sans Regular", "0-255.pbf"), Buffer.from([1, 2, 3]));
    mkdirSync(join(s.config.tilesDir, "sprites", "v4"), { recursive: true });
    writeFileSync(join(s.config.tilesDir, "sprites", "v4", "light.json"), "{}");
    const g = await fetch(`${s.base}/tiles/fonts/Noto%20Sans%20Regular/0-255.pbf`);
    expect(g.status).toBe(200);
    expect(new Uint8Array(await g.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect((await fetch(`${s.base}/tiles/sprites/v4/light.json`)).status).toBe(200);
    const csp = (await fetch(`${s.base}/api/join/XXXXXX`)).headers.get("content-security-policy")!;
    expect(csp).toContain("connect-src 'self' https://tiles.openfreemap.org");
    expect(csp).toContain("img-src 'self' data: blob: https://tiles.openfreemap.org");
  });
});

test("halaman /fasil menyajikan fasil.html dan /j/:kode menyajikan j.html dari dist web", async () => {
  const web = mkdtempSync(join(tmpdir(), "rewindu-web-"));
  writeFileSync(join(web, "fasil.html"), "<!doctype html><title>FASIL</title>");
  writeFileSync(join(web, "j.html"), "<!doctype html><title>PESERTA</title>");
  const s = await mulai({ dirWeb: web });
  const f = await fetch(`${s.base}/fasil`);
  expect(f.status).toBe(200);
  expect(await f.text()).toContain("FASIL");
  expect(await (await fetch(`${s.base}/fasil.html`)).text()).toContain("FASIL");
  expect(await (await fetch(`${s.base}/j/ABCDEF`)).text()).toContain("PESERTA");
});

const tungguGalat = (r: Rekam, kode: string) => r.tunggu("galat", (g) => g.kode === kode);
const tungguTolak = (r: Rekam) => new Promise<Error>((res) => r.socket.once("connect_error", res));

describe("T08b perbaikan review: server dan sesi", () => {
  test("I-1: skenario sesi lama hilang → handshake ditolak, proses hidup, sesi lain tetap terkunci tepat waktu", async () => {
    const dirDb = mkdtempSync(join(tmpdir(), "rewindu-db-"));
    const dir = mkdtempSync(join(tmpdir(), "rewindu-sk-"));
    writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(skenario));
    writeFileSync(join(dir, "semeru-dua.json"), JSON.stringify({ ...skenario, id: "semeru-dua" }));
    const jam = jamPalsu();
    const s1 = await mulai({ db: openDb(join(dirDb, "app.db")), jam, dir });
    terbitkan(s1.db, dir, "semeru-dua");
    const { cookie } = await siapkanFasil(s1);
    const A = await buatSesi(s1, cookie, "semeru-uji"); // dibuat lebih dulu: diproses lebih dulu oleh timer
    const B = await buatSesi(s1, cookie, "semeru-dua");
    for (const x of [A, B]) {
      const f = fasilSock(s1, cookie, x.sessionId);
      await keVoting(f);
      f.socket.close();
    }
    await s1.tutup();
    rmSync(join(dir, "semeru-uji.json"));
    jam.t += 31_000; // timer 30 dtk lewat untuk kedua sesi
    const s2 = await mulai({ db: openDb(join(dirDb, "app.db")), jam, dir });

    const pA = pesertaSock(s2, A.roomCode, "device-aaaaaaaa");
    expect((await tungguTolak(pA)).message).toMatch(/skenario_tidak_tersedia/);
    const fA = fasilSock(s2, cookie, A.sessionId);
    expect((await tungguTolak(fA)).message).toMatch(/skenario_tidak_tersedia/);

    const fB = fasilSock(s2, cookie, B.sessionId);
    await fB.tunggu("sesi:status", (d) => d.fase === "terkunci", 5000);
    expect((await fetch(`${s2.base}/api/join/${B.roomCode}`).then((r) => r.json())).ada).toBe(true);
    expect(s2.app.server.listening).toBe(true);
  });

  test("I-1: galat tak terduga di handler socket → galat ke klien, log tanpa rahasia, koneksi dan proses tetap hidup", async () => {
    const lines: string[] = [];
    const log = new Writable({ write(c, _e, cb) { lines.push(String(c)); cb(); } });
    const s = await mulai({ log });
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const p = pesertaSock(s, roomCode, "device-bbbbbbbb");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "warga" });
    await keVoting(f);
    s.db.exec("drop table vote");
    p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await tungguGalat(p, "galat_server");
    expect(p.socket.connected).toBe(true);
    expect(s.app.server.listening).toBe(true);
    expect(lines.join("")).toContain("handler socket");
    expect(lines.join("")).not.toContain(cookie.split("=")[1]!);
  });

  test("I-4: sesi tak aktif 6 jam ditutup oleh timer; 5j59m tetap terbuka (FR-011)", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    s.jam.t += 6 * 3600_000 - 60_000;
    await new Promise((r) => setTimeout(r, 1300)); // sedikitnya satu tik timer
    expect((await fetch(`${s.base}/api/join/${roomCode}`).then((r) => r.json())).ada).toBe(true);
    s.jam.t += 60_000;
    await f.tunggu("sesi:status", (d) => d.ditutup === true && d.fase === "ditutup", 4000);
    expect(await fetch(`${s.base}/api/join/${roomCode}`).then((r) => r.json())).toEqual({ ada: false, ditutup: true });
  });

  test("I-5: kode akses dicabut lalu aksi fasil → sesi_auth_habis dan socket diputus", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    const id = (s.db.prepare("select id from facilitator_code").get() as { id: number }).id;
    cabutKodeAkses(s.db, id, s.jam);
    await new Promise((r) => setTimeout(r, 210));
    f.socket.emit("fasil:mulai", {});
    await tungguGalat(f, "sesi_auth_habis");
    await new Promise<void>((res) => (f.socket.connected ? f.socket.once("disconnect", () => res()) : res()));
    expect(f.socket.connected).toBe(false);
    expect(s.db.prepare("select phase from session where id = ?").get(sessionId)).toEqual({ phase: "lobi" });
  });

  test("I-5: peserta mengirim aksi fasil → tepat bukan_fasilitator, fase tidak berubah", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const p = pesertaSock(s, roomCode, "device-cccccccc");
    await p.tunggu("sesi:status");
    for (const aksi of ["mulai", "tutup", "debrief"]) {
      await new Promise((r) => setTimeout(r, 210));
      p.socket.emit(`fasil:${aksi}`, {});
    }
    await new Promise((r) => setTimeout(r, 300));
    const g = p.semua("galat");
    expect(g).toHaveLength(3);
    for (const x of g) expect(x.kode).toBe("bukan_fasilitator");
    expect(s.db.prepare("select phase from session where id = ?").get(sessionId)).toEqual({ phase: "lobi" });
  });

  test("I-5: peserta ke-61 lewat socket → ruang_penuh; yang sudah ada tetap bisa gabung ulang", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { roomCode } = await buatSesi(s, cookie);
    const ps = Array.from({ length: 61 }, (_, i) => pesertaSock(s, roomCode, `device-${String(i).padStart(3, "0")}-yyyy`));
    for (const p of ps) await p.tunggu("sesi:status");
    for (const p of ps) p.socket.emit("peserta:gabung", { peran: "warga" });
    await tungguGalat(ps[60]!, "ruang_penuh");
    for (const p of ps.slice(0, 60)) expect(p.semua("galat")).toHaveLength(0);
    expect((s.db.prepare("select count(*) as n from participant").get() as { n: number }).n).toBe(60);
  }, 20000);

  test("I-5: burst suara → paling banyak 4 sesi:jumlah per detik dan angka terakhir sampai", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const ps = Array.from({ length: 40 }, (_, i) => pesertaSock(s, roomCode, `device-${String(i).padStart(3, "0")}-vvvv`));
    for (const p of ps) await p.tunggu("sesi:status");
    for (const p of ps) p.socket.emit("peserta:gabung", { peran: "warga" });
    await f.tunggu("sesi:jumlah", (d) => d.total === 40, 8000);
    await keVoting(f);
    await new Promise((r) => setTimeout(r, 400));
    const sebelum = f.semua("sesi:jumlah").length;
    const t0 = Date.now();
    for (const p of ps) p.socket.emit("peserta:pilih", { tahapIndex: 1, optionId: "A" });
    await f.tunggu("sesi:jumlah", (d) => d.menjawab === 40, 4000);
    await new Promise((r) => setTimeout(r, 400));
    const dt = (Date.now() - t0) / 1000;
    const diterima = f.semua("sesi:jumlah").length - sebelum;
    expect(diterima).toBeLessThanOrEqual(Math.ceil(4 * dt) + 1);
    expect(diterima).toBeLessThanOrEqual(5);
    expect(f.semua("sesi:jumlah").at(-1)).toEqual({ menjawab: 40, total: 40 });
  }, 20000);

  test("Minor 6: socket fasil yang kodenya dicabut diputus dan tidak menerima siaran lagi", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    const jumlahEvent = f.events.length;
    const id = (s.db.prepare("select id from facilitator_code").get() as { id: number }).id;
    cabutKodeAkses(s.db, id, s.jam);
    const p = pesertaSock(s, roomCode, "device-dddddddd");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "guru" }); // memicu siaran
    await p.tunggu("sesi:status", (d) => d.peran === "guru");
    await new Promise((r) => setTimeout(r, 400));
    expect(f.socket.connected).toBe(false);
    const baru = f.events.slice(jumlahEvent).map((e) => e.ev).filter((e) => e.startsWith("sesi:"));
    expect(baru).toEqual([]);
  });

  test("m1 (T06d): kode fasil A dicabut, fasil B yang sah memicu perubahan fase lewat siarkan; socket A diputus dan tidak menerima sesi:status baru", async () => {
    const s = await mulai();
    const { cookie: cookieA } = await siapkanFasil(s);
    const { kode: kodeB } = buatKodeAkses(s.db, "uji-b", 7, s.jam);
    const rB = await fetch(`${s.base}/api/fasil/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: kodeB }) });
    expect(rB.status).toBe(200);
    const cookieB = rB.headers.get("set-cookie")!.split(";")[0]!;
    const { sessionId } = await buatSesi(s, cookieA);
    const a = fasilSock(s, cookieA, sessionId);
    const b = fasilSock(s, cookieB, sessionId);
    await a.tunggu("sesi:status");
    await b.tunggu("sesi:status");
    const idA = (s.db.prepare("select id from facilitator_code where label = 'uji'").get() as { id: number }).id;
    cabutKodeAkses(s.db, idA, s.jam);
    const jumlahEvent = a.events.length;
    await kirimFasil(b, "mulai", "pembuka"); // siarkan lewat aksi fasil sah, bukan lewat peserta
    await new Promise((r) => setTimeout(r, 400));
    expect(a.socket.connected).toBe(false);
    expect(a.events.slice(jumlahEvent).map((e) => e.ev).filter((e) => e.startsWith("sesi:"))).toEqual([]);
    expect(b.socket.connected).toBe(true);
  });

  test("Minor 6: cookie fasil kedaluwarsa menurut jam juga diputus saat siaran", async () => {
    const s = await mulai();
    const { cookie } = await siapkanFasil(s);
    const { sessionId, roomCode } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    await f.tunggu("sesi:status");
    s.jam.t += 8 * 3600_000 + 1000;
    const p = pesertaSock(s, roomCode, "device-eeeeeeee");
    await p.tunggu("sesi:status");
    p.socket.emit("peserta:gabung", { peran: "guru" });
    await p.tunggu("sesi:status", (d) => d.peran === "guru");
    await new Promise((r) => setTimeout(r, 300));
    expect(f.socket.connected).toBe(false);
  });

  test("Minor 9: CSP memuat base-uri, object-src, frame-ancestors, form-action; OpenFreeMap tetap; tanpa upgrade-insecure-requests", async () => {
    const s = await mulai();
    const csp = (await fetch(`${s.base}/api/join/XXXXXX`)).headers.get("content-security-policy")!;
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("https://tiles.openfreemap.org");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  test("Minor 16: infoPembuka hanya butir tahap 0 yang diketahui pada jam tahap berjalan (jam tahap tidak menurun)", async () => {
    const sk: Skenario = structuredClone(skenario);
    sk.tahap[0]!.butir = [
      butir({ id: "awal", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T05:00:00Z" }),
      butir({ id: "tengah", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T06:30:00Z" }),
      butir({ id: "r0", jenis: "rekomendasi", teks: "REKOMENDASI-RESMI", diketahuiPada: "2021-12-04T03:00:00Z" }),
    ];
    // T06d (m3): validator menolak urutan waktu menurun, jadi skenario tak-urut tidak bisa dimuat lagi dan batas
    // "jam tahap berjalan" di socket.ts tinggal pertahanan kedua. Yang tetap diuji lewat jalur sah: info pembuka dibatasi
    // jam tahap 0 (06:00) dan tidak bertambah ketika tahap berjalan (jam 07:00) lebih akhir.
    sk.tahap[0]!.waktu = "2021-12-04T06:00:00Z";
    sk.tahap[1]!.waktu = "2021-12-04T07:00:00Z";
    const dir = mkdtempSync(join(tmpdir(), "rewindu-sk-"));
    writeFileSync(join(dir, "semeru-uji.json"), JSON.stringify(sk));
    const s = await mulai({ dir });
    const { cookie } = await siapkanFasil(s);
    const { sessionId } = await buatSesi(s, cookie);
    const f = fasilSock(s, cookie, sessionId);
    const awal = await f.tunggu("sesi:status");
    expect(awal.infoPembuka.map((b: Butir) => b.id)).toEqual(["awal"]);
    s.db.prepare("update session set stage_index = 1, phase = 'pengantar' where id = ?").run(sessionId);
    const f2 = fasilSock(s, cookie, sessionId);
    const st = await f2.tunggu("sesi:status", (d) => d.tahapIndex === 1);
    expect(st.infoPembuka.map((b: Butir) => b.id)).toEqual(["awal"]);
  });
});
