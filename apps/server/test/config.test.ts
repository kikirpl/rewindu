import { expect, test } from "vitest";
import { loadConfig } from "../src/config.js";

test("loadConfig memakai default dan tidak mewajibkan kredensial", () => {
  const c = loadConfig({});
  expect(c.port).toBe(3000);
  expect(c.host).toBe("0.0.0.0");
  expect(c.magma.appId).toBeUndefined();
  expect(c.statusTtlMenit).toBe(10);
});

test("loadConfig menolak PORT bukan angka", () => {
  expect(() => loadConfig({ PORT: "abc" })).toThrow();
});

test("MAGMA_APP_ID kosong dianggap tidak ada", () => {
  expect(loadConfig({ MAGMA_APP_ID: "", MAGMA_SECRET_KEY: "" }).magma.appId).toBeUndefined();
});
