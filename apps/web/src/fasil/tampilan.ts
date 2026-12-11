// Logika murni layar fasilitator (tanpa DOM, tanpa MapLibre) supaya bisa diuji.
//
// Layar fasilitator DIPROYEKSIKAN ke peserta. Server mengirim rekomendasi dan panduan ke
// fasilitator sejak awal tahap (keputusan T08), jadi layar ini sendiri yang menahan tampilannya
// sampai fasenya tiba (`bolehTampil`).

import { labelTahap } from "../shared-ui/label-tahap.js";
import {
  formatWaktu, LABEL_KELOMPOK, LABEL_PERAN, PERAN_LAIN,
  type AksiFasil, type Butir, type Fase, type HasilSesi, type HitunganKelompok, type KelompokHasil, type LapisanPeta, type Peran, type Pilihan,
} from "@rewindu/shared";
import { labelJenisWaktu } from "../shared-ui/label-waktu.js";

/** Bentuk `sesi:status` untuk fasilitator (server `statusFasil`). */
export type StatusFasil = {
  sesiId: string;
  kodeRuang: string;
  scenarioId: string;
  tahapIndex: number;
  jumlahTahap: number;
  fase: Fase;
  batasWaktu: string | null;
  ditutup: boolean;
  tanggalKejadian: string;
  zonaWaktu: string;
  gunung: { kode: string; nama: string; lon: number; lat: number };
  tahap: {
    id: string; judul: string; waktu: string; tokoh: string;
    lokasi: { nama: string; lon: number; lat: number };
    kamera: { zoom: number; pitch: number; bearing: number };
    pertanyaan: string | null; pilihan: Pilihan[]; pilihanPerPeran: Record<string, Pilihan[]> | null;
    timerDetik: number; lapisan: string[]; pertanyaanDiskusi: string[];
  };
  konten: { peristiwa: Butir[]; info: Butir[]; rekomendasi?: Butir; panduan: Butir[] };
  debrief?: { butir: Butir[]; lapisan: string[]; pertanyaanDiskusi: string[] };
  infoPembuka: Butir[];
  lapisanPeta: LapisanPeta[];
  atribusiPeta: string[];
};

/** `sesi:hasil`: server sudah menggabungkan peran < 3 peserta ke `peran_lain` (Prinsip VII); klien tidak pernah menerima angka peran kecil. */
export type { HasilSesi };

export type Tampil = { rekomendasi: boolean; panduan: boolean; debrief: boolean; hasil: boolean };

/**
 * Apa yang boleh tampil di layar proyektor pada fase ini.
 * Rekomendasi: pembuka (rekomendasi yang berlaku pada jam tahap pembuka, keputusan ketua tim 11 Des;
 * server mengirim `konten` tahap 0 yang sudah disaring diketahui-pada)/rekomendasi/panduan/debrief. Panduan: panduan/debrief. Debrief (termasuk
 * `terbit_kemudian`): hanya debrief. `tahapBervoting`: tahap yang tampil punya pertanyaan/pilihan (rekomendasi pembuka ditahan). Hasil voting: hasil/rekomendasi/panduan (FR-006: saat voting
 * hanya jumlah yang menjawab).
 */
export function bolehTampil(fase: Fase, tahapBervoting = false): Tampil {
  return {
    // Pertahanan kedua (review akhir kedua, I-B): tahap pembuka seharusnya tanpa voting; bila tahap yang tampil
    // bervoting, rekomendasinya tidak boleh keluar sebelum voting.
    rekomendasi: (fase === "pembuka" && !tahapBervoting) || fase === "rekomendasi" || fase === "panduan" || fase === "debrief",
    panduan: fase === "panduan" || fase === "debrief",
    debrief: fase === "debrief",
    hasil: fase === "hasil" || fase === "rekomendasi" || fase === "panduan",
  };
}

export type Aksi = { aksi: AksiFasil; label: string };

/** Tombol aksi utama untuk fase saat ini (selain "Tutup sesi", yang selalu ada dengan konfirmasi). */
export function aksiUntuk(s: StatusFasil): Aksi[] {
  const terakhir = s.tahapIndex >= s.jumlahTahap - 1;
  const lanjut: Aksi = terakhir
    ? { aksi: "debrief", label: "Buka debrief ▸" }
    : { aksi: "tahapBerikutnya", label: `${labelTahap(s.tahapIndex + 1)} ▸` };
  switch (s.fase) {
    case "lobi": return [{ aksi: "mulai", label: "Mulai sesi" }];
    case "pembuka": return [{ aksi: "tahapBerikutnya", label: `Mulai ${labelTahap(1).toLowerCase()} ▸` }];
    case "pengantar": return s.tahap.pertanyaan ? [{ aksi: "bukaVoting", label: "Buka voting" }] : [lanjut];
    case "voting": return [{ aksi: "kunci", label: "Kunci voting" }];
    case "terkunci": return [{ aksi: "bukaHasil", label: "Buka hasil" }];
    case "hasil": return [{ aksi: "bukaRekomendasi", label: "Buka rekomendasi resmi" }];
    case "rekomendasi": return [{ aksi: "bukaPanduan", label: "Buka kewenangan dan panduan" }];
    case "panduan": return [lanjut];
    case "debrief":
    case "ditutup":
      return [];
  }
}

const URUTAN_KELOMPOK: KelompokHasil[] = [...(Object.keys(LABEL_PERAN) as Peran[]), PERAN_LAIN];

export type Segmen = { peran: KelompokHasil; label: string; jumlah: number; lebarPersen: number };
export type BarisHasil = { id: string; teks: string; total: number; segmen: Segmen[] };

function segmenDari(perPeran: HitunganKelompok, totalPeserta: number): Segmen[] {
  return URUTAN_KELOMPOK.filter((p) => (perPeran[p] ?? 0) > 0).map((p) => {
    const jumlah = perPeran[p] ?? 0;
    return { peran: p, label: LABEL_KELOMPOK[p], jumlah, lebarPersen: totalPeserta > 0 ? Math.round((jumlah / totalPeserta) * 1000) / 10 : 0 };
  });
}

const jumlahkan = (r: HitunganKelompok) => URUTAN_KELOMPOK.reduce((n, p) => n + (r[p] ?? 0), 0);

/**
 * Batang hasil per pilihan × peran. Lebar segmen = jumlah / total peserta (termasuk yang tidak
 * menjawab), jadi panjang batang bisa dibandingkan antarpilihan. Tanpa skor dan tanpa "benar/salah".
 */
export function barisHasil(hasil: HasilSesi, pilihan: Pilihan[]): { totalPeserta: number; baris: BarisHasil[]; tidakMenjawab: BarisHasil } {
  const totalPeserta = Object.values(hasil.perPilihan).reduce((n, r) => n + jumlahkan(r), 0) + jumlahkan(hasil.tidakMenjawab);
  const teks = new Map(pilihan.map((p) => [p.id, p.teks]));
  const ids = [...pilihan.map((p) => p.id), ...Object.keys(hasil.perPilihan).filter((id) => !teks.has(id))];
  const baris = [...new Set(ids)].map((id) => {
    const perPeran = hasil.perPilihan[id] ?? {};
    return { id, teks: teks.get(id) ?? "", total: jumlahkan(perPeran), segmen: segmenDari(perPeran, totalPeserta) };
  });
  const tidakMenjawab = { id: "-", teks: "Tidak menjawab", total: jumlahkan(hasil.tidakMenjawab), segmen: segmenDari(hasil.tidakMenjawab, totalPeserta) };
  return { totalPeserta, baris, tidakMenjawab };
}

/**
 * Teks waktu butir di zona skenario, dengan jenis waktunya dan `catatanWaktu` di sampingnya
 * (Prinsip I dan III), mis. "kejadian 4 Des 2021, 14.50 WIB · terbit 4 Des 2021, 15.20 WIB (perkiraan: …)".
 */
export function teksWaktuButir(b: Butir, zona: string): string {
  const f = (iso: string) => formatWaktu(iso, zona);
  const terbit = `terbit ${f(b.diketahuiPada)}`;
  let teks: string;
  if (b.jenisWaktu === "periode") {
    const rentang = b.periode ? ` ${f(b.periode.mulai)} – ${f(b.periode.selesai)}` : "";
    teks = `${labelJenisWaktu("periode")}${rentang} · ${terbit}`;
  } else if (b.jenisWaktu === "kejadian") {
    teks = `${labelJenisWaktu("kejadian")} ${f(b.waktuKejadian ?? b.diketahuiPada)} · ${terbit}`;
  } else {
    teks = terbit;
  }
  return b.catatanWaktu ? `${teks} (${b.catatanWaktu})` : teks;
}

export { tautanAman } from "../shared-ui/tautan.js";

export function sisaDetik(batas: string | null, sekarangMs: number): number | null {
  if (!batas) return null;
  return Math.max(0, Math.ceil((Date.parse(batas) - sekarangMs) / 1000));
}

export function formatSisa(detik: number): string {
  return `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, "0")}`;
}

/** Pesan galat socket yang sopan untuk layar proyektor. */
export function pesanGalat(g: { kode: string; pesan: string }): string {
  switch (g.kode) {
    case "terlalu_cepat": return "Tunggu sebentar, permintaan terlalu cepat. Silakan klik lagi.";
    case "transisi_ilegal": return "Aksi itu tidak bisa dilakukan pada fase ini. Layar sudah diperbarui ke fase terakhir.";
    case "sesi_auth_habis": return "Sesi fasilitator berakhir. Silakan masuk lagi dengan kode akses.";
    default: return g.pesan;
  }
}

export type RespStatusTerkini = { data: unknown; retrieved_at: string | null; kedaluwarsa: boolean; pembaruanTersedia: boolean };

/**
 * Panel "Status gunung saat ini": field record MAGMA ditampilkan apa adanya (nama field + nilai),
 * karena nama field `/v2/volcano/list` belum dipastikan. Objek bersarang diratakan satu tingkat.
 */
export function ringkasStatusTerkini(r: RespStatusTerkini, zona: string): { baris: [string, string][]; diambil: string | null; lencana: string[] } {
  const baris: [string, string][] = [];
  const skalar = (v: unknown) => typeof v === "string" || typeof v === "number" || typeof v === "boolean";
  if (r.data && typeof r.data === "object") {
    for (const [k, v] of Object.entries(r.data as Record<string, unknown>)) {
      if (skalar(v)) baris.push([k, String(v)]);
      else if (v && typeof v === "object" && !Array.isArray(v)) {
        for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) if (skalar(v2)) baris.push([`${k}.${k2}`, String(v2)]);
      }
    }
  }
  const lencana: string[] = [];
  if (r.data && r.kedaluwarsa) lencana.push("mungkin kedaluwarsa");
  if (!r.pembaruanTersedia) lencana.push("pembaruan tidak tersedia");
  return { baris, diambil: r.retrieved_at ? `diambil ${formatWaktu(r.retrieved_at, zona)}` : null, lencana };
}

/** URL gabung peserta untuk QR, dari alamat yang dipakai layar fasilitator (sama dengan `joinUrl` server). */
export function urlGabung(origin: string, kodeRuang: string): string {
  return `${origin}/j/${kodeRuang}`;
}

/** Peringatan bila layar dibuka lewat localhost: QR akan menunjuk ke ponsel itu sendiri, bukan laptop server. */
export function peringatanAlamat(origin: string): string | null {
  const host = new URL(origin).hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]") {
    return "Layar ini dibuka lewat localhost, jadi QR tidak bisa dipakai ponsel. Buka layar fasilitator lewat alamat LAN yang dicetak server (mis. http://192.168.x.x:3000/fasil.html).";
  }
  return null;
}
