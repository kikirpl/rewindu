import { aturTeks } from "./dom.js";

/**
 * Mengisi `root` dengan banner replay wajib (Konstitusi Prinsip II, Global Constraints).
 * `root` adalah elemen banner yang sudah ada di halaman; isinya ditulis lewat `aturTeks`.
 */
export function pasangBanner(root: HTMLElement, tanggalKejadian: string): void {
  aturTeks(root, `REPLAY HISTORIS ${tanggalKejadian} · bukan status terkini · bukan kanal peringatan resmi PVMBG`);
}
