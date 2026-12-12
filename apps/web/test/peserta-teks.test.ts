import { expect, test } from "vitest";
import { Fase } from "@rewindu/shared";
import {
  teksBaruDibuka, teksFase, teksGalatAwal, teksPengumuman, teksPeranSaya, teksPilihanSaya, teksSisaWaktu, teksTokoh, TEKS,
} from "../src/peserta/teks.js";

// T14 clarify: teks antarmuka buatan kita di ponsel peserta. Teks resmi (rekomendasi, laporan) tidak lewat modul ini.

test("peran asli peserta dan tokoh cerita memakai label berbeda (F17)", () => {
  expect(teksPeranSaya("Warga")).toBe("Peranmu: Warga");
  expect(teksTokoh("Penambang pasir", "Alur Besuk Kobokan")).toEqual({ tokoh: "Dalam cerita ini kamu: Penambang pasir", lokasi: "Lokasi: Alur Besuk Kobokan" });
  // nama lokasi tidak diulang bila sudah ada di teks tokoh (sama seperti layar fasilitator)
  expect(teksTokoh("Warga di Dusun Curah Kobokan", "Dusun Curah Kobokan")).toEqual({ tokoh: "Dalam cerita ini kamu: Warga di Dusun Curah Kobokan", lokasi: null });
  expect(teksTokoh(null, null)).toEqual({ tokoh: null, lokasi: null });
});

test("pilihan saya: huruf dan teks pilihan, atau keterangan tidak memilih", () => {
  const pilihan = [{ id: "A", teks: "Berangkat" }, { id: "B", teks: "Tidak berangkat" }];
  expect(teksPilihanSaya("B", pilihan)).toBe("Pilihanmu: B. Tidak berangkat");
  expect(teksPilihanSaya(null, pilihan)).toBe("Kamu tidak memilih di tahap ini.");
});

test("setiap fase punya kalimat yang menyatakan apa yang terjadi dan langkah berikutnya", () => {
  for (const fase of Fase.options) {
    const t = teksFase(fase, false);
    if (t === null) continue;
    expect(t.length, fase).toBeGreaterThan(10);
    expect(t, fase).not.toMatch(/vote|submit|error|socket/i); // tanpa jargon teknis
    expect(t, fase).not.toMatch(/skor|poin|peringkat/i);
  }
  expect(teksFase("lobi", false)).toMatch(/tunggu fasilitator/i);
  expect(teksFase("pembuka", false)).toMatch(/layar depan/i); // F13: sesi sudah mulai, bukan "menunggu dimulai"
  expect(teksFase("pembuka", false)).not.toMatch(/memulai sesi/i);
  expect(teksFase("voting", false)).toMatch(/tidak ada jawaban benar atau salah/i);
  expect(teksFase("voting", true)).toMatch(/terkirim/i); // F12: konfirmasi setelah memilih
  expect(teksFase("voting", true)).toMatch(/masih bisa diganti/i);
  expect(teksFase("terkunci", true)).toMatch(/hasil/i);
  expect(teksFase("ditutup", false)).toMatch(/terima kasih/i);
});

test("sisa waktu: menit:detik, dan kalimat menenangkan saat habis", () => {
  expect(teksSisaWaktu(42)).toBe("Sisa waktu 0:42");
  expect(teksSisaWaktu(125)).toBe("Sisa waktu 2:05");
  expect(teksSisaWaktu(0)).toBe("Waktu memilih sudah habis. Tunggu fasilitator ya.");
});

test("galat sebelum tersambung menyebut masalah dan langkah pemulihan (F19)", () => {
  expect(teksGalatAwal("kode_tidak_valid")).toMatch(/pindai ulang QR/i);
  expect(teksGalatAwal("tidak_ditemukan", "ABC234")).toMatch(/ABC234/);
  expect(teksGalatAwal("tidak_ditemukan", "ABC234")).toMatch(/layar depan|pindai ulang/i);
  expect(teksGalatAwal("sibuk")).toMatch(/muat ulang/i);
  expect(teksGalatAwal("tak_terjangkau")).toMatch(/Wi-Fi atau hotspot yang sama/i);
});

test("teks tetap: pilih peran menjelaskan anonimitas; sumber resmi seragam dengan layar fasilitator", () => {
  expect(TEKS.pilihPeranPenjelas).toMatch(/tanpa nama/i);
  expect(TEKS.judulRekomendasi).toBe("Rekomendasi resmi yang berlaku saat itu");
  expect(TEKS.bukaSumber).toBe("Buka sumber resmi");
});

test("T14 onboard: layar menunggu menjelaskan cara ikut dalam tiga langkah, tanpa skor", () => {
  expect(TEKS.caraIkut).toHaveLength(3);
  const t = TEKS.caraIkut.join(" ");
  expect(t).toMatch(/rekomendasi resmi/i);
  expect(t).not.toMatch(/skor|poin|peringkat|menang/i);
});

test("T14 onboard: pengumuman untuk pembaca layar per fase (live region), singkat dan bermakna", () => {
  expect(teksPengumuman("voting", "Tahap 2")).toBe("Tahap 2 dibuka. Pilih satu jawaban.");
  expect(teksPengumuman("terkunci", "Tahap 2")).toBe("Waktu memilih Tahap 2 sudah selesai.");
  expect(teksPengumuman("rekomendasi", "Tahap 2")).toBe("Rekomendasi resmi untuk Tahap 2 sudah dibuka.");
  expect(teksPengumuman("panduan", "Tahap 2")).toBe("Kewenangan dan cara bersiap untuk Tahap 2 sudah dibuka.");
  expect(teksPengumuman("debrief", "Tahap 6")).toBe("Debrief dimulai: ada informasi yang baru terbit sesudahnya, dan bahan diskusi.");
  expect(teksPengumuman("ditutup", "Tahap 6")).toBe(TEKS.sesiSelesai);
});

test("T14 onboard F15: bagian yang baru dibuka di bawah lipatan diberi penunjuk di atas", () => {
  expect(teksBaruDibuka("panduan")).toEqual({ teks: "Baru dibuka: kewenangan dan cara bersiap. Ketuk untuk melihat.", target: "panduan" });
  expect(teksBaruDibuka("debrief")).toEqual({ teks: "Baru dibuka: yang terbit sesudahnya. Ketuk untuk melihat.", target: "debrief" });
  expect(teksBaruDibuka("rekomendasi")).toBeNull();
  expect(teksBaruDibuka("voting")).toBeNull();
});

test("T14 delight: penutup sesi tenang dan sopan, menegaskan kebiasaan membaca informasi resmi; tanpa emoji atau nuansa lomba", () => {
  expect(TEKS.penutup).toMatch(/terima kasih/i);
  expect(TEKS.penutup).toMatch(/informasi resmi/i);
  expect(TEKS.penutup).not.toMatch(/\p{Extended_Pictographic}/u);
  expect(TEKS.penutup).not.toMatch(/selamat|hebat|menang|skor|juara/i);
  expect(TEKS.dipilih).toBe("Pilihanmu");
});

test("T14 harden: koneksi lambat diberi kabar yang menenangkan dan langkah yang jelas", () => {
  expect(TEKS.masihMenyambung).toMatch(/masih menyambung/i);
  expect(TEKS.masihMenyambung).toMatch(/tetap di halaman ini|muat ulang/i);
});
