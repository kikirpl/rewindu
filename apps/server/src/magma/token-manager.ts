import type { Db } from "../db/index.js";
import type { Jam } from "../jam.js";
import { KredensialTidakAktifError, LoginDitolakError, LoginKredensialDitolakError } from "./errors.js";

export { KredensialTidakAktifError, LoginDitolakError } from "./errors.js";

const JEDA_LOGIN_MS = 60 * 60 * 1000;

type Baris = {
  token: string | null;
  expired_at: string | null;
  last_login_at: string | null;
  last_login_ok: number | null;
  tidak_aktif: number;
};

export type LoginFn = () => Promise<{ token: string; expired_at: string }>;

export class TokenManager {
  constructor(
    private db: Db,
    private jam: Jam,
    private login: LoginFn,
  ) {}

  private baca(): Baris | undefined {
    return this.db.prepare("select * from magma_token where id = 1").get() as Baris | undefined;
  }

  private tulis(b: Partial<Baris>): void {
    this.db.prepare("insert or ignore into magma_token (id) values (1)").run();
    for (const [k, v] of Object.entries(b)) {
      this.db.prepare(`update magma_token set ${k} = ? where id = 1`).run(v as string | number | null);
    }
  }

  /**
   * Token mati pukul 00.00 UTC sesudah tanggal expired_at. Format yang diterima diawali
   * "YYYY-MM-DD" (mis. "2026-12-13", "2026-12-13 00:00:00", ISO). Tak terbaca = tidak berlaku.
   */
  private masihBerlaku(b: Baris): boolean {
    if (!b.token || !b.expired_at) return false;
    const m = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(b.expired_at.trim());
    if (!m) return false;
    const hari = Date.parse(`${m[1]}T00:00:00Z`);
    if (Number.isNaN(hari)) return false;
    return this.jam.now().getTime() < hari + 24 * 60 * 60 * 1000;
  }

  private bolehLoginPada(b: Baris | undefined): Date | null {
    if (!b?.last_login_at) return null;
    return new Date(Date.parse(b.last_login_at) + JEDA_LOGIN_MS);
  }

  async ambilToken(): Promise<string> {
    const b = this.baca();
    if (b?.tidak_aktif) throw new KredensialTidakAktifError();
    if (b?.token) {
      if (this.masihBerlaku(b)) return b.token;
      // Setelah masa berlaku kredensial mati; spec US6 skenario 3 melarang mencoba login lagi.
      this.tandaiTidakAktif();
      throw new KredensialTidakAktifError(
        `Token MAGMA sudah kedaluwarsa (expired_at ${b.expired_at ?? "kosong"}). Kredensial dianggap tidak aktif; aplikasi berjalan dari snapshot.`,
      );
    }

    const boleh = this.bolehLoginPada(b);
    if (boleh && this.jam.now().getTime() < boleh.getTime()) throw new LoginDitolakError(boleh);

    const mulai = this.jam.now().toISOString();
    try {
      const r = await this.login();
      this.tulis({ token: r.token, expired_at: r.expired_at, last_login_at: mulai, last_login_ok: 1 });
      return r.token;
    } catch (e) {
      // Kredensial belum diisi bukan percobaan login: tidak dihitung.
      if (e instanceof LoginKredensialDitolakError) {
        this.tulis({ last_login_at: mulai, last_login_ok: 0, tidak_aktif: 1 });
      } else if (!(e instanceof KredensialTidakAktifError)) {
        this.tulis({ last_login_at: mulai, last_login_ok: 0 });
      }
      throw e;
    }
  }

  tandaiTidakAktif(): void {
    this.tulis({ tidak_aktif: 1 });
  }

  /** Pemulihan manual (kredensial diperpanjang panitia): hapus tanda dan token lama. Tidak login; last_login_at tetap. */
  resetTidakAktif(): void {
    this.tulis({ tidak_aktif: 0, token: null, expired_at: null });
  }

  status(): {
    adaToken: boolean;
    loginTerakhir: string | null;
    bolehLoginPada: string | null;
    expiredAt: string | null;
    tidakAktif: boolean;
  } {
    const b = this.baca();
    return {
      adaToken: !!b?.token,
      loginTerakhir: b?.last_login_at ?? null,
      bolehLoginPada: this.bolehLoginPada(b)?.toISOString() ?? null,
      expiredAt: b?.expired_at ?? null,
      tidakAktif: !!b?.tidak_aktif,
    };
  }
}
