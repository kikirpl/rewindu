/**
 * Satu-satunya jalur menulis teks dari data (server, skenario, rekomendasi resmi) ke DOM.
 * Hanya `textContent`: karakter `<` dan HTML tidak pernah dieksekusi (Review Focus 4).
 */
export function aturTeks(el: HTMLElement, teks: string): void {
  el.textContent = teks;
}
