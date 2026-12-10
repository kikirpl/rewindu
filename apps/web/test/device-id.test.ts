// @vitest-environment happy-dom
import { beforeEach, expect, test, vi } from "vitest";
import { buatDeviceId } from "../src/shared-ui/device-id.js";

beforeEach(() => {
  localStorage.clear();
});

test("buatDeviceId menghasilkan 32 hex dan disimpan di localStorage", () => {
  const id = buatDeviceId(localStorage, (a) => a.fill(171));
  expect(id).toMatch(/^[0-9a-f]{32}$/);
  expect(localStorage.getItem("rewindu.deviceId")).toBe(id);
});

test("buatDeviceId stabil di storage yang sama", () => {
  const pertama = buatDeviceId(localStorage);
  const kedua = buatDeviceId(localStorage);
  expect(kedua).toBe(pertama);
});

test("buatDeviceId tidak memakai crypto.randomUUID", () => {
  const spy = vi.spyOn(crypto, "randomUUID");
  buatDeviceId(localStorage);
  expect(spy).not.toHaveBeenCalled();
  spy.mockRestore();
});

test("buatDeviceId mengganti nilai tersimpan yang tidak valid", () => {
  localStorage.setItem("rewindu.deviceId", "tidak valid!");
  const id = buatDeviceId(localStorage);
  expect(id).toMatch(/^[0-9a-f]{32}$/);
  expect(localStorage.getItem("rewindu.deviceId")).toBe(id);
});
