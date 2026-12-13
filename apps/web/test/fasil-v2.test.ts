// @vitest-environment happy-dom
// T14f: dasbor MUARA V2 (linimasa, pengungkapan bertahap, ulasan keputusan, pilih lapisan).
import { expect, test } from "vitest";
import { Fase, type Butir, type LapisanPeta } from "@rewindu/shared";
import { renderKeputusan, renderLapisanBar, renderLinimasa, renderPanel } from "../src/fasil/panel.js";
import { barisHasil, kalimatTerbanyak, linimasaTahap, type StatusFasil } from "../src/fasil/tampilan.js";

const ZONA = "Asia/Jakarta";
const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR Semeru", url: "https://magma.esdm.go.id/x" };
const b = (id: string, p: Partial<Butir> = {}): Butir =>
  ({ id, jenis: "info_saat_itu", teks: `TEKS-${id}`, sumber, diketahuiPada: "2021-12-04T05:00:00Z", jenisWaktu: "terbit", ...p }) as Butir;
const zona: LapisanPeta = { id: "zona", jenis: "poligon", label: "Zona 5 km", sumber, ilustrasi: true, geojson: { type: "Polygon", coordinates: [] } };
const sungai: LapisanPeta = { id: "sungai", jenis: "garis", label: "Alur sungai", sumber, ilustrasi: true, geojson: { type: "LineString", coordinates: [] } };

function status(fase: Fase, p: Partial<StatusFasil> = {}): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 3, jumlahTahap: 7, fase,
    batasWaktu: null, ditutup: fase === "ditutup", tanggalKejadian: "4 Des 2021", zonaWaktu: ZONA,
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.922, lat: -8.108 },
    tahap: {
      id: "t3", judul: "Sinyal di pos", waktu: "2021-12-04T07:50:00Z", tokoh: "Warga", lokasi: { nama: "Curah Kobokan", lon: 112.922, lat: -8.148 },
      kamera: { zoom: 12, pitch: 60, bearing: 0 }, pertanyaan: "Apa yang kamu lakukan?",
      pilihan: [{ id: "A", teks: "Tetap di rumah" }, { id: "B", teks: "Melihat sungai" }],
      pilihanPerPeran: null, timerDetik: 60, lapisan: ["zona", "sungai"],
      pertanyaanDiskusi: ["DISKUSI-1", "DISKUSI-2", "DISKUSI-3", "DISKUSI-4"],
    },
    konten: {
      peristiwa: [b("p1", { jenis: "peristiwa", teks: "PERISTIWA-1" })], info: [b("i1", { teks: "INFO-1" })],
      rekomendasi: b("r1", { jenis: "rekomendasi", teks: "REKOMENDASI-RESMI panjang" }), panduan: [b("g1", { teks: "PANDUAN-1" }), b("g2", { teks: "PANDUAN-2" })],
    },
    infoPembuka: [b("s0", { teks: "Level II (Waspada)" })],
    lapisanPeta: [zona, sungai], atribusiPeta: [],
    linimasa: ["2021-12-03T23:00:00Z", "2021-12-04T06:30:00Z", "2021-12-04T07:50:00Z"],
    ...p,
  };
}
const nol = { warga: 0, pelajar: 0, guru: 0, perangkat_desa: 0, bpbd_relawan: 0, lainnya: 0 };
const hasil = { perPilihan: { A: { ...nol, warga: 12 }, B: { ...nol, guru: 9 } }, tidakMenjawab: { ...nol, warga: 7 } };

test("linimasaTahap: tahap yang sudah lewat dan sekarang berjam; tahap mendatang tanpa jam (tidak dikarang)", () => {
  const l = linimasaTahap(status("voting"));
  expect(l).toHaveLength(6);
  expect(l.map((x) => x.keadaan)).toEqual(["selesai", "selesai", "kini", "nanti", "nanti", "nanti"]);
  expect(l.map((x) => x.jam)).toEqual(["06.00", "13.30", "14.50", null, null, null]);
  expect(linimasaTahap(status("debrief", { tahapIndex: 6, linimasa: [] })).every((x) => x.keadaan === "selesai")).toBe(true);
  expect(linimasaTahap(status("pembuka", { tahapIndex: 0, linimasa: [] })).every((x) => x.keadaan === "nanti")).toBe(true);
});

test("kalimatTerbanyak: menyebut pilihan dan jumlahnya, seri disebut seri, tanpa kata benar/salah", () => {
  const p = status("hasil").tahap.pilihan;
  expect(kalimatTerbanyak(barisHasil(hasil, p))).toBe("Pilihan terbanyak: A. Tetap di rumah (12 dari 28 peserta)");
  expect(kalimatTerbanyak(barisHasil({ perPilihan: { A: { warga: 2 }, B: { guru: 2 } }, tidakMenjawab: {} }, p)))
    .toBe("Pilihan terbanyak (seri): A. Tetap di rumah; B. Melihat sungai (masing-masing 2 dari 4 peserta)");
  expect(kalimatTerbanyak(barisHasil({ perPilihan: {}, tidakMenjawab: { warga: 3 } }, p))).toBe("Belum ada suara masuk.");
});

test("renderLinimasa: titik per tahap, tahap sekarang ditandai aria-current", () => {
  const root = document.createElement("div");
  renderLinimasa(root, status("voting"));
  const titik = [...root.querySelectorAll(".titik-linimasa")];
  expect(titik).toHaveLength(6);
  expect(titik[2]!.getAttribute("aria-current")).toBe("step");
  expect(titik[2]!.textContent).toContain("14.50");
  expect(titik[4]!.textContent).not.toMatch(/\d\d\.\d\d/);
});

test("renderLapisanBar: chip lapisan adalah tombol tekan; tersembunyi = aria-pressed false; HAZARD LAYERS OFF bila semua disembunyikan", () => {
  const root = document.createElement("div");
  const klik: string[] = [];
  renderLapisanBar(root, status("voting"), { tersembunyi: new Set(["sungai"]), onToggle: (id) => klik.push(id) });
  const tombol = [...root.querySelectorAll("button.chip-lapisan")] as HTMLButtonElement[];
  expect(tombol.map((t) => t.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  tombol[1]!.click();
  expect(klik).toEqual(["sungai"]);
  expect(root.textContent).toContain("HAZARD LAYERS ON");
  const r2 = document.createElement("div");
  renderLapisanBar(r2, status("voting"), { tersembunyi: new Set(["zona", "sungai"]), onToggle: () => {} });
  expect(r2.textContent).toContain("HAZARD LAYERS OFF");
});

test("panel: empat bagian kontekstual; teks panjang di balik details yang tertutup", () => {
  const root = document.createElement("div");
  renderPanel(root, status("panduan"), hasil);
  const judul = [...root.querySelectorAll(".konteks > .konteks-judul")].map((e) => e.textContent);
  expect(judul).toEqual(["DECISION REVIEW", "OFFICIAL RECOMMENDATION · HISTORIS", "DISCUSSION POINTS", "LIVE POLL RESULTS", "EVENT INFORMATION"]);
  // Peristiwa dan info lengkap ada di "VIEW EVENT DATA" yang tertutup secara bawaan.
  const data = [...root.querySelectorAll("details")].find((d) => d.querySelector("summary")!.textContent === "VIEW EVENT DATA")!;
  expect(data.open).toBe(false);
  expect(data.textContent).toContain("PERISTIWA-1");
  // Pratinjau rekomendasi verbatim (tidak diringkas ulang), teks lengkap di "VIEW FULL RECOMMENDATION".
  expect(root.querySelector(".konteks.ulasan .pratinjau")!.textContent).toBe("REKOMENDASI-RESMI panjang");
  expect(root.querySelectorAll(".pratinjau")[0]!.textContent).toBe("REKOMENDASI-RESMI panjang");
  // Tidak diulang di bagian resmi bila ulasan sudah menampilkannya; bagian resmi tetap punya teks lengkap.
  expect([...root.querySelectorAll(".konteks.rekomendasi .pratinjau")].map((e) => e.textContent)).not.toContain("REKOMENDASI-RESMI panjang");
  expect([...root.querySelectorAll("summary")].map((s) => s.textContent)).toContain("VIEW FULL RECOMMENDATION");
  // Diskusi: paling banyak tiga terlihat, sisanya di details.
  expect(root.querySelectorAll(".konteks.diskusi > ol > li")).toHaveLength(3);
  expect(root.querySelector(".konteks.diskusi details")!.textContent).toContain("DISKUSI-4");
});

test("panel: details yang dibuka fasilitator tetap terbuka setelah render ulang (mis. suara baru masuk)", () => {
  const root = document.createElement("div");
  renderPanel(root, status("rekomendasi"), hasil);
  const cari = () => [...root.querySelectorAll("details")].find((d) => d.querySelector("summary")!.textContent === "VIEW EVENT DATA")!;
  cari().open = true;
  cari().dispatchEvent(new Event("toggle"));
  renderPanel(root, status("rekomendasi"), hasil);
  expect(cari().open).toBe(true);
});

test("panel: sebelum fasenya, rekomendasi, diskusi, dan hasil diganti keterangan singkat", () => {
  const root = document.createElement("div");
  renderPanel(root, status("pengantar"), null);
  const t = root.textContent ?? "";
  expect(t).not.toContain("REKOMENDASI-RESMI");
  expect(t).not.toContain("DISKUSI-1");
  expect(root.querySelector(".konteks.rekomendasi .kosong")).not.toBeNull();
  expect(root.querySelector(".konteks.diskusi .kosong")).not.toBeNull();
  expect(root.querySelector(".konteks.poll .kosong")).not.toBeNull();
  expect(root.querySelector(".konteks.ulasan")).toBeNull(); // ulasan keputusan hanya setelah hasil dibuka
});

test("live poll: jumlah, persen, tidak menjawab; rincian per peran di balik details setelah hasil dibuka", () => {
  const root = document.createElement("div");
  renderPanel(root, status("voting"), hasil);
  const baris = [...root.querySelectorAll(".konteks.poll .poll-baris")].map((e) => e.textContent);
  expect(baris[0]).toContain("A. Tetap di rumah");
  expect(baris[0]).toContain("12 votes · 43%");
  expect(root.querySelector(".konteks.poll")!.textContent).toContain("Unanswered: 7 participants");
  expect(root.querySelector(".hasil")).toBeNull(); // per peran belum, voting masih berjalan
  const r2 = document.createElement("div");
  renderPanel(r2, status("hasil"), hasil);
  expect(r2.querySelector(".konteks.poll details .hasil")).not.toBeNull();
});

test("ulasan keputusan: pilihan peserta, rekomendasi resmi (setelah dibuka), refleksi; tanpa klaim benar", () => {
  const r1 = document.createElement("div");
  renderPanel(r1, status("hasil"), hasil);
  const u1 = r1.querySelector(".konteks.ulasan")!.textContent ?? "";
  expect(u1).toContain("PARTICIPANT DECISION");
  expect(u1).toContain("Pilihan terbanyak: A. Tetap di rumah (12 dari 28 peserta)");
  expect(u1).toContain("HISTORICAL OFFICIAL RECOMMENDATION");
  expect(u1).not.toContain("REKOMENDASI-RESMI");
  expect(u1).toContain("REFLECTION");
  const r2 = document.createElement("div");
  renderPanel(r2, status("rekomendasi"), hasil);
  expect(r2.querySelector(".konteks.ulasan")!.textContent).toContain("REKOMENDASI-RESMI");
  expect(u1 + r2.textContent).not.toMatch(/\bbenar\b|\bsalah\b|correct|\bskor\b/i);
});

test("keputusan: sebelum voting dibuka hitungan tampil sebagai tanda pisah, bukan 0; semua menjawab = RESPONSES COMPLETE", () => {
  const r1 = document.createElement("div");
  renderKeputusan(r1, status("pengantar"), { jumlah: { menjawab: 0, total: 5 }, hasil: null });
  expect([...r1.querySelectorAll(".suara")].map((e) => e.textContent)).toEqual(["–", "–"]);
  const r2 = document.createElement("div");
  renderKeputusan(r2, status("voting"), { jumlah: { menjawab: 5, total: 5 }, hasil });
  expect(r2.querySelector(".lencana-fase")!.textContent).toBe("RESPONSES COMPLETE");
});
