// @vitest-environment happy-dom
import { expect, test } from "vitest";
import type { Butir } from "@rewindu/shared";
import { kartuButir } from "../src/peserta/kartu.js";

test("kartu ponsel untuk terbit_kemudian memuat tanggal terbit dan catatanWaktu", () => {
  const x = { id: "k", jenis: "terbit_kemudian", teks: "Korban bertambah", diketahuiPada: "2021-12-06T02:00:00Z", jenisWaktu: "terbit", catatanWaktu: "diumumkan setelah replay",
    sumber: { lembaga: "BNPB", judul: "Laporan" } } as Butir;
  const k = kartuButir(x, "Asia/Jakarta");
  expect(k.textContent).toContain("terbit 6 Des 2021, 09.00 WIB");
  expect(k.textContent).toContain("diumumkan setelah replay");
});

test("kartu ponsel butir kejadian memuat waktu kejadian dan waktu terbit", () => {
  const x = { id: "k", jenis: "peristiwa", teks: "Awan panas", diketahuiPada: "2021-12-04T08:20:00Z", waktuKejadian: "2021-12-04T07:50:00Z", jenisWaktu: "kejadian",
    sumber: { lembaga: "PVMBG", judul: "VAR" } } as Butir;
  const t = kartuButir(x, "Asia/Jakarta").textContent ?? "";
  expect(t).toContain("kejadian 4 Des 2021, 14.50 WIB");
  expect(t).toContain("terbit 4 Des 2021, 15.20 WIB");
});
