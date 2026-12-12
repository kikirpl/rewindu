// Uji visual layar fasilitator lewat Edge headless + DevTools Protocol (tanpa paket tambahan).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
// Jalankan dari root repo. Butuh server yang sudah berjalan, Microsoft Edge, dan env REWINDU_KODE. Tangkapan layar ke data/uji-layar/.
const DIR = (process.env.KELUARAN_UJI ?? "data/uji-layar") + "/";
fs.mkdirSync(DIR, { recursive: true });
const EDGE = process.env.EDGE_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = process.env.REWINDU_BASE ?? "http://127.0.0.1:3999";
const kode = process.env.REWINDU_KODE;
if (!kode) throw new Error("isi env REWINDU_KODE dengan kode akses fasilitator (npm run admin -- code:create)");
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
// Ukuran layar proyektor (bawaan 1600x900); mis. LEBAR=1920 TINGGI=1080 atau LEBAR=1280 TINGGI=720.
const LEBAR = Number(process.env.LEBAR ?? 1600), TINGGI = Number(process.env.TINGGI ?? 900);
// Edge menolak --user-data-dir relatif ("requires a non-default data directory"), jadi path dijadikan absolut.
const profil = path.resolve(DIR, "edge-profil");
fs.rmSync(profil, { recursive: true, force: true });
const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=9333", `--user-data-dir=${profil}`, `--window-size=${LEBAR},${TINGGI}`,
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-first-run", "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 50 && !target; i++) { try { target = (await (await fetch("http://127.0.0.1:9333/json")).json()).find((t) => t.type === "page"); } catch {} await jeda(200); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const tunggu = new Map(); const konsol = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && tunggu.has(m.id)) { tunggu.get(m.id)(m); tunggu.delete(m.id); }
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) konsol.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Runtime.exceptionThrown") konsol.push("EXC " + m.params.exceptionDetails.text + " " + (m.params.exceptionDetails.exception?.description ?? ""));
});
const kirim = (method, params = {}) => new Promise((r) => { const i = ++id; tunggu.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await kirim("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await kirim("Runtime.enable"); await kirim("Page.enable");
await kirim("Emulation.setDeviceMetricsOverride", { width: LEBAR, height: TINGGI, deviceScaleFactor: 1, mobile: false });
async function foto(nama, tunggu = 6000) {
  await jeda(tunggu);
  const r = await kirim("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(DIR + nama + ".png", Buffer.from(r.result.data, "base64"));
  console.log("foto", nama);
}
const klik = async (pola) => {
  const hasil = await ev(`(() => { const b = [...document.querySelectorAll('button')].find(b => !b.disabled && ${pola}.test(b.textContent)); if (!b) return 'TIDAK ADA: ' + [...document.querySelectorAll('button')].map(b => b.textContent + (b.disabled ? '(nonaktif)' : '')).join(' | '); b.click(); return b.textContent; })()`);
  console.log("klik", hasil); await jeda(900); return hasil;
};
await kirim("Page.navigate", { url: BASE + "/fasil" }); await jeda(2000);
console.log("login", await ev(`fetch('/api/fasil/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kode: ${JSON.stringify(kode)} }) }).then(r => r.status)`));
await ev("localStorage.clear()");
await kirim("Page.reload"); await jeda(2500);
await foto("00-pilih-skenario", 1500);
await klik("/Buat sesi baru/");
await foto("01-lobi", 3000);
await klik("/Mulai sesi/");
await foto("02-pembuka", 9000);
const fotoTahap = { 1: ["pengantar"], 3: ["pengantar", "rekomendasi", "panduan"], 5: ["pengantar"], 6: ["pengantar"] };
await klik("/Mulai tahap/");
for (let t = 1; t <= 6; t++) {
  if (fotoTahap[t]?.includes("pengantar")) await foto(`t${t}-pengantar`, 7000); else await jeda(1200);
  for (const [pola, fase] of [["/Buka voting/", "voting"], ["/Kunci voting/", "terkunci"], ["/Buka hasil/", "hasil"], ["/Buka rekomendasi/", "rekomendasi"], ["/Buka kewenangan/", "panduan"]]) {
    await klik(pola);
    if (fotoTahap[t]?.includes(fase)) await foto(`t${t}-${fase}`, 2500);
  }
  await klik(t === 6 ? "/ke debrief/" : "/ke tahap \\d/");
}
await foto("09-debrief", 9000);
console.log("galat konsol:", konsol.length ? konsol.slice(0, 15) : "tidak ada");
ws.close(); edge.kill();
process.exit(0);
