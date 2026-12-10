import { expect, test } from "vitest";
import { formatWaktu, labelZona } from "../src/index.js";

test("TZ proses memang UTC saat tes ini jalan", () => {
  expect(new Date("2021-12-04T07:50:00Z").getHours()).toBe(7);
});

test("formatWaktu menampilkan WIB walau TZ proses UTC", () => {
  expect(formatWaktu("2021-12-04T07:50:00Z", "Asia/Jakarta")).toBe("4 Des 2021, 14.50 WIB");
});

test("formatWaktu memakai label zona WITA dan WIT", () => {
  expect(formatWaktu("2024-11-03T16:00:00Z", "Asia/Makassar")).toBe("4 Nov 2024, 00.00 WITA");
  expect(labelZona("Asia/Jayapura")).toBe("WIT");
});
