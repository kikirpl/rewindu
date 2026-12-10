import type Database from "better-sqlite3";
import type { Jam } from "../jam.js";
import { KredensialTidakAktifError, LoginDitolakError } from "./errors.js";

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
    private db: Database.Database,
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

  /** Token mati pukul 00.00 UTC sesudah tanggal expired_at. */
  private masihBerlaku(b: Baris): boolean {
    if (!b.token || !b.expired_at) return false;
    const hari = Date.parse(`${b.expired_at.slice(0, 10)}T00:00:00Z`);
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
    if (b && this.masihBerlaku(b)) return b.token as string;

    const boleh = this.bolehLoginPada(b);
    if (boleh && this.jam.now().getTime() < boleh.getTime()) throw new LoginDitolakError(boleh);

    const mulai = this.jam.now().toISOString();
    try {
      const r = await this.login();
      this.tulis({ token: r.token, expired_at: r.expired_at, last_login_at: mulai, last_login_ok: 1 });
      return r.token;
    } catch (e) {
      // Kredensial belum diisi bukan percobaan login: tidak dihitung.
      if (!(e instanceof KredensialTidakAktifError)) {
        this.tulis({ last_login_at: mulai, last_login_ok: 0 });
      }
      throw e;
    }
  }

  tandaiTidakAktif(): void {
    this.tulis({ tidak_aktif: 1 });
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
