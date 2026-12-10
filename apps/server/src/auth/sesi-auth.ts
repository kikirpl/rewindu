import type Database from "better-sqlite3";
import { createHash, randomBytes } from "node:crypto";
import type { Jam } from "../jam.js";

const DETIK_SESI = 8 * 3600;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function buatSesiAuth(db: Database.Database, codeId: number, jam: Jam): string {
  const token = randomBytes(32).toString("base64url");
  db.prepare(
    "insert into auth_session(token_hash, role, facilitator_code_id, expires_at) values (?, 'fasil', ?, ?)",
  ).run(sha256(token), codeId, new Date(jam.now().getTime() + DETIK_SESI * 1000).toISOString());
  return token;
}

export function cekSesiAuth(db: Database.Database, token: string, jam: Jam): { codeId: number } | null {
  const row = db
    .prepare(
      `select a.facilitator_code_id as codeId from auth_session a
       join facilitator_code f on f.id = a.facilitator_code_id
       where a.token_hash = ? and a.role = 'fasil' and a.expires_at > ? and f.revoked_at is null`,
    )
    .get(sha256(token), jam.now().toISOString()) as { codeId: number } | undefined;
  return row ? { codeId: row.codeId } : null;
}

export function opsiCookie(isHttps: boolean): {
  httpOnly: true;
  sameSite: "strict";
  secure: boolean;
  path: "/";
  maxAge: 28800;
} {
  return { httpOnly: true, sameSite: "strict", secure: isHttps, path: "/", maxAge: 28800 };
}
