import { aturTeks } from "./dom.js";

/**
 * Mengisi `root` dengan banner replay wajib (Konstitusi Prinsip II, Global Constraints).
 * `root` adalah elemen banner yang sudah ada di halaman; isinya ditulis lewat `aturTeks`.
 * Tanggal opsional: layar yang belum tahu tanggal (kode salah, server tak terjangkau) memakai versi tanpa tanggal plus atribusi.
 */
export function pasangBanner(root: HTMLElement, tanggalKejadian?: string): void {
  if (tanggalKejadian) {
    aturTeks(root, `REPLAY HISTORIS ${tanggalKejadian} · bukan status terkini · bukan kanal peringatan resmi PVMBG`);
  } else {
    aturTeks(root, "REPLAY HISTORIS, bukan status terkini, bukan kanal peringatan resmi PVMBG · MAGMA Indonesia, PVMBG");
  }
}
