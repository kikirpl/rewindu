// @vitest-environment happy-dom
// T14h: kondisi studi kasus dan alur fasilitator yang lebih jelas.
import { expect, test } from "vitest";
import { Fase, type Butir } from "@rewindu/shared";
import { renderKeputusan } from "../src/fasil/panel.js";
import { langkahTahap, type StatusFasil } from "../src/fasil/tampilan.js";

const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR Semeru" };
function status(fase: Fase, p: Partial<StatusFasil> = {}): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 3, jumlahTahap: 7, fase,
    batasWaktu: null, ditutup: false, tanggalKejadian: "4 Des 2021", zonaWaktu: "Asia/Jakarta",
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.922, lat: -8.108 },
    tahap: {
      id: "t3", judul: "Sabtu 14.47–14.50 WIB: sinyal di pos pengamatan", waktu: "2021-12-04T07:50:00Z", tokoh: "Warga yang sedang di rumah",
      lokasi: { nama: "Dusun Curah Kobokan", lon: 112.922, lat: -8.148 }, kamera: { zoom: 12, pitch: 60, bearing: 0 },
      pertanyaan: "Apa yang kamu lakukan?", pilihan: [{ id: "A", teks: "a" }, { id: "B", teks: "b" }],
      pilihanPerPeran: null, timerDetik: 60, lapisan: [], pertanyaanDiskusi: [],
    },
    konten: { peristiwa: [], info: [], panduan: [] },
    infoPembuka: [{ id: "s0", jenis: "info_saat_itu", teks: "Level II (Waspada)", sumber, diketahuiPada: "2021-12-04T05:00:00Z", jenisWaktu: "terbit" } as Butir],
    lapisanPeta: [], atribusiPeta: [],
    ...p,
  };
}

test("langkahTahap: lima langkah per tahap; selesai/kini/nanti mengikuti fase", () => {
  const k = (f: Fase) => langkahTahap(status(f)).langkah!.map((l) => l.keadaan);
  expect(langkahTahap(status("pengantar")).langkah!.map((l) => l.nama)).toEqual(["Situasi", "Voting", "Hasil", "Rekomendasi resmi", "Kewenangan"]);
  expect(k("pengantar")).toEqual(["kini", "nanti", "nanti", "nanti", "nanti"]);
  expect(k("voting")).toEqual(["selesai", "kini", "nanti", "nanti", "nanti"]);
  expect(k("terkunci")).toEqual(["selesai", "kini", "nanti", "nanti", "nanti"]);
  expect(k("hasil")).toEqual(["selesai", "selesai", "kini", "nanti", "nanti"]);
  expect(k("panduan")).toEqual(["selesai", "selesai", "selesai", "selesai", "kini"]);
  for (const f of ["lobi", "pembuka", "debrief", "ditutup"] as Fase[]) expect(langkahTahap(status(f)).langkah, f).toBeNull();
});

test("langkahTahap: petunjuk fasilitator di setiap fase menyebut tombol berikutnya", () => {
  for (const f of Fase.options) expect(langkahTahap(status(f)).petunjuk.length, f).toBeGreaterThan(10);
  expect(langkahTahap(status("pengantar")).petunjuk).toContain("CONTINUE");
  expect(langkahTahap(status("voting")).petunjuk).toContain("REVEAL RESULTS");
  expect(langkahTahap(status("panduan")).petunjuk).toContain("tahap berikutnya");
  expect(langkahTahap(status("panduan", { tahapIndex: 6 })).petunjuk).toContain("debrief");
});

test("renderKeputusan: blok situasi (judul tahap, kamu, lokasi + jarak, status resmi saat itu) di atas pertanyaan", () => {
  const root = document.createElement("div");
  renderKeputusan(root, status("pengantar"), { jumlah: null, hasil: null });
  const situasi = root.querySelector(".situasi")!;
  expect(situasi.querySelector(".situasi-judul")!.textContent).toBe("Sabtu 14.47–14.50 WIB: sinyal di pos pengamatan");
  const sel = Object.fromEntries([...situasi.querySelectorAll(".sel")].map((s) => [s.querySelector(".sel-label")!.textContent, s.querySelector(".sel-isi")!.textContent]));
  expect(sel["KAMU"]).toBe("Warga yang sedang di rumah");
  expect(sel["LOKASI"]).toMatch(/^Dusun Curah Kobokan · ±4,4 km \(dihitung aplikasi\) dari puncak$/);
  expect(sel["STATUS RESMI SAAT ITU"]).toBe("Level II (Waspada)");
  expect(situasi.textContent).toContain("MAGMA Indonesia, PVMBG"); // atribusi status
  // Urutan: situasi sebelum pertanyaan.
  const anak = [...root.children];
  expect(anak.indexOf(root.querySelector(".situasi")!)).toBeLessThan(anak.indexOf(root.querySelector(".pertanyaan")!));
  // Langkah dan petunjuk.
  expect(root.querySelector(".langkah [aria-current='step']")!.textContent).toContain("Situasi");
  expect(root.querySelector(".petunjuk")!.textContent).toContain("CONTINUE");
});
