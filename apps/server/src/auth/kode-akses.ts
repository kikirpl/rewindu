import type { Db } from "../db/index.js";
import { randomBytes, randomInt, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Jam } from "../jam.js";
import { jamSistem } from "../jam.js";

// Tanpa karakter yang mudah tertukar (0/O, 1/I/L).
export const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const PANJANG_KODE = 10;
const HARI_MS = 24 * 3600_000;

const scryptAsync = promisify(scrypt) as (kode: string, salt: Buffer, panjang: number) => Promise<Buffer>;

/** Hanya untuk pembuatan kode lewat CLI admin (sekali jalan, bukan jalur request server). */
function hashKode(kode: string, salt: Buffer): Buffer {
  return scryptSync(kode, salt, 32);
}
/** Jalur login: async supaya event loop (socket, timer voting) tidak terblokir setiap percobaan. */
function hashKodeAsync(kode: string, salt: Buffer): Promise<Buffer> {
  return scryptAsync(kode, salt, 32);
}

export function buatKodeAkses(
  db: Db,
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

export async function verifikasiKodeAkses(db: Db, kode: string, jam: Jam): Promise<number | null> {
  const now = jam.now().toISOString();
  const rows = db
    .prepare(
      "select id, code_hash, salt from facilitator_code where revoked_at is null and expires_at > ?",
    )
    .all(now) as { id: number; code_hash: string; salt: string }[];
  let cocok: number | null = null;
  // Periksa semua baris (tanpa berhenti dini) supaya waktu tidak membocorkan posisi.
  for (const r of rows) {
    const calon = await hashKodeAsync(kode, Buffer.from(r.salt, "hex"));
    if (timingSafeEqual(calon, Buffer.from(r.code_hash, "hex")) && cocok === null) cocok = r.id;
  }
  return cocok;
}

export function cabutKodeAkses(db: Db, id: number, jam: Jam = jamSistem): void {
  db.prepare("update facilitator_code set revoked_at = ? where id = ? and revoked_at is null").run(
    jam.now().toISOString(),
    id,
  );
}
