import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { openDb } from "../db/index.js";
import type { Konteks, Perintah } from "./konteks.js";

function lokasiDb(k: Konteks): string {
  const row = k.db().prepare("pragma database_list").all() as { name: string; file: string }[];
  return row.find((r) => r.name === "main")?.file ?? "";
}

const salinTanpaToken: Perintah = {
  ringkas: "db:salin-tanpa-token <tujuan.db>",
  jalankan(argv, k) {
    const [tujuan, ...lebih] = argv;
    if (!tujuan || lebih.length) throw new Error("Pakai: db:salin-tanpa-token <tujuan.db>");
    const asli = lokasiDb(k);
    const tujuanAbs = resolve(tujuan);
    if (existsSync(tujuanAbs)) throw new Error(`Tujuan sudah ada: ${tujuanAbs}. Perintah ini tidak menimpa berkas.`);
    if (asli && existsSync(asli) && tujuanAbs === realpathSync(asli)) throw new Error("Tujuan sama dengan db asli.");
    // VACUUM INTO menulis salinan utuh yang bersih (tanpa halaman bebas yang masih memuat sisa token).
    k.db().exec(`VACUUM INTO '${tujuanAbs.replace(/'/g, "''")}'`);
    const salinan = openDb(tujuanAbs);
    try {
      salinan.exec("update magma_token set token = null, expired_at = null");
      // Salinan dibagikan ke penulis konten: data per peserta (privasi, Prinsip V) tidak ikut.
      for (const t of ["vote", "stage_lock", "participant"]) salinan.exec(`delete from ${t}`);
      // Bersihkan sisa halaman lama agar byte token tidak tertinggal di berkas.
      salinan.exec("PRAGMA wal_checkpoint(TRUNCATE)");
      salinan.exec("PRAGMA journal_mode = DELETE");
      salinan.exec("VACUUM");
    } finally {
      salinan.close();
    }
    k.cetak(`Salinan tanpa token ditulis ke ${tujuanAbs}. Hanya berkas ini yang boleh dibagikan, bukan data/app.db.`);
  },
};

export const perintahDb: Record<string, Perintah> = { "db:salin-tanpa-token": salinTanpaToken };
