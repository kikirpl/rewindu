import { LABEL_PERAN, Peran as PeranSchema } from "@rewindu/shared";
import type { SesiStore } from "./store.js";

type Baris = { tahap: number; judul: string; pilihan: string; teks_pilihan: string; peran: string; jumlah: number };

function kumpulBaris(store: SesiStore, sessionId: string): Baris[] {
  const skenario = store.skenarioDari(sessionId);
  const baris: Baris[] = [];
  skenario.tahap.forEach((t, i) => {
    if (!t.pertanyaan) return;
    const h = store.hasil(sessionId, i);
    const teks = new Map<string, string>();
    for (const o of t.pilihan ?? []) teks.set(o.id, o.teks);
    for (const d of Object.values(t.pilihanPerPeran ?? {})) for (const o of d) if (!teks.has(o.id)) teks.set(o.id, o.teks);
    for (const [id, perPeran] of Object.entries(h.perPilihan)) {
      for (const peran of PeranSchema.options) {
        baris.push({ tahap: i + 1, judul: t.judul, pilihan: id, teks_pilihan: teks.get(id) ?? "", peran: LABEL_PERAN[peran], jumlah: perPeran[peran] });
      }
    }
    for (const peran of PeranSchema.options) {
      baris.push({ tahap: i + 1, judul: t.judul, pilihan: "-", teks_pilihan: "Tidak menjawab", peran: LABEL_PERAN[peran], jumlah: h.tidakMenjawab[peran] });
    }
  });
  return baris;
}

function sel(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === "string" && s !== "-") s = `'${s}`; // cegah injeksi rumus spreadsheet
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function eksporCsv(store: SesiStore, sessionId: string): string {
  const kolom = ["tahap", "judul", "pilihan", "teks_pilihan", "peran", "jumlah"] as const;
  const out = [kolom.join(",")];
  for (const b of kumpulBaris(store, sessionId)) out.push(kolom.map((k) => sel(b[k])).join(","));
  return out.join("\n") + "\n";
}

export function eksporJson(store: SesiStore, sessionId: string): string {
  const sesi = store.ambil(sessionId);
  return JSON.stringify({ kodeRuang: sesi?.kodeRuang, scenarioId: sesi?.scenarioId, baris: kumpulBaris(store, sessionId) }, null, 2);
}
