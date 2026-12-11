/** Hanya tautan http/https yang boleh dijadikan `href` (sumber resmi dari data, Review Focus 4). */
export function tautanAman(url: string): boolean {
  try {
    const p = new URL(url).protocol;
    return p === "http:" || p === "https:";
  } catch {
    return false;
  }
}
