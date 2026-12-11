import { expect, test } from "vitest";
import type { Butir } from "@rewindu/shared";
import { barisRingkasan, bisaPilih, keputusanGalatKoneksi } from "../src/peserta/logika.js";

const batas = "2021-12-04T07:00:00Z";
const sebelum = Date.parse("2021-12-04T06:59:59Z");
const tepat = Date.parse(batas);

test("bisaPilih hanya saat voting, belum menunggu, dan sebelum batas waktu", () => {
  expect(bisaPilih("voting", batas, sebelum, false)).toBe(true);
  expect(bisaPilih("voting", batas, tepat, false)).toBe(false);
  expect(bisaPilih("voting", batas, tepat + 5000, false)).toBe(false);
  expect(bisaPilih("voting", batas, sebelum, true)).toBe(false);
  expect(bisaPilih("terkunci", batas, sebelum, false)).toBe(false);
  expect(bisaPilih("voting", null, sebelum, false)).toBe(true);
});

test("keputusanGalatKoneksi: sesi sudah ditutup menampilkan layar 'Sesi sudah selesai.' (Minor 8)", () => {
  expect(keputusanGalatKoneksi("Ruang tidak ditemukan atau sudah ditutup")).toEqual({ selesai: true, teks: "Sesi sudah selesai." });
  expect(keputusanGalatKoneksi("Sesi sudah ditutup")).toEqual({ selesai: true, teks: "Sesi sudah selesai." });
});

test("keputusanGalatKoneksi: galat koneksi lain tetap terlihat, tidak diam di layar lama (Minor 8)", () => {
  // T14 F20: pesan koneksi menenangkan (pilihan yang sudah terkirim tetap tersimpan di server) dan menyebut langkahnya.
  const putus = "Koneksi terputus. Pilihan yang sudah terkirim tetap tersimpan. Menyambung lagi…";
  expect(keputusanGalatKoneksi("xhr poll error")).toEqual({ selesai: false, teks: putus });
  expect(keputusanGalatKoneksi("websocket error")).toEqual({ selesai: false, teks: putus });
  expect(keputusanGalatKoneksi("Handshake peserta tidak valid")).toEqual({
    selesai: false, teks: "Tidak bisa masuk ke sesi ini. Pindai ulang QR di layar depan.",
  });
  expect(keputusanGalatKoneksi("Peran tidak dikenal").selesai).toBe(false);
});

const rek = (url: string): Butir => ({
  id: "r", jenis: "rekomendasi", teks: "Level III", diketahuiPada: "2021-12-04T08:00:00Z", jenisWaktu: "terbit",
  sumber: { lembaga: "MAGMA Indonesia, PVMBG", judul: "Rekomendasi", url },
}) as Butir;

test("barisRingkasan: urut per tahap, tautan sumber resmi hanya http/https (flow P9, Minor 14)", () => {
  const rows = barisRingkasan([
    { tahap: 1, judul: "Awan panas", pilihan: "B. Naik", rekomendasi: rek("https://magma.esdm.go.id/x") },
    { tahap: 0, judul: "Lahar", pilihan: null, rekomendasi: rek("javascript:alert(1)") },
    { tahap: 2, judul: "Abu", pilihan: "A. Tetap", rekomendasi: null },
  ]);
  expect(rows.map((r) => r.judul)).toEqual(["Lahar", "Awan panas", "Abu"]);
  expect(rows[0]!.rekomendasi).toEqual({ teks: "Level III", lembaga: "MAGMA Indonesia, PVMBG", url: null });
  expect(rows[1]!.rekomendasi!.url).toBe("https://magma.esdm.go.id/x");
  expect(rows[2]!.rekomendasi).toBeNull();
  expect(rows[2]!.pilihan).toBe("A. Tetap");
});
