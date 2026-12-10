import { parseArgs } from "node:util";
import type Database from "better-sqlite3";
import { buatKodeAkses, cabutKodeAkses } from "../auth/kode-akses.js";

export type KonteksCli = { db: Database.Database; cetak: (s: string) => void };

export function kodeCreate(argv: string[], { db, cetak }: KonteksCli): number {
  const { values } = parseArgs({
    args: argv,
    options: { label: { type: "string" }, hari: { type: "string", default: "7" } },
  });
  const hari = Number(values.hari);
  if (!values.label || !Number.isFinite(hari) || hari <= 0) {
    cetak('Pemakaian: code:create --label "Guru SMPN 1" [--hari 7]');
    return 1;
  }
  const { id, kode } = buatKodeAkses(db, values.label, hari);
  cetak(`Kode akses #${id} (${values.label}, berlaku ${hari} hari):`);
  cetak(kode);
  cetak("Catat sekarang. Kode ini tidak akan ditampilkan lagi.");
  return 0;
}

export function kodeRevoke(argv: string[], { db, cetak }: KonteksCli): number {
  const { positionals, values } = parseArgs({
    args: argv,
    options: { id: { type: "string" } },
    allowPositionals: true,
  });
  const id = Number(values.id ?? positionals[0]);
  if (!Number.isInteger(id)) {
    cetak("Pemakaian: code:revoke --id <nomor>");
    return 1;
  }
  const ada = db.prepare("select 1 from facilitator_code where id = ?").get(id);
  if (!ada) {
    cetak(`Kode #${id} tidak ditemukan.`);
    return 1;
  }
  cabutKodeAkses(db, id);
  cetak(`Kode #${id} dicabut.`);
  return 0;
}

export function kodeList(_argv: string[], { db, cetak }: KonteksCli): number {
  const rows = db
    .prepare("select id, label, expires_at, revoked_at from facilitator_code order by id")
    .all() as { id: number; label: string; expires_at: string; revoked_at: string | null }[];
  if (rows.length === 0) cetak("Belum ada kode akses.");
  const now = new Date().toISOString();
  for (const r of rows) {
    const status = r.revoked_at ? "dicabut" : r.expires_at <= now ? "kedaluwarsa" : "aktif";
    cetak(`#${r.id}\t${r.label}\t${status}\tberlaku s/d ${r.expires_at}`);
  }
  return 0;
}
