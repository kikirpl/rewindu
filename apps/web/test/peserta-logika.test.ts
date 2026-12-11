import { expect, test } from "vitest";
import { bisaPilih } from "../src/peserta/logika.js";

const batas = "2021-12-04T07:00:00Z";
const sebelum = Date.parse("2021-12-04T06:59:59Z");
const tepat = Date.parse(batas);

test("bisaPilih hanya saat voting, belum menunggu, dan sebelum batas waktu", () => {
  expect(bisaPilih("voting", batas, sebelum, false)).toBe(true);
  expect(bisaPilih("voting", batas, tepat, false)).toBe(false);
  expect(bisaPilih("voting", batas, tepat + 5000, false)).toBe(false);
  expect(bisaPilih("voting", batas, sebelum, true)).toBe(false);
  expect(bisaPilih("terkunci", batas, sebelum, false)).toBe(false);
  expect(bisaPilih("voting", null, sebelum, false)).toBe(true);
});
