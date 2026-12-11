import { expect, test } from "vitest";
import { labelJenisWaktu } from "../src/shared-ui/label-waktu.js";

test("labelJenisWaktu menerjemahkan jenis waktu (Prinsip I)", () => {
  expect(labelJenisWaktu("terbit")).toBe("terbit");
  expect(labelJenisWaktu("kejadian")).toBe("kejadian");
  expect(labelJenisWaktu("periode")).toBe("periode laporan");
});
