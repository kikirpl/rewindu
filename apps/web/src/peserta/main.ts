// Halaman ponsel peserta (j.html). Tanpa MapLibre/WebGL. Semua teks dari server lewat aturTeks.
import { labelTahap } from "../shared-ui/label-tahap.js";
import { io, type Socket } from "socket.io-client";
import {
  formatWaktu, LABEL_PERAN,
  type Butir, type Fase, type GabungPayload, type Peran, type PilihPayload, type Pilihan,
} from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { pasangBanner } from "../shared-ui/banner.js";
import { kartuButir } from "./kartu.js";
import { tautanAman } from "../shared-ui/tautan.js";
import { bisaPilih, kelompokRingkasan, keputusanGalatKoneksi } from "./logika.js";
import { buatDeviceId } from "../shared-ui/device-id.js";
import {
  TEKS, teksBaruDibuka, teksFase, teksGalatAwal, teksPengumuman, teksPeranSaya, teksPilihanSaya, teksSisaWaktu, teksTokoh,
} from "./teks.js";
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

const app = document.getElementById("app")!;
const banner = document.getElementById("banner")!;
/** Live region tersembunyi: mengumumkan pergantian fase ke pembaca layar tanpa memindahkan fokus. */
const umum = document.getElementById("umum");
let umumUntuk = "";

let kodeRuang = "";
let socket: Socket | null = null;
let status: StatusPeserta | null = null;
/** true sejak klik sampai `sesi:status` atau `galat` berikutnya (batas 5 event/detik). */
let menunggu = false;
let pesanAwal: string = TEKS.menyambung;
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

function sisaDetik(batas: string | null): number | null {
  if (!batas) return null;
  return Math.max(0, Math.ceil((Date.parse(batas) - Date.now()) / 1000));
}

/** `ringkas`: sesudah voting, kepala tahap hanya judul, jam, dan pertanyaan supaya yang baru dibuka naik ke atas (F15). */
function blokTahap(st: StatusPeserta, ringkas = false): HTMLElement {
  const blok = el("section", ringkas ? "tahap ringkas" : "tahap");
  blok.append(el("h2", "judul", `${labelTahap(st.tahapIndex)} · ${st.judul ?? ""}`));
  if (st.waktuTahap) blok.append(el("p", "waktu", formatWaktu(st.waktuTahap, st.zonaWaktu)));
  const siapa = ringkas ? { tokoh: null, lokasi: null } : teksTokoh(st.tokoh, st.lokasiNama);
  if (siapa.tokoh) blok.append(el("p", "kamu", siapa.tokoh));
  if (siapa.lokasi) blok.append(el("p", "lokasi", siapa.lokasi));
  if (st.pertanyaan) blok.append(el("p", "pertanyaan", st.pertanyaan));
  return blok;
}

function blokPilihan(st: StatusPeserta): HTMLElement {
  const daftar = el("div", "pilihan");
  const aktif = bisaPilih(st.fase, st.batasWaktu, Date.now(), menunggu);
  // Saat pilihan sedang dikirim, tombol tetap nonaktif (batas 5 event/detik) tetapi tidak meredup seperti galat (F12).
  daftar.classList.toggle("mengirim", menunggu && st.fase === "voting");
  for (const p of st.pilihan) {
    const tombol = el("button", "opsi");
    tombol.type = "button";
    tombol.disabled = !aktif;
    tombol.dataset.id = p.id;
    tombol.setAttribute("aria-pressed", String(st.pilihanSaya === p.id));
    if (st.pilihanSaya === p.id) tombol.classList.add("terpilih");
    const isi = el("span", "isi-opsi", p.teks);
    if (st.pilihanSaya === p.id) isi.append(el("span", "tanda-dipilih", TEKS.dipilih));
    tombol.append(el("span", "kode", p.id), isi);
    tombol.addEventListener("click", () => pilih(st.tahapIndex, p.id));
    daftar.append(tombol);
  }
  return daftar;
}

function blokRekomendasi(st: StatusPeserta): HTMLElement {
  const blok = el("section", "rekomendasi");
  blok.append(el("h3", "", TEKS.judulRekomendasi));
  if (!st.rekomendasi) {
    blok.append(el("p", "", TEKS.rekomendasiKosong));
  } else {
    blok.append(kartuButir(st.rekomendasi, st.zonaWaktu));
  }
  return blok;
}

function blokPanduan(st: StatusPeserta): HTMLElement {
  const blok = el("section", "panduan");
  blok.id = "panduan";
  blok.append(el("h3", "", TEKS.judulPanduan));
  if (!st.panduan || st.panduan.length === 0) {
    blok.append(el("p", "", TEKS.panduanKosong));
  }
  for (const b of st.panduan ?? []) blok.append(kartuButir(b, st.zonaWaktu));
  return blok;
}

function blokDebrief(st: StatusPeserta): HTMLElement {
  const blok = el("section", "debrief");
  blok.id = "debrief";
  blok.append(el("h3", "", TEKS.judulDebrief));
  for (const b of st.debrief?.butir ?? []) blok.append(kartuButir(b, st.zonaWaktu));
  const daftar = el("ol", "diskusi");
  for (const q of st.debrief?.pertanyaanDiskusi ?? []) daftar.append(el("li", "", q));
  if (daftar.children.length > 0) blok.append(daftar);
  return blok;
}

/** Ringkasan akhir (flow P9): pilihan vs rekomendasi resmi per tahap, dengan tautan sumber resmi. */
function blokRingkasan(): HTMLElement {
  const blok = el("section", "ringkasan");
  blok.append(el("h3", "", TEKS.judulRingkasan));
  const kelompok = kelompokRingkasan([...riwayat.entries()].map(([tahap, r]) => ({ tahap, ...r })));
  if (kelompok.length === 0) {
    blok.append(el("p", "", TEKS.ringkasanKosong));
    return blok;
  }
  // T14 F16: tahap-tahap dengan rekomendasi yang sama dikelompokkan; rekomendasi tampil sekali, verbatim, utuh
  // dengan sumber, waktu + jenis waktu, dan tautan (kartuButir), bukan teks kecil abu-abu yang diulang.
  for (const k of kelompok) {
    const grup = el("div", "grup-ringkasan");
    const daftar = el("ul", "baris-ringkasan");
    for (const r of k.baris) {
      const item = el("li");
      item.append(el("p", "judul-ringkasan", `${labelTahap(r.tahap)} · ${r.judul}`), el("p", "", r.pilihan ?? teksPilihanSaya(null, [])));
      daftar.append(item);
    }
    grup.append(daftar);
    // riwayat hanya terisi dari sesi:status, jadi zona skenario selalu ada di sini (tanpa zona bawaan).
    if (k.rekomendasi && status) grup.append(el("p", "meta", TEKS.rekomendasiBerlaku), kartuButir(k.rekomendasi, status.zonaWaktu));
    blok.append(grup);
  }
  return blok;
}

function blokPilihPeran(): HTMLElement {
  const blok = el("section", "peran");
  blok.append(el("h2", "", TEKS.pilihPeranJudul));
  blok.append(el("p", "", TEKS.pilihPeranPenjelas));
  const daftar = el("div", "pilihan");
  for (const peran of Object.keys(LABEL_PERAN) as Peran[]) {
    const tombol = el("button", "opsi", LABEL_PERAN[peran]);
    tombol.type = "button";
    tombol.dataset.id = `peran-${peran}`;
    tombol.disabled = menunggu;
    tombol.addEventListener("click", () => gabung(peran));
    daftar.append(tombol);
  }
  blok.append(daftar);
  return blok;
}

function blokCaraIkut(): HTMLElement {
  const blok = el("section", "cara-ikut");
  blok.append(el("h3", "", TEKS.caraIkutJudul));
  const ol = el("ol");
  for (const t of TEKS.caraIkut) ol.append(el("li", "", t));
  blok.append(ol);
  return blok;
}

/** Pilihan ditampilkan sebagai daftar biasa (bukan tombol) sebelum voting dibuka, sama seperti di layar depan (F22). */
function blokPratinjauPilihan(st: StatusPeserta): HTMLElement | null {
  if (st.pilihan.length === 0) return null;
  const blok = el("section", "pratinjau");
  blok.append(el("p", "meta", TEKS.pratinjauPilihan));
  const ol = el("ol", "daftar-pratinjau");
  for (const p of st.pilihan) ol.append(el("li", "", `${p.id}. ${p.teks}`));
  blok.append(ol);
  return blok;
}

/** Tautan kecil di atas ke bagian yang baru dibuka di bawah lipatan (F15). */
function penunjukBaru(st: StatusPeserta): HTMLElement | null {
  const b = teksBaruDibuka(st.fase);
  if (!b) return null;
  const a = el("a", "baru-dibuka", b.teks);
  a.href = `#${b.target}`;
  return a;
}

function isiLayarFase(st: StatusPeserta): void {
  const ket = (fase = st.fase) => el("p", "info", teksFase(fase, st.pilihanSaya !== null) ?? "");
  const pilihanSaya = () => el("p", "info", teksPilihanSaya(st.pilihanSaya, st.pilihan));
  const baru = penunjukBaru(st);
  if (baru) app.append(baru);
  switch (st.fase) {
    case "lobi":
      app.append(ket(), blokCaraIkut());
      return;
    case "pembuka":
      app.append(ket());
      return;
    case "pengantar": {
      app.append(blokTahap(st), ket());
      const pratinjau = blokPratinjauPilihan(st);
      if (pratinjau) app.append(pratinjau);
      return;
    }
    case "voting": {
      app.append(blokTahap(st));
      elTimer = el("p", "timer");
      const sisa = sisaDetik(st.batasWaktu);
      aturTeks(elTimer, sisa === null ? "" : teksSisaWaktu(sisa));
      app.append(elTimer, el("p", "petunjuk", teksFase("voting", st.pilihanSaya !== null) ?? ""), blokPilihan(st));
      return;
    }
    case "terkunci":
    case "hasil":
      app.append(blokTahap(st), pilihanSaya(), ket());
      return;
    case "rekomendasi":
      app.append(blokTahap(st, true), pilihanSaya(), blokRekomendasi(st));
      return;
    case "panduan":
      app.append(blokTahap(st, true), pilihanSaya(), blokRekomendasi(st), blokPanduan(st));
      return;
    case "debrief":
      app.append(blokRekomendasi(st), blokPanduan(st), blokDebrief(st), blokRingkasan());
      return;
    case "ditutup":
      app.append(el("h2", "", "Sesi sudah selesai"), el("p", "penutup", TEKS.penutup), blokRingkasan());
      return;
  }
}

function render(): void {
  // T14 F18: layar dibangun ulang di setiap status; fokus keyboard/pembaca layar dikembalikan ke tombol yang sama.
  const aktif = document.activeElement as HTMLElement | null;
  const fokusId = aktif && app.contains(aktif) ? aktif.dataset.id : undefined;
  bangunLayar();
  if (fokusId) {
    const sama = [...app.querySelectorAll<HTMLElement>("[data-id]")].find((x) => x.dataset.id === fokusId);
    sama?.focus({ preventScroll: true });
  }
}

function bangunLayar(): void {
  elTimer = null;
  app.replaceChildren();
  if (pesanKoneksi) app.append(el("p", "koneksi", pesanKoneksi));
  if (pesanGalat) app.append(el("p", "galat", pesanGalat));
  if (sesiSelesai) {
    app.append(el("h2", "", "Sesi sudah selesai"), el("p", "penutup", TEKS.penutup), blokRingkasan());
    return;
  }
  if (!status) {
    app.append(el("p", "muat", pesanAwal));
    return;
  }
  app.append(el("p", "ruang", `Ruang ${kodeRuang}`));
  if (status.fase === "ditutup" || status.peran) {
    if (status.peran) app.append(el("p", "peran-saya", teksPeranSaya(LABEL_PERAN[status.peran])));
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
      pilihan: st.pilihanSaya ? teksPilihanSaya(st.pilihanSaya, st.pilihan) : null,
      rekomendasi: st.rekomendasi ?? riwayat.get(st.tahapIndex)?.rekomendasi ?? null,
    });
  }
  pasangBanner(banner, st.tanggalKejadian);
  const kunci = `${st.tahapIndex}:${st.fase}`;
  const faseBaru = kunci !== umumUntuk;
  if (faseBaru) {
    umumUntuk = kunci;
    if (umum) aturTeks(umum, teksPengumuman(st.fase, labelTahap(st.tahapIndex)) ?? "");
  }
  render();
  if (faseBaru) {
    // Isi fase baru muncul halus (CSS, dimatikan saat reduced-motion); bukan pada setiap pembaruan status.
    app.classList.remove("transisi");
    void app.offsetWidth;
    app.classList.add("transisi");
    setTimeout(() => app.classList.remove("transisi"), 600);
  }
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
    pesanAwal = teksGalatAwal("kode_tidak_valid");
    render();
    return;
  }
  kodeRuang = kode;
  try {
    const res = await fetch(`/api/join/${kode}`);
    if (res.status === 429) {
      pesanAwal = teksGalatAwal("sibuk");
      render();
      return;
    }
    const data = (await res.json()) as { ada?: unknown; ditutup?: unknown; tanggalKejadian?: unknown };
    if (data.ada !== true) {
      if (data.ditutup === true) sesiSelesai = true;
      else pesanAwal = teksGalatAwal("tidak_ditemukan", kode);
      render();
      return;
    }
    if (typeof data.tanggalKejadian === "string") pasangBanner(banner, data.tanggalKejadian);
  } catch {
    pesanAwal = teksGalatAwal("tak_terjangkau");
    render();
    return;
  }
  sambung(kode);
  // Hotspot lemah: bila belum tersambung juga, beri kabar yang menenangkan dan langkahnya.
  setTimeout(() => {
    if (!status && !sesiSelesai && pesanAwal === TEKS.menyambung) {
      pesanAwal = TEKS.masihMenyambung;
      render();
    }
  }, 8000);
}

// Timer lokal: hanya memperbarui teks sisa waktu, tidak meminta data ke server.
setInterval(() => {
  if (!elTimer || !status) return;
  const sisa = sisaDetik(status.batasWaktu);
  if (sisa === null) return;
  if (sisa === 0 && !bisaPilih(status.fase, status.batasWaktu, Date.now(), false)) {
    for (const t of app.querySelectorAll<HTMLButtonElement>(".pilihan .opsi")) t.disabled = true;
  }
  aturTeks(elTimer, teksSisaWaktu(sisa));
}, 1000);

pasangBanner(banner);
render();
void mulai();
