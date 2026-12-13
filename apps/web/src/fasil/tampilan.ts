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
  /** T14f: waktu tahap voting yang sudah dicapai (tahap 1..tahapIndex). Tahap mendatang tidak dikirim server. */
  linimasa?: string[];
  lapisanPeta: LapisanPeta[];
  atribusiPeta: string[];
};

/** `sesi:hasil`: server sudah menggabungkan peran < 3 peserta ke `peran_lain` (Prinsip VII); klien tidak pernah menerima angka peran kecil. */
export type { HasilSesi };

export type Tampil = { rekomendasi: boolean; panduan: boolean; debrief: boolean; hasil: boolean; hitungan: boolean };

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
    // T14e (keputusan ketua tim 13 Des, menggantikan FR-006): hitungan per pilihan tampil langsung sejak voting dibuka.
    hitungan: fase === "voting" || fase === "terkunci" || fase === "hasil" || fase === "rekomendasi" || fase === "panduan",
  };
}

// ---------- T14e: dasbor fasilitator ----------

const dua = (n: number) => String(Math.max(0, n)).padStart(2, "0");

/** Tiga angka di bawah kepala dasbor: peserta tersambung, yang sudah memilih, posisi tahap voting. */
export function statistikSesi(s: StatusFasil, jumlah: { menjawab: number; total: number } | null): { peserta: string; respons: string; linimasa: string } {
  const j = jumlah ?? { menjawab: 0, total: 0 };
  return { peserta: String(j.total), respons: `${j.menjawab}/${j.total}`, linimasa: `${dua(s.tahapIndex)}/${dua(s.jumlahTahap - 1)}` };
}

export function persenMenjawab(j: { menjawab: number; total: number } | null): number {
  return j && j.total > 0 ? Math.round((j.menjawab / j.total) * 100) : 0;
}

/** Pilihan dengan jumlah tertinggi (seri ikut semua). Hanya penanda "paling banyak dipilih", bukan jawaban benar. */
export function terbanyak(baris: BarisHasil[]): Set<string> {
  const maks = Math.max(0, ...baris.map((r) => r.total));
  return new Set(maks > 0 ? baris.filter((r) => r.total === maks).map((r) => r.id) : []);
}

/**
 * Dua tombol dasbor. REVEAL RESULTS = urutan aksi server (kunci voting bila masih terbuka, lalu buka hasil).
 * CONTINUE = aksi utama fase lain (`aksiUntuk`); labelnya jadi keterangan kecil di bawah tombol.
 */
export function kontrolFasil(s: StatusFasil): { reveal: AksiFasil[] | null; lanjut: Aksi | null } {
  if (s.fase === "voting") return { reveal: ["kunci", "bukaHasil"], lanjut: null };
  if (s.fase === "terkunci") return { reveal: ["bukaHasil"], lanjut: null };
  return { reveal: null, lanjut: aksiUntuk(s)[0] ?? null };
}

export type TitikLinimasa = { nomor: number; jam: string | null; keadaan: "selesai" | "kini" | "nanti" };

/** Jam "HH.MM" di zona skenario. */
export function jamSaja(iso: string, zona: string): string {
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: zona }).format(new Date(iso));
}

/**
 * Linimasa tahap voting (1..jumlahTahap-1). Jam hanya untuk tahap yang sudah dicapai (dari server); tahap mendatang
 * tanpa jam, jadi tidak ada waktu yang dikarang atau dibocorkan. Debrief/ditutup: semua tahap selesai.
 */
export function linimasaTahap(s: StatusFasil): TitikLinimasa[] {
  const n = Math.max(0, s.jumlahTahap - 1);
  const habis = s.fase === "debrief" || s.fase === "ditutup";
  return Array.from({ length: n }, (_, i) => {
    const nomor = i + 1;
    const waktu = s.linimasa?.[i];
    const keadaan = habis || nomor < s.tahapIndex ? "selesai" : nomor === s.tahapIndex && s.fase !== "lobi" && s.fase !== "pembuka" ? "kini" : "nanti";
    return { nomor, jam: waktu ? jamSaja(waktu, s.zonaWaktu) : null, keadaan };
  });
}

/** Kalimat ulasan keputusan: pilihan terbanyak dan jumlahnya. Tanpa menilai benar/salah. */
export function kalimatTerbanyak(h: { totalPeserta: number; baris: BarisHasil[] }): string {
  const ids = terbanyak(h.baris);
  if (ids.size === 0) return "Belum ada suara masuk.";
  const pilih = h.baris.filter((r) => ids.has(r.id));
  const teks = pilih.map((r) => `${r.id}. ${r.teks}`).join("; ");
  const n = pilih[0]!.total;
  return pilih.length === 1
    ? `Pilihan terbanyak: ${teks} (${n} dari ${h.totalPeserta} peserta)`
    : `Pilihan terbanyak (seri): ${teks} (masing-masing ${n} dari ${h.totalPeserta} peserta)`;
}

export type Nada = "biru" | "amber" | "teal" | "netral";
export type Lencana = { teks: string; nada: Nada };

/** Lencana di kepala bagian simulasi dan titik keputusan. */
export function lencanaFase(fase: Fase): { simulasi: Lencana; keputusan: Lencana } {
  const jeda: Lencana = { teks: "PAUSED", nada: "biru" };
  switch (fase) {
    case "lobi": return { simulasi: { teks: "STANDBY", nada: "netral" }, keputusan: { teks: "WAITING FOR PARTICIPANTS", nada: "netral" } };
    case "pembuka": return { simulasi: { teks: "INTRO", nada: "biru" }, keputusan: { teks: "OPENING", nada: "netral" } };
    case "pengantar": return { simulasi: jeda, keputusan: { teks: "READY", nada: "biru" } };
    case "voting": return { simulasi: jeda, keputusan: { teks: "AWAITING ANSWERS", nada: "amber" } };
    case "terkunci": return { simulasi: jeda, keputusan: { teks: "VOTING LOCKED", nada: "biru" } };
    case "hasil":
    case "rekomendasi":
    case "panduan":
      return { simulasi: jeda, keputusan: { teks: "RESULTS REVEALED", nada: "teal" } };
    case "debrief": return { simulasi: { teks: "DEBRIEF", nada: "biru" }, keputusan: { teks: "DEBRIEF", nada: "netral" } };
    case "ditutup": return { simulasi: { teks: "ENDED", nada: "netral" }, keputusan: { teks: "SESSION CLOSED", nada: "netral" } };
  }
}

export type Aksi = { aksi: AksiFasil; label: string };

/** Tombol aksi utama untuk fase saat ini (selain "Tutup sesi", yang selalu ada dengan konfirmasi). */
export function aksiUntuk(s: StatusFasil): Aksi[] {
  const terakhir = s.tahapIndex >= s.jumlahTahap - 1;
  const lanjut: Aksi = terakhir
    ? { aksi: "debrief", label: "Lanjut ke debrief" }
    : { aksi: "tahapBerikutnya", label: `Lanjut ke ${labelTahap(s.tahapIndex + 1).toLowerCase()}` };
  switch (s.fase) {
    case "lobi": return [{ aksi: "mulai", label: "Mulai sesi" }];
    case "pembuka": return [{ aksi: "tahapBerikutnya", label: `Mulai ${labelTahap(1).toLowerCase()}` }];
    case "pengantar": return s.tahap.pertanyaan ? [{ aksi: "bukaVoting", label: "Buka voting" }] : [lanjut];
    case "voting": return [{ aksi: "kunci", label: "Kunci voting" }];
    case "terkunci": return [{ aksi: "bukaHasil", label: "Buka hasil" }];
    case "hasil": return [{ aksi: "bukaRekomendasi", label: "Buka rekomendasi resmi" }];
    case "rekomendasi": return [{ aksi: "bukaPanduan", label: "Buka kewenangan dan cara bersiap" }];
    case "panduan": return [lanjut];
    case "debrief":
    case "ditutup":
      return [];
  }
}

export type KeadaanLangkah = "selesai" | "kini" | "nanti";
const NAMA_LANGKAH = ["Situasi", "Voting", "Hasil", "Rekomendasi resmi", "Kewenangan"] as const;
const INDEKS_LANGKAH: Partial<Record<Fase, number>> = { pengantar: 0, voting: 1, terkunci: 1, hasil: 2, rekomendasi: 3, panduan: 4 };

/**
 * Alur satu tahap (lima langkah) dan satu kalimat petunjuk untuk fasilitator: apa yang dilakukan
 * sekarang dan tombol mana yang ditekan berikutnya. `langkah` null di luar tahap (lobi, pembuka, debrief, ditutup).
 */
export function langkahTahap(s: StatusFasil): { langkah: { nama: string; keadaan: KeadaanLangkah }[] | null; petunjuk: string } {
  const i = INDEKS_LANGKAH[s.fase];
  const langkah = i === undefined ? null : NAMA_LANGKAH.map((nama, j) => ({ nama, keadaan: (j < i ? "selesai" : j === i ? "kini" : "nanti") as KeadaanLangkah }));
  const terakhir = s.tahapIndex >= s.jumlahTahap - 1;
  const ke = terakhir ? "debrief" : "tahap berikutnya";
  const petunjuk: Record<Fase, string> = {
    lobi: "Minta peserta memindai QR atau membuka alamat ruang. Tekan Mulai sesi bila semua sudah bergabung.",
    pembuka: "Bacakan status gunung saat itu di panel kanan, lalu tekan CONTINUE untuk masuk ke titik keputusan pertama.",
    pengantar: s.tahap.pertanyaan
      ? "Bacakan situasinya: siapa kamu, di mana, dan status resmi saat itu. Lalu tekan CONTINUE untuk membuka voting."
      : `Bacakan situasinya. Tahap ini tanpa pertanyaan; tekan CONTINUE untuk lanjut ke ${ke}.`,
    voting: "Peserta memilih dari ponsel. Tekan REVEAL RESULTS bila semua sudah menjawab atau waktu habis.",
    terkunci: "Voting sudah dikunci. Tekan REVEAL RESULTS untuk menampilkan pilihan peserta.",
    hasil: "Bahas pilihan terbanyak dan alasannya. Lalu tekan CONTINUE untuk membuka rekomendasi resmi saat itu.",
    rekomendasi: "Bandingkan pilihan peserta dengan rekomendasi resmi di panel kanan. Lalu tekan CONTINUE untuk kewenangan dan cara bersiap.",
    panduan: `Jelaskan siapa yang berwenang dan cara bersiap. Lalu tekan CONTINUE untuk lanjut ke ${ke}.`,
    debrief: "Bacakan yang baru terbit sesudahnya dan ajak diskusi. Unduh hasil sesi sebelum menutup.",
    ditutup: "Sesi sudah ditutup. Hasil masih bisa diunduh.",
  };
  return { langkah, petunjuk: petunjuk[s.fase] };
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

export { teksWaktuButir } from "../shared-ui/waktu-butir.js";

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
    case "terlalu_cepat": return "Tombol ditekan terlalu cepat. Tunggu sebentar, lalu klik lagi.";
    case "transisi_ilegal": return "Langkah itu tidak bisa dilakukan sekarang. Layar sudah menampilkan langkah yang sedang berjalan.";
    case "sesi_auth_habis": return "Waktu masuk fasilitator sudah habis. Silakan masuk lagi dengan kode akses.";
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

/** Langkah gabung untuk layar lobi (T14 onboard): tiga kalimat pendek, menegaskan anonim dan tanpa skor. */
export function langkahGabung(url: string): string[] {
  return [
    `Pindai QR ini dengan kamera ponsel, atau ketik ${url}.`,
    "Pilih peranmu: warga, pelajar, guru, perangkat desa, BPBD/relawan, atau lainnya.",
    "Jawab dari ponsel di setiap tahap, tanpa nama dan tanpa skor.",
  ];
}

/** Peringatan bila layar dibuka lewat localhost: QR akan menunjuk ke ponsel itu sendiri, bukan laptop server. */
export function peringatanAlamat(origin: string): string | null {
  const host = new URL(origin).hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]") {
    return "Layar ini dibuka lewat localhost, jadi ponsel tidak bisa membuka QR-nya. Buka layar ini lewat alamat LAN laptop, misalnya http://192.168.x.x:3000/fasil (lihat dengan ipconfig).";
  }
  return null;
}
