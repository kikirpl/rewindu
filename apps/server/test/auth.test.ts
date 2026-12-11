import { expect, test } from "vitest";
import { openDb } from "../src/db/index.js";
import type { Jam } from "../src/jam.js";
import { buatKodeAkses, verifikasiKodeAkses, cabutKodeAkses, ALFABET_KODE } from "../src/auth/kode-akses.js";
import { buatSesiAuth, cekSesiAuth, opsiCookie } from "../src/auth/sesi-auth.js";

function jamTetap(awal: string) {
  let t = new Date(awal).getTime();
  const jam: Jam = { now: () => new Date(t), sleep: async () => {} };
  return { jam, maju: (ms: number) => { t += ms; } };
}
const JAM = 3600_000;

test("kode ditampilkan sekali dan disimpan sebagai hash", async () => {
  const db = openDb(":memory:");
  const { id, kode } = buatKodeAkses(db, "Guru SMPN 1", 7);
  expect(kode).toHaveLength(10);
  for (const c of kode) expect(ALFABET_KODE).toContain(c);
  const row = db.prepare("select * from facilitator_code where id = ?").get(id) as Record<string, string>;
  expect(row.code_hash).not.toBe(kode);
  expect(JSON.stringify(row)).not.toContain(kode);
  expect(row.salt.length).toBeGreaterThan(0);
  const { jam } = jamTetap("2026-12-10T00:00:00Z");
  expect(await verifikasiKodeAkses(db, kode, jam)).toBe(id);
  expect(await verifikasiKodeAkses(db, "SALAHSALAH", jam)).toBeNull();
});

test("kode kedaluwarsa atau dicabut ditolak", async () => {
  const db = openDb(":memory:");
  const a = buatKodeAkses(db, "a", 1);
  const b = buatKodeAkses(db, "b", 7);
  const { jam, maju } = jamTetap(new Date().toISOString());
  expect(await verifikasiKodeAkses(db, a.kode, jam)).toBe(a.id);
  maju(25 * JAM);
  expect(await verifikasiKodeAkses(db, a.kode, jam)).toBeNull();
  expect(await verifikasiKodeAkses(db, b.kode, jam)).toBe(b.id);
  cabutKodeAkses(db, b.id);
  expect(await verifikasiKodeAkses(db, b.kode, jam)).toBeNull();
});

test("sesi auth dari kode yang dicabut tidak berlaku lagi", () => {
  const db = openDb(":memory:");
  const { id } = buatKodeAkses(db, "x", 7);
  const { jam, maju } = jamTetap(new Date().toISOString());
  const token = buatSesiAuth(db, id, jam);
  expect(Buffer.from(token, "base64url")).toHaveLength(32);
  const row = db.prepare("select token_hash from auth_session").get() as { token_hash: string };
  expect(row.token_hash).not.toBe(token);
  expect(cekSesiAuth(db, token, jam)).toEqual({ codeId: id });
  expect(cekSesiAuth(db, "tokenacak", jam)).toBeNull();
  maju(7 * JAM);
  expect(cekSesiAuth(db, token, jam)).toEqual({ codeId: id });
  cabutKodeAkses(db, id);
  expect(cekSesiAuth(db, token, jam)).toBeNull();
});

test("sesi auth kedaluwarsa setelah 8 jam", () => {
  const db = openDb(":memory:");
  const { id } = buatKodeAkses(db, "x", 7);
  const { jam, maju } = jamTetap(new Date().toISOString());
  const token = buatSesiAuth(db, id, jam);
  maju(8 * JAM + 1000);
  expect(cekSesiAuth(db, token, jam)).toBeNull();
});

test("opsiCookie(false).secure === false; opsiCookie(true).secure === true", () => {
  expect(opsiCookie(false).secure).toBe(false);
  expect(opsiCookie(true).secure).toBe(true);
  expect(opsiCookie(false)).toMatchObject({ httpOnly: true, sameSite: "strict", path: "/", maxAge: 28800 });
});

import { jalankan } from "../src/cli/index.js";

test("CLI code:create mencetak kode sekali, code:list tidak menampilkannya, code:revoke mencabut", async () => {
  const db = openDb(":memory:");
  const out: string[] = [];
  const ctx = { db, cetak: (s: string) => out.push(s) };
  expect(await jalankan(["code:create", "--label", "Guru SMPN 1", "--hari", "7"], ctx)).toBe(0);
  const kode = out.find((l) => l.length === 10 && [...l].every((c) => ALFABET_KODE.includes(c)))!;
  expect(kode).toBeDefined();
  out.length = 0;
  await jalankan(["code:list"], ctx);
  expect(out.join("\n")).toContain("Guru SMPN 1");
  expect(out.join("\n")).not.toContain(kode);
  expect(await jalankan(["code:revoke", "--id", "1"], ctx)).toBe(0);
  expect(await verifikasiKodeAkses(db, kode, { now: () => new Date(), sleep: async () => {} })).toBeNull();
  expect(await jalankan(["code:revoke", "--id", "99"], ctx)).toBe(1);
});

test("T08b Minor 15: verifikasiKodeAkses async, tidak memblokir event loop, dan tetap memeriksa semua baris", async () => {
  const db = openDb(":memory:");
  const kodeKode = [buatKodeAkses(db, "a", 7), buatKodeAkses(db, "b", 7), buatKodeAkses(db, "c", 7)];
  const jam: Jam = { now: () => new Date(), sleep: async () => {} };
  let tick = 0;
  const iv = setInterval(() => { tick++; }, 1);
  const p = verifikasiKodeAkses(db, kodeKode[0]!.kode, jam);
  expect(p).toBeInstanceOf(Promise);
  expect(await p).toBe(kodeKode[0]!.id); // cocok di baris pertama tetap memeriksa baris lain
  expect(await verifikasiKodeAkses(db, "SALAHSALAH", jam)).toBeNull();
  clearInterval(iv);
  expect(tick).toBeGreaterThan(0); // event loop sempat berjalan selama hashing
});
