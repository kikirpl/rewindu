import type { Fase } from "@rewindu/shared";

/** Tombol pilihan aktif hanya di fase voting, sebelum `batasWaktu` (jam lokal), dan tidak sedang menunggu server. Penguncian tetap oleh server. */
export function bisaPilih(fase: Fase, batasWaktu: string | null, sekarangMs: number, menunggu: boolean): boolean {
  if (fase !== "voting" || menunggu) return false;
  return batasWaktu === null || sekarangMs < Date.parse(batasWaktu);
}
