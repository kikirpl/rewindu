import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { verifikasiKodeAkses } from "../auth/kode-akses.js";
import { buatSesiAuth, cekSesiAuth, opsiCookie } from "../auth/sesi-auth.js";
import { skenarioTerbit } from "../scenario/terbit.js";
import { eksporCsv, eksporJson } from "../session/ekspor.js";
import { NAMA_COOKIE, type KonteksServer } from "./konteks.js";

const LoginBody = z.object({ kode: z.string().min(1).max(64) });
const SesiBody = z.object({ scenarioId: z.string().min(1).max(128) });

export function daftarkanRouteFasil(app: FastifyInstance, k: KonteksServer) {
  const wajibFasil = async (req: FastifyRequest, reply: FastifyReply) => {
    const token = req.cookies[NAMA_COOKIE];
    const auth = token ? cekSesiAuth(k.db, token, k.jam) : null;
    if (!auth) {
      await reply.code(401).send({ galat: "Belum masuk sebagai fasilitator" });
      return;
    }
    (req as FastifyRequest & { codeId: number }).codeId = auth.codeId;
  };
  const codeIdDari = (req: FastifyRequest) => (req as FastifyRequest & { codeId: number }).codeId;

  app.post("/api/fasil/login", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req, reply) => {
    const b = LoginBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ galat: "Kode akses wajib diisi" });
    const codeId = await verifikasiKodeAkses(k.db, b.data.kode.trim().toUpperCase(), k.jam);
    if (codeId === null) return reply.code(401).send({ galat: "Kode akses tidak valid, kedaluwarsa, atau dicabut" });
    const token = buatSesiAuth(k.db, codeId, k.jam);
    reply.setCookie(NAMA_COOKIE, token, opsiCookie(req.protocol === "https"));
    return { ok: true };
  });

  app.get("/api/fasil/scenarios", { preHandler: wajibFasil }, async () =>
    skenarioTerbit(k.db, k.config.scenarioDir).map((id) => {
      const s = k.ambilSkenario(id);
      return { id: s.id, versi: s.versi, gunung: s.gunung.nama, kodeGunung: s.gunung.kode, zonaWaktu: s.zonaWaktu, tanggalKejadian: s.tanggalKejadian, jumlahTahap: s.tahap.length };
    }),
  );

  app.post("/api/fasil/sessions", { preHandler: wajibFasil }, async (req, reply) => {
    const b = SesiBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ galat: "scenarioId wajib diisi" });
    if (!skenarioTerbit(k.db, k.config.scenarioDir).includes(b.data.scenarioId)) {
      return reply.code(404).send({ galat: "Skenario tidak ditemukan atau belum terbit" });
    }
    const sesi = k.store.buat(b.data.scenarioId, codeIdDari(req));
    const joinUrl = `${req.protocol}://${req.headers.host ?? "localhost"}/j/${sesi.kodeRuang}`;
    return { sessionId: sesi.id, roomCode: sesi.kodeRuang, joinUrl };
  });

  app.get("/api/fasil/sessions/:id/export.csv", { preHandler: wajibFasil }, async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!k.store.ambil(id)) return reply.code(404).send({ galat: "Sesi tidak ditemukan" });
    return reply
      .header("content-type", "text/csv; charset=utf-8")
      .header("content-disposition", 'attachment; filename="hasil-sesi.csv"')
      .send(eksporCsv(k.store, id));
  });

  app.get("/api/fasil/sessions/:id/export.json", { preHandler: wajibFasil }, async (req, reply) => {
    const { id } = req.params as { id: string };
    if (!k.store.ambil(id)) return reply.code(404).send({ galat: "Sesi tidak ditemukan" });
    return reply
      .header("content-type", "application/json; charset=utf-8")
      .header("content-disposition", 'attachment; filename="hasil-sesi.json"')
      .send(eksporJson(k.store, id));
  });

  return { wajibFasil };
}
