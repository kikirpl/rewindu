import type Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { Peran as PeranSchema, type AksiFasil, type Fase, type Peran, type Skenario, type Tahap } from "@rewindu/shared";
import type { Jam } from "../jam.js";
import { buatKodeRuang } from "./kode-ruang.js";

export const MAKS_PESERTA = 60;

export type Sesi = {
  id: string;
  kodeRuang: string;
  scenarioId: string;
  tahapIndex: number;
  fase: Fase;
  batasWaktu: string | null;
  ditutup: boolean;
};

export class TransisiIlegalError extends Error {
  constructor(public fase: Fase, public aksi: AksiFasil) {
    super(`Aksi ${aksi} tidak boleh pada fase ${fase}`);
    this.name = "TransisiIlegalError";
  }
}
export class RuangPenuhError extends Error {
  constructor() {
    super(`Ruang penuh (maks. ${MAKS_PESERTA} peserta)`);
    this.name = "RuangPenuhError";
  }
}
export class PilihanDitolakError extends Error {
  constructor(public alasan: string) {
    super(`Pilihan ditolak: ${alasan}`);
    this.name = "PilihanDitolakError";
  }
}

type BarisSesi = {
  id: string; room_code: string; scenario_id: string; stage_index: number;
  phase: Fase; phase_deadline: string | null; closed_at: string | null;
};

const PERAN_SEMUA = PeranSchema.options;
const nolPerPeran = (): Record<Peran, number> =>
  Object.fromEntries(PERAN_SEMUA.map((p) => [p, 0])) as Record<Peran, number>;

export class SesiStore {
  constructor(
    private db: Database.Database,
    private jam: Jam,
    private ambilSkenario: (id: string) => Skenario,
  ) {}

  private ke(r: BarisSesi): Sesi {
    return {
      id: r.id, kodeRuang: r.room_code, scenarioId: r.scenario_id, tahapIndex: r.stage_index,
      fase: r.phase, batasWaktu: r.phase_deadline, ditutup: r.closed_at !== null || r.phase === "ditutup",
    };
  }

  private iso(): string {
    return this.jam.now().toISOString();
  }

  buat(scenarioId: string, facilitatorCodeId: number): Sesi {
    this.ambilSkenario(scenarioId); // lempar bila skenario tidak ada
    const id = randomUUID();
    const now = this.iso();
    for (let i = 0; i < 50; i++) {
      const kode = buatKodeRuang();
      try {
        this.db.prepare(`insert into session(id, room_code, scenario_id, facilitator_code_id, stage_index, phase,
          phase_deadline, created_at, last_active_at, closed_at) values (?, ?, ?, ?, 0, 'lobi', null, ?, ?, null)`)
          .run(id, kode, scenarioId, facilitatorCodeId, now, now);
        return this.ambil(id)!;
      } catch (e) {
        if (!(e instanceof Error) || !/UNIQUE/i.test(e.message) || /session\.id|PRIMARY/i.test(e.message)) throw e;
      }
    }
    throw new Error("Gagal membuat kode ruang unik");
  }

  ambil(id: string): Sesi | undefined {
    const r = this.db.prepare("select * from session where id = ?").get(id) as BarisSesi | undefined;
    return r && this.ke(r);
  }

  ambilDariKode(kode: string): Sesi | undefined {
    const r = this.db.prepare("select * from session where room_code = ?").get(kode.toUpperCase()) as BarisSesi | undefined;
    return r && this.ke(r);
  }

  skenarioDari(sessionId: string): Skenario {
    const s = this.wajib(sessionId);
    return this.ambilSkenario(s.scenarioId);
  }

  private wajib(id: string): Sesi {
    const s = this.ambil(id);
    if (!s) throw new Error(`Sesi ${id} tidak ditemukan`);
    return s;
  }

  transisi(id: string, aksi: AksiFasil): Sesi {
    const s = this.wajib(id);
    const skenario = this.ambilSkenario(s.scenarioId);
    const tahap = skenario.tahap[s.tahapIndex];
    const terakhir = s.tahapIndex >= skenario.tahap.length - 1;
    const bisaBerikutnya = (): { fase: Fase; idx: number } =>
      terakhir ? { fase: "debrief", idx: s.tahapIndex } : { fase: "pengantar", idx: s.tahapIndex + 1 };

    let fase: Fase | null = null;
    let idx = s.tahapIndex;
    let batas: string | null = null;

    if (aksi === "tutup" && s.fase !== "ditutup") fase = "ditutup";
    else if (aksi === "mulai" && s.fase === "lobi") fase = "pembuka";
    else if (aksi === "tahapBerikutnya" && s.fase === "pembuka") { fase = "pengantar"; idx = 0; }
    else if (aksi === "bukaVoting" && s.fase === "pengantar" && tahap?.pertanyaan) {
      fase = "voting";
      batas = new Date(this.jam.now().getTime() + (tahap.timerDetik ?? 60) * 1000).toISOString();
    } else if (aksi === "kunci" && s.fase === "voting") fase = "terkunci";
    else if (aksi === "bukaHasil" && s.fase === "terkunci") fase = "hasil";
    else if (aksi === "bukaRekomendasi" && s.fase === "hasil") fase = "rekomendasi";
    else if (aksi === "bukaPanduan" && s.fase === "rekomendasi") fase = "panduan";
    else if (aksi === "tahapBerikutnya" && (s.fase === "panduan" || (s.fase === "pengantar" && !tahap?.pertanyaan))) {
      const n = bisaBerikutnya(); fase = n.fase; idx = n.idx;
    } else if (aksi === "debrief" && terakhir && (s.fase === "panduan" || (s.fase === "pengantar" && !tahap?.pertanyaan))) {
      fase = "debrief";
    }

    if (!fase) throw new TransisiIlegalError(s.fase, aksi);
    const now = this.iso();
    this.db.prepare(`update session set phase = ?, stage_index = ?, phase_deadline = ?, last_active_at = ?,
      closed_at = ? where id = ?`)
      .run(fase, idx, batas, now, fase === "ditutup" ? now : null, id);
    return this.wajib(id);
  }

  kunciJikaWaktuHabis(id: string): Sesi | undefined {
    const s = this.ambil(id);
    if (!s) return undefined;
    if (s.fase === "voting" && s.batasWaktu && this.jam.now().getTime() >= new Date(s.batasWaktu).getTime()) {
      return this.transisi(id, "kunci");
    }
    return s;
  }

  gabung(sessionId: string, deviceId: string, peran: Peran): { participantId: string; baru: boolean } {
    this.wajib(sessionId);
    const ada = this.db.prepare("select id from participant where session_id = ? and device_id = ?")
      .get(sessionId, deviceId) as { id: string } | undefined;
    if (ada) return { participantId: ada.id, baru: false };
    const { n } = this.db.prepare("select count(*) as n from participant where session_id = ?").get(sessionId) as { n: number };
    if (n >= MAKS_PESERTA) throw new RuangPenuhError();
    const participantId = randomUUID();
    this.db.prepare("insert into participant(id, session_id, device_id, role, joined_at) values (?, ?, ?, ?, ?)")
      .run(participantId, sessionId, deviceId, peran, this.iso());
    return { participantId, baru: true };
  }

  private opsiSah(tahap: Tahap, peran: Peran): Set<string> {
    const daftar = tahap.pilihanPerPeran?.[peran] ?? tahap.pilihan ?? [];
    return new Set(daftar.map((p) => p.id));
  }

  pilih(sessionId: string, participantId: string, tahapIndex: number, optionId: string): void {
    const s = this.kunciJikaWaktuHabis(sessionId);
    if (!s) throw new PilihanDitolakError("sesi tidak ditemukan");
    if (s.fase !== "voting") throw new PilihanDitolakError("voting tidak sedang dibuka");
    if (tahapIndex !== s.tahapIndex) throw new PilihanDitolakError("bukan tahap yang sedang berjalan");
    const p = this.db.prepare("select role from participant where id = ? and session_id = ?")
      .get(participantId, sessionId) as { role: Peran } | undefined;
    if (!p) throw new PilihanDitolakError("peserta tidak dikenal");
    const tahap = this.ambilSkenario(s.scenarioId).tahap[s.tahapIndex]!;
    if (!this.opsiSah(tahap, p.role).has(optionId)) throw new PilihanDitolakError("pilihan tidak ada di tahap ini");
    const now = this.iso();
    this.db.prepare(`insert into vote(session_id, stage_index, participant_id, option_id, updated_at) values (?, ?, ?, ?, ?)
      on conflict(session_id, stage_index, participant_id) do update set option_id = excluded.option_id, updated_at = excluded.updated_at`)
      .run(sessionId, tahapIndex, participantId, optionId, now);
  }

  jumlahMenjawab(sessionId: string): { menjawab: number; total: number } {
    const s = this.wajib(sessionId);
    const { total } = this.db.prepare("select count(*) as total from participant where session_id = ?").get(sessionId) as { total: number };
    const { menjawab } = this.db.prepare("select count(*) as menjawab from vote where session_id = ? and stage_index = ?")
      .get(sessionId, s.tahapIndex) as { menjawab: number };
    return { menjawab, total };
  }

  hasil(sessionId: string, tahapIndex: number): {
    perPilihan: Record<string, Record<Peran, number>>;
    tidakMenjawab: Record<Peran, number>;
  } {
    const s = this.wajib(sessionId);
    const tahap = this.ambilSkenario(s.scenarioId).tahap[tahapIndex];
    const perPilihan: Record<string, Record<Peran, number>> = {};
    for (const o of tahap?.pilihan ?? []) perPilihan[o.id] = nolPerPeran();
    for (const daftar of Object.values(tahap?.pilihanPerPeran ?? {})) for (const o of daftar) perPilihan[o.id] ??= nolPerPeran();
    const tidakMenjawab = nolPerPeran();
    const rows = this.db.prepare(`select p.role as role, v.option_id as opt from participant p
      left join vote v on v.participant_id = p.id and v.session_id = p.session_id and v.stage_index = ?
      where p.session_id = ?`).all(tahapIndex, sessionId) as { role: Peran; opt: string | null }[];
    for (const r of rows) {
      if (r.opt === null) tidakMenjawab[r.role]++;
      else (perPilihan[r.opt] ??= nolPerPeran())[r.role]++;
    }
    return { perPilihan, tidakMenjawab };
  }
}
