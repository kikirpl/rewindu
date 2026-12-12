// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { Fase, type Butir, type LapisanPeta } from "@rewindu/shared";
import { blokHasil, blokStatusTerkini, kartuButir, konfirmasi, renderBawah, renderPanel } from "../src/fasil/panel.js";
import { labelJenisWaktu } from "../src/shared-ui/label-waktu.js";
import { barisHasil, bolehTampil, ringkasStatusTerkini, type StatusFasil } from "../src/fasil/tampilan.js";

const ZONA = "Asia/Jakarta";
const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR Semeru", url: "https://magma.esdm.go.id/x" };
const b = (id: string, p: Partial<Butir> = {}): Butir =>
  ({ id, jenis: "info_saat_itu", teks: `TEKS-${id}`, sumber, diketahuiPada: "2021-12-04T05:00:00Z", jenisWaktu: "terbit", ...p }) as Butir;

const zona: LapisanPeta = { id: "zona", jenis: "poligon", label: "Zona 5 km", sumber, ilustrasi: true, geojson: { type: "Polygon", coordinates: [] } };

function status(fase: Fase, p: Partial<StatusFasil> = {}): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 1, jumlahTahap: 3, fase,
    batasWaktu: null, ditutup: fase === "ditutup", tanggalKejadian: "4 Des 2021", zonaWaktu: ZONA,
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.922, lat: -8.108 },
    tahap: {
      id: "t1", judul: "Awan panas", waktu: "2021-12-04T07:50:00Z", tokoh: "Penambang pasir", lokasi: { nama: "Besuk Kobokan", lon: 112.922, lat: -8.148 },
      kamera: { zoom: 12, pitch: 60, bearing: 0 }, pertanyaan: "Apa yang kamu lakukan?", pilihan: [{ id: "A", teks: "Tetap bekerja" }, { id: "B", teks: "Naik" }],
      pilihanPerPeran: null, timerDetik: 60, lapisan: ["zona"], pertanyaanDiskusi: ["DISKUSI-TAHAP"],
    },
    konten: {
      peristiwa: [b("p1", { jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:47:00Z" })],
      info: [b("i1")],
      rekomendasi: b("r1", { jenis: "rekomendasi", teks: "REKOMENDASI-RESMI" }),
      panduan: [b("g1", { teks: "PANDUAN-RESMI" })],
    },
    ...(fase === "debrief" ? { debrief: { butir: [b("k1", { jenis: "terbit_kemudian", teks: "TERBIT-KEMUDIAN", diketahuiPada: "2021-12-11T00:00:00Z" })], lapisan: [], pertanyaanDiskusi: ["DISKUSI-AKHIR"] } } : {}),
    infoPembuka: [b("s0", { teks: "Level II (Waspada)" })],
    lapisanPeta: [zona], atribusiPeta: [],
    ...p,
  };
}

const nol = { warga: 0, pelajar: 0, guru: 0, perangkat_desa: 0, bpbd_relawan: 0, lainnya: 0 };
const hasil = { perPilihan: { A: { ...nol, warga: 2 }, B: { ...nol, guru: 1 } }, tidakMenjawab: { ...nol } };

test("panel tidak membocorkan rekomendasi, panduan, debrief, atau hasil sebelum fasenya (semua fase)", () => {
  for (const fase of Fase.options) {
    // Server mengirim debrief hanya di fase debrief, tapi uji juga bila data itu ada lebih awal.
    const s = status(fase, { debrief: { butir: [b("k1", { jenis: "terbit_kemudian", teks: "TERBIT-KEMUDIAN" })], lapisan: [], pertanyaanDiskusi: ["DISKUSI-AKHIR"] } });
    const root = document.createElement("div");
    renderPanel(root, s, hasil);
    const t = root.textContent ?? "";
    const boleh = bolehTampil(fase, true); // tahap bawaan fixture bervoting
    expect(t.includes("REKOMENDASI-RESMI"), `${fase} rekomendasi`).toBe(boleh.rekomendasi);
    expect(t.includes("PANDUAN-RESMI"), `${fase} panduan`).toBe(boleh.panduan);
    expect(t.includes("TERBIT-KEMUDIAN"), `${fase} debrief`).toBe(boleh.debrief);
    expect(t.includes("DISKUSI-AKHIR"), `${fase} diskusi akhir`).toBe(boleh.debrief);
    expect(root.querySelector(".hasil") !== null, `${fase} hasil`).toBe(boleh.hasil);
  }
});

test("panel pembuka memuat rekomendasi yang berlaku saat itu beserta sumber, waktu, jenis waktu, catatan, tautan; tanpa panduan/hasil/debrief", () => {
  const rek = b("r0", {
    jenis: "rekomendasi", teks: "REKOMENDASI-PEMBUKA", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T06:00:00Z",
    diketahuiPada: "2021-12-04T06:30:00Z", catatanWaktu: "perkiraan: waktu kejadian + 30 menit",
    sumber: { lembaga: "MAGMA Indonesia, PVMBG", judul: "Rekomendasi Semeru", url: "https://magma.esdm.go.id/rek" },
  });
  const s = status("pembuka", { tahapIndex: 0, tahap: { ...status("pembuka").tahap, pertanyaan: null, pilihan: [] }, konten: { peristiwa: [], info: [], rekomendasi: rek, panduan: [b("g1", { teks: "PANDUAN-RESMI" })] } });
  const root = document.createElement("div");
  renderPanel(root, s, null);
  const t = root.textContent ?? "";
  expect(t).toContain("REKOMENDASI-PEMBUKA");
  expect(t).toContain("Rekomendasi resmi yang berlaku saat itu");
  expect(t).toContain("MAGMA Indonesia, PVMBG");
  expect(t).toContain("Rekomendasi Semeru");
  expect(t).toContain("perkiraan: waktu kejadian + 30 menit");
  expect(t).toContain("4 Des 2021");
  expect(t).toContain(labelJenisWaktu("kejadian"));
  expect(root.querySelector('a[href="https://magma.esdm.go.id/rek"]')).not.toBeNull();
  expect(t).not.toContain("PANDUAN-RESMI");
  expect(root.querySelector(".hasil")).toBeNull();
});

test("I-B: panel pembuka dengan tahap bervoting tidak memuat rekomendasi (pertahanan kedua)", () => {
  const rek = b("r0", { jenis: "rekomendasi", teks: "REKOMENDASI-PEMBUKA", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T06:00:00Z", diketahuiPada: "2021-12-04T06:30:00Z" });
  const s = status("pembuka", { tahapIndex: 0, konten: { peristiwa: [], info: [], rekomendasi: rek, panduan: [] } }); // tahap bawaan: bervoting
  const root = document.createElement("div");
  renderPanel(root, s, null);
  expect(root.textContent ?? "").not.toContain("REKOMENDASI-PEMBUKA");
  expect(root.textContent ?? "").not.toContain("Rekomendasi resmi yang berlaku saat itu");
});

test("panel tahap: status saat itu dari pembuka, Peristiwa dan Info saat itu bersumber, label lapisan", () => {
  const root = document.createElement("div");
  renderPanel(root, status("pengantar"), null);
  const t = root.textContent ?? "";
  expect(t).toContain("Tahap 1/2"); // T06d: tahap index 1 = Tahap 1 dari 2 tahap setelah pembuka
  expect(t).not.toContain("Tahap 2/3");
  expect(t).toContain("4 Des 2021, 14.50 WIB");
  expect(t).toContain("Status gunung saat itu");
  expect(t).toContain("Level II (Waspada)");
  expect(t).toContain("Yang sudah terjadi sampai jam ini");
  expect(t).toContain("Informasi yang sudah ada saat itu");
  expect(t).toContain("MAGMA Indonesia, PVMBG");
  expect(t).toContain("Zona 5 km (perkiraan bentuk)");
});

test("T14 F3: di tahap, peristiwa dan info tahap ini tampil sebelum status pembuka yang berulang", () => {
  const root = document.createElement("div");
  renderPanel(root, status("pengantar"), null);
  const judul = [...root.querySelectorAll("h3")].map((h) => h.textContent ?? "");
  const iPeristiwa = judul.findIndex((t) => /sudah terjadi/i.test(t));
  const iInfo = judul.findIndex((t) => /informasi yang sudah ada/i.test(t));
  const iStatus = judul.findIndex((t) => t.startsWith("Status gunung saat itu"));
  expect(iPeristiwa).toBeGreaterThanOrEqual(0);
  expect(iPeristiwa).toBeLessThan(iInfo);
  expect(iInfo).toBeLessThan(iStatus);
});

test("T14 F5: debrief dimulai dari yang terbit kemudian dan pertanyaan diskusi, lalu rekomendasi terakhir", () => {
  const root = document.createElement("div");
  renderPanel(root, status("debrief"), null);
  const judul = [...root.querySelectorAll("h3")].map((h) => h.textContent ?? "");
  const iKemudian = judul.findIndex((t) => t.startsWith("Yang baru terbit sesudahnya"));
  const iDiskusi = judul.findIndex((t) => t.startsWith("Untuk didiskusikan"));
  const iRek = judul.findIndex((t) => t.startsWith("Rekomendasi resmi"));
  expect(iKemudian).toBe(0);
  expect(iDiskusi).toBeLessThan(iRek);
});

test("T14 F2: bilah bawah meringkas hasil per pilihan hanya pada fase yang membolehkan hasil", () => {
  for (const fase of Fase.options) {
    const root = document.createElement("div");
    renderBawah(root, status(fase), { jumlah: null, menunggu: false, onAksi: () => {}, onTutup: () => {}, hasil });
    const ringkas = root.querySelector(".ringkas-hasil");
    expect(ringkas !== null, `${fase}`).toBe(bolehTampil(fase, true).hasil);
    if (!ringkas) continue;
    const t = ringkas.textContent ?? "";
    expect(t).toContain("A. Tetap bekerja");
    expect(t).toContain("B. Naik");
    expect(t).toContain("Tidak menjawab");
    expect(t).not.toMatch(/skor|poin|benar|salah|peringkat/i);
    const angka = [...ringkas.querySelectorAll(".angka")].map((e) => e.textContent);
    expect(angka).toEqual(["2", "1", "0"]);
    // Ruang untuk ringkasan: baris tokoh hanya sampai voting dikunci; pertanyaan tetap ada.
    expect(root.querySelector(".tokoh"), `${fase} tokoh`).toBeNull();
    expect(root.querySelector(".pertanyaan")).not.toBeNull();
  }
});

test("debrief: butir terbit kemudian berlabel dan bertanggal", () => {
  const root = document.createElement("div");
  renderPanel(root, status("debrief"), null);
  const k = [...root.querySelectorAll(".butir")].find((e) => e.textContent?.includes("TERBIT-KEMUDIAN"))!;
  expect(k.textContent).toContain("Terbit kemudian");
  expect(k.textContent).toContain("terbit 11 Des 2021, 07.00 WIB");
});

test("kartuButir: HTML tampil sebagai teks, catatanWaktu di samping waktu, periode laporan, tautan hanya http/https", () => {
  const k = kartuButir(b("x", {
    teks: "<img src=x onerror=alert(1)><b>tebal</b>", jenisWaktu: "periode", catatanWaktu: "perkiraan dari nama berkas foto VEN",
    periode: { mulai: "2021-12-03T17:00:00Z", selesai: "2021-12-04T17:00:00Z" }, diketahuiPada: "2021-12-04T17:00:00Z",
  }), ZONA);
  expect(k.querySelector("img, b")).toBeNull();
  expect(k.textContent).toContain("<img src=x onerror=alert(1)><b>tebal</b>");
  const waktu = k.querySelector(".waktu")!.textContent!;
  expect(waktu).toContain("periode laporan");
  expect(waktu).toContain("(perkiraan dari nama berkas foto VEN)");
  const a = k.querySelector("a")!;
  expect(a.textContent).toBe("Buka sumber resmi"); // T14: seragam dengan ponsel peserta
  expect(a.getAttribute("href")).toBe("https://magma.esdm.go.id/x");
  expect(a.getAttribute("rel")).toBe("noopener noreferrer");
  const jahat = kartuButir(b("y", { sumber: { ...sumber, url: "javascript:alert(1)" } }), ZONA);
  expect(jahat.querySelector("a")).toBeNull();
});

test("blokHasil: batang HTML/CSS per pilihan × peran, tanpa skor", () => {
  const el = blokHasil(barisHasil(hasil, [{ id: "A", teks: "Tetap bekerja" }, { id: "B", teks: "Naik" }]));
  expect(el.querySelectorAll(".baris-hasil")).toHaveLength(3); // A, B, tidak menjawab
  const seg = el.querySelector(".segmen") as HTMLElement;
  expect(seg.style.width).toBe("66.7%");
  expect(el.textContent).toContain("Warga 2");
  expect(el.textContent).toContain("Tidak menjawab");
  expect(el.textContent).not.toMatch(/skor|poin|benar|salah|peringkat/i);
});

test("T14 F9: rincian hasil memberi setiap peran penanda warna yang sama dengan segmennya (tidak hanya warna di batang)", () => {
  const el = blokHasil(barisHasil(hasil, [{ id: "A", teks: "Tetap bekerja" }, { id: "B", teks: "Naik" }]));
  const rincianA = el.querySelectorAll(".baris-hasil")[0]!.querySelector(".rincian")!;
  const chip = rincianA.querySelector(".chip")!;
  expect(chip.textContent).toBe("Warga 2");
  expect(chip.querySelector(".swatch.peran-warga")).not.toBeNull();
  expect(chip.querySelector(".swatch")!.getAttribute("aria-hidden")).toBe("true");
});

test("blokHasil: Peran lain tampil di batang dan rincian, dengan kelas warna sendiri", () => {
  const el = blokHasil(barisHasil({ perPilihan: { A: { warga: 3, peran_lain: 2 } }, tidakMenjawab: { warga: 0, peran_lain: 1 } }, [{ id: "A", teks: "Tetap bekerja" }]));
  expect(el.textContent).toContain("Peran lain 2");
  expect(el.querySelector(".segmen.peran-peran_lain")).not.toBeNull();
});

test("renderBawah: tokoh, jarak dihitung aplikasi, timer, jumlah menjawab, tombol nonaktif saat menunggu, tutup ada", () => {
  const root = document.createElement("div");
  const s = status("voting", { batasWaktu: new Date(Date.now() + 42_000).toISOString() });
  const klik: string[] = [];
  renderBawah(root, s, { jumlah: { menjawab: 21, total: 26 }, menunggu: false, onAksi: (a) => klik.push(a), onTutup: () => klik.push("tutup") });
  const t = root.textContent ?? "";
  expect(t).toContain("Dalam cerita ini kamu: Penambang pasir. Lokasi: Besuk Kobokan, ±");
  expect(t).toContain("(dihitung aplikasi)");
  expect(t).toContain("Apa yang kamu lakukan?");
  expect(t).toContain("21 dari 26 sudah memilih");
  expect(root.querySelector(".timer")!.textContent).toMatch(/0:4[12]/);
  const tombol = [...root.querySelectorAll("button")] as HTMLButtonElement[];
  expect(tombol.map((x) => x.textContent)).toEqual(["Kunci voting", "Tutup sesi"]);
  tombol[0]!.click();
  tombol[1]!.click();
  expect(klik).toEqual(["kunci", "tutup"]);

  const r2 = document.createElement("div");
  renderBawah(r2, s, { jumlah: null, menunggu: true, onAksi: () => {}, onTutup: () => {} });
  for (const x of r2.querySelectorAll("button")) expect((x as HTMLButtonElement).disabled).toBe(true);

  const r3 = document.createElement("div");
  renderBawah(r3, status("ditutup"), { jumlah: null, menunggu: false, onAksi: () => {}, onTutup: () => {} });
  expect(r3.querySelectorAll("button")).toHaveLength(0);
});

test("konfirmasi: Batal → false, Ya → true, dialog hilang setelahnya", async () => {
  const root = document.createElement("div");
  const p1 = konfirmasi(root, "Tutup sesi sekarang?");
  expect(root.textContent).toContain("Tutup sesi sekarang?");
  (root.querySelector("button.batal") as HTMLButtonElement).click();
  expect(await p1).toBe(false);
  expect(root.querySelector(".konfirmasi")).toBeNull();
  const p2 = konfirmasi(root, "Tutup?");
  (root.querySelector("button.ya") as HTMLButtonElement).click();
  expect(await p2).toBe(true);
});

test("blokStatusTerkini: terpisah dari replay, dengan waktu pengambilan dan lencana", () => {
  const el = blokStatusTerkini("Semeru", ringkasStatusTerkini({ data: { status: "Level III" }, retrieved_at: "2026-12-11T03:05:00Z", kedaluwarsa: true, pembaruanTersedia: false }, ZONA));
  const t = el.textContent ?? "";
  expect(t).toContain("Status Semeru menurut cache MAGMA");
  expect(t).toContain("bukan bagian replay");
  expect(t).toContain("Level III");
  expect(t).toContain("diambil 11 Des 2026, 10.05 WIB");
  expect(t).toContain("mungkin kedaluwarsa");
  expect(t).toContain("pembaruan tidak tersedia");
  const kosong = blokStatusTerkini("Semeru", ringkasStatusTerkini({ data: null, retrieved_at: null, kedaluwarsa: true, pembaruanTersedia: false }, ZONA));
  expect(kosong.textContent).toContain("Belum ada data status tersimpan dari cache MAGMA");
});

test("blokStatusTerkini: data yang melewati TTL tidak pernah disebut 'terkini' atau 'saat ini' (US6 #2)", () => {
  for (const kedaluwarsa of [true, false]) {
    const el = blokStatusTerkini("Semeru", ringkasStatusTerkini({ data: { status: "Level II" }, retrieved_at: "2026-12-11T03:05:00Z", kedaluwarsa, pembaruanTersedia: true }, ZONA));
    const t = el.textContent ?? "";
    expect(t, `kedaluwarsa=${kedaluwarsa}`).not.toMatch(/terkini|saat ini/i);
    expect(t).toContain("Data dari cache MAGMA Indonesia, PVMBG");
    expect(t.includes("mungkin kedaluwarsa"), `lencana kedaluwarsa=${kedaluwarsa}`).toBe(kedaluwarsa);
  }
});

test("reveal terbaru di atas konteks tahap; nama lokasi tidak diulang bila sudah ada di teks tokoh", () => {
  const root = document.createElement("div");
  renderPanel(root, status("rekomendasi"), hasil);
  const judul = [...root.querySelectorAll("h3")].map((h) => h.textContent ?? "");
  const iRek = judul.findIndex((t) => t.startsWith("Rekomendasi resmi"));
  const iHasil = judul.findIndex((t) => t.startsWith("Hasil"));
  const iPeristiwa = judul.indexOf("Yang sudah terjadi sampai jam ini");
  expect(iRek).toBeGreaterThanOrEqual(0);
  expect(iRek).toBeLessThan(iHasil);
  expect(iHasil).toBeLessThan(iPeristiwa);

  const r2 = document.createElement("div");
  const s = status("pengantar");
  renderBawah(r2, { ...s, tahap: { ...s.tahap, tokoh: "Penambang pasir di Besuk Kobokan" } }, { jumlah: null, menunggu: false, onAksi: () => {}, onTutup: () => {} });
  expect(r2.querySelector(".tokoh")!.textContent).toMatch(/^Dalam cerita ini kamu: Penambang pasir di Besuk Kobokan, ±4,4 km \(dihitung aplikasi\) dari puncak$/);
});

test("T14 delight: panel sesi ditutup berterima kasih kepada fasilitator dan menyebut ekspor", () => {
  const root = document.createElement("div");
  renderPanel(root, status("ditutup"), null);
  const t = root.textContent ?? "";
  expect(t).toContain("Sesi ditutup");
  expect(t).toMatch(/terima kasih/i);
  expect(t).toMatch(/unduh/i);
  expect(t).not.toMatch(/\p{Extended_Pictographic}/u);
});

test("T14 F1: legenda 'Di peta' (label + ilustrasi/perkiraan bentuk) tampil di setiap fase yang menggambar lapisan", () => {
  for (const fase of Fase.options) {
    if (fase === "ditutup") continue;
    const root = document.createElement("div");
    renderPanel(root, status(fase, { debrief: { butir: [], lapisan: ["zona"], pertanyaanDiskusi: [] } }), null);
    const legenda = root.querySelector(".di-peta");
    expect(legenda, fase).not.toBeNull();
    expect(legenda!.textContent, fase).toContain("Zona 5 km (perkiraan bentuk)");
  }
});
