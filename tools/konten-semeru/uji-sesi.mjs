// Simulasi satu sesi penuh skenario Semeru: 1 fasilitator + 2 peserta lewat socket, memeriksa muatan server per fase.
import fs from "node:fs";
import { createRequire } from "node:module";
// Jalankan dari root repo. Butuh server yang sudah berjalan (lihat README) dan kode akses fasilitator di env REWINDU_KODE.
const R = process.cwd();
const req = createRequire(R + "/apps/server/package.json");
const { io } = req("socket.io-client");
const BASE = process.env.REWINDU_BASE ?? "http://127.0.0.1:3999";
const kode = process.env.REWINDU_KODE;
if (!kode) throw new Error("isi env REWINDU_KODE dengan kode akses fasilitator (npm run admin -- code:create)");
const KELUAR = process.env.KELUARAN_UJI ?? "data/uji-sesi";
fs.mkdirSync(KELUAR, { recursive: true });
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + "/api/health")).ok) break; } catch {} await jeda(200); }
const login = await fetch(BASE + "/api/fasil/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode }) });
if (login.status !== 200) throw new Error("login fasil " + login.status);
const cookie = login.headers.get("set-cookie").split(";")[0];
const daftar = await fetch(BASE + "/api/fasil/scenarios", { headers: { cookie } }).then((r) => r.json());
console.log("skenario terbit:", daftar.map((d) => d.id).join(", "));
const sesi = await fetch(BASE + "/api/fasil/sessions", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ scenarioId: "semeru-2021-12-04" }) }).then((r) => r.json());
console.log("ruang", sesi.roomCode, "join", sesi.joinUrl.replace(/\/j\/.*/, "/j/<kode>"));

function sambung(auth, headers) {
  const s = io(BASE, { transports: ["websocket"], auth, extraHeaders: headers, reconnection: false });
  const log = [];
  s.onAny((ev, d) => log.push({ ev, d }));
  return { s, log };
}
const fasil = sambung({ peran: "fasil", sessionId: sesi.sessionId }, { cookie });
const p1 = sambung({ peran: "peserta", roomCode: sesi.roomCode, deviceId: "sim-perangkat-0001" });
const p2 = sambung({ peran: "peserta", roomCode: sesi.roomCode, deviceId: "sim-perangkat-0002" });
await jeda(800);
p1.s.emit("peserta:gabung", { peran: "warga" });
p2.s.emit("peserta:gabung", { peran: "perangkat_desa" });
await jeda(500);

const statusTerakhir = (k) => [...k.log].reverse().find((x) => x.ev === "sesi:status")?.d;
async function aksi(a, faseHarus) {
  await jeda(260);
  const n = fasil.log.length;
  fasil.s.emit(`fasil:${a}`, {});
  for (let i = 0; i < 50; i++) {
    const baru = fasil.log.slice(n).filter((x) => x.ev === "sesi:status" || x.ev === "galat");
    const g = baru.find((x) => x.ev === "galat");
    if (g) throw new Error(`galat ${a}: ${JSON.stringify(g.d)}`);
    if (baru.some((x) => x.d.fase === faseHarus)) { await jeda(150); return; }
    await jeda(100);
  }
  throw new Error(`timeout ${a} → ${faseHarus}`);
}

await aksi("mulai", "pembuka");
const jumlahTahap = 7;
await aksi("tahapBerikutnya", "pengantar");
for (let t = 1; t < jumlahTahap; t++) {
  await aksi("bukaVoting", "voting");
  p1.s.emit("peserta:pilih", { tahapIndex: t, optionId: "A" });
  await jeda(250);
  p2.s.emit("peserta:pilih", { tahapIndex: t, optionId: t % 2 ? "B" : "C" });
  await jeda(300);
  await aksi("kunci", "terkunci");
  await aksi("bukaHasil", "hasil");
  await aksi("bukaRekomendasi", "rekomendasi");
  await aksi("bukaPanduan", "panduan");
  await aksi("tahapBerikutnya", t === jumlahTahap - 1 ? "debrief" : "pengantar");
}
const csv = await fetch(`${BASE}/api/fasil/sessions/${sesi.sessionId}/export.csv`, { headers: { cookie } }).then((r) => r.text());
await aksi("tutup", "ditutup");
await jeda(500);
for (const k of [fasil, p1, p2]) k.s.close();

// ---------- pemeriksaan ----------
const LARANG = /11 ?km|13 ?km|16 ?km|17 ?km|Level III|Siaga|KRB|korban|meninggal|luka|hilang|terbit_kemudian/i;
let masalah = 0;
const lapor = (m) => { masalah++; console.log("MASALAH:", m); };
for (const [nama, k] of [["fasil", fasil], ["peserta1", p1], ["peserta2", p2]]) {
  const st = k.log.filter((x) => x.ev === "sesi:status").map((x) => x.d);
  const galat = k.log.filter((x) => x.ev === "galat");
  if (galat.length) lapor(`${nama} menerima galat: ${JSON.stringify(galat.map((g) => g.d))}`);
  for (const d of st) {
    if (d.fase === "debrief" || d.fase === "ditutup") continue;
    const teks = JSON.stringify(d);
    const m = teks.match(LARANG);
    if (m) lapor(`${nama} fase ${d.fase} tahap ${d.tahapIndex}: ditemukan "${m[0]}"`);
    if (nama !== "fasil" && ["pengantar", "voting", "terkunci", "hasil"].includes(d.fase) && d.rekomendasi) lapor(`${nama} menerima rekomendasi di fase ${d.fase}`);
    if (nama !== "fasil" && d.fase !== "panduan" && d.panduan && d.panduan.length) lapor(`${nama} menerima panduan di fase ${d.fase}`);
  }
  const fase = [...new Set(st.map((d) => `${d.tahapIndex}:${d.fase}`))];
  console.log(`${nama}: ${st.length} status, ${fase.length} kombinasi tahap:fase`);
}
// Ringkas isi per tahap seperti yang diterima peserta 1 di fase rekomendasi
const st1 = p1.log.filter((x) => x.ev === "sesi:status").map((x) => x.d);
const contoh = st1.find((d) => d.fase === "rekomendasi");
console.log("kunci muatan peserta (fase rekomendasi):", Object.keys(contoh).join(", "));
fs.writeFileSync(`${KELUAR}/muatan-peserta.json`, JSON.stringify(st1, null, 1));
fs.writeFileSync(`${KELUAR}/muatan-fasil.json`, JSON.stringify(fasil.log.filter((x) => x.ev === "sesi:status").map((x) => x.d), null, 1));
const deb = st1.find((d) => d.fase === "debrief");
console.log("debrief peserta:", deb ? JSON.stringify(deb.debrief).length + " karakter" : "TIDAK ADA");
console.log("CSV ekspor (baris pertama + jumlah baris):", csv.split("\n")[0], "|", csv.trim().split("\n").length);
console.log(masalah ? `SELESAI DENGAN ${masalah} MASALAH` : "SELESAI: 0 masalah");
process.exit(masalah ? 1 : 0);
