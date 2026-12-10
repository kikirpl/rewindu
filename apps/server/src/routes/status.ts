import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ambilStatusTerkini } from "../magma/status.js";
import type { KonteksServer } from "./konteks.js";

/**
 * Status terkini dari cache `magma_snapshot`. Route ini TIDAK PERNAH memanggil MAGMA atau login
 * (Prinsip V; pembaruan hanya lewat CLI `status:refresh`).
 */
export function daftarkanRouteStatus(
  app: FastifyInstance,
  k: KonteksServer,
  wajibFasil: (req: FastifyRequest, reply: FastifyReply) => Promise<void> | void,
): void {
  app.get("/api/status-terkini/:kode", { preHandler: wajibFasil }, async (req) => {
    const { kode } = req.params as { kode: string };
    const h = ambilStatusTerkini(k.db, kode.slice(0, 16), k.config.statusTtlMenit, k.jam);
    const kredensialAda = Boolean(k.config.magma.appId && k.config.magma.secretKey);
    return {
      data: h.data,
      diambilPada: h.diambilPada,
      retrieved_at: h.diambilPada,
      kedaluwarsa: h.kedaluwarsa,
      pembaruanTersedia: h.pembaruanTersedia && kredensialAda,
    };
  });
}
