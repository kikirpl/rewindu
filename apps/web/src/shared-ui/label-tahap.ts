/**
 * Penomoran tahap (T06d, review akhir kedua m2). Tahap index 0 = pembuka tanpa voting dan tidak diberi nomor;
 * tahap voting pertama (index 1) tampil sebagai "Tahap 1". Jadi nomor = index, dan jumlah tahap = jumlah tahap skenario - 1.
 */
export const nomorTahap = (tahapIndex: number): number => tahapIndex;
export const jumlahTahapVoting = (jumlahTahap: number): number => Math.max(0, jumlahTahap - 1);
export function labelTahap(tahapIndex: number, jumlahTahap?: number): string {
  return jumlahTahap === undefined
    ? `Tahap ${nomorTahap(tahapIndex)}`
    : `Tahap ${nomorTahap(tahapIndex)}/${jumlahTahapVoting(jumlahTahap)}`;
}
