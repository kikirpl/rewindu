// Pembangun DOM panel fasilitator. Semua teks dari server/skenario lewat `aturTeks` (textContent),
// tidak pernah innerHTML. Apa yang boleh tampil per fase ditentukan `bolehTampil` (tampilan.ts).

import { labelTahap } from "../shared-ui/label-tahap.js";
import { formatWaktu, type AksiFasil, type Butir } from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { labelLapisan, lapisanAktif } from "./gaya-peta.js";
import { jarakKePuncak } from "./lapisan.js";
import {
  barisHasil, bolehTampil, formatSisa, kontrolFasil, lencanaFase, persenMenjawab, sisaDetik, statistikSesi, tautanAman, teksWaktuButir, terbanyak,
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

function blokDiskusi(daftar: string[]): HTMLElement {
  const sec = el("section", "bagian diskusi");
  sec.append(el("h3", "", "Untuk didiskusikan"));
  const ol = el("ol");
  for (const q of daftar) ol.append(el("li", "", q));
  sec.append(ol);
  return sec;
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

/** Panel kanan: isi bergantung fase. `hasil` hanya dipakai bila fasenya membolehkan. */
export function renderPanel(root: HTMLElement, s: StatusFasil, hasil: HasilSesi | null): void {
  const z = s.zonaWaktu;
  const boleh = bolehTampil(s.fase, s.tahap.pertanyaan !== null || s.tahap.pilihan.length > 0 || s.tahap.pilihanPerPeran !== null);
  const isi: HTMLElement[] = [];
  const diTahap = !["lobi", "pembuka", "debrief", "ditutup"].includes(s.fase);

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

  const blokRekomendasi = () => {
    return bagian("Rekomendasi resmi yang berlaku saat itu", "rekomendasi", s.konten.rekomendasi ? [s.konten.rekomendasi] : [], z, "Belum ada rekomendasi resmi yang tercatat untuk jam ini.");
  };
  const blokPanduan = () => bagian("Kewenangan dan cara bersiap", "panduan", s.konten.panduan, z, "Belum ada panduan untuk tahap ini.");

  if (s.fase === "debrief") {
    // T14 F5: yang khas debrief (terbit kemudian, pertanyaan diskusi) di atas; rekomendasi dan panduan terakhir sesudahnya.
    if (boleh.debrief && s.debrief) {
      isi.push(bagian("Yang baru terbit sesudahnya", "debrief", s.debrief.butir, z));
      if (s.debrief.pertanyaanDiskusi.length) isi.push(blokDiskusi(s.debrief.pertanyaanDiskusi));
    }
    if (boleh.rekomendasi) isi.push(blokRekomendasi());
    if (boleh.panduan) isi.push(blokPanduan());
  } else {
    // Yang baru dibuka (lapis 1, lapis 2, hasil) di atas, supaya terlihat di proyektor tanpa menggulir.
    if (boleh.rekomendasi) isi.push(blokRekomendasi());
    if (boleh.panduan) {
      isi.push(blokPanduan());
      if (s.fase === "panduan" && s.tahap.pertanyaanDiskusi.length) isi.push(blokDiskusi(s.tahap.pertanyaanDiskusi));
    }
    if (boleh.hasil && hasil) isi.push(blokHasil(barisHasil(hasil, s.tahap.pilihan)));
    // T14 F3: yang baru di tahap ini (peristiwa, info) sebelum status pembuka yang sama di setiap tahap.
    if (diTahap) {
      isi.push(bagian("Yang sudah terjadi sampai jam ini", "peristiwa", s.konten.peristiwa, z, "Belum ada peristiwa yang tercatat sampai jam ini."));
      isi.push(bagian("Informasi yang sudah ada saat itu", "info", s.konten.info, z, "Belum ada informasi tambahan pada jam ini."));
    }
    isi.push(bagian("Status gunung saat itu", "status-saat-itu", s.infoPembuka, z, "Pembuka tidak memuat status gunung."));
  }
  // Legenda tampil di setiap fase yang menggambar lapisan (termasuk lobi/pembuka), jadi label wajib selalu terbaca (T14 F1).
  const peta = blokDiPeta(s);
  if (peta) isi.push(peta);
  root.replaceChildren(...isi);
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
  teks.append(el("p", "merek", "MUARA / VOLCANIC LEARNING"), el("p", "merek-sub", `${s.gunung.nama} · ${s.tanggalKejadian}`.toUpperCase()));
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

/** Bilah di bawah peta: nama tampilan + lapisan aktif sebagai chip (label sama dengan legenda: ilustrasi/perkiraan bentuk). */
export function renderLapisanBar(root: HTMLElement, s: StatusFasil): void {
  const aktif = lapisanAktif(s);
  const kiri = el("span", "judul-bagian", `3D TERRAIN VIEW · ${s.gunung.nama.toUpperCase()}`);
  const kanan = el("span", "judul-bagian lapisan-status", aktif.length ? "HAZARD LAYERS ON" : "HAZARD LAYERS OFF");
  const atas = el("div", "lapisan-atas");
  atas.append(kiri, kanan);
  const chips = el("ul", "chip-daftar");
  for (const l of aktif) chips.append(el("li", `chip-lapisan lapisan-${l.jenis}`, labelLapisan(l)));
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
  kananKepala.append(lencana(lf.keputusan));
  kepala.append(kananKepala);
  const isi: HTMLElement[] = [kepala];

  if (!DI_TAHAP(s.fase)) {
    if (s.fase === "lobi") isi.push(el("p", "pertanyaan kecil", `Ruang ${s.kodeRuang}: ${teksJumlahGabung(o.jumlah?.total ?? 0)}`));
    else if (s.fase === "pembuka") isi.push(el("p", "skenario", `Pembuka: ${s.gunung.nama}, ${s.tanggalKejadian}. Status gunung saat itu ada di panel kanan; titik keputusan pertama dimulai setelah CONTINUE.`));
    else if (s.fase === "debrief") isi.push(el("p", "skenario", "Yang baru terbit sesudahnya dan pertanyaan diskusi ada di panel kanan. Hasil sesi bisa diunduh di bawah."));
    else isi.push(el("p", "skenario", "Sesi sudah ditutup. Hasil masih bisa diunduh di bawah."));
    root.replaceChildren(...isi);
    return;
  }

  const boleh = bolehTampil(s.fase);
  isi.push(el("p", "pertanyaan", s.tahap.pertanyaan ?? `${s.tahap.judul}: tahap ini tanpa pertanyaan.`));
  const jarak = jarakKePuncak([s.gunung.lon, s.gunung.lat], [s.tahap.lokasi.lon, s.tahap.lokasi.lat]);
  const siapa = s.tahap.tokoh.includes(s.tahap.lokasi.nama) ? s.tahap.tokoh : `${s.tahap.tokoh}. Lokasi: ${s.tahap.lokasi.nama}`;
  isi.push(el("p", "skenario", `Skenario: Dalam cerita ini kamu: ${siapa}, ${jarak} dari puncak`));

  if (s.tahap.pilihan.length) {
    const h = o.hasil ? barisHasil(o.hasil, s.tahap.pilihan) : null;
    const total = new Map((h?.baris ?? []).map((r) => [r.id, r.total]));
    const sorot = boleh.hasil && h ? terbanyak(h.baris) : new Set<string>();
    const ol = el("ol", "opsi-daftar");
    for (const p of s.tahap.pilihan) {
      const li = el("li", `opsi${sorot.has(p.id) ? " terbanyak" : ""}`);
      li.append(el("span", "huruf", p.id), el("span", "teks-opsi", p.teks));
      if (boleh.hitungan) {
        const kanan = el("span", "opsi-kanan");
        if (sorot.has(p.id)) kanan.append(el("span", "tag-terbanyak", "MOST SELECTED"));
        kanan.append(el("span", "suara", teksSuara(total.get(p.id) ?? 0)));
        li.append(kanan);
      }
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
  root.replaceChildren(...isi);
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
