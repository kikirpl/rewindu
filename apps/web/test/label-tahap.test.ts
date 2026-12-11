import { expect, test } from "vitest";
import { jumlahTahapVoting, labelTahap, nomorTahap } from "../src/shared-ui/label-tahap.js";

test("T06d (m2): tahap 0 = pembuka tidak dihitung; tahap index 1 = Tahap 1", () => {
  expect(nomorTahap(1)).toBe(1);
  expect(nomorTahap(3)).toBe(3);
  expect(jumlahTahapVoting(4)).toBe(3); // pembuka + 3 tahap
  expect(labelTahap(1, 4)).toBe("Tahap 1/3");
  expect(labelTahap(3, 4)).toBe("Tahap 3/3");
  expect(labelTahap(2)).toBe("Tahap 2");
});
