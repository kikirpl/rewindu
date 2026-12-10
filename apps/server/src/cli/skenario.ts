import { parseArgs } from "node:util";
import { loadConfig } from "../config.js";
import { openDb } from "../db/index.js";
import { kontenTahap } from "../scenario/filter.js";
import { muatSkenario } from "../scenario/loader.js";
import { cabutTerbit, terbitkan } from "../scenario/terbit.js";

export type Perintah = (argv: string[], tulis: (s: string) => void) => Promise<number> | number;

const opsi = { id: { type: "string" as const }, tahap: { type: "string" as const } };

export const validate: Perintah = (argv, tulis) => {
  const { values } = parseArgs({ args: argv, options: opsi });
  const dimuat = muatSkenario(loadConfig(process.env).scenarioDir);
  const daftar = [...dimuat].filter(([id]) => !values.id || id === values.id);
  if (daftar.length === 0) {
    tulis(values.id ? `Skenario "${values.id}" tidak ditemukan.` : "Tidak ada skenario.");
    return 1;
  }
  let gagal = 0;
  for (const [id, m] of daftar) {
    if (m.galat.length === 0) tulis(`${id}: LOLOS`);
    else {
      gagal++;
      tulis(`${id}: GAGAL`);
      m.galat.forEach((g) => tulis(`  - ${g}`));
    }
  }
  return gagal ? 1 : 0;
};

export const preview: Perintah = (argv, tulis) => {
  const { values } = parseArgs({ args: argv, options: opsi });
  if (!values.id || values.tahap === undefined) {
    tulis("Pemakaian: preview --id <skenario> --tahap <n>");
    return 1;
  }
  const m = muatSkenario(loadConfig(process.env).scenarioDir).get(values.id);
  if (!m?.skenario) {
    tulis(m ? m.galat.join("\n") : `Skenario "${values.id}" tidak ditemukan.`);
    return 1;
  }
  const n = Number(values.tahap);
  if (!Number.isInteger(n) || n < 0 || n >= m.skenario.tahap.length) {
    tulis(`Tahap harus bilangan bulat 0 sampai ${m.skenario.tahap.length - 1}.`);
    return 1;
  }
  tulis(JSON.stringify(kontenTahap(m.skenario, n), null, 2));
  return 0;
};

export const publish: Perintah = (argv, tulis) => {
  const { values } = parseArgs({ args: argv, options: opsi });
  const cfg = loadConfig(process.env);
  const db = openDb(cfg.dbPath);
  const ids = values.id ? [values.id] : [...muatSkenario(cfg.scenarioDir).keys()];
  let gagal = 0;
  for (const id of ids) {
    const r = terbitkan(db, cfg.scenarioDir, id);
    if (r.ok) tulis(`${id}: TERBIT`);
    else {
      gagal++;
      tulis(`${id}: DITOLAK`);
      r.galat.forEach((g) => tulis(`  - ${g}`));
    }
  }
  return gagal ? 1 : 0;
};

export const unpublish: Perintah = (argv, tulis) => {
  const { values } = parseArgs({ args: argv, options: opsi });
  if (!values.id) {
    tulis("Pemakaian: unpublish --id <skenario>");
    return 1;
  }
  const ada = cabutTerbit(openDb(loadConfig(process.env).dbPath), values.id);
  tulis(ada ? `${values.id}: tidak terbit lagi` : `${values.id}: belum pernah diterbitkan`);
  return ada ? 0 : 1;
};

export const perintahSkenario: Record<string, Perintah> = { validate, preview, publish, unpublish };
