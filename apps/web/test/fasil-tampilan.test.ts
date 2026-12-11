import { expect, test } from "vitest";
import { Fase, type Butir } from "@rewindu/shared";
import {
  aksiUntuk, barisHasil, bolehTampil, formatSisa, pesanGalat, ringkasStatusTerkini,
  sisaDetik, tautanAman, teksWaktuButir, type StatusFasil,
} from "../src/fasil/tampilan.js";

const ZONA = "Asia/Jakarta";
const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "VAR" };

function status(p: Partial<StatusFasil> = {}, tahap: Partial<StatusFasil["tahap"]> = {}): StatusFasil {
  return {
    sesiId: "s1", kodeRuang: "ABCDEF", scenarioId: "x", tahapIndex: 1, jumlahTahap: 3, fase: "pengantar",
    batasWaktu: null, ditutup: false, tanggalKejadian: "4 Des 2021", zonaWaktu: ZONA,
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.922, lat: -8.108 },
    tahap: {
      id: "t1", judul: "Tahap", waktu: "2021-12-04T07:50:00Z", tokoh: "Penambang", lokasi: { nama: "Besuk Kobokan", lon: 112.98, lat: -8.18 },
      kamera: { zoom: 12, pitch: 60, bearing: 200 }, pertanyaan: "Apa?", pilihan: [{ id: "A", teks: "a" }, { id: "B", teks: "b" }],
      pilihanPerPeran: null, timerDetik: 60, lapisan: [], pertanyaanDiskusi: [], ...tahap,
    },
    konten: { peristiwa: [], info: [], panduan: [] },
    infoPembuka: [], lapisanPeta: [], atribusiPeta: [],
    ...p,
  };
}

test("bolehTampil: rekomendasi hanya di pembuka/rekomendasi/panduan/debrief, panduan hanya di panduan/debrief, debrief hanya di debrief", () => {
  const harapan: Record<string, { rekomendasi: boolean; panduan: boolean; debrief: boolean; hasil: boolean }> = {
    lobi: { rekomendasi: false, panduan: false, debrief: false, hasil: false },
    pembuka: { rekomendasi: true, panduan: false, debrief: false, hasil: false },
    pengantar: { rekomendasi: false, panduan: false, debrief: false, hasil: false },
    voting: { rekomendasi: false, panduan: false, debrief: false, hasil: false },
    terkunci: { rekomendasi: false, panduan: false, debrief: false, hasil: false },
    hasil: { rekomendasi: false, panduan: false, debrief: false, hasil: true },
    rekomendasi: { rekomendasi: true, panduan: false, debrief: false, hasil: true },
    panduan: { rekomendasi: true, panduan: true, debrief: false, hasil: true },
    debrief: { rekomendasi: true, panduan: true, debrief: true, hasil: false },
    ditutup: { rekomendasi: false, panduan: false, debrief: false, hasil: false },
  };
  for (const f of Fase.options) expect(bolehTampil(f), f).toEqual(harapan[f]);
});

test("I-B: bolehTampil pembuka menahan rekomendasi bila tahap yang tampil bervoting", () => {
  expect(bolehTampil("pembuka", true).rekomendasi).toBe(false);
  expect(bolehTampil("pembuka", false).rekomendasi).toBe(true);
  expect(bolehTampil("pembuka").rekomendasi).toBe(true);
  expect(bolehTampil("rekomendasi", true).rekomendasi).toBe(true);
});

test("T06d (m2): label tombol memakai nomor tahap voting; pembuka -> Tahap 1, tahap index 1 -> lanjut ke Tahap 2", () => {
  const label = (s: StatusFasil) => aksiUntuk(s)[0]!.label;
  expect(label(status({ fase: "pembuka", tahapIndex: 0 }))).toBe("Mulai tahap 1 ▸");
  expect(label(status({ fase: "panduan", tahapIndex: 1, jumlahTahap: 4 }))).toBe("Tahap 2 ▸"); // index 2 = Tahap 2
  expect(label(status({ fase: "pengantar", tahapIndex: 1, jumlahTahap: 4 }, { pertanyaan: null }))).toBe("Tahap 2 ▸");
  expect(label(status({ fase: "panduan", tahapIndex: 3, jumlahTahap: 4 }))).toBe("Buka debrief ▸");
});

test("aksiUntuk: tombol sesuai fase dan tahap", () => {
  const ids = (s: StatusFasil) => aksiUntuk(s).map((a) => a.aksi);
  expect(ids(status({ fase: "lobi" }))).toEqual(["mulai"]);
  expect(ids(status({ fase: "pembuka" }))).toEqual(["tahapBerikutnya"]);
  expect(ids(status({ fase: "pengantar" }))).toEqual(["bukaVoting"]);
  expect(ids(status({ fase: "pengantar" }, { pertanyaan: null }))).toEqual(["tahapBerikutnya"]);
  expect(ids(status({ fase: "pengantar", tahapIndex: 2 }, { pertanyaan: null }))).toEqual(["debrief"]);
  expect(ids(status({ fase: "voting" }))).toEqual(["kunci"]);
  expect(ids(status({ fase: "terkunci" }))).toEqual(["bukaHasil"]);
  expect(ids(status({ fase: "hasil" }))).toEqual(["bukaRekomendasi"]);
  expect(ids(status({ fase: "rekomendasi" }))).toEqual(["bukaPanduan"]);
  expect(ids(status({ fase: "panduan" }))).toEqual(["tahapBerikutnya"]);
  expect(ids(status({ fase: "panduan", tahapIndex: 2 }))).toEqual(["debrief"]);
  expect(ids(status({ fase: "debrief" }))).toEqual([]);
  expect(ids(status({ fase: "ditutup" }))).toEqual([]);
  for (const a of aksiUntuk(status({ fase: "voting" }))) expect(a.label.length).toBeGreaterThan(0);
});

test("barisHasil: per pilihan × peran, lebar relatif terhadap total peserta, tidak menjawab terpisah", () => {
  const nol = { warga: 0, pelajar: 0, guru: 0, perangkat_desa: 0, bpbd_relawan: 0, lainnya: 0 };
  const r = barisHasil(
    { perPilihan: { A: { ...nol, warga: 2, guru: 1 }, B: { ...nol }, X: { ...nol, lainnya: 1 } }, tidakMenjawab: { ...nol, pelajar: 1 } },
    [{ id: "A", teks: "Tetap bekerja" }, { id: "B", teks: "Naik" }],
  );
  expect(r.totalPeserta).toBe(5);
  expect(r.baris.map((b) => [b.id, b.teks, b.total])).toEqual([["A", "Tetap bekerja", 3], ["B", "Naik", 0], ["X", "", 1]]);
  const a = r.baris[0]!;
  expect(a.segmen.map((s) => [s.peran, s.jumlah, s.lebarPersen])).toEqual([["warga", 2, 40], ["guru", 1, 20]]);
  expect(a.segmen[0]!.label).toBe("Warga");
  expect(r.tidakMenjawab.total).toBe(1);
  expect(r.tidakMenjawab.segmen).toEqual([{ peran: "pelajar", label: "Pelajar", jumlah: 1, lebarPersen: 20 }]);
  expect(barisHasil({ perPilihan: { A: { ...nol } }, tidakMenjawab: { ...nol } }, [{ id: "A", teks: "a" }]).totalPeserta).toBe(0);
});

test("barisHasil: kelompok Peran lain dari server dirender berlabel 'Peran lain' di urutan terakhir; peran yang tidak dikirim tidak muncul", () => {
  const r = barisHasil(
    { perPilihan: { A: { peran_lain: 2, warga: 3 }, B: { warga: 0, peran_lain: 1 } }, tidakMenjawab: { warga: 1, peran_lain: 0 } },
    [{ id: "A", teks: "a" }, { id: "B", teks: "b" }],
  );
  expect(r.totalPeserta).toBe(7);
  expect(r.baris[0]!.segmen.map((s) => [s.peran, s.label, s.jumlah])).toEqual([["warga", "Warga", 3], ["peran_lain", "Peran lain", 2]]);
  expect(r.baris[1]!.segmen.map((s) => s.label)).toEqual(["Peran lain"]);
  expect(JSON.stringify(r)).not.toContain("Guru");
});

test("teksWaktuButir: zona skenario, jenis waktu, dan catatanWaktu di samping waktu", () => {
  const b = (p: Partial<Butir>): Butir => ({ id: "b", jenis: "peristiwa", teks: "t", sumber, diketahuiPada: "2021-12-04T08:20:00Z", jenisWaktu: "terbit", ...p }) as Butir;
  expect(teksWaktuButir(b({}), ZONA)).toBe("terbit 4 Des 2021, 15.20 WIB");
  expect(teksWaktuButir(b({ jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:50:00Z", catatanWaktu: "perkiraan: waktu kejadian + 30 menit" }), ZONA))
    .toBe("kejadian 4 Des 2021, 14.50 WIB · terbit 4 Des 2021, 15.20 WIB (perkiraan: waktu kejadian + 30 menit)");
  expect(teksWaktuButir(b({ jenisWaktu: "periode", diketahuiPada: "2021-12-04T17:00:00Z", periode: { mulai: "2021-12-03T17:00:00Z", selesai: "2021-12-04T17:00:00Z" } }), ZONA))
    .toBe("periode laporan 4 Des 2021, 00.00 WIB – 5 Des 2021, 00.00 WIB · terbit 5 Des 2021, 00.00 WIB");
  // periode tanpa objek periode (data lama): tetap aman
  expect(teksWaktuButir(b({ jenisWaktu: "periode" }), ZONA)).toBe("periode laporan · terbit 4 Des 2021, 15.20 WIB");
});

test("tautanAman hanya http/https", () => {
  expect(tautanAman("https://magma.esdm.go.id/x")).toBe(true);
  expect(tautanAman("http://esdm.go.id")).toBe(true);
  expect(tautanAman("javascript:alert(1)")).toBe(false);
  expect(tautanAman("data:text/html,x")).toBe(false);
  expect(tautanAman("bukan url")).toBe(false);
});

test("timer: sisaDetik dari batasWaktu dan formatSisa", () => {
  const now = Date.parse("2026-12-10T00:00:00Z");
  expect(sisaDetik(null, now)).toBeNull();
  expect(sisaDetik("2026-12-10T00:00:42.200Z", now)).toBe(43);
  expect(sisaDetik("2026-12-09T23:59:00Z", now)).toBe(0);
  expect(formatSisa(42)).toBe("0:42");
  expect(formatSisa(125)).toBe("2:05");
});

test("pesanGalat sopan, termasuk terlalu_cepat", () => {
  expect(pesanGalat({ kode: "terlalu_cepat", pesan: "x" })).toMatch(/tunggu sebentar/i);
  expect(pesanGalat({ kode: "transisi_ilegal", pesan: "Aksi kunci tidak boleh pada fase hasil" })).toMatch(/tidak bisa dilakukan/i);
  expect(pesanGalat({ kode: "sesi_auth_habis", pesan: "x" })).toMatch(/masuk lagi/i);
  expect(pesanGalat({ kode: "lain", pesan: "Pesan server" })).toBe("Pesan server");
});

test("ringkasStatusTerkini: data apa adanya, waktu ambil di zona skenario, lencana", () => {
  const r = ringkasStatusTerkini(
    { data: { ga_code: "SMR", status: "Level II (Waspada)", detail: { x: 1 }, kosong: null }, retrieved_at: "2026-12-11T03:05:00Z", kedaluwarsa: true, pembaruanTersedia: false },
    ZONA,
  );
  expect(r.baris).toEqual([["ga_code", "SMR"], ["status", "Level II (Waspada)"], ["detail.x", "1"]]);
  expect(r.diambil).toBe("diambil 11 Des 2026, 10.05 WIB");
  expect(r.lencana).toEqual(["mungkin kedaluwarsa", "pembaruan tidak tersedia"]);
  const kosong = ringkasStatusTerkini({ data: null, retrieved_at: null, kedaluwarsa: true, pembaruanTersedia: true }, ZONA);
  expect(kosong.baris).toEqual([]);
  expect(kosong.diambil).toBeNull();
  expect(kosong.lencana).toEqual([]);
});

test("urlGabung dan peringatanAlamat: QR tidak berguna bila layar dibuka lewat localhost", async () => {
  const { urlGabung, peringatanAlamat } = await import("../src/fasil/tampilan.js");
  expect(urlGabung("http://192.168.137.1:3000", "ABCDEF")).toBe("http://192.168.137.1:3000/j/ABCDEF");
  expect(peringatanAlamat("http://192.168.137.1:3000")).toBeNull();
  expect(peringatanAlamat("http://localhost:3000")).toMatch(/alamat LAN/);
  expect(peringatanAlamat("http://127.0.0.1:3000")).toMatch(/alamat LAN/);
});
