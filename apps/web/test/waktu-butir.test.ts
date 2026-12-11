import { expect, test } from "vitest";
import type { Butir } from "@rewindu/shared";
import { teksWaktuButir } from "../src/shared-ui/waktu-butir.js";

const ZONA = "Asia/Jakarta";
const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR" };
const b = (p: Partial<Butir>): Butir => ({ id: "b", jenis: "peristiwa", teks: "t", sumber, diketahuiPada: "2021-12-04T08:20:00Z", jenisWaktu: "terbit", ...p }) as Butir;

test("terbit: waktu terbit dengan jenisnya", () => {
  expect(teksWaktuButir(b({}), ZONA)).toBe("terbit 4 Des 2021, 15.20 WIB");
});

test("kejadian: waktu kejadian + waktu terbit + catatanWaktu", () => {
  expect(teksWaktuButir(b({ jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:50:00Z", catatanWaktu: "perkiraan: waktu kejadian + 30 menit" }), ZONA))
    .toBe("kejadian 4 Des 2021, 14.50 WIB · terbit 4 Des 2021, 15.20 WIB (perkiraan: waktu kejadian + 30 menit)");
});

test("kejadian: waktu terbit tidak diulang bila sama", () => {
  expect(teksWaktuButir(b({ jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T08:20:00Z" }), ZONA)).toBe("kejadian 4 Des 2021, 15.20 WIB");
});

test("periode: rentang + terbit; tanpa objek periode tetap aman", () => {
  expect(teksWaktuButir(b({ jenisWaktu: "periode", diketahuiPada: "2021-12-05T01:00:00Z", periode: { mulai: "2021-12-03T17:00:00Z", selesai: "2021-12-04T17:00:00Z" } }), ZONA))
    .toBe("periode laporan 4 Des 2021, 00.00 WIB – 5 Des 2021, 00.00 WIB · terbit 5 Des 2021, 08.00 WIB");
  expect(teksWaktuButir(b({ jenisWaktu: "periode" }), ZONA)).toBe("periode laporan · terbit 4 Des 2021, 15.20 WIB");
});

test("terbit_kemudian di debrief: tanggal terbit tampil (US1 #5), di zona skenario", () => {
  const x = b({ jenis: "terbit_kemudian", diketahuiPada: "2021-12-06T02:00:00Z" });
  expect(teksWaktuButir(x, ZONA)).toBe("terbit 6 Des 2021, 09.00 WIB");
  expect(teksWaktuButir(x, "Asia/Makassar")).toBe("terbit 6 Des 2021, 10.00 WITA");
});
