import { aturTeks } from "./dom.js";

/**
 * Mengisi `root` dengan banner replay wajib (Konstitusi Prinsip II, Global Constraints).
 * `root` adalah elemen banner yang sudah ada di halaman; isinya ditulis lewat `aturTeks`.
 * Tanggal opsional: layar yang belum tahu tanggal (kode salah, server tak terjangkau) memakai versi tanpa tanggal plus atribusi.
 * Versi bertanggal dipecah menjadi cap "REPLAY HISTORIS [tanggal]" + sisa kalimat (T14), dengan teks gabungan yang sama persis.
 * Banner tidak dibangun ulang bila teksnya sudah sama, supaya live region (`role="status"`) tidak diumumkan ulang di setiap status.
 */
export function pasangBanner(root: HTMLElement, tanggalKejadian?: string): void {
  if (!tanggalKejadian) {
    const teks = "REPLAY HISTORIS, bukan status terkini, bukan kanal peringatan resmi PVMBG · MAGMA Indonesia, PVMBG";
    if (root.textContent !== teks || root.querySelector(".cap")) aturTeks(root, teks);
    return;
  }
  const cap = `REPLAY HISTORIS ${tanggalKejadian}`;
  const sisa = " · bukan status terkini · bukan kanal peringatan resmi PVMBG";
  if (root.querySelector(".cap")?.textContent === cap && root.textContent === cap + sisa) return;
  const elCap = document.createElement("span");
  elCap.className = "cap";
  aturTeks(elCap, cap);
  const elSisa = document.createElement("span");
  elSisa.className = "sisa";
  aturTeks(elSisa, sisa);
  root.replaceChildren(elCap, elSisa);
}
