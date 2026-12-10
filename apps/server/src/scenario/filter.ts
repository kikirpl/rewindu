import type { Butir, Skenario } from "@rewindu/shared";

/**
 * Filter diketahui-pada (Prinsip III), persis plan.md. Fungsi murni.
 * Butir "terbit_kemudian" tidak pernah dikembalikan di sini.
 */
export function kontenTahap(
  s: Skenario,
  i: number,
): { peristiwa: Butir[]; info: Butir[]; rekomendasi: Butir | undefined; panduan: Butir[] } {
  const t = s.tahap[i];
  if (!t) throw new Error(`Tahap ${i} tidak ada di skenario ${s.id}`);
  const w = Date.parse(t.waktu);
  const batas = Date.parse(s.batasRekonstruksi);
  const pada = (b: Butir) => Date.parse(b.diketahuiPada);
  const kejadian = (b: Butir) => Date.parse(b.waktuKejadian ?? b.diketahuiPada);
  const peristiwa = t.butir.filter((b) => b.jenis === "peristiwa" && kejadian(b) <= w && pada(b) <= batas);
  const info = t.butir.filter((b) => b.jenis === "info_saat_itu" && pada(b) <= w);
  const rekomendasi = t.butir
    .filter((b) => b.jenis === "rekomendasi" && pada(b) <= w)
    .sort((a, b) => pada(b) - pada(a))[0];
  return { peristiwa, info, rekomendasi, panduan: t.panduan.filter((b) => pada(b) <= w) };
}

/** Debrief boleh memuat semua butir, termasuk "terbit_kemudian". */
export function kontenDebrief(s: Skenario): { butir: Butir[]; lapisan: string[]; pertanyaanDiskusi: string[] } {
  return { butir: s.debrief.butir, lapisan: s.debrief.lapisan, pertanyaanDiskusi: s.debrief.pertanyaanDiskusi };
}
