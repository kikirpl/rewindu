import { Skenario, type Butir } from "@rewindu/shared";
import { kontenTahap } from "./filter.js";

export type HasilValidasi = { ok: true; skenario: Skenario } | { ok: false; galat: string[] };

/** Skema zod + aturan tambahan plan.md "Filter diketahui-pada". Pesan galat Bahasa Indonesia. */
export function validasiSkenario(input: unknown): HasilValidasi {
  const p = Skenario.safeParse(input);
  if (!p.success) {
    return {
      ok: false,
      galat: p.error.issues.map((e) => `Skema tidak valid di ${e.path.join(".") || "(akar)"}: ${e.message}`),
    };
  }
  const s = p.data;
  const galat: string[] = [];
  const batas = Date.parse(s.batasRekonstruksi);
  const idLapisan = new Set(s.lapisanPeta.map((l) => l.id));

  s.lapisanPeta.forEach((l, k) => {
    if ((l.jenis === "garis" || l.jenis === "poligon" || l.jenis === "kolom") && !l.ilustrasi) {
      galat.push(
        `lapisanPeta[${k}].id "${l.id}": lapisan ${l.jenis} buatan aplikasi harus ilustrasi:true (geometri non-resmi wajib berlabel ilustrasi)`,
      );
    }
    if (l.jenis === "wms" && !l.wms) galat.push(`lapisanPeta[${k}].id "${l.id}": lapisan wms wajib punya field wms`);
  });

  /** Aturan laporan berperiode (Prinsip III, Konstitusi 1.1.0): berlaku di tahap.butir, tahap.panduan, dan debrief.butir. */
  const cekPeriode = (b: Butir, lokasi: string) => {
    if (b.jenis === "peristiwa" && b.jenisWaktu === "periode" && !b.periode) {
      galat.push(`${lokasi}: peristiwa dengan jenisWaktu "periode" wajib punya periode (mulai dan selesai)`);
    }
    if (!b.periode) return;
    const selesai = Date.parse(b.periode.selesai);
    if (Date.parse(b.periode.mulai) > selesai) {
      galat.push(`${lokasi}: periode.mulai (${b.periode.mulai}) tidak boleh setelah periode.selesai (${b.periode.selesai})`);
    }
    if (Date.parse(b.diketahuiPada) < selesai) {
      galat.push(
        `${lokasi}: butir berperiode tidak mungkin diketahui sebelum periodenya selesai: diketahuiPada ${b.diketahuiPada} lebih awal dari akhir periode (${b.periode.selesai})`,
      );
    }
    if (b.jenis === "peristiwa" && b.waktuKejadian && Date.parse(b.waktuKejadian) < selesai) {
      galat.push(
        `${lokasi}: peristiwa berperiode harus memakai waktuKejadian = akhir periode (${b.periode.selesai}), bukan ${b.waktuKejadian}`,
      );
    }
  };

  s.tahap.forEach((t, i) => {
    for (const bagian of ["butir", "panduan"] as const) {
      t[bagian].forEach((b, j) => {
        const lokasi = `tahap[${i}].${bagian}[${j}].id "${b.id}"`;
        if (b.jenis === "terbit_kemudian") {
          galat.push(`${lokasi}: butir terbit_kemudian tidak boleh ada di dalam tahap (hanya di debrief)`);
        }
        cekPeriode(b, lokasi);
        if (b.jenis === "peristiwa") {
          if (!b.waktuKejadian) galat.push(`${lokasi}: peristiwa wajib punya waktuKejadian`);
          if (Date.parse(b.diketahuiPada) > batas) {
            galat.push(`${lokasi}: peristiwa diketahuiPada melewati batasRekonstruksi`);
          }
        }
      });
    }
    t.lapisan.forEach((id) => {
      if (!idLapisan.has(id)) galat.push(`tahap[${i}].lapisan: id "${id}" tidak ada di lapisanPeta`);
    });

    const bervoting = t.pertanyaan !== undefined || t.pilihan !== undefined || t.pilihanPerPeran !== undefined;
    if (bervoting) {
      const cek = (n: number, nama: string) => {
        if (n < 2 || n > 4) galat.push(`tahap[${i}].${nama}: jumlah pilihan harus 2 sampai 4, ditemukan ${n}`);
      };
      if (t.pilihan) cek(t.pilihan.length, "pilihan");
      if (t.pilihanPerPeran) for (const [peran, l] of Object.entries(t.pilihanPerPeran)) cek(l.length, `pilihanPerPeran.${peran}`);
      if (!t.pilihan && !t.pilihanPerPeran) galat.push(`tahap[${i}].pilihan: tahap bervoting wajib punya pilihan`);
      if (!kontenTahap(s, i).rekomendasi) {
        galat.push(`tahap[${i}]: tahap bervoting tidak punya rekomendasi yang berlaku pada waktu tahap`);
      }
    }
  });

  s.debrief.butir.forEach((b, j) => {
    cekPeriode(b, `debrief.butir[${j}].id "${b.id}"`);
    if (b.jenis === "peristiwa" && !b.waktuKejadian) {
      galat.push(`debrief.butir[${j}].id "${b.id}": peristiwa wajib punya waktuKejadian`);
    }
  });

  return galat.length ? { ok: false, galat } : { ok: true, skenario: s };
}
