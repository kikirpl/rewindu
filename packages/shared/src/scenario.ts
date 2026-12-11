import { z } from "zod";

const Waktu = z.string().datetime();

export const Sumber = z.object({
  lembaga: z.string().min(1),
  judul: z.string().min(1),
  url: z
    .string()
    .url("tautan harus URL lengkap berawalan http: atau https:")
    .refine((u) => {
      // Tidak boleh melempar: bukan URL sama sekali ditolak oleh .url() di atas, di sini hanya cek protokol.
      try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; }
    }, "tautan harus URL lengkap berawalan http: atau https:")
    .optional(),
  rujukanSnapshot: z.string().optional(),
});

export const JenisButir = z.enum(["peristiwa", "info_saat_itu", "rekomendasi", "terbit_kemudian"]);
export const JenisWaktu = z.enum(["terbit", "kejadian", "periode"]);

export const Butir = z.object({
  id: z.string().min(1),
  jenis: JenisButir,
  teks: z.string().min(1),
  sumber: Sumber,
  diketahuiPada: Waktu,
  jenisWaktu: JenisWaktu,
  waktuKejadian: Waktu.optional(),
  periode: z.object({ mulai: Waktu, selesai: Waktu }).optional(),
  diolah: z.string().optional(),
  catatanWaktu: z.string().min(1).optional(),
});

export const Pilihan = z.object({ id: z.string().min(1).max(8), teks: z.string().min(1) });

export const LapisanPeta = z.object({
  id: z.string().min(1),
  jenis: z.enum(["titik", "garis", "poligon", "kolom", "wms"]),
  geojson: z.any().optional(),
  wms: z.object({ layer: z.string().min(1) }).optional(),
  label: z.string().min(1),
  sumber: Sumber,
  ilustrasi: z.boolean(),
});

const Koordinat = { lon: z.number().min(-180).max(180), lat: z.number().min(-90).max(90) };

export const Tahap = z.object({
  id: z.string().min(1),
  judul: z.string().min(1),
  waktu: Waktu,
  tokoh: z.string(),
  lokasi: z.object({ nama: z.string().min(1), ...Koordinat }),
  kamera: z.object({ zoom: z.number(), pitch: z.number(), bearing: z.number() }),
  butir: z.array(Butir),
  pertanyaan: z.string().optional(),
  pilihan: z.array(Pilihan).max(4).optional(),
  pilihanPerPeran: z.record(z.string(), z.array(Pilihan).max(4)).optional(),
  timerDetik: z.number().int().min(30).max(180).default(60),
  lapisan: z.array(z.string()),
  panduan: z.array(Butir),
  pertanyaanDiskusi: z.array(z.string()),
});

export const Skenario = z.object({
  id: z.string().min(1),
  versi: z.string().min(1),
  gunung: z.object({ kode: z.string().min(1), nama: z.string().min(1), ...Koordinat }),
  tanggalKejadian: z.string().min(1),
  zonaWaktu: z.string().min(1),
  batasRekonstruksi: Waktu,
  tahap: z.array(Tahap).min(1),
  debrief: z.object({
    butir: z.array(Butir),
    lapisan: z.array(z.string()),
    pertanyaanDiskusi: z.array(z.string()),
  }),
  lapisanPeta: z.array(LapisanPeta),
  konflikSumber: z.array(z.object({ hal: z.string(), versi: z.array(z.string()), dipakai: z.string() })),
  atribusiPeta: z.array(z.string()),
});

export type Sumber = z.infer<typeof Sumber>;
export type Butir = z.infer<typeof Butir>;
export type Pilihan = z.infer<typeof Pilihan>;
export type LapisanPeta = z.infer<typeof LapisanPeta>;
export type Tahap = z.infer<typeof Tahap>;
export type Skenario = z.infer<typeof Skenario>;
