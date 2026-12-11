import { Skenario, Peran, labelZona, type Butir } from "@rewindu/shared";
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

  try {
    labelZona(s.zonaWaktu);
  } catch {
    galat.push(`zonaWaktu "${s.zonaWaktu}" tidak dikenal (hanya Asia/Jakarta, Asia/Pontianak, Asia/Makassar, Asia/Jayapura)`);
  }

  const idButir = new Set<string>();
  const cekButir = (b: Butir, lokasi: string) => {
    if (idButir.has(b.id)) galat.push(`${lokasi}: id butir "${b.id}" ganda (id harus unik di seluruh skenario)`);
    idButir.add(b.id);
    if (b.waktuKejadian && Date.parse(b.waktuKejadian) > Date.parse(b.diketahuiPada)) {
      galat.push(
        `${lokasi}: waktuKejadian (${b.waktuKejadian}) tidak boleh setelah diketahuiPada (${b.diketahuiPada}); informasi tidak bisa diketahui sebelum kejadian`,
      );
    }
  };
  const cekIdPilihan = (l: { id: string }[], lokasi: string) => {
    const lihat = new Set<string>();
    for (const p of l) {
      if (lihat.has(p.id)) galat.push(`${lokasi}: id pilihan "${p.id}" ganda`);
      lihat.add(p.id);
    }
  };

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
    if (b.jenisWaktu === "periode" && !b.periode) {
      galat.push(`${lokasi}: butir ${b.jenis} dengan jenisWaktu "periode" wajib punya periode (mulai dan selesai)`);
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
    // T06d (m3): waktu tahap tidak menurun; replay maju terus dan "diketahui pada" bergantung pada urutan ini.
    if (i > 0 && Date.parse(t.waktu) < Date.parse(s.tahap[i - 1]!.waktu)) {
      galat.push(`tahap[${i}].waktu (${t.waktu}) lebih awal dari tahap[${i - 1}].waktu (${s.tahap[i - 1]!.waktu}); urutan waktu tahap tidak boleh menurun`);
    }
    for (const bagian of ["butir", "panduan"] as const) {
      t[bagian].forEach((b, j) => {
        const lokasi = `tahap[${i}].${bagian}[${j}].id "${b.id}"`;
        if (b.jenis === "terbit_kemudian") {
          galat.push(`${lokasi}: butir terbit_kemudian tidak boleh ada di dalam tahap (hanya di debrief)`);
        }
        cekPeriode(b, lokasi);
        cekButir(b, lokasi);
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
    if (bervoting && i === 0) {
      galat.push(`tahap[0]: tahap 0 adalah pembuka tanpa voting; hapus pertanyaan, pilihan, dan pilihanPerPeran dari tahap[0] (voting mulai dari tahap[1])`);
    }
    if (bervoting) {
      const cek = (n: number, nama: string) => {
        if (n < 2 || n > 4) galat.push(`tahap[${i}].${nama}: jumlah pilihan harus 2 sampai 4, ditemukan ${n}`);
      };
      if (t.pilihan) {
        cek(t.pilihan.length, "pilihan");
        cekIdPilihan(t.pilihan, `tahap[${i}].pilihan`);
      }
      if (t.pilihanPerPeran) {
        const idTahap = t.pilihan ? new Set(t.pilihan.map((p) => p.id)) : undefined;
        for (const [peran, l] of Object.entries(t.pilihanPerPeran)) {
          const lok = `tahap[${i}].pilihanPerPeran.${peran}`;
          cek(l.length, `pilihanPerPeran.${peran}`);
          cekIdPilihan(l, lok);
          if (!Peran.safeParse(peran).success) {
            galat.push(`${lok}: kunci "${peran}" bukan nilai enum Peran (${Peran.options.join(", ")})`);
          }
          if (idTahap) {
            for (const p of l) {
              if (!idTahap.has(p.id)) galat.push(`${lok}: id pilihan "${p.id}" tidak ada di pilihan tahap`);
            }
          }
        }
      }
      if (!t.pilihan && !t.pilihanPerPeran) galat.push(`tahap[${i}].pilihan: tahap bervoting wajib punya pilihan`);
      if (!kontenTahap(s, i).rekomendasi) {
        galat.push(`tahap[${i}]: tahap bervoting tidak punya rekomendasi yang berlaku pada waktu tahap`);
      }
    }
  });

  s.debrief.lapisan.forEach((id) => {
    if (!idLapisan.has(id)) galat.push(`debrief.lapisan: id "${id}" tidak ada di lapisanPeta`);
  });

  s.debrief.butir.forEach((b, j) => {
    cekPeriode(b, `debrief.butir[${j}].id "${b.id}"`);
    cekButir(b, `debrief.butir[${j}].id "${b.id}"`);
    if (b.jenis === "peristiwa" && !b.waktuKejadian) {
      galat.push(`debrief.butir[${j}].id "${b.id}": peristiwa wajib punya waktuKejadian`);
    }
  });

  return galat.length ? { ok: false, galat } : { ok: true, skenario: s };
}
