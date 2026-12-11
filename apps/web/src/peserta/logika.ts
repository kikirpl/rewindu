import type { Butir, Fase } from "@rewindu/shared";
import { tautanAman } from "../shared-ui/tautan.js";

/** Tombol pilihan aktif hanya di fase voting, sebelum `batasWaktu` (jam lokal), dan tidak sedang menunggu server. Penguncian tetap oleh server. */
export function bisaPilih(fase: Fase, batasWaktu: string | null, sekarangMs: number, menunggu: boolean): boolean {
  if (fase !== "voting" || menunggu) return false;
  return batasWaktu === null || sekarangMs < Date.parse(batasWaktu);
}

export type KeputusanKoneksi = { selesai: boolean; teks: string };

/**
 * Layar untuk galat `connect_error`. Server menolak handshake dengan pesan "… sudah ditutup" bila
 * sesi sudah selesai (socket.ts), jadi layar harus menyatakan itu, bukan membiarkan layar lama (Minor 8).
 * Galat transport (koneksi putus) dibiarkan socket.io mencoba lagi, dan layar memberi tahu itu.
 */
export function keputusanGalatKoneksi(pesan: string): KeputusanKoneksi {
  if (/sudah ditutup/i.test(pesan)) return { selesai: true, teks: "Sesi sudah selesai." };
  if (/tidak valid|tidak dikenal/i.test(pesan)) {
    return { selesai: false, teks: "Tidak bisa masuk ke sesi ini. Pindai ulang QR di layar depan." };
  }
  // Suara yang sudah diterima server tersimpan di basis data, jadi kalimat "tetap tersimpan" benar.
  return { selesai: false, teks: "Koneksi terputus. Pilihan yang sudah terkirim tetap tersimpan. Menyambung lagi…" };
}

export type RiwayatTahap = { tahap: number; judul: string; pilihan: string | null; rekomendasi: Butir | null };

export type BarisRingkasan = {
  tahap: number;
  judul: string;
  pilihan: string | null;
  rekomendasi: { teks: string; lembaga: string; url: string | null } | null;
};

/** Ringkasan akhir (flow P9): pilihan per tahap urut, rekomendasi resmi dengan tautan sumber yang aman. */
export function barisRingkasan(riwayat: RiwayatTahap[]): BarisRingkasan[] {
  return [...riwayat]
    .sort((a, b) => a.tahap - b.tahap)
    .map((r) => ({
      tahap: r.tahap,
      judul: r.judul,
      pilihan: r.pilihan,
      rekomendasi: r.rekomendasi
        ? {
          teks: r.rekomendasi.teks,
          lembaga: r.rekomendasi.sumber.lembaga,
          url: r.rekomendasi.sumber.url && tautanAman(r.rekomendasi.sumber.url) ? r.rekomendasi.sumber.url : null,
        }
        : null,
    }));
}
