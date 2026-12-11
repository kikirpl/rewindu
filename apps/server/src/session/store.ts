import type { Db } from "../db/index.js";
import { randomUUID } from "node:crypto";
import {
  AMBANG_PERAN_MINIMAL, PERAN_LAIN, Peran as PeranSchema,
  type AksiFasil, type Fase, type HasilSesi, type HitunganKelompok, type KelompokHasil, type Peran, type Skenario, type Tahap,
} from "@rewindu/shared";
import type { Jam } from "../jam.js";
import { buatKodeRuang } from "./kode-ruang.js";

export const MAKS_PESERTA = 60;
/** FR-011: sesi tanpa aktivitas selama ini ditutup otomatis. */
export const BATAS_TIDAK_AKTIF_MS = 6 * 3600_000;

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
    private db: Db,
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
    else if (aksi === "tahapBerikutnya" && s.fase === "pembuka") {
      // T06d (m2): tahap 0 = pembuka tanpa voting, tidak punya pengantar sendiri; lanjut ke tahap voting pertama (index 1).
      if (skenario.tahap.length < 2) { fase = "debrief"; } else { fase = "pengantar"; idx = 1; }
    }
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
    if (fase === "terkunci") {
      this.db.prepare("insert into stage_lock(session_id, stage_index, locked_at) values (?, ?, ?) on conflict do nothing")
        .run(id, idx, now);
    }
    return this.wajib(id);
  }

  private sentuh(id: string): void {
    this.db.prepare("update session set last_active_at = ? where id = ?").run(this.iso(), id);
  }

  /** FR-011: tutup sesi terbuka yang `last_active_at`-nya setidaknya 6 jam lalu. Mengembalikan id yang baru ditutup. */
  tutupTidakAktif(): string[] {
    const now = this.iso();
    const batas = new Date(this.jam.now().getTime() - BATAS_TIDAK_AKTIF_MS).toISOString();
    const rows = this.db.prepare("select id from session where closed_at is null and phase != 'ditutup' and last_active_at <= ?")
      .all(batas) as { id: string }[];
    for (const r of rows) this.db.prepare("update session set phase = 'ditutup', closed_at = ? where id = ?").run(now, r.id);
    return rows.map((r) => r.id);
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
    this.sentuh(sessionId);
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
    this.sentuh(sessionId);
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
    // Peserta yang gabung sesudah voting tahap ini dikunci tidak mungkin menjawab, jadi tidak dihitung "tidak menjawab".
    const kunci = this.db.prepare("select locked_at from stage_lock where session_id = ? and stage_index = ?")
      .get(sessionId, tahapIndex) as { locked_at: string } | undefined;
    const rows = this.db.prepare(`select p.role as role, p.joined_at as joined, v.option_id as opt from participant p
      left join vote v on v.participant_id = p.id and v.session_id = p.session_id and v.stage_index = ?
      where p.session_id = ?`).all(tahapIndex, sessionId) as { role: Peran; joined: string; opt: string | null }[];
    for (const r of rows) {
      if (r.opt !== null) (perPilihan[r.opt] ??= nolPerPeran())[r.role]++;
      else if (!kunci || r.joined <= kunci.locked_at) tidakMenjawab[r.role]++;
    }
    return { perPilihan, tidakMenjawab };
  }
  /** Jumlah peserta per peran untuk seluruh sesi (bukan per tahap; yang gabung sesudah kunci tetap dihitung). */
  jumlahPerPeran(sessionId: string): Record<Peran, number> {
    const hasil = nolPerPeran();
    const rows = this.db.prepare("select role, count(*) as n from participant where session_id = ? group by role")
      .all(sessionId) as { role: Peran; n: number }[];
    for (const r of rows) hasil[r.role] = r.n;
    return hasil;
  }

  /**
   * Hasil per pilihan dan per peran yang BOLEH keluar dari server (Prinsip VII): peran dengan peserta
   * kurang dari `AMBANG_PERAN_MINIMAL` yang dihitung di tahap itu (per tahap, bukan seluruh sesi) digabung ke `peran_lain` (termasuk `lainnya`). Kunci
   * `peran_lain` hanya ada bila peran yang digabung berpeserta. Sumber tunggal untuk `sesi:hasil` dan ekspor;
   * `hasil()` mentah tidak boleh dikirim ke klien. Bila gabungan `peran_lain` sendiri < ambang, tetap tampil.
   */
  hasilAman(sessionId: string, tahapIndex: number): HasilSesi {
    const mentah = this.hasil(sessionId, tahapIndex);
    // Ambang per tahap: hanya peserta yang dihitung di tahap ini (memilih + tidak menjawab sebelum kunci).
    const jumlah = nolPerPeran();
    for (const r of Object.values(mentah.perPilihan)) for (const p of PeranSchema.options) jumlah[p] += r[p];
    for (const p of PeranSchema.options) jumlah[p] += mentah.tidakMenjawab[p];
    const tampil = PeranSchema.options.filter((p) => jumlah[p] >= AMBANG_PERAN_MINIMAL);
    const digabung = PeranSchema.options.filter((p) => jumlah[p] < AMBANG_PERAN_MINIMAL);
    const adaLain = digabung.some((p) => jumlah[p] > 0);
    const gabung = (r: Record<Peran, number>): HitunganKelompok => {
      const out: Partial<Record<KelompokHasil, number>> = {};
      for (const p of tampil) out[p] = r[p];
      if (adaLain) out[PERAN_LAIN] = digabung.reduce((n, p) => n + r[p], 0);
      return out;
    };
    const perPilihan: HasilSesi["perPilihan"] = {};
    for (const [id, r] of Object.entries(mentah.perPilihan)) perPilihan[id] = gabung(r);
    return { perPilihan, tidakMenjawab: gabung(mentah.tidakMenjawab) };
  }
}
