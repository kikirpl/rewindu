// Pembangun DOM panel fasilitator. Semua teks dari server/skenario lewat `aturTeks` (textContent),
// tidak pernah innerHTML. Apa yang boleh tampil per fase ditentukan `bolehTampil` (tampilan.ts).

import { labelTahap } from "../shared-ui/label-tahap.js";
import { formatWaktu, type AksiFasil, type Butir } from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { labelLapisan, lapisanAktif } from "./gaya-peta.js";
import { jarakKePuncak } from "./lapisan.js";
import {
  barisHasil, bolehTampil, formatSisa, kontrolFasil, lencanaFase, persenMenjawab, sisaDetik, statistikSesi, tautanAman, teksWaktuButir, terbanyak,
  kalimatTerbanyak, langkahTahap, linimasaTahap,
  type HasilSesi, type Lencana, type ringkasStatusTerkini, type StatusFasil,
} from "./tampilan.js";

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = "", teks?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) aturTeks(e, teks);
  return e;
}

const LABEL_JENIS: Record<Butir["jenis"], string> = {
  peristiwa: "Peristiwa", info_saat_itu: "Info saat itu", rekomendasi: "Rekomendasi resmi", terbit_kemudian: "Terbit kemudian",
};

/** Kartu satu butir: teks verbatim, sumber (lembaga · judul), waktu + jenis waktu + catatanWaktu, tautan aman. */
export function kartuButir(b: Butir, zona: string): HTMLElement {
  const k = el("article", `butir jenis-${b.jenis}`);
  if (b.jenis === "terbit_kemudian") k.append(el("span", "lencana-kemudian", LABEL_JENIS[b.jenis]));
  k.append(el("p", "teks", b.teks));
  k.append(el("p", "sumber", `${b.sumber.lembaga} · ${b.sumber.judul}`));
  k.append(el("p", "waktu", teksWaktuButir(b, zona)));
  if (b.diolah) k.append(el("p", "diolah", `Diolah: ${b.diolah}`));
  if (b.sumber.url && tautanAman(b.sumber.url)) {
    const a = el("a", "tautan", "Buka sumber resmi");
    a.href = b.sumber.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    k.append(a);
  }
  return k;
}

function bagian(judul: string, kelas: string, butir: Butir[], zona: string, kosong?: string): HTMLElement {
  const s = el("section", `bagian ${kelas}`);
  s.append(el("h3", "", judul));
  if (butir.length === 0 && kosong) s.append(el("p", "kosong", kosong));
  for (const b of butir) s.append(kartuButir(b, zona));
  return s;
}

export function blokHasil(h: ReturnType<typeof barisHasil>): HTMLElement {
  const s = el("section", "bagian hasil");
  s.append(el("h3", "", `Hasil pilihan: ${h.totalPeserta} peserta, warna menunjukkan peran`));
  for (const r of [...h.baris, h.tidakMenjawab]) {
    const baris = el("div", "baris-hasil");
    baris.append(el("p", "judul-hasil", r.id === "-" ? `${r.teks}: ${r.total} orang` : `${r.id}. ${r.teks}: ${r.total} orang`));
    const batang = el("div", "batang");
    for (const sg of r.segmen) {
      const seg = el("span", `segmen peran-${sg.peran}`);
      seg.style.width = `${sg.lebarPersen}%`; // CSSOM, bukan atribut style (aman untuk CSP)
      seg.title = `${sg.label} ${sg.jumlah}`;
      batang.append(seg);
    }
    baris.append(batang);
    // Setiap peran punya penanda warna sama dengan segmennya, jadi batang terbaca tanpa tooltip (T14 F9).
    const rincian = el("p", "rincian");
    if (r.segmen.length === 0) aturTeks(rincian, "–");
    for (const sg of r.segmen) {
      const chip = el("span", "chip");
      const swatch = el("span", `swatch peran-${sg.peran}`);
      swatch.setAttribute("aria-hidden", "true");
      chip.append(swatch, document.createTextNode(`${sg.label} ${sg.jumlah}`));
      if (rincian.childNodes.length) rincian.append(" "); // spasi antarchip untuk pembaca layar (tidak tampil di flex)
      rincian.append(chip);
    }
    baris.append(rincian);
    s.append(baris);
  }
  return s;
}

function blokDiPeta(s: StatusFasil): HTMLElement | null {
  const aktif = lapisanAktif(s);
  if (aktif.length === 0) return null;
  const sec = el("section", "bagian di-peta");
  sec.append(el("h3", "", "Yang tampil di peta"));
  const ul = el("ul");
  for (const l of aktif) ul.append(el("li", `legenda legenda-${l.jenis}`, `${labelLapisan(l)} · ${l.sumber.lembaga}`));
  sec.append(ul);
  return sec;
}

/** Status buka/tutup `details` per kunci: bertahan saat panel dirender ulang (setiap suara baru masuk). */
const terbuka = new Map<string, boolean>();

function lipat(kunci: string, label: string, isi: HTMLElement[], bawaan = false): HTMLDetailsElement {
  const d = el("details", "lipat");
  d.open = terbuka.get(kunci) ?? bawaan;
  d.append(el("summary", "", label), ...isi);
  d.addEventListener("toggle", () => terbuka.set(kunci, d.open));
  return d;
}

function konteks(kelas: string, judul: string): HTMLElement {
  const s = el("section", `konteks ${kelas}`);
  s.append(el("h3", "konteks-judul", judul));
  return s;
}

/** Pratinjau verbatim (dipotong oleh CSS, tidak diringkas ulang) + lembaga dan waktu. */
function pratinjau(b: Butir, zona: string): HTMLElement[] {
  return [el("p", "pratinjau", b.teks), el("p", "meta", `${b.sumber.lembaga} · ${teksWaktuButir(b, zona)}`)];
}

const teksSuaraPanel = (n: number) => `${n} ${n === 1 ? "vote" : "votes"}`;

function blokPoll(s: StatusFasil, hasil: HasilSesi | null, kunci: string): HTMLElement {
  const sec = konteks("poll", "LIVE POLL RESULTS");
  const boleh = bolehTampil(s.fase);
  if (!boleh.hitungan) {
    sec.append(el("p", "kosong", "Muncul saat voting dibuka."));
    return sec;
  }
  if (!hasil) {
    sec.append(el("p", "kosong", "Belum ada suara masuk."));
    return sec;
  }
  const h = barisHasil(hasil, s.tahap.pilihan);
  const sorot = boleh.hasil ? terbanyak(h.baris) : new Set<string>();
  const ol = el("ol", "poll-daftar");
  for (const r of h.baris) {
    const li = el("li", `poll-baris${sorot.has(r.id) ? " terbanyak" : ""}`);
    const pct = h.totalPeserta > 0 ? Math.round((r.total / h.totalPeserta) * 100) : 0;
    li.append(el("span", "label", `${r.id}. ${r.teks}`), el("span", "angka", `${teksSuaraPanel(r.total)} · ${pct}%`));
    const batang = el("span", "poll-batang");
    const isi = el("span", "isi");
    isi.style.width = `${pct}%`; // CSSOM, aman untuk CSP
    batang.append(isi);
    li.append(batang);
    ol.append(li);
  }
  sec.append(ol, el("p", "tidak-menjawab", `Unanswered: ${h.tidakMenjawab.total} participants`));
  if (boleh.hasil) sec.append(lipat(`${kunci}:peran`, "VIEW BY ROLE", [blokHasil(h)]));
  return sec;
}

function blokUlasan(s: StatusFasil, hasil: HasilSesi, boleh: ReturnType<typeof bolehTampil>): HTMLElement {
  const sec = konteks("ulasan", "DECISION REVIEW");
  sec.append(el("p", "label-ulasan", "PARTICIPANT DECISION"), el("p", "", kalimatTerbanyak(barisHasil(hasil, s.tahap.pilihan))));
  sec.append(el("p", "label-ulasan", "HISTORICAL OFFICIAL RECOMMENDATION"));
  if (boleh.rekomendasi && s.konten.rekomendasi) sec.append(...pratinjau(s.konten.rekomendasi, s.zonaWaktu));
  else sec.append(el("p", "kosong", "Dibuka berikutnya lewat CONTINUE: rekomendasi resmi yang berlaku pada jam itu."));
  sec.append(el("p", "label-ulasan", "REFLECTION"),
    el("p", "", "Apakah pilihan ini didasarkan pada informasi yang tersedia pada jam itu? Pilihan terbanyak belum tentu sama dengan rekomendasi resmi."));
  return sec;
}

/** `adaUlasan`: pratinjau rekomendasi sudah tampil di DECISION REVIEW, jadi di sini cukup judul + teks lengkap (tanpa pengulangan). */
function blokResmi(s: StatusFasil, boleh: ReturnType<typeof bolehTampil>, kunci: string, adaUlasan = false): HTMLElement {
  const z = s.zonaWaktu;
  const sec = konteks("rekomendasi", "OFFICIAL RECOMMENDATION · HISTORIS");
  const st = s.infoPembuka[0];
  if (st) sec.append(el("p", "status-level", st.teks), el("p", "meta", `Status saat itu · ${st.sumber.lembaga} · ${teksWaktuButir(st, z)}`));
  if (boleh.rekomendasi && s.konten.rekomendasi) {
    const r = s.konten.rekomendasi;
    sec.append(el("h3", "sub", "Rekomendasi resmi yang berlaku saat itu"), ...(adaUlasan ? [] : pratinjau(r, z)),
      lipat(`${kunci}:rek`, "VIEW FULL RECOMMENDATION", [kartuButir(r, z)]));
  } else if (boleh.rekomendasi) {
    sec.append(el("p", "kosong", "Belum ada rekomendasi resmi yang tercatat untuk jam ini."));
  } else {
    sec.append(el("p", "kosong", "Rekomendasi pada jam ini dibuka setelah hasil pilihan."));
  }
  if (boleh.panduan && s.konten.panduan.length) {
    sec.append(el("h3", "sub panduan-judul", "Kewenangan dan cara bersiap"), ...pratinjau(s.konten.panduan[0]!, z),
      lipat(`${kunci}:panduan`, `VIEW GUIDANCE (${s.konten.panduan.length})`, s.konten.panduan.map((b) => kartuButir(b, z))));
  }
  return sec;
}

function blokDiskusiV2(s: StatusFasil, kunci: string): HTMLElement {
  const sec = konteks("diskusi", "DISCUSSION POINTS");
  const daftar = s.fase === "debrief" ? (s.debrief?.pertanyaanDiskusi ?? []) : s.fase === "panduan" ? s.tahap.pertanyaanDiskusi : null;
  if (daftar === null) {
    sec.append(el("p", "kosong", "Muncul setelah kewenangan dan cara bersiap dibuka."));
    return sec;
  }
  if (daftar.length === 0) {
    sec.append(el("p", "kosong", "Tidak ada pertanyaan diskusi untuk bagian ini."));
    return sec;
  }
  const ol = el("ol");
  for (const q of daftar.slice(0, 3)) ol.append(el("li", "", q));
  sec.append(ol);
  if (daftar.length > 3) {
    const lain = el("ol");
    lain.start = 4;
    for (const q of daftar.slice(3)) lain.append(el("li", "", q));
    sec.append(lipat(`${kunci}:diskusi`, `MORE (${daftar.length - 3})`, [lain]));
  }
  return sec;
}

function blokPeristiwaV2(s: StatusFasil, kunci: string, diTahap: boolean): HTMLElement {
  const z = s.zonaWaktu;
  const sec = konteks("peristiwa-ringkas", "EVENT INFORMATION");
  const semua = [...(diTahap ? [...s.konten.peristiwa, ...s.konten.info] : []), ...s.infoPembuka];
  const magma = semua.filter((b) => /MAGMA/i.test(b.sumber.lembaga)).sort((a, b) => Date.parse(b.diketahuiPada) - Date.parse(a.diketahuiPada))[0];
  const dl = el("dl", "ringkas");
  const baris: [string, string][] = [["Tanggal kejadian", s.tanggalKejadian]];
  if (diTahap) baris.push(["Waktu simulasi", formatWaktu(s.tahap.waktu, z)]);
  baris.push(["Laporan MAGMA terkait", magma ? magma.sumber.judul : "–"]);
  baris.push(["Sumber", [...new Set(semua.map((b) => b.sumber.lembaga))].join("; ") || "–"]);
  for (const [k, v] of baris) dl.append(el("dt", "", k), el("dd", "", v));
  sec.append(dl);
  const isi: HTMLElement[] = [];
  if (diTahap) {
    isi.push(bagian("Yang sudah terjadi sampai jam ini", "peristiwa", s.konten.peristiwa, z, "Belum ada peristiwa yang tercatat sampai jam ini."));
    isi.push(bagian("Informasi yang sudah ada saat itu", "info", s.konten.info, z, "Belum ada informasi tambahan pada jam ini."));
  }
  isi.push(bagian("Status gunung saat itu", "status-saat-itu", s.infoPembuka, z, "Pembuka tidak memuat status gunung."));
  // Legenda tampil di setiap fase yang menggambar lapisan, jadi label wajib (ilustrasi/perkiraan bentuk) selalu ada (T14 F1).
  const peta = blokDiPeta(s);
  if (peta) isi.push(peta);
  sec.append(lipat(`${kunci}:data`, "VIEW EVENT DATA", isi));
  return sec;
}

/**
 * Panel kanan (T14f): bagian kontekstual ringkas dengan pengungkapan bertahap. Teks resmi tetap verbatim:
 * pratinjau hanya dipotong tampilannya, teks lengkap beserta sumber ada di balik `details`.
 * Apa yang boleh tampil per fase tetap ditentukan `bolehTampil`.
 */
export function renderPanel(root: HTMLElement, s: StatusFasil, hasil: HasilSesi | null): void {
  const z = s.zonaWaktu;
  const boleh = bolehTampil(s.fase, s.tahap.pertanyaan !== null || s.tahap.pilihan.length > 0 || s.tahap.pilihanPerPeran !== null);
  const diTahap = !["lobi", "pembuka", "debrief", "ditutup"].includes(s.fase);
  const kunci = `${s.sesiId}:${s.tahapIndex}:${s.fase === "debrief" ? "d" : "t"}`;
  const isi: HTMLElement[] = [];

  if (s.fase === "ditutup") {
    isi.push(
      el("h2", "judul-panel", "Sesi ditutup"),
      el("p", "", "Terima kasih sudah memandu sesi ini. Hasilnya masih bisa diunduh sebagai CSV atau JSON lewat tombol di bawah."),
    );
    root.replaceChildren(...isi);
    return;
  }
  if (s.fase === "lobi") isi.push(el("h2", "judul-panel", "Menunggu peserta bergabung"));
  else if (s.fase === "pembuka") isi.push(el("h2", "judul-panel", `Pembuka: ${s.gunung.nama}, ${s.tanggalKejadian}`));
  else if (s.fase === "debrief") isi.push(el("h2", "judul-panel", "Debrief"));
  else {
    isi.push(el("h2", "judul-panel", `${labelTahap(s.tahapIndex, s.jumlahTahap)} · ${s.tahap.judul}`));
    isi.push(el("p", "waktu-tahap", formatWaktu(s.tahap.waktu, z)));
  }

  if (s.fase === "debrief") {
    // Yang khas debrief (terbit kemudian, pertanyaan diskusi) di atas; rekomendasi terakhir sesudahnya (T14 F5).
    if (boleh.debrief && s.debrief) {
      const sec = konteks("debrief", "PUBLISHED LATER · DEBRIEF");
      for (const b of s.debrief.butir.slice(0, 3)) sec.append(...pratinjau(b, z));
      sec.append(lipat(`${kunci}:kemudian`, `VIEW FULL TEXTS (${s.debrief.butir.length})`, [bagian("Yang baru terbit sesudahnya", "debrief", s.debrief.butir, z)]));
      isi.push(sec);
    }
    isi.push(blokDiskusiV2(s, kunci), blokResmi(s, boleh, kunci), blokPeristiwaV2(s, kunci, false));
  } else {
    const adaUlasan = boleh.hasil && !!hasil;
    if (adaUlasan) isi.push(blokUlasan(s, hasil!, boleh));
    isi.push(blokResmi(s, boleh, kunci, adaUlasan));
    if (diTahap) isi.push(blokDiskusiV2(s, kunci), blokPoll(s, hasil, kunci));
    isi.push(blokPeristiwaV2(s, kunci, diTahap));
  }
  root.replaceChildren(...isi);
}

/** Linimasa tahap di bawah peta: titik selesai/sekarang/mendatang, jam hanya untuk tahap yang sudah dicapai. */
export function renderLinimasa(root: HTMLElement, s: StatusFasil): void {
  const ol = el("ol", "linimasa");
  ol.setAttribute("aria-label", "Linimasa tahap");
  for (const t of linimasaTahap(s)) {
    const li = el("li", `titik-linimasa keadaan-${t.keadaan}`);
    if (t.keadaan === "kini") li.setAttribute("aria-current", "step");
    const titik = el("span", "titik");
    titik.setAttribute("aria-hidden", "true");
    li.append(titik, el("span", "jam", t.jam ?? ""), el("span", "nama", `Tahap ${t.nomor}`));
    ol.append(li);
  }
  root.replaceChildren(ol);
}

/** Jumlah peserta di lobi, dengan kalimat sendiri saat belum ada yang bergabung. */
export function teksJumlahGabung(n: number): string {
  return n === 0 ? "belum ada yang bergabung" : `${n} peserta sudah bergabung`;
}

// ---------- T14e: dasbor fasilitator (kepala, statistik, bilah lapisan, titik keputusan, kontrol) ----------

const SVG = "http://www.w3.org/2000/svg";
function logo(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "logo");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(SVG, "path");
  p.setAttribute("d", "M2 20 L9.5 7 L12 10.5 L14.5 7 L22 20 Z");
  svg.append(p);
  return svg;
}

function lencana(l: Lencana, kelas = ""): HTMLElement {
  return el("span", `lencana-fase nada-${l.nada}${kelas ? ` ${kelas}` : ""}`, l.teks);
}

export type OpsiKepala = { jumlah: { menjawab: number; total: number } | null; menunggu: boolean; onTutup: () => void };

/** Kepala dasbor: merek, gunung + tanggal kejadian, status sesi + kode ruang, lalu tiga statistik. */
export function renderKepala(root: HTMLElement, s: StatusFasil, o: OpsiKepala): void {
  const merek = el("div", "merek-blok");
  const teks = el("div");
  teks.append(el("p", "merek", "REWINDU / VOLCANIC LEARNING"), el("p", "merek-sub", `${s.gunung.nama} · ${s.tanggalKejadian}`.toUpperCase()));
  merek.append(logo(), teks);

  const kanan = el("div", "status-sesi");
  const aktif = el("p", `sesi-status ${s.fase === "ditutup" ? "tutup" : "aktif"}`);
  const titik = el("span", "titik");
  titik.setAttribute("aria-hidden", "true");
  aktif.append(titik, document.createTextNode(s.fase === "ditutup" ? "SESSION CLOSED" : "SESSION ACTIVE"));
  kanan.append(aktif, el("p", "kode-sesi", `RUANG ${s.kodeRuang}`));
  if (s.fase !== "ditutup") {
    const t = el("button", "tutup", "Tutup sesi");
    t.type = "button";
    t.disabled = o.menunggu;
    t.addEventListener("click", () => o.onTutup());
    kanan.append(t);
  }
  const baris = el("div", "kepala-baris");
  baris.append(merek, kanan);

  const st = statistikSesi(s, o.jumlah);
  const statistik = el("div", "statistik");
  for (const [label, nilai] of [["PARTICIPANTS", st.peserta], ["RESPONSES", st.respons], ["TIMELINE", st.linimasa]] as const) {
    const kotak = el("div", "stat");
    kotak.append(el("p", "stat-label", label), el("p", "stat-nilai", nilai));
    statistik.append(kotak);
  }
  root.replaceChildren(baris, statistik);
}

/** Kepala bagian simulasi (judul + lencana fase). */
export function renderKepalaSimulasi(root: HTMLElement, s: StatusFasil): void {
  root.replaceChildren(el("span", "judul-bagian", "SIMULATION ENVIRONMENT"), lencana(lencanaFase(s.fase).simulasi));
}

export type OpsiLapisan = { tersembunyi: Set<string>; onToggle: (id: string) => void };

/** Bilah di bawah peta: nama tampilan + lapisan aktif sebagai tombol tekan (label sama dengan legenda: ilustrasi/perkiraan bentuk). */
export function renderLapisanBar(root: HTMLElement, s: StatusFasil, o: OpsiLapisan = { tersembunyi: new Set(), onToggle: () => {} }): void {
  const aktif = lapisanAktif(s);
  const tampil = aktif.filter((l) => !o.tersembunyi.has(l.id));
  const kiri = el("span", "judul-bagian", `3D TERRAIN VIEW · ${s.gunung.nama.toUpperCase()}`);
  const kanan = el("span", "judul-bagian lapisan-status", tampil.length ? "HAZARD LAYERS ON" : "HAZARD LAYERS OFF");
  const atas = el("div", "lapisan-atas");
  atas.append(kiri, kanan);
  const chips = el("div", "chip-daftar");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Lapisan peta");
  for (const l of aktif) {
    const t = el("button", `chip-lapisan lapisan-${l.jenis}`, labelLapisan(l));
    t.type = "button";
    t.setAttribute("aria-pressed", String(!o.tersembunyi.has(l.id)));
    t.addEventListener("click", () => o.onToggle(l.id));
    chips.append(t);
  }
  root.replaceChildren(atas, ...(aktif.length ? [chips] : []));
}

export type OpsiKeputusan = { jumlah: { menjawab: number; total: number } | null; hasil: HasilSesi | null };

const DI_TAHAP = (f: StatusFasil["fase"]) => !["lobi", "pembuka", "debrief", "ditutup"].includes(f);
const teksSuara = (n: number) => `${n} ${n === 1 ? "vote" : "votes"}`;

/** Titik keputusan: pertanyaan, skenario, kartu pilihan (hitungan langsung sejak voting), progres jawaban. */
export function renderKeputusan(root: HTMLElement, s: StatusFasil, o: OpsiKeputusan): void {
  const lf = lencanaFase(s.fase);
  const kepala = el("div", "keputusan-kepala");
  const judul = DI_TAHAP(s.fase)
    ? `DECISION POINT ${String(s.tahapIndex).padStart(2, "0")}`
    : ({ lobi: "LOBBY", pembuka: "OPENING", debrief: "DEBRIEF", ditutup: "SESSION" } as Record<string, string>)[s.fase] ?? "";
  kepala.append(el("span", "judul-bagian", judul));
  const kananKepala = el("span", "keputusan-kanan");
  if (s.fase === "voting") {
    const sisa = sisaDetik(s.batasWaktu, Date.now());
    if (sisa !== null) kananKepala.append(el("span", "timer", formatSisa(sisa)));
  }
  const lengkap = s.fase === "voting" && !!o.jumlah && o.jumlah.total > 0 && o.jumlah.menjawab >= o.jumlah.total;
  kananKepala.append(lencana(lengkap ? { teks: "RESPONSES COMPLETE", nada: "teal" } : lf.keputusan));
  kepala.append(kananKepala);
  const isi: HTMLElement[] = [kepala];
  const alur = langkahTahap(s);
  if (alur.langkah) {
    const ol = el("ol", "langkah");
    ol.setAttribute("aria-label", "Alur tahap");
    alur.langkah.forEach((l, j) => {
      const li = el("li", `langkah-${l.keadaan}`);
      li.append(el("span", "langkah-no", l.keadaan === "selesai" ? "✓" : String(j + 1)), el("span", "langkah-nama", l.nama));
      if (l.keadaan === "kini") li.setAttribute("aria-current", "step");
      ol.append(li);
    });
    isi.push(ol);
  }
  const petunjuk = el("p", "petunjuk", alur.petunjuk);

  if (!DI_TAHAP(s.fase)) {
    if (s.fase === "lobi") isi.push(el("p", "pertanyaan kecil", `Ruang ${s.kodeRuang}: ${teksJumlahGabung(o.jumlah?.total ?? 0)}`));
    else if (s.fase === "pembuka") isi.push(el("p", "skenario", `Pembuka: ${s.gunung.nama}, ${s.tanggalKejadian}. Status gunung saat itu ada di panel kanan; titik keputusan pertama dimulai setelah CONTINUE.`));
    else if (s.fase === "debrief") isi.push(el("p", "skenario", "Yang baru terbit sesudahnya dan pertanyaan diskusi ada di panel kanan. Hasil sesi bisa diunduh di bawah."));
    else isi.push(el("p", "skenario", "Sesi sudah ditutup. Hasil masih bisa diunduh di bawah."));
    isi.push(petunjuk);
    root.replaceChildren(...isi);
    return;
  }

  const boleh = bolehTampil(s.fase);
  isi.push(blokSituasi(s));
  isi.push(el("p", "pertanyaan", s.tahap.pertanyaan ?? `${s.tahap.judul}: tahap ini tanpa pertanyaan.`));

  if (s.tahap.pilihan.length) {
    const h = o.hasil ? barisHasil(o.hasil, s.tahap.pilihan) : null;
    const total = new Map((h?.baris ?? []).map((r) => [r.id, r.total]));
    const sorot = boleh.hasil && h ? terbanyak(h.baris) : new Set<string>();
    const ol = el("ol", "opsi-daftar");
    for (const p of s.tahap.pilihan) {
      const li = el("li", `opsi${sorot.has(p.id) ? " terbanyak" : ""}`);
      li.append(el("span", "huruf", p.id), el("span", "teks-opsi", p.teks));
      // Sebelum voting dibuka: tanda pisah (belum ada pemungutan), bukan 0 suara.
      const kanan = el("span", "opsi-kanan");
      if (sorot.has(p.id)) kanan.append(el("span", "tag-terbanyak", "MOST SELECTED"));
      kanan.append(el("span", "suara", boleh.hitungan ? teksSuara(total.get(p.id) ?? 0) : "–"));
      li.append(kanan);
      if (boleh.hasil && h) {
        const batang = el("span", "batang-opsi");
        const isiBatang = el("span", "isi");
        isiBatang.style.width = `${h.totalPeserta > 0 ? Math.round(((total.get(p.id) ?? 0) / h.totalPeserta) * 1000) / 10 : 0}%`; // CSSOM, aman untuk CSP
        batang.append(isiBatang);
        li.append(batang);
      }
      ol.append(li);
    }
    isi.push(ol);
  }
  // Setelah hasil dibuka, yang tidak menjawab disebut di baris progres (bukan baris sendiri, supaya peta tetap besar).
  const h = o.hasil && boleh.hasil ? barisHasil(o.hasil, s.tahap.pilihan) : null;
  const tidakMenjawab = h && h.tidakMenjawab.total > 0 ? ` · ${h.tidakMenjawab.total} tidak menjawab` : "";

  if (boleh.hitungan && o.jumlah) {
    const pct = persenMenjawab(o.jumlah);
    const progres = el("div", "progres");
    const teks = el("div", "progres-teks");
    teks.append(el("span", "", `${o.jumlah.menjawab} of ${o.jumlah.total} participants responded${tidakMenjawab}`), el("span", "progres-persen", `${pct}% responded`));
    const batang = el("div", "progres-batang");
    batang.setAttribute("role", "progressbar");
    batang.setAttribute("aria-valuenow", String(pct));
    batang.setAttribute("aria-valuemin", "0");
    batang.setAttribute("aria-valuemax", "100");
    const isiBatang = el("span", "progres-isi");
    isiBatang.style.width = `${pct}%`;
    batang.append(isiBatang);
    progres.append(teks, batang);
    isi.push(progres);
  }
  else if (tidakMenjawab) isi.push(el("p", "tidak-menjawab", tidakMenjawab.slice(3)));
  isi.push(petunjuk);
  root.replaceChildren(...isi);
}

/**
 * Kondisi studi kasus tahap ini: judul tahap, peran peserta, lokasi + jarak ke puncak, dan status
 * resmi saat itu (verbatim, dengan atribusi) dari butir pembuka yang diketahui pada jam itu.
 */
function blokSituasi(s: StatusFasil): HTMLElement {
  const wadah = el("div", "situasi");
  wadah.append(el("p", "situasi-judul", s.tahap.judul));
  const grid = el("div", "situasi-sel");
  const sel = (label: string, isiTeks: string, sub?: string) => {
    const d = el("div", "sel");
    d.append(el("span", "sel-label", label), el("span", "sel-isi", isiTeks));
    if (sub) d.append(el("span", "sel-sub", sub));
    return d;
  };
  const jarak = jarakKePuncak([s.gunung.lon, s.gunung.lat], [s.tahap.lokasi.lon, s.tahap.lokasi.lat]);
  grid.append(sel("KAMU", s.tahap.tokoh), sel("LOKASI", `${s.tahap.lokasi.nama} · ${jarak} dari puncak`));
  const status = s.infoPembuka[0];
  if (status) grid.append(sel("STATUS RESMI SAAT ITU", status.teks, `Sumber: ${status.sumber.lembaga}`));
  wadah.append(grid);
  return wadah;
}

export type OpsiKontrol = { menunggu: boolean; onAksi: (urutan: AksiFasil[]) => void };

/** Dua tombol besar: REVEAL RESULTS dan CONTINUE, masing-masing dengan keterangan langkah yang akan terjadi. */
export function renderKontrol(root: HTMLElement, s: StatusFasil, o: OpsiKontrol): void {
  const k = kontrolFasil(s);
  const tombol = (kelas: string, label: string, ket: string, urutan: AksiFasil[] | null) => {
    const b = el("button", `aksi-besar ${kelas}`);
    b.type = "button";
    b.append(el("span", "label-tombol", label), el("span", "ket", ket));
    b.disabled = o.menunggu || urutan === null;
    if (urutan) b.addEventListener("click", () => o.onAksi(urutan));
    return b;
  };
  const ketReveal = s.fase === "voting" ? "Kunci voting dan tampilkan hasil" : s.fase === "terkunci" ? "Tampilkan hasil" : "Tersedia saat voting berjalan";
  const ketLanjut = k.lanjut?.label ?? (s.fase === "voting" || s.fase === "terkunci" ? "Buka hasil dulu" : "Tidak ada langkah berikutnya");
  root.replaceChildren(
    tombol("reveal", "REVEAL RESULTS", ketReveal, k.reveal),
    tombol("lanjut", "CONTINUE", ketLanjut, k.lanjut ? [k.lanjut.aksi] : null),
  );
}

/** Dialog konfirmasi (overlay biasa, tanpa window.confirm). */
export function konfirmasi(root: HTMLElement, teks: string, labelYa = "Ya, tutup sesi"): Promise<boolean> {
  return new Promise((selesai) => {
    const latar = el("div", "konfirmasi");
    latar.setAttribute("role", "dialog");
    latar.setAttribute("aria-modal", "true");
    const kotak = el("div", "kotak-konfirmasi");
    kotak.append(el("p", "", teks));
    const ya = el("button", "ya", labelYa);
    const batal = el("button", "batal", "Batal");
    ya.type = batal.type = "button";
    const tutup = (hasil: boolean) => { latar.remove(); selesai(hasil); };
    ya.addEventListener("click", () => tutup(true));
    batal.addEventListener("click", () => tutup(false));
    kotak.append(batal, ya);
    latar.append(kotak);
    root.append(latar);
    batal.focus();
  });
}

/** Panel "Status gunung saat ini": jelas terpisah dari replay (Prinsip II, US6). */
export function blokStatusTerkini(namaGunung: string, r: ReturnType<typeof ringkasStatusTerkini>): HTMLElement {
  const s = el("section", "status-terkini");
  // Netral: data cache tidak disebut "terkini" (US6 #2). Kesegaran hanya lewat waktu "diambil" dan lencana.
  s.append(el("h3", "", `Status ${namaGunung} menurut cache MAGMA`));
  s.append(el("p", "catatan", "Data dari cache MAGMA Indonesia, PVMBG, dan bukan bagian replay."));
  for (const l of r.lencana) s.append(el("span", "lencana", l));
  if (r.baris.length === 0) s.append(el("p", "kosong", "Belum ada data status tersimpan dari cache MAGMA."));
  else {
    const dl = el("dl");
    for (const [k, v] of r.baris) dl.append(el("dt", "", k), el("dd", "", v));
    s.append(dl);
  }
  if (r.diambil) s.append(el("p", "diambil", r.diambil));
  return s;
}
