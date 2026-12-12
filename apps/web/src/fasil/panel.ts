// Pembangun DOM panel fasilitator. Semua teks dari server/skenario lewat `aturTeks` (textContent),
// tidak pernah innerHTML. Apa yang boleh tampil per fase ditentukan `bolehTampil` (tampilan.ts).

import { labelTahap } from "../shared-ui/label-tahap.js";
import { formatWaktu, type AksiFasil, type Butir } from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { labelLapisan, lapisanAktif } from "./gaya-peta.js";
import { jarakKePuncak } from "./lapisan.js";
import {
  aksiUntuk, barisHasil, bolehTampil, formatSisa, sisaDetik, tautanAman, teksWaktuButir,
  type HasilSesi, type ringkasStatusTerkini, type StatusFasil,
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

export type OpsiBawah = {
  jumlah: { menjawab: number; total: number } | null;
  /** Hasil voting (sesi:hasil). Hanya dirangkum di bilah bawah bila fasenya membolehkan (`bolehTampil`). */
  hasil?: HasilSesi | null;
  menunggu: boolean;
  onAksi: (a: AksiFasil) => void;
  onTutup: () => void;
};

/** Bilah bawah: tokoh, pertanyaan, pilihan, timer, jumlah menjawab, tombol aksi. */
export function renderBawah(root: HTMLElement, s: StatusFasil, o: OpsiBawah): void {
  const kiri = el("div", "bawah-kiri");
  const diTahap = !["lobi", "pembuka", "debrief", "ditutup"].includes(s.fase);
  if (diTahap) {
    const jarak = jarakKePuncak([s.gunung.lon, s.gunung.lat], [s.tahap.lokasi.lon, s.tahap.lokasi.lat]);
    const siapa = s.tahap.tokoh.includes(s.tahap.lokasi.nama) ? s.tahap.tokoh : `${s.tahap.tokoh}. Lokasi: ${s.tahap.lokasi.nama}`;
    // Sesudah voting dikunci, tempat baris tokoh dipakai ringkasan hasil (jarak tetap ada di label peta).
    if (["pengantar", "voting", "terkunci"].includes(s.fase)) kiri.append(el("p", "tokoh", `Dalam cerita ini kamu: ${siapa}, ${jarak} dari puncak`));
    if (s.tahap.pertanyaan) kiri.append(el("p", "pertanyaan", s.tahap.pertanyaan));
    if (["pengantar", "voting", "terkunci"].includes(s.fase) && s.tahap.pilihan.length) {
      const ol = el("ol", "daftar-pilihan");
      for (const p of s.tahap.pilihan) ol.append(el("li", "", `${p.id}. ${p.teks}`));
      kiri.append(ol);
    }
    // T14 F2: pilihan ruangan tetap terlihat di bawah saat rekomendasi resmi dibuka di panel.
    if (o.hasil && bolehTampil(s.fase).hasil) kiri.append(ringkasHasil(barisHasil(o.hasil, s.tahap.pilihan)));
  } else if (s.fase === "lobi") {
    kiri.append(el("p", "tokoh", `Ruang ${s.kodeRuang}: ${teksJumlahGabung(o.jumlah?.total ?? 0)}`));
  }
  const tengah = el("div", "bawah-tengah");
  if (s.fase === "voting") {
    const sisa = sisaDetik(s.batasWaktu, Date.now());
    tengah.append(el("p", "timer", sisa === null ? "" : formatSisa(sisa)));
  }
  if ((s.fase === "voting" || s.fase === "terkunci") && o.jumlah) {
    tengah.append(el("p", "jumlah", `${o.jumlah.menjawab} dari ${o.jumlah.total} sudah memilih`));
  }
  const kanan = el("div", "bawah-aksi");
  for (const a of aksiUntuk(s)) {
    const t = el("button", "aksi utama", a.label);
    t.type = "button";
    t.disabled = o.menunggu;
    t.addEventListener("click", () => o.onAksi(a.aksi));
    kanan.append(t);
  }
  if (s.fase !== "ditutup") {
    const t = el("button", "aksi tutup", "Tutup sesi");
    t.type = "button";
    t.disabled = o.menunggu;
    t.addEventListener("click", () => o.onTutup());
    kanan.append(t);
  }
  root.replaceChildren(kiri, tengah, kanan);
}

/** Ringkasan hasil satu baris per pilihan (huruf, teks, jumlah, batang total). Tanpa skor dan tanpa urutan peringkat. */
function ringkasHasil(h: ReturnType<typeof barisHasil>): HTMLElement {
  const ol = el("ol", "ringkas-hasil");
  ol.setAttribute("aria-label", `Pilihan ruangan, ${h.totalPeserta} peserta`);
  for (const r of [...h.baris, h.tidakMenjawab]) {
    const li = el("li", r.id === "-" ? "tidak-menjawab" : "");
    li.append(el("span", "label", r.id === "-" ? r.teks : `${r.id}. ${r.teks}`), el("span", "angka", String(r.total)));
    const batang = el("span", "batang-ringkas");
    const isi = el("span", "isi");
    isi.style.width = `${h.totalPeserta > 0 ? Math.round((r.total / h.totalPeserta) * 1000) / 10 : 0}%`; // CSSOM, aman untuk CSP
    batang.append(isi);
    li.append(batang);
    ol.append(li);
  }
  return ol;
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
