// Halaman ponsel peserta (j.html). Tanpa MapLibre/WebGL. Semua teks dari server lewat aturTeks.
import { labelTahap } from "../shared-ui/label-tahap.js";
import { io, type Socket } from "socket.io-client";
import {
  formatWaktu, LABEL_PERAN,
  type Butir, type Fase, type GabungPayload, type Peran, type PilihPayload, type Pilihan,
} from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { pasangBanner } from "../shared-ui/banner.js";
import { labelJenisWaktu } from "../shared-ui/label-waktu.js";
import { tautanAman } from "../shared-ui/tautan.js";
import { barisRingkasan, bisaPilih, keputusanGalatKoneksi } from "./logika.js";
import { buatDeviceId } from "../shared-ui/device-id.js";
import "./style.css";

/** Bentuk `sesi:status` untuk peserta (lihat server `statusPeserta`, plan.md Socket.IO). */
type StatusPeserta = {
  tahapIndex: number;
  fase: Fase;
  batasWaktu: string | null;
  judul: string | null;
  tokoh: string | null;
  lokasiNama: string | null;
  waktuTahap: string | null;
  pertanyaan: string | null;
  pilihan: Pilihan[];
  pilihanSaya: string | null;
  peran: Peran | null;
  tanggalKejadian: string;
  zonaWaktu: string;
  rekomendasi?: Butir;
  panduan?: Butir[];
  debrief?: { butir: Butir[]; lapisan: string[]; pertanyaanDiskusi: string[] };
};

type Riwayat = { judul: string; pilihan: string | null; rekomendasi: Butir | null };

const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const POLA_KODE = new RegExp(`^[${ALFABET_KODE}]{6}$`);
const LABEL_JENIS_BUTIR: Record<Butir["jenis"], string> = {
  peristiwa: "Peristiwa",
  info_saat_itu: "Info saat itu",
  rekomendasi: "Rekomendasi",
  terbit_kemudian: "Terbit kemudian",
};

const app = document.getElementById("app")!;
const banner = document.getElementById("banner")!;

let kodeRuang = "";
let socket: Socket | null = null;
let status: StatusPeserta | null = null;
/** true sejak klik sampai `sesi:status` atau `galat` berikutnya (batas 5 event/detik). */
let menunggu = false;
let pesanAwal = "Menyambungkan ke sesi…";
let pesanKoneksi = "";
let pesanGalat = "";
/** Sesi sudah ditutup (dari `/api/join` atau galat handshake): layar "Sesi sudah selesai." walau status lama ada. */
let sesiSelesai = false;
let elTimer: HTMLElement | null = null;
const riwayat = new Map<number, Riwayat>();

const memoriSementara = new Map<string, string>();
const storageSementara = {
  getItem: (k: string) => memoriSementara.get(k) ?? null,
  setItem: (k: string, v: string) => { memoriSementara.set(k, v); },
} as unknown as Storage;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = "", teks?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) aturTeks(e, teks);
  return e;
}

function kodeDariPath(path: string): string | null {
  const m = /^\/j\/([^/]+)\/?$/.exec(path);
  if (!m) return null;
  const kode = m[1]!.toUpperCase();
  return POLA_KODE.test(kode) ? kode : null;
}

function formatSisa(detik: number): string {
  return `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, "0")}`;
}

function sisaDetik(batas: string | null): number | null {
  if (!batas) return null;
  return Math.max(0, Math.ceil((Date.parse(batas) - Date.now()) / 1000));
}

function kartuButir(b: Butir, zona: string): HTMLElement {
  const kartu = el("article", "butir");
  if (b.jenis === "terbit_kemudian") kartu.append(el("span", "label-kemudian", LABEL_JENIS_BUTIR[b.jenis]));
  kartu.append(el("p", "teks", b.teks));
  kartu.append(el("p", "meta", `${b.sumber.lembaga} · ${b.sumber.judul}`));
  const waktu = b.periode ? b.periode.selesai : b.jenisWaktu === "kejadian" ? (b.waktuKejadian ?? b.diketahuiPada) : b.diketahuiPada;
  kartu.append(el("p", "meta", `${formatWaktu(waktu, zona)} (${labelJenisWaktu(b.jenisWaktu)})`));
  if (b.catatanWaktu) kartu.append(el("p", "catatan", b.catatanWaktu));
  if (b.diolah) kartu.append(el("p", "meta", `Diolah: ${b.diolah}`));
  if (b.sumber.url && tautanAman(b.sumber.url)) {
    const tautan = el("a", "sumber", "Buka sumber resmi");
    tautan.href = b.sumber.url;
    tautan.target = "_blank";
    tautan.rel = "noopener noreferrer";
    kartu.append(tautan);
  }
  return kartu;
}

function blokTahap(st: StatusPeserta): HTMLElement {
  const blok = el("section", "tahap");
  blok.append(el("h2", "judul", `${labelTahap(st.tahapIndex)} · ${st.judul ?? ""}`));
  if (st.waktuTahap) blok.append(el("p", "waktu", formatWaktu(st.waktuTahap, st.zonaWaktu)));
  blok.append(el("p", "kamu", `Kamu: ${st.tokoh ?? ""} di ${st.lokasiNama ?? ""}`));
  if (st.pertanyaan) blok.append(el("p", "pertanyaan", st.pertanyaan));
  return blok;
}

function teksPilihanSaya(st: StatusPeserta): string {
  if (!st.pilihanSaya) return "Kamu tidak menjawab tahap ini.";
  const p = st.pilihan.find((x) => x.id === st.pilihanSaya);
  return `Pilihan kamu: ${st.pilihanSaya}. ${p?.teks ?? ""}`;
}

function blokPilihan(st: StatusPeserta): HTMLElement {
  const daftar = el("div", "pilihan");
  const aktif = bisaPilih(st.fase, st.batasWaktu, Date.now(), menunggu);
  for (const p of st.pilihan) {
    const tombol = el("button", "opsi");
    tombol.type = "button";
    tombol.disabled = !aktif;
    if (st.pilihanSaya === p.id) tombol.classList.add("terpilih");
    tombol.append(el("span", "kode", p.id), el("span", "", p.teks));
    tombol.addEventListener("click", () => pilih(st.tahapIndex, p.id));
    daftar.append(tombol);
  }
  return daftar;
}

function blokRekomendasi(st: StatusPeserta): HTMLElement {
  const blok = el("section", "rekomendasi");
  blok.append(el("h3", "", "Rekomendasi resmi yang berlaku pada jam ini"));
  if (!st.rekomendasi) {
    blok.append(el("p", "", "Belum ada rekomendasi tercatat untuk jam ini."));
  } else {
    blok.append(kartuButir(st.rekomendasi, st.zonaWaktu));
  }
  return blok;
}

function blokPanduan(st: StatusPeserta): HTMLElement {
  const blok = el("section", "panduan");
  blok.append(el("h3", "", "Kewenangan dan panduan kesiapsiagaan"));
  if (!st.panduan || st.panduan.length === 0) {
    blok.append(el("p", "", "Belum ada panduan untuk tahap ini."));
  }
  for (const b of st.panduan ?? []) blok.append(kartuButir(b, st.zonaWaktu));
  return blok;
}

function blokDebrief(st: StatusPeserta): HTMLElement {
  const blok = el("section", "debrief");
  blok.append(el("h3", "", "Yang terbit kemudian dan pertanyaan diskusi"));
  for (const b of st.debrief?.butir ?? []) blok.append(kartuButir(b, st.zonaWaktu));
  const daftar = el("ol", "diskusi");
  for (const q of st.debrief?.pertanyaanDiskusi ?? []) daftar.append(el("li", "", q));
  if (daftar.children.length > 0) blok.append(daftar);
  return blok;
}

/** Ringkasan akhir (flow P9): pilihan vs rekomendasi resmi per tahap, dengan tautan sumber resmi. */
function blokRingkasan(): HTMLElement {
  const blok = el("section", "ringkasan");
  blok.append(el("h3", "", "Ringkasan pilihanmu"));
  const baris = barisRingkasan([...riwayat.entries()].map(([tahap, r]) => ({ tahap, ...r })));
  if (baris.length === 0) {
    blok.append(el("p", "", "Belum ada tahap yang tercatat di halaman ini."));
    return blok;
  }
  const daftar = el("ol");
  for (const r of baris) {
    const item = el("li", "", `${labelTahap(r.tahap)} · ${r.judul}`);
    item.append(el("p", "", r.pilihan ?? "Kamu tidak menjawab tahap ini."));
    if (r.rekomendasi) {
      item.append(el("p", "meta", `Rekomendasi resmi: ${r.rekomendasi.teks} (${r.rekomendasi.lembaga})`));
      if (r.rekomendasi.url) {
        const tautan = el("a", "sumber", "Buka sumber resmi");
        tautan.href = r.rekomendasi.url;
        tautan.target = "_blank";
        tautan.rel = "noopener noreferrer";
        item.append(tautan);
      }
    }
    daftar.append(item);
  }
  blok.append(daftar);
  return blok;
}

function blokPilihPeran(): HTMLElement {
  const blok = el("section", "peran");
  blok.append(el("h2", "", "Pilih peranmu"));
  blok.append(el("p", "", "Tanpa nama atau data pribadi. Pilihanmu dipakai untuk memecah hasil per peran."));
  const daftar = el("div", "pilihan");
  for (const peran of Object.keys(LABEL_PERAN) as Peran[]) {
    const tombol = el("button", "opsi", LABEL_PERAN[peran]);
    tombol.type = "button";
    tombol.disabled = menunggu;
    tombol.addEventListener("click", () => gabung(peran));
    daftar.append(tombol);
  }
  blok.append(daftar);
  return blok;
}

function isiLayarFase(st: StatusPeserta): void {
  switch (st.fase) {
    case "lobi":
    case "pembuka":
      app.append(el("p", "info", "Menunggu fasilitator memulai sesi."));
      return;
    case "pengantar":
      app.append(blokTahap(st), el("p", "info", "Fasilitator sedang membacakan tahap ini. Pilihan dibuka sebentar lagi."));
      return;
    case "voting": {
      app.append(blokTahap(st));
      elTimer = el("p", "timer");
      const sisa = sisaDetik(st.batasWaktu);
      aturTeks(elTimer, sisa === null ? "" : `Sisa waktu ${formatSisa(sisa)}`);
      app.append(elTimer, blokPilihan(st));
      return;
    }
    case "terkunci":
      app.append(blokTahap(st), el("p", "info", teksPilihanSaya(st)), el("p", "info", "Pilihan dikunci. Menunggu fasilitator."));
      return;
    case "hasil":
      app.append(blokTahap(st), el("p", "info", teksPilihanSaya(st)), el("p", "info", "Hasil sedang dibuka di layar fasilitator."));
      return;
    case "rekomendasi":
      app.append(blokTahap(st), el("p", "info", teksPilihanSaya(st)), blokRekomendasi(st));
      return;
    case "panduan":
      app.append(blokTahap(st), el("p", "info", teksPilihanSaya(st)), blokRekomendasi(st), blokPanduan(st));
      return;
    case "debrief":
      app.append(blokRekomendasi(st), blokPanduan(st), blokDebrief(st), blokRingkasan());
      return;
    case "ditutup":
      app.append(el("p", "info", "Sesi sudah selesai. Terima kasih sudah ikut."), blokRingkasan());
      return;
  }
}

function render(): void {
  elTimer = null;
  app.replaceChildren();
  if (pesanKoneksi) app.append(el("p", "koneksi", pesanKoneksi));
  if (pesanGalat) app.append(el("p", "galat", pesanGalat));
  if (sesiSelesai) {
    app.append(el("p", "info", "Sesi sudah selesai."), blokRingkasan());
    return;
  }
  if (!status) {
    app.append(el("p", "muat", pesanAwal));
    return;
  }
  app.append(el("p", "ruang", `Ruang ${kodeRuang}`));
  if (status.fase === "ditutup" || status.peran) {
    if (status.peran) app.append(el("p", "peran-saya", `Kamu: ${LABEL_PERAN[status.peran]}`));
    isiLayarFase(status);
  } else {
    app.append(blokPilihPeran());
  }
}

function gabung(peran: Peran): void {
  if (!socket || menunggu) return;
  const payload: GabungPayload = { peran };
  menunggu = true;
  pesanGalat = "";
  socket.emit("peserta:gabung", payload);
  render();
}

function pilih(tahapIndex: number, optionId: string): void {
  if (!socket || menunggu) return;
  const payload: PilihPayload = { tahapIndex, optionId };
  menunggu = true;
  pesanGalat = "";
  socket.emit("peserta:pilih", payload);
  render();
}

function terimaStatus(st: StatusPeserta): void {
  status = st;
  menunggu = false;
  pesanGalat = "";
  pesanKoneksi = "";
  if (st.judul) {
    riwayat.set(st.tahapIndex, {
      judul: st.judul,
      pilihan: st.pilihanSaya
        ? `${st.pilihanSaya}. ${st.pilihan.find((x) => x.id === st.pilihanSaya)?.teks ?? ""}`
        : null,
      rekomendasi: st.rekomendasi ?? riwayat.get(st.tahapIndex)?.rekomendasi ?? null,
    });
  }
  pasangBanner(banner, st.tanggalKejadian);
  render();
}

function dapatkanDeviceId(): string {
  try {
    return buatDeviceId(localStorage);
  } catch {
    // localStorage tidak tersedia (mis. mode privat tertentu): ID hanya bertahan selama halaman terbuka.
    return buatDeviceId(storageSementara);
  }
}

function sambung(kode: string): void {
  socket = io({ auth: { peran: "peserta", roomCode: kode, deviceId: dapatkanDeviceId() } });
  socket.on("connect", () => {
    pesanKoneksi = "";
    sesiSelesai = false;
    render();
  });
  socket.on("disconnect", () => {
    pesanKoneksi = "Koneksi terputus, mencoba menyambung lagi…";
    render();
  });
  socket.on("connect_error", (err: Error) => {
    // Keputusan layar dipisah (logika.ts) supaya tiap galat terlihat, tidak diam di layar lama (Minor 8).
    const k = keputusanGalatKoneksi(err.message);
    sesiSelesai = k.selesai;
    if (k.selesai) {
      pesanKoneksi = "";
    } else if (status) {
      pesanKoneksi = k.teks;
    } else {
      pesanAwal = k.teks;
    }
    render();
  });
  socket.on("sesi:status", (st: StatusPeserta) => terimaStatus(st));
  socket.on("galat", (g: { kode: string; pesan: string }) => {
    menunggu = false;
    pesanGalat = g.pesan;
    render();
  });
}

async function mulai(): Promise<void> {
  const kode = kodeDariPath(location.pathname);
  if (!kode) {
    pesanAwal = "Kode ruang tidak valid. Pindai ulang QR dari layar fasilitator.";
    render();
    return;
  }
  kodeRuang = kode;
  try {
    const res = await fetch(`/api/join/${kode}`);
    if (res.status === 429) {
      pesanAwal = "Server sedang sibuk. Coba lagi sebentar.";
      render();
      return;
    }
    const data = (await res.json()) as { ada?: unknown; ditutup?: unknown; tanggalKejadian?: unknown };
    if (data.ada !== true) {
      if (data.ditutup === true) sesiSelesai = true;
      else pesanAwal = "Kode ruang tidak ditemukan.";
      render();
      return;
    }
    if (typeof data.tanggalKejadian === "string") pasangBanner(banner, data.tanggalKejadian);
  } catch {
    pesanAwal = "Tidak bisa menghubungi server. Pastikan ponselmu tersambung ke Wi-Fi atau hotspot yang sama dengan laptop fasilitator.";
    render();
    return;
  }
  sambung(kode);
}

// Timer lokal: hanya memperbarui teks sisa waktu, tidak meminta data ke server.
setInterval(() => {
  if (!elTimer || !status) return;
  const sisa = sisaDetik(status.batasWaktu);
  if (sisa === null) return;
  if (sisa === 0 && !bisaPilih(status.fase, status.batasWaktu, Date.now(), false)) {
    for (const t of app.querySelectorAll<HTMLButtonElement>(".pilihan .opsi")) t.disabled = true;
  }
  aturTeks(elTimer, sisa > 0 ? `Sisa waktu ${formatSisa(sisa)}` : "Waktu habis, menunggu fasilitator");
}, 1000);

pasangBanner(banner);
render();
void mulai();
