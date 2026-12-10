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
