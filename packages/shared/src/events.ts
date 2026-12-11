import { z } from "zod";

export const Peran = z.enum(["warga", "pelajar", "guru", "perangkat_desa", "bpbd_relawan", "lainnya"]);
export type Peran = z.infer<typeof Peran>;

export const LABEL_PERAN: Record<Peran, string> = {
  warga: "Warga",
  pelajar: "Pelajar",
  guru: "Guru/Pendidik",
  perangkat_desa: "Perangkat desa",
  bpbd_relawan: "BPBD/Relawan",
  lainnya: "Lainnya",
};

/** Prinsip VII: peran dengan peserta kurang dari ambang ini digabung ke kelompok "Peran lain" di hasil dan ekspor. */
export const AMBANG_PERAN_MINIMAL = 3;
export const PERAN_LAIN = "peran_lain" as const;
export type KelompokHasil = Peran | typeof PERAN_LAIN;
export const LABEL_KELOMPOK: Record<KelompokHasil, string> = { ...LABEL_PERAN, [PERAN_LAIN]: "Peran lain" };
/** Hitungan per kelompok: hanya peran yang tampil (>= ambang) dan, bila ada peran yang digabung, `peran_lain`. */
export type HitunganKelompok = Partial<Record<KelompokHasil, number>>;
/** Muatan `sesi:hasil` ke fasilitator (sudah digabung di server). */
export type HasilSesi = { perPilihan: Record<string, HitunganKelompok>; tidakMenjawab: HitunganKelompok };

export const Fase = z.enum([
  "lobi", "pembuka", "pengantar", "voting", "terkunci",
  "hasil", "rekomendasi", "panduan", "debrief", "ditutup",
]);
export type Fase = z.infer<typeof Fase>;

export const AksiFasil = z.enum([
  "mulai", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi",
  "bukaPanduan", "tahapBerikutnya", "debrief", "tutup",
]);
export type AksiFasil = z.infer<typeof AksiFasil>;

export const GabungPayload = z.object({ peran: Peran });
export type GabungPayload = z.infer<typeof GabungPayload>;

export const PilihPayload = z.object({
  tahapIndex: z.number().int().min(0),
  optionId: z.string().min(1).max(8),
});
export type PilihPayload = z.infer<typeof PilihPayload>;
