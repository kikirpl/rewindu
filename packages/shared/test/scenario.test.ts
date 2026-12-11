import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { Skenario, PilihPayload, GabungPayload, Peran, LABEL_PERAN } from "../src/index.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/minimal.json", import.meta.url), "utf8"));

test("skenario minimal valid lolos", () => {
  expect(Skenario.safeParse(fixture()).success).toBe(true);
});

test("butir tanpa sumber ditolak", () => {
  const f = fixture();
  delete f.tahap[1].butir[0].sumber;
  expect(Skenario.safeParse(f).success).toBe(false);
});

test("pilihan lebih dari 4 ditolak", () => {
  const f = fixture();
  f.tahap[1].pilihan = ["A", "B", "C", "D", "E"].map((id) => ({ id, teks: id }));
  expect(Skenario.safeParse(f).success).toBe(false);
});

test("timerDetik 20 ditolak, default 60", () => {
  const f = fixture();
  const parsed = Skenario.parse(f);
  expect(parsed.tahap[1].timerDetik).toBe(60);
  f.tahap[1].timerDetik = 20;
  expect(Skenario.safeParse(f).success).toBe(false);
});

test("jenis butir di luar empat jenis ditolak", () => {
  const f = fixture();
  f.tahap[1].butir[0].jenis = "prakiraan";
  expect(Skenario.safeParse(f).success).toBe(false);
});

test("PilihPayload menolak optionId panjang", () => {
  expect(PilihPayload.safeParse({ tahapIndex: 0, optionId: "x".repeat(9) }).success).toBe(false);
  expect(PilihPayload.safeParse({ tahapIndex: 0, optionId: "A" }).success).toBe(true);
});

test("GabungPayload hanya menerima enam peran", () => {
  expect(Peran.options).toEqual(["warga", "pelajar", "guru", "perangkat_desa", "bpbd_relawan", "lainnya"]);
  expect(GabungPayload.safeParse({ peran: "pejabat" }).success).toBe(false);
  expect(LABEL_PERAN.perangkat_desa).toBe("Perangkat desa");
});

test("butir dengan catatanWaktu lolos dan nilainya terbawa", () => {
  const f = fixture();
  const catatan = "perkiraan: waktu kejadian + 30 menit (waktu terbit tidak tercatat)";
  f.tahap[1].butir[0].catatanWaktu = catatan;
  const r = Skenario.safeParse(f);
  expect(r.success).toBe(true);
  if (r.success) expect(r.data.tahap[1].butir[0].catatanWaktu).toBe(catatan);
});

test("catatanWaktu kosong ditolak", () => {
  const f = fixture();
  f.tahap[1].butir[0].catatanWaktu = "";
  expect(Skenario.safeParse(f).success).toBe(false);
});

test("fixture lama tanpa catatanWaktu tetap lolos dan tidak punya field itu", () => {
  const r = Skenario.parse(fixture());
  expect(r.tahap[1].butir[0].catatanWaktu).toBeUndefined();
});

test("sumber.url hanya menerima http dan https (T05d)", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "ftp://x.id/a"]) {
    const f = fixture();
    f.tahap[1].butir[0].sumber.url = url;
    expect(Skenario.safeParse(f).success, url).toBe(false);
  }
  for (const url of ["http://esdm.go.id/", "https://esdm.go.id/a?b=1"]) {
    const f = fixture();
    f.tahap[1].butir[0].sumber.url = url;
    expect(Skenario.safeParse(f).success, url).toBe(true);
  }
});
