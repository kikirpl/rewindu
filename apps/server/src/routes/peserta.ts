import type { FastifyInstance } from "fastify";
import { ALFABET_KODE } from "../auth/kode-akses.js";
import type { KonteksServer } from "./konteks.js";

const POLA_KODE = new RegExp(`^[${ALFABET_KODE}]{6}$`);

export function daftarkanRutePeserta(app: FastifyInstance, k: KonteksServer): void {
  // 300/menit/IP: longgar karena banyak ponsel bisa berbagi satu IP Wi-Fi (Review Focus 1).
  app.get(
    "/api/join/:roomCode",
    { config: { rateLimit: { max: 300, timeWindow: "1 minute" } } },
    async (req) => {
      const { roomCode } = req.params as { roomCode: string };
      if (!POLA_KODE.test(roomCode.toUpperCase())) return { ada: false };
      const sesi = k.store.ambilDariKode(roomCode);
      return { ada: Boolean(sesi && !sesi.ditutup) };
    },
  );
}
