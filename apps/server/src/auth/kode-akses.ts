import type Database from "better-sqlite3";
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import type { Jam } from "../jam.js";
import { jamSistem } from "../jam.js";

// Tanpa karakter yang mudah tertukar (0/O, 1/I/L).
export const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const PANJANG_KODE = 10;
const HARI_MS = 24 * 3600_000;

function hashKode(kode: string, salt: Buffer): Buffer {
  return scryptSync(kode, salt, 32);
}

export function buatKodeAkses(
  db: Database.Database,
  label: string,
  hari: number,
  jam: Jam = jamSistem,
): { id: number; kode: string } {
  if (!Number.isFinite(hari) || hari <= 0) throw new Error("hari harus positif");
  let kode = "";
  for (let i = 0; i < PANJANG_KODE; i++) kode += ALFABET_KODE[randomInt(ALFABET_KODE.length)];
  const salt = randomBytes(16);
  const now = jam.now();
  const info = db
    .prepare(
      "insert into facilitator_code(label, code_hash, salt, expires_at, created_at) values (?, ?, ?, ?, ?)",
    )
    .run(
      label,
      hashKode(kode, salt).toString("hex"),
      salt.toString("hex"),
      new Date(now.getTime() + hari * HARI_MS).toISOString(),
      now.toISOString(),
    );
  return { id: Number(info.lastInsertRowid), kode };
}

export function verifikasiKodeAkses(db: Database.Database, kode: string, jam: Jam): number | null {
  const now = jam.now().toISOString();
  const rows = db
    .prepare(
      "select id, code_hash, salt from facilitator_code where revoked_at is null and expires_at > ?",
    )
    .all(now) as { id: number; code_hash: string; salt: string }[];
  let cocok: number | null = null;
  // Periksa semua baris (tanpa berhenti dini) supaya waktu tidak membocorkan posisi.
  for (const r of rows) {
    const calon = hashKode(kode, Buffer.from(r.salt, "hex"));
    if (timingSafeEqual(calon, Buffer.from(r.code_hash, "hex")) && cocok === null) cocok = r.id;
  }
  return cocok;
}

export function cabutKodeAkses(db: Database.Database, id: number, jam: Jam = jamSistem): void {
  db.prepare("update facilitator_code set revoked_at = ? where id = ? and revoked_at is null").run(
    jam.now().toISOString(),
    id,
  );
}
