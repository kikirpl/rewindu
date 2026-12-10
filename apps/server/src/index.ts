import { networkInterfaces } from "node:os";
import { pathToFileURL } from "node:url";
import qrcode from "qrcode";
import { loadConfig } from "./config.js";
import { openDb } from "./db/index.js";
import { jamSistem } from "./jam.js";
import { buildServer } from "./server.js";

function urlLan(port: number): string[] {
  const hasil: string[] = [];
  for (const daftar of Object.values(networkInterfaces())) {
    for (const a of daftar ?? []) if (a.family === "IPv4" && !a.internal) hasil.push(`http://${a.address}:${port}`);
  }
  return hasil;
}

export async function main(): Promise<void> {
  try {
    process.loadEnvFile(".env");
  } catch {
    /* .env belum ada: server tetap jalan tanpa kredensial MAGMA */
  }
  const config = loadConfig(process.env);
  const db = openDb(config.dbPath);
  const srv = await buildServer({ config, db, jam: jamSistem });
  await srv.app.listen({ host: config.host, port: config.port });

  const alamat = urlLan(config.port);
  console.log(`Rewindu berjalan di http://localhost:${config.port}`);
  for (const u of alamat.length ? alamat : []) {
    console.log(`\nLAN: ${u}`);
    console.log(await qrcode.toString(u, { type: "terminal" }));
  }

  let berhenti = false;
  const hentikan = async () => {
    if (berhenti) return;
    berhenti = true;
    await srv.tutup();
    db.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void hentikan());
  process.on("SIGTERM", () => void hentikan());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  });
}
