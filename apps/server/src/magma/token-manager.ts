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

/**
 * Fungsi murni: token mati pukul 00.00 UTC sesudah tanggal expired_at. Format yang diterima diawali
 * "YYYY-MM-DD" (mis. "2026-12-13", "2026-12-13 00:00:00", ISO). Tak terbaca atau kosong = tidak berlaku.
 * Tidak login dan tidak memanggil MAGMA.
 */
export function tokenMasihBerlaku(expiredAt: string | null | undefined, sekarang: Date): boolean {
  if (!expiredAt) return false;
  const m = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(expiredAt.trim());
  if (!m) return false;
  const hari = Date.parse(`${m[1]}T00:00:00Z`);
  if (Number.isNaN(hari)) return false;
  return sekarang.getTime() < hari + 24 * 60 * 60 * 1000;
}

export type LoginFn = () => Promise<{ token: string; expired_at: string }>;

export class TokenManager {
  private loginBerjalan: Promise<string> | null = null;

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

  private masihBerlaku(b: Baris): boolean {
    return !!b.token && tokenMasihBerlaku(b.expired_at, this.jam.now());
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

    // Panggilan paralel dalam satu proses berbagi satu login.
    if (this.loginBerjalan) return this.loginBerjalan;
    const boleh = this.bolehLoginPada(b);
    if (boleh && this.jam.now().getTime() < boleh.getTime()) throw new LoginDitolakError(boleh);

    const mulai = this.jam.now().toISOString();
    // Reservasi atomik (satu pernyataan UPDATE bersyarat) SEBELUM login: antarproses hanya satu pemenang;
    // proses lain, atau crash di tengah login, tidak bisa login ulang dalam 60 menit.
    const batas = new Date(this.jam.now().getTime() - JEDA_LOGIN_MS).toISOString();
    this.db.prepare("insert or ignore into magma_token (id) values (1)").run();
    const menang = this.db
      .prepare("update magma_token set last_login_at = ? where id = 1 and (last_login_at is null or last_login_at <= ?)")
      .run(mulai, batas);
    if (Number(menang.changes) === 0) {
      // Kalah: proses lain baru saja login/mereservasi. Pakai token barunya bila sudah ada.
      const t = this.baca();
      if (t?.tidak_aktif) throw new KredensialTidakAktifError();
      if (t && this.masihBerlaku(t)) return t.token as string;
      throw new LoginDitolakError(this.bolehLoginPada(t) ?? new Date(this.jam.now().getTime() + JEDA_LOGIN_MS));
    }
    const p = (async () => {
      await null; // pastikan loginBerjalan terpasang sebelum finally berjalan
      try {
        const r = await this.login();
        this.tulis({ token: r.token, expired_at: r.expired_at, last_login_at: mulai, last_login_ok: 1 });
        return r.token;
      } catch (e) {
        if (e instanceof LoginKredensialDitolakError) {
          this.tulis({ last_login_at: mulai, last_login_ok: 0, tidak_aktif: 1 });
        } else if (e instanceof KredensialTidakAktifError) {
          // Kredensial belum diisi bukan percobaan login: batalkan reservasi.
          this.tulis({ last_login_at: b?.last_login_at ?? null });
        } else {
          this.tulis({ last_login_at: mulai, last_login_ok: 0 });
        }
        throw e;
      } finally {
        this.loginBerjalan = null;
      }
    })();
    this.loginBerjalan = p;
    return p;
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
