// Layar fasilitator (fasil.html): login, pilih/lanjutkan sesi, lalu replay 3D + panel.
// Logika murni ada di tampilan.ts, gaya-peta.ts, panel.ts (diuji). Berkas ini hanya menyambungkan
// fetch, Socket.IO, DOM, dan peta. Semua teks data lewat aturTeks. Tanpa alarm, suara, atau notifikasi.

import { zonaUntukGunung } from "./zona.js";
import { io, type Socket } from "socket.io-client";
import QRCode from "qrcode";
import type { AksiFasil } from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { pasangBanner } from "../shared-ui/banner.js";
import { jumlahTahapVoting } from "../shared-ui/label-tahap.js";
import {
  blokStatusTerkini, el, konfirmasi, renderKepala, renderKepalaSimulasi, renderKeputusan, renderKontrol, renderLapisanBar, renderLinimasa, renderPanel,
  teksJumlahGabung,
} from "./panel.js";
import { PetaFasil } from "./peta.js";
import {
  formatSisa, langkahGabung, peringatanAlamat, pesanGalat, ringkasStatusTerkini, sisaDetik, urlGabung,
  type HasilSesi, type RespStatusTerkini, type StatusFasil,
} from "./tampilan.js";
import "./style.css";

type Skenario = { id: string; versi: string; gunung: string; kodeGunung?: string; zonaWaktu?: string; tanggalKejadian: string; jumlahTahap: number };
type SesiTersimpan = { sessionId: string; roomCode: string };

const KUNCI_SESI = "rewindu.fasil.sesi";
const SUBJUDUL = "Latihan membaca informasi resmi dan memutuskan, tahap demi tahap.";
const kapital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const $ = (id: string) => document.getElementById(id)!;
const banner = $("banner");
const layarAwal = $("layar-awal");
const layarSesi = $("layar-sesi");
const elPeta = $("peta");
const elLobi = $("lobi");
const elPanel = $("panel-isi");
const elTerkini = $("status-terkini");
const elKepala = $("kepala");
const elKepalaSimulasi = $("kepala-simulasi");
const elLapisanBar = $("lapisan-bar");
const elLinimasa = $("linimasa");
const elKeputusan = $("keputusan");
const elKontrol = $("kontrol");
const elPesan = $("pesan");
const elInfoPeta = $("info-peta");
const elEkspor = $("ekspor");

let socket: Socket | null = null;
let status: StatusFasil | null = null;
let hasil: HasilSesi | null = null;
let jumlah: { menjawab: number; total: number } | null = null;
let menunggu = false;
/** Sisa urutan REVEAL RESULTS (mis. bukaHasil setelah kunci): dikirim satu per satu setiap sesi:status datang. */
let antrian: AksiFasil[] = [];
/** T14f: lapisan peta yang disembunyikan fasilitator (tampilan saja, bukan bagian sesi). */
const lapisanTersembunyi = new Set<string>();
function toggleLapisan(id: string): void {
  if (lapisanTersembunyi.has(id)) lapisanTersembunyi.delete(id);
  else lapisanTersembunyi.add(id);
  peta?.aturTersembunyi(lapisanTersembunyi);
  if (status) renderLapisanBar(elLapisanBar, status, { tersembunyi: lapisanTersembunyi, onToggle: toggleLapisan });
}
let jedaMenunggu: ReturnType<typeof setTimeout> | undefined;
let peta: PetaFasil | null = null;
let petaDibuat = false;
let qrUntuk = "";
let terkiniUntuk = "";

function tampilkanPesan(teks: string): void {
  aturTeks(elPesan, teks);
  elPesan.hidden = teks === "";
}

function bacaSesi(): SesiTersimpan | null {
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI_SESI) ?? "null") as SesiTersimpan | null;
    return v && typeof v.sessionId === "string" && typeof v.roomCode === "string" ? v : null;
  } catch {
    return null;
  }
}
function simpanSesi(v: SesiTersimpan | null): void {
  try {
    if (v) localStorage.setItem(KUNCI_SESI, JSON.stringify(v));
    else localStorage.removeItem(KUNCI_SESI);
  } catch { /* localStorage tidak tersedia: sesi tidak bisa dilanjutkan otomatis */ }
}

// ---------- Status gunung saat ini (panel terpisah dari replay) ----------

async function muatStatusTerkini(wadah: HTMLElement, kode: string, nama: string, zona: string): Promise<void> {
  try {
    const r = await fetch(`/api/status-terkini/${encodeURIComponent(kode)}`);
    if (!r.ok) throw new Error(String(r.status));
    const data = (await r.json()) as RespStatusTerkini;
    const blok = blokStatusTerkini(nama, ringkasStatusTerkini(data, zona));
    const muatUlang = el("button", "kecil", "Muat ulang");
    muatUlang.type = "button";
    muatUlang.addEventListener("click", () => void muatStatusTerkini(wadah, kode, nama, zona));
    blok.append(muatUlang);
    wadah.replaceChildren(blok);
  } catch {
    wadah.replaceChildren(el("p", "kosong", "Data status gunung dari cache MAGMA tidak bisa dimuat."));
  }
}

// ---------- Layar awal: login dan pilih sesi ----------

function layarLogin(pesan = ""): void {
  pasangBanner(banner);
  layarSesi.hidden = true;
  layarAwal.hidden = false;
  const form = el("form", "kartu-awal");
  form.append(el("h1", "", "Masuk sebagai fasilitator"));
  form.append(el("p", "subjudul", SUBJUDUL));
  // Label terlihat (bukan hanya aria-label), terhubung ke isian lewat for/id.
  const label = el("label", "label-kode", "Kode akses dari admin");
  label.htmlFor = "kode-akses";
  const input = el("input", "kode");
  input.id = "kode-akses";
  input.name = "kode";
  input.autocomplete = "off";
  input.maxLength = 64;
  input.required = true;
  const tombol = el("button", "aksi utama", "Masuk");
  tombol.type = "submit";
  form.append(label, input, tombol);
  if (pesan) form.append(el("p", "galat", pesan));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    tombol.disabled = true;
    void (async () => {
      try {
        const r = await fetch("/api/fasil/login", {
          method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: input.value.trim() }),
        });
        if (r.ok) return void layarPilih();
        if (r.status === 429) return layarLogin("Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.");
        return layarLogin("Kode akses ini tidak bisa dipakai. Mungkin salah ketik, sudah kedaluwarsa, atau sudah dicabut. Minta kode baru ke admin bila perlu.");
      } catch {
        return layarLogin("Server tidak bisa dihubungi. Pastikan laptop server menyala dan alamat di browser benar.");
      }
    })();
  });
  layarAwal.replaceChildren(form);
  input.focus();
}

async function layarPilih(): Promise<void> {
  pasangBanner(banner);
  layarSesi.hidden = true;
  layarAwal.hidden = false;
  let daftar: Skenario[];
  try {
    const r = await fetch("/api/fasil/scenarios");
    if (r.status === 401) return layarLogin();
    if (!r.ok) throw new Error(String(r.status));
    daftar = (await r.json()) as Skenario[];
  } catch {
    layarAwal.replaceChildren(el("p", "galat", "Daftar skenario tidak bisa dimuat. Coba muat ulang halaman."));
    return;
  }
  const kartu = el("section", "kartu-awal");
  kartu.append(el("h1", "", "Pilih skenario"));
  const lama = bacaSesi();
  if (lama) {
    const lanjut = el("button", "aksi", `Lanjutkan sesi ruang ${lama.roomCode}`);
    lanjut.type = "button";
    lanjut.addEventListener("click", () => sambung(lama.sessionId));
    kartu.append(lanjut);
  }
  if (daftar.length === 0) kartu.append(el("p", "kosong", "Belum ada skenario yang diterbitkan. Minta admin menerbitkannya dengan perintah npm run admin -- publish, lalu muat ulang halaman ini."));
  for (const s of daftar) {
    const t = el("button", "aksi utama", `Buat sesi baru: ${s.gunung}, ${s.tanggalKejadian} (${jumlahTahapVoting(s.jumlahTahap)} tahap)`);
    t.type = "button";
    t.addEventListener("click", () => void buatSesi(s.id, t));
    kartu.append(t);
  }
  const terkini = el("div", "wadah-terkini");
  kartu.append(terkini);
  layarAwal.replaceChildren(kartu);
  const pertama = daftar.find((s) => s.kodeGunung);
  if (pertama?.kodeGunung) void muatStatusTerkini(terkini, pertama.kodeGunung, pertama.gunung, zonaUntukGunung(daftar, pertama.kodeGunung));
}

async function buatSesi(scenarioId: string, tombol: HTMLButtonElement): Promise<void> {
  tombol.disabled = true;
  try {
    const r = await fetch("/api/fasil/sessions", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenarioId }),
    });
    if (r.status === 401) return layarLogin();
    if (!r.ok) throw new Error(String(r.status));
    const b = (await r.json()) as { sessionId: string; roomCode: string };
    simpanSesi({ sessionId: b.sessionId, roomCode: b.roomCode });
    sambung(b.sessionId);
  } catch {
    tombol.disabled = false;
    tampilkanPesan("Sesi belum bisa dibuat. Coba klik sekali lagi.");
  }
}

// ---------- Layar sesi ----------

function lepasMenunggu(): void {
  menunggu = false;
  if (jedaMenunggu) clearTimeout(jedaMenunggu);
  jedaMenunggu = undefined;
}

/** REVEAL RESULTS/CONTINUE: aksi pertama dikirim sekarang, sisanya setelah server menjawab dengan status baru. */
function jalankan(urutan: AksiFasil[]): void {
  if (!socket || menunggu || urutan.length === 0) return;
  antrian = urutan.slice(1);
  kirimAksi(urutan[0]!);
}

function kirimAksi(aksi: AksiFasil): void {
  if (!socket || menunggu) return;
  menunggu = true; // batas 5 event/detik: tombol nonaktif sampai sesi:status atau galat berikutnya
  tampilkanPesan("");
  socket.emit(`fasil:${aksi}`, {});
  jedaMenunggu = setTimeout(() => { lepasMenunggu(); render(); }, 5000); // pengaman bila jawaban tidak datang
  render();
}

async function tutupSesi(): Promise<void> {
  if (menunggu) return;
  const ya = await konfirmasi(document.body, "Tutup sesi sekarang? Peserta tidak bisa memilih lagi, tetapi hasilnya tetap bisa diunduh.");
  if (ya) kirimAksi("tutup");
}

function renderLobi(s: StatusFasil): void {
  elLobi.hidden = s.fase !== "lobi";
  if (s.fase !== "lobi") return;
  const url = urlGabung(location.origin, s.kodeRuang);
  if (qrUntuk === url) {
    aturTeks(elLobi.querySelector(".jumlah-lobi")!, kapital(teksJumlahGabung(jumlah?.total ?? 0)));
    return;
  }
  qrUntuk = url;
  const kanvas = el("canvas", "qr");
  void QRCode.toCanvas(kanvas, url, { width: 420, margin: 2 }).catch(() => undefined);
  // T14 onboard: sambutan dengan nama produk dan tiga langkah gabung, QR dan kode ruang besar di sampingnya.
  const langkah = el("ol", "langkah-gabung");
  for (const t of langkahGabung(url)) langkah.append(el("li", "", t));
  const kiri = el("div", "lobi-qr");
  kiri.append(kanvas, el("p", "kode-ruang", s.kodeRuang));
  const kanan = el("div", "lobi-teks");
  kanan.append(el("p", "merek", "MUARA / Volcanic Learning"), el("p", "subjudul", SUBJUDUL), el("h2", "", "Ikut dari ponsel"), langkah,
    el("p", "jumlah-lobi", kapital(teksJumlahGabung(jumlah?.total ?? 0))));
  const isi: HTMLElement[] = [kiri, kanan];
  const peringatan = peringatanAlamat(location.origin);
  if (peringatan) isi.push(el("p", "galat", peringatan));
  elLobi.replaceChildren(...isi);
}

function renderEkspor(s: StatusFasil): void {
  if (s.fase !== "debrief" && s.fase !== "ditutup") return elEkspor.replaceChildren();
  const base = `/api/fasil/sessions/${encodeURIComponent(s.sesiId)}`;
  const csv = el("a", "aksi", "Unduh hasil (CSV)");
  csv.href = `${base}/export.csv`;
  csv.download = "hasil-sesi.csv";
  const json = el("a", "aksi", "Unduh hasil (JSON)");
  json.href = `${base}/export.json`;
  json.download = "hasil-sesi.json";
  elEkspor.replaceChildren(csv, json);
}

function render(): void {
  if (!status) return;
  const s = status;
  layarSesi.dataset.fase = s.fase; // CSS memberi panel lebih lebar pada fase yang berisi teks resmi panjang
  renderPanel(elPanel, s, hasil);
  renderKepala(elKepala, s, { jumlah, menunggu, onTutup: () => void tutupSesi() });
  renderKepalaSimulasi(elKepalaSimulasi, s);
  renderLapisanBar(elLapisanBar, s, { tersembunyi: lapisanTersembunyi, onToggle: toggleLapisan });
  renderLinimasa(elLinimasa, s);
  renderKeputusan(elKeputusan, s, { jumlah, hasil });
  renderKontrol(elKontrol, s, { menunggu, onAksi: jalankan });
  renderLobi(s);
  renderEkspor(s);
}

/** Kelas `transisi` sesaat setelah fase berganti: CSS memunculkan isi baru dengan halus (dimatikan saat reduced-motion). */
function tandaiTransisi(el: HTMLElement): void {
  el.classList.remove("transisi");
  void el.offsetWidth; // mulai ulang animasi
  el.classList.add("transisi");
  setTimeout(() => el.classList.remove("transisi"), 700);
}

function terimaStatus(s: StatusFasil): void {
  if (status && status.tahapIndex !== s.tahapIndex) hasil = null;
  const faseBaru = !status || status.fase !== s.fase || status.tahapIndex !== s.tahapIndex;
  status = s;
  lepasMenunggu();
  pasangBanner(banner, s.tanggalKejadian);
  layarAwal.hidden = true;
  layarSesi.hidden = false;
  simpanSesi({ sessionId: s.sesiId, roomCode: s.kodeRuang });
  if (!petaDibuat) {
    petaDibuat = true;
    void PetaFasil.buat(elPeta, s).then((p) => {
      peta = p;
      p.aturTersembunyi(lapisanTersembunyi);
      aturTeks(elInfoPeta, p.basemap === "luring" ? "Peta dasar: tersimpan di laptop ini" : p.basemap === "daring" ? "Peta dasar: diambil dari internet (OpenFreeMap)" : "Peta dasar tidak tersedia");
      if (status) p.perbarui(status);
    }).catch(() => aturTeks(elInfoPeta, "Peta 3D tidak bisa dimuat. Browser ini mungkin tidak mendukung WebGL."));
  }
  if (terkiniUntuk !== s.gunung.kode) {
    terkiniUntuk = s.gunung.kode;
    void muatStatusTerkini(elTerkini, s.gunung.kode, s.gunung.nama, s.zonaWaktu);
  }
  render();
  // T14e: lanjutkan urutan REVEAL RESULTS (kunci → bukaHasil) bila status baru sudah sampai di fase yang tepat.
  const berikut = antrian.shift();
  if (berikut) {
    if (berikut === "bukaHasil" && s.fase !== "terkunci") antrian = [];
    else kirimAksi(berikut);
  }
  // T14b: peta sesudah render, supaya kamera terbang dengan ukuran peta yang baru (bilah bawah bisa berubah tinggi).
  peta?.perbarui(s);
  if (faseBaru) {
    // Reveal baru ada di atas panel; di fase panduan, lapis 2 yang baru dibuka ada di bawah lapis 1, jadi panel digulir ke sana.
    const panel = elPanel.parentElement!;
    const lapis2 = s.fase === "panduan" ? elPanel.querySelector<HTMLElement>(".panduan-judul") : null;
    panel.scrollTop = lapis2 ? Math.max(0, lapis2.offsetTop - panel.offsetTop - 16) : 0;
    tandaiTransisi(elPanel);
    tandaiTransisi(elKeputusan);
  }
}

function sambung(sessionId: string): void {
  socket?.close();
  tampilkanPesan("");
  socket = io({ auth: { peran: "fasil", sessionId } });
  socket.on("sesi:status", (s: StatusFasil) => terimaStatus(s));
  socket.on("sesi:jumlah", (j: { menjawab: number; total: number }) => { jumlah = j; render(); });
  socket.on("sesi:hasil", (h: HasilSesi) => { hasil = h; render(); });
  socket.on("galat", (g: { kode: string; pesan: string }) => {
    lepasMenunggu();
    antrian = [];
    tampilkanPesan(pesanGalat(g));
    if (g.kode === "sesi_auth_habis") layarLogin(pesanGalat(g));
    else render();
  });
  socket.on("disconnect", () => tampilkanPesan("Koneksi ke server terputus. Sedang menyambung lagi…"));
  socket.on("connect", () => tampilkanPesan(""));
  socket.on("connect_error", (e: Error) => {
    // Galat transport (server restart, Wi-Fi putus): biarkan Socket.IO mencoba lagi; sesi pulih dari server.
    if (!/belum masuk|tidak ditemukan|tidak valid/i.test(e.message)) {
      tampilkanPesan("Server belum bisa dihubungi. Sedang mencoba lagi…");
      return;
    }
    socket?.close();
    socket = null;
    if (/belum masuk/i.test(e.message)) return layarLogin("Waktu masuk fasilitator sudah habis. Silakan masuk lagi dengan kode akses.");
    if (/tidak ditemukan/i.test(e.message)) simpanSesi(null);
    void layarPilih().then(() => tampilkanPesan(`Sesi tidak bisa disambung lagi: ${e.message}`));
  });
}

// Timer lokal: hanya memperbarui teks sisa waktu (penguncian tetap oleh server). Tanpa bunyi.
setInterval(() => {
  if (!status || status.fase !== "voting") return;
  const t = elKeputusan.querySelector(".timer");
  const sisa = sisaDetik(status.batasWaktu, Date.now());
  if (t && sisa !== null) aturTeks(t as HTMLElement, sisa > 0 ? formatSisa(sisa) : "Waktu habis");
}, 1000);

pasangBanner(banner);
tampilkanPesan("");
void layarPilih();
