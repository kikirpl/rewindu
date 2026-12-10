import type { Jam } from "../jam.js";

export class RateLimiter {
  private mulai: number[] = [];
  private antrean: Promise<unknown> = Promise.resolve();

  constructor(
    private jam: Jam,
    private opts: { perMenit: number; jedaMinMs: number },
  ) {}

  jalankan<T>(fn: () => Promise<T>): Promise<T> {
    const hasil = this.antrean.then(async () => {
      await this.tunggu();
      this.mulai.push(this.jam.now().getTime());
      return fn();
    });
    this.antrean = hasil.catch(() => undefined);
    return hasil;
  }

  private async tunggu(): Promise<void> {
    for (;;) {
      const sekarang = this.jam.now().getTime();
      this.mulai = this.mulai.filter((t) => sekarang - t < 60_000);
      let tunggu = 0;
      const terakhir = this.mulai[this.mulai.length - 1];
      if (terakhir !== undefined) tunggu = Math.max(tunggu, terakhir + this.opts.jedaMinMs - sekarang);
      if (this.mulai.length >= this.opts.perMenit) {
        tunggu = Math.max(tunggu, this.mulai[0]! + 60_000 - sekarang);
      }
      if (tunggu <= 0) return;
      await this.jam.sleep(tunggu);
    }
  }
}
