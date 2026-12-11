import { expect, test } from "vitest";
import { formatWaktu } from "@rewindu/shared";
import { zonaUntukGunung } from "../src/fasil/zona.js";

const daftar = [
  { kodeGunung: "SMR", zonaWaktu: "Asia/Jakarta" },
  { kodeGunung: "RUA", zonaWaktu: "Asia/Makassar" },
  { kodeGunung: "DUK", zonaWaktu: "Asia/Jayapura" },
  { kodeGunung: "XXX" },
];

test("zonaUntukGunung: WIB, WITA, WIT mengikuti skenario gunungnya", () => {
  expect(zonaUntukGunung(daftar, "SMR")).toBe("Asia/Jakarta");
  expect(zonaUntukGunung(daftar, "RUA")).toBe("Asia/Makassar");
  expect(zonaUntukGunung(daftar, "DUK")).toBe("Asia/Jayapura");
  const t = "2021-12-04T08:20:00Z";
  expect(formatWaktu(t, zonaUntukGunung(daftar, "RUA"))).toContain("WITA");
  expect(formatWaktu(t, zonaUntukGunung(daftar, "DUK"))).toContain("WIT");
});

test("zonaUntukGunung: kontrak tanpa zonaWaktu jatuh ke zona cadangan", () => {
  expect(zonaUntukGunung(daftar, "XXX")).toBe("Asia/Jakarta");
  expect(zonaUntukGunung([], "SMR")).toBe("Asia/Jakarta");
});
