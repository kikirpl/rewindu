import type { Jam } from "../src/jam.js";

export function jamPalsu(awal = "2026-12-11T10:00:00Z") {
  let t = Date.parse(awal);
  const tidur: number[] = [];
  const jam: Jam = {
    now: () => new Date(t),
    sleep: async (ms) => {
      tidur.push(ms);
      t += ms;
    },
  };
  return { jam, tidur, majukan: (ms: number) => (t += ms) };
}

export const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });
