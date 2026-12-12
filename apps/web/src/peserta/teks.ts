// Teks antarmuka buatan Rewindu untuk ponsel peserta (T14 clarify). Bicara seperti fasilitator yang ramah:
// kalimat pendek, bahasa sehari-hari, selalu menyebut apa yang terjadi dan langkah berikutnya.
// Teks resmi (rekomendasi, laporan, panduan) TIDAK lewat modul ini: ditampilkan verbatim lewat kartuButir.
import type { Fase, Pilihan } from "@rewindu/shared";

export const TEKS = {
  menyambung: "Menyambungkan ke sesi…",
  pilihPeranJudul: "Pilih peranmu",
  pilihPeranPenjelas: "Tanpa nama dan tanpa data pribadi. Peranmu hanya dipakai untuk mengelompokkan hasil di layar depan.",
  judulRekomendasi: "Rekomendasi resmi yang berlaku saat itu",
  judulPanduan: "Kewenangan dan cara bersiap",
  judulDebrief: "Yang baru terbit sesudahnya, dan bahan diskusi",
  judulRingkasan: "Ringkasan pilihanmu",
  rekomendasiKosong: "Belum ada rekomendasi resmi yang tercatat untuk jam ini.",
  panduanKosong: "Belum ada panduan untuk tahap ini.",
  ringkasanKosong: "Belum ada tahap yang kamu ikuti dari ponsel ini.",
  bukaSumber: "Buka sumber resmi",
  sesiSelesai: "Sesi sudah selesai. Terima kasih sudah ikut berlatih.",
  caraIkutJudul: "Cara ikut sesi ini",
  caraIkut: [
    "Fasilitator memutar ulang kejadian nyata tahap demi tahap, dari catatan resmi.",
    "Di setiap tahap, pilih apa yang akan kamu lakukan. Tidak ada jawaban benar atau salah.",
    "Setelah semua memilih, pilihan seisi ruangan disandingkan dengan rekomendasi resmi pada jam itu.",
  ],
  pratinjauPilihan: "Pilihan yang nanti bisa kamu pilih:",
  dipilih: "Pilihanmu",
  masihMenyambung: "Masih menyambung ke sesi, mungkin jaringannya sedang lambat. Tetap di halaman ini. Kalau sudah lebih dari satu menit, muat ulang halaman.",
  rekomendasiBerlaku: "Rekomendasi resmi yang berlaku saat itu:",
  penutup: "Terima kasih sudah ikut. Sebelum memutuskan sesuatu tentang gunung api, biasakan membaca informasi resmi terbaru dulu.",
} as const;

/** Kalimat untuk live region (pembaca layar) saat fase berganti. Null: fase tanpa pengumuman. */
export function teksPengumuman(fase: Fase, labelTahap: string): string | null {
  switch (fase) {
    case "pembuka": return "Sesi dimulai. Lihat layar depan.";
    case "pengantar": return `${labelTahap}: dengarkan fasilitator dulu.`;
    case "voting": return `${labelTahap} dibuka. Pilih satu jawaban.`;
    case "terkunci": return `Waktu memilih ${labelTahap} sudah selesai.`;
    case "hasil": return "Hasil pilihan ditampilkan di layar depan.";
    case "rekomendasi": return `Rekomendasi resmi untuk ${labelTahap} sudah dibuka.`;
    case "panduan": return `Kewenangan dan cara bersiap untuk ${labelTahap} sudah dibuka.`;
    case "debrief": return "Debrief dimulai: ada informasi yang baru terbit sesudahnya, dan bahan diskusi.";
    case "ditutup": return TEKS.sesiSelesai;
    case "lobi": return null;
  }
}

/** Penunjuk di atas layar ke bagian yang baru dibuka tetapi letaknya di bawah lipatan (F15). */
export function teksBaruDibuka(fase: Fase): { teks: string; target: string } | null {
  if (fase === "panduan") return { teks: "Baru dibuka: kewenangan dan cara bersiap. Ketuk untuk melihat.", target: "panduan" };
  if (fase === "debrief") return { teks: "Baru dibuka: yang terbit sesudahnya. Ketuk untuk melihat.", target: "debrief" };
  return null;
}

export function teksPeranSaya(labelPeran: string): string {
  return `Peranmu: ${labelPeran}`;
}

/** Tokoh cerita dan lokasinya; lokasi tidak diulang bila sudah tertulis di teks tokoh. */
export function teksTokoh(tokoh: string | null, lokasi: string | null): { tokoh: string | null; lokasi: string | null } {
  if (!tokoh) return { tokoh: null, lokasi: null };
  const tampilLokasi = lokasi && !tokoh.includes(lokasi) ? `Lokasi: ${lokasi}` : null;
  return { tokoh: `Dalam cerita ini kamu: ${tokoh}`, lokasi: tampilLokasi };
}

export function teksPilihanSaya(pilihanSaya: string | null, pilihan: Pilihan[]): string {
  if (!pilihanSaya) return "Kamu tidak memilih di tahap ini.";
  const p = pilihan.find((x) => x.id === pilihanSaya);
  return `Pilihanmu: ${pilihanSaya}. ${p?.teks ?? ""}`.trimEnd();
}

/** Kalimat keterangan per fase. `sudahMemilih` hanya berpengaruh saat voting. */
export function teksFase(fase: Fase, sudahMemilih: boolean): string | null {
  switch (fase) {
    case "lobi": return "Kamu sudah masuk. Tunggu fasilitator memulai sesi ya.";
    case "pembuka": return "Sesi sudah dimulai. Lihat layar depan: fasilitator sedang membacakan pembuka.";
    case "pengantar": return "Dengarkan fasilitator dulu. Pilihan dibuka sebentar lagi.";
    case "voting":
      return sudahMemilih
        ? "Pilihanmu sudah terkirim. Masih bisa diganti sampai waktu habis."
        : "Pilih satu jawaban. Tidak ada jawaban benar atau salah.";
    case "terkunci": return "Waktu memilih sudah selesai. Tunggu fasilitator membuka hasilnya.";
    case "hasil": return "Lihat layar depan: hasil pilihan semua peserta sedang ditampilkan.";
    case "rekomendasi":
    case "panduan":
    case "debrief":
      return null;
    case "ditutup": return TEKS.sesiSelesai;
  }
}

export function teksSisaWaktu(detik: number): string {
  if (detik <= 0) return "Waktu memilih sudah habis. Tunggu fasilitator ya.";
  return `Sisa waktu ${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, "0")}`;
}

export type GalatAwal = "kode_tidak_valid" | "tidak_ditemukan" | "sibuk" | "tak_terjangkau";

/** Galat sebelum tersambung ke sesi: apa masalahnya dan apa yang bisa dilakukan. */
export function teksGalatAwal(jenis: GalatAwal, kode = ""): string {
  switch (jenis) {
    case "kode_tidak_valid": return "Alamat ini tidak memuat kode ruang yang benar. Pindai ulang QR di layar depan.";
    case "tidak_ditemukan": return `Ruang ${kode} tidak ditemukan. Cek lagi kode di layar depan, atau pindai ulang QR.`;
    case "sibuk": return "Server sedang sibuk. Tunggu sebentar, lalu muat ulang halaman ini.";
    case "tak_terjangkau": return "Tidak bisa menghubungi laptop fasilitator. Pastikan ponselmu tersambung ke Wi-Fi atau hotspot yang sama, lalu muat ulang halaman ini.";
  }
}
