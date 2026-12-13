// @vitest-environment happy-dom
// T14e: dasbor fasilitator gaya "MUARA / Volcanic Learning" (keputusan ketua tim 13 Des 2026).
import { expect, test } from "vitest";
import { Fase, type Butir, type LapisanPeta } from "@rewindu/shared";
import { renderKepala, renderKeputusan, renderKontrol, renderLapisanBar } from "../src/fasil/panel.js";
import {
  barisHasil, bolehTampil, kontrolFasil, lencanaFase, persenMenjawab, statistikSesi, terbanyak, type StatusFasil,
} from "../src/fasil/tampilan.js";

const ZONA = "Asia/Jakarta";
const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR Semeru", url: "https://magma.esdm.go.id/x" };
const zona: LapisanPeta = { id: "zona", jenis: "poligon", label: "Zona 5 km", sumber, ilustrasi: true, geojson: { type: "Polygon", coordinates: [] } };

function status(fase: Fase, p: Partial<StatusFasil> = {}): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 3, jumlahTahap: 7, fase,
    batasWaktu: null, ditutup: fase === "ditutup", tanggalKejadian: "4 Des 2021", zonaWaktu: ZONA,
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.922, lat: -8.108 },
    tahap: {
      id: "t3", judul: "Awan panas", waktu: "2021-12-04T07:50:00Z", tokoh: "Warga", lokasi: { nama: "Curah Kobokan", lon: 112.922, lat: -8.148 },
      kamera: { zoom: 12, pitch: 60, bearing: 0 }, pertanyaan: "Apa tindakan yang sebaiknya dilakukan?",
      pilihan: [{ id: "A", teks: "Mengikuti informasi resmi" }, { id: "B", teks: "Menunggu" }, { id: "C", teks: "Mendekat" }],
      pilihanPerPeran: null, timerDetik: 60, lapisan: ["zona"], pertanyaanDiskusi: [],
    },
    konten: { peristiwa: [], info: [], panduan: [] as Butir[] },
    infoPembuka: [], lapisanPeta: [zona], atribusiPeta: [],
    ...p,
  };
}
const nol = { warga: 0, pelajar: 0, guru: 0, perangkat_desa: 0, bpbd_relawan: 0, lainnya: 0 };
const hasil = { perPilihan: { A: { ...nol, warga: 12 }, B: { ...nol, guru: 6 }, C: { ...nol, pelajar: 3 } }, tidakMenjawab: { ...nol, warga: 7 } };
const jumlah = { menjawab: 21, total: 28 };

test("bolehTampil.hitungan: hitungan per pilihan tampil sejak voting dibuka sampai panduan, tidak di fase lain", () => {
  const ya = new Set(["voting", "terkunci", "hasil", "rekomendasi", "panduan"]);
  for (const f of Fase.options) expect(bolehTampil(f).hitungan, f).toBe(ya.has(f));
});

test("statistikSesi: peserta, respons n/total, linimasa tahap voting berpadding dua digit", () => {
  expect(statistikSesi(status("voting"), jumlah)).toEqual({ peserta: "28", respons: "21/28", linimasa: "03/06" });
  expect(statistikSesi(status("lobi", { tahapIndex: 0 }), null)).toEqual({ peserta: "0", respons: "0/0", linimasa: "00/06" });
});

test("persenMenjawab: dibulatkan, aman untuk nol peserta", () => {
  expect(persenMenjawab(jumlah)).toBe(75);
  expect(persenMenjawab({ menjawab: 0, total: 0 })).toBe(0);
  expect(persenMenjawab(null)).toBe(0);
});

test("terbanyak: semua pilihan dengan jumlah tertinggi (seri ikut), kosong bila belum ada suara", () => {
  const b = barisHasil(hasil, status("hasil").tahap.pilihan).baris;
  expect([...terbanyak(b)]).toEqual(["A"]);
  const seri = barisHasil({ perPilihan: { A: { warga: 2 }, B: { guru: 2 } }, tidakMenjawab: {} }, status("hasil").tahap.pilihan).baris;
  expect([...terbanyak(seri)].sort()).toEqual(["A", "B"]);
  expect(terbanyak(barisHasil({ perPilihan: {}, tidakMenjawab: {} }, status("hasil").tahap.pilihan).baris).size).toBe(0);
});

test("kontrolFasil: REVEAL RESULTS mengunci lalu membuka hasil; CONTINUE menjalankan langkah berikutnya", () => {
  expect(kontrolFasil(status("voting")).reveal).toEqual(["kunci", "bukaHasil"]);
  expect(kontrolFasil(status("terkunci")).reveal).toEqual(["bukaHasil"]);
  expect(kontrolFasil(status("voting")).lanjut).toBeNull();
  expect(kontrolFasil(status("terkunci")).lanjut).toBeNull();
  for (const f of ["lobi", "pembuka", "pengantar", "hasil", "rekomendasi", "panduan", "debrief", "ditutup"] as Fase[]) {
    expect(kontrolFasil(status(f)).reveal, f).toBeNull();
  }
  expect(kontrolFasil(status("hasil")).lanjut).toEqual({ aksi: "bukaRekomendasi", label: "Buka rekomendasi resmi" });
  expect(kontrolFasil(status("pengantar")).lanjut?.aksi).toBe("bukaVoting");
  expect(kontrolFasil(status("panduan")).lanjut?.aksi).toBe("tahapBerikutnya");
  expect(kontrolFasil(status("debrief")).lanjut).toBeNull();
});

test("lencanaFase: PAUSED di tahap, AWAITING ANSWERS saat voting, hasil dibuka setelahnya", () => {
  expect(lencanaFase("voting")).toEqual({ simulasi: { teks: "PAUSED", nada: "biru" }, keputusan: { teks: "AWAITING ANSWERS", nada: "amber" } });
  expect(lencanaFase("hasil").keputusan.teks).toBe("RESULTS REVEALED");
  expect(lencanaFase("lobi").simulasi.teks).toBe("STANDBY");
});

test("renderKepala: merek, gunung dan tanggal, sesi aktif dengan kode ruang, tiga statistik, tombol tutup sesi", () => {
  const root = document.createElement("div");
  let tutup = 0;
  renderKepala(root, status("voting"), { jumlah, menunggu: false, onTutup: () => tutup++ });
  const t = root.textContent ?? "";
  expect(t).toContain("REWINDU / VOLCANIC LEARNING");
  expect(t).toContain("SEMERU · 4 DES 2021");
  expect(t).toContain("SESSION ACTIVE");
  expect(t).toContain("ABCDEF");
  const nilai = [...root.querySelectorAll(".stat-nilai")].map((e) => e.textContent);
  expect(nilai).toEqual(["28", "21/28", "03/06"]);
  const label = [...root.querySelectorAll(".stat-label")].map((e) => e.textContent);
  expect(label).toEqual(["PARTICIPANTS", "RESPONSES", "TIMELINE"]);
  (root.querySelector("button.tutup") as HTMLButtonElement).click();
  expect(tutup).toBe(1);
  const r2 = document.createElement("div");
  renderKepala(r2, status("ditutup"), { jumlah, menunggu: false, onTutup: () => {} });
  expect(r2.textContent).toContain("SESSION CLOSED");
  expect(r2.querySelector("button.tutup")).toBeNull();
});

test("renderLapisanBar: tampilan 3D bernama gunung, lapisan aktif sebagai chip berlabel ilustrasi", () => {
  const root = document.createElement("div");
  renderLapisanBar(root, status("voting"));
  expect(root.textContent).toContain("3D TERRAIN VIEW · SEMERU");
  expect(root.textContent).toContain("HAZARD LAYERS ON");
  expect(root.querySelector(".chip-lapisan.lapisan-poligon")!.textContent).toBe("Zona 5 km (perkiraan bentuk)");
  const r2 = document.createElement("div");
  renderLapisanBar(r2, status("voting", { tahap: { ...status("voting").tahap, lapisan: [] } }));
  expect(r2.textContent).toContain("HAZARD LAYERS OFF");
});

test("renderKeputusan voting: nomor titik keputusan, pertanyaan, skenario, kartu pilihan dengan hitungan langsung, progres", () => {
  const root = document.createElement("div");
  renderKeputusan(root, status("voting", { batasWaktu: new Date(Date.now() + 42_000).toISOString() }), { jumlah, hasil });
  const t = root.textContent ?? "";
  expect(t).toContain("DECISION POINT 03");
  expect(t).toContain("AWAITING ANSWERS");
  expect(root.querySelector(".pertanyaan")!.textContent).toBe("Apa tindakan yang sebaiknya dilakukan?");
  expect(root.querySelector(".situasi .sel-isi")!.textContent).toBe("Warga"); // T14h: skenario jadi blok situasi
  expect(root.querySelectorAll(".situasi .sel-isi")[1]!.textContent).toMatch(/^Curah Kobokan · ±.* dari puncak$/);
  const kartu = [...root.querySelectorAll(".opsi")];
  expect(kartu.map((k) => k.querySelector(".huruf")!.textContent)).toEqual(["A", "B", "C"]);
  expect(kartu.map((k) => k.querySelector(".suara")!.textContent)).toEqual(["12 votes", "6 votes", "3 votes"]);
  expect(root.querySelector(".opsi.terbanyak")).toBeNull(); // sorotan hanya setelah hasil dibuka
  expect(t).toContain("21 of 28 participants responded");
  expect(t).toContain("75% responded");
  expect((root.querySelector(".progres-isi") as HTMLElement).style.width).toBe("75%");
  expect(root.querySelector(".timer")!.textContent).toMatch(/0:4[12]/);
  expect(t).not.toMatch(/\bskor\b|\bpoin\b|benar|salah|peringkat|correct/i);
});

test("renderKeputusan pengantar: hitungan belum tampil; hasil: pilihan terbanyak disorot tanpa disebut benar", () => {
  const r1 = document.createElement("div");
  renderKeputusan(r1, status("pengantar"), { jumlah, hasil });
  expect(r1.querySelectorAll(".opsi")).toHaveLength(3);
  expect([...r1.querySelectorAll(".suara")].map((e) => e.textContent)).toEqual(["–", "–", "–"]); // T14f: belum dibuka, bukan 0
  const r2 = document.createElement("div");
  renderKeputusan(r2, status("hasil"), { jumlah, hasil });
  const sorot = [...r2.querySelectorAll(".opsi.terbanyak")];
  expect(sorot).toHaveLength(1);
  expect(sorot[0]!.querySelector(".huruf")!.textContent).toBe("A");
  expect(sorot[0]!.textContent).toContain("MOST SELECTED");
  expect((r2.querySelector(".opsi .batang-opsi .isi") as HTMLElement).style.width).toBe("42.9%"); // 12/28
  expect(r2.textContent).toContain("7 tidak menjawab");
  expect(r2.textContent).not.toMatch(/correct|benar|salah|skor/i);
});

test("renderKeputusan di luar tahap: lobi menyebut ruang dan peserta; tanpa kartu pilihan", () => {
  const root = document.createElement("div");
  renderKeputusan(root, status("lobi", { tahapIndex: 0 }), { jumlah: { menjawab: 0, total: 5 }, hasil: null });
  expect(root.textContent).toContain("Ruang ABCDEF: 5 peserta sudah bergabung");
  expect(root.querySelector(".opsi")).toBeNull();
});

test("renderKontrol: dua tombol, nonaktif bila langkahnya tidak tersedia atau sedang menunggu; keterangan langkah lanjut", () => {
  const klik: string[][] = [];
  const o = { menunggu: false, onAksi: (a: string[]) => klik.push(a) };
  const r1 = document.createElement("div");
  renderKontrol(r1, status("voting"), o as never);
  const [reveal, lanjut] = [...r1.querySelectorAll("button")] as HTMLButtonElement[];
  expect(reveal!.textContent).toContain("REVEAL RESULTS");
  expect(lanjut!.textContent).toContain("CONTINUE");
  expect(reveal!.disabled).toBe(false);
  expect(lanjut!.disabled).toBe(true);
  reveal!.click();
  expect(klik).toEqual([["kunci", "bukaHasil"]]);

  const r2 = document.createElement("div");
  renderKontrol(r2, status("hasil"), o as never);
  const [rv2, ln2] = [...r2.querySelectorAll("button")] as HTMLButtonElement[];
  expect(rv2!.disabled).toBe(true);
  expect(ln2!.disabled).toBe(false);
  expect(ln2!.textContent).toContain("Buka rekomendasi resmi");
  ln2!.click();
  expect(klik.at(-1)).toEqual(["bukaRekomendasi"]);

  const r3 = document.createElement("div");
  renderKontrol(r3, status("hasil"), { ...o, menunggu: true } as never);
  for (const b of r3.querySelectorAll("button")) expect((b as HTMLButtonElement).disabled).toBe(true);
});
