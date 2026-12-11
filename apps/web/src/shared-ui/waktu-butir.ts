import { formatWaktu, type Butir } from "@rewindu/shared";
import { labelJenisWaktu } from "./label-waktu.js";

/**
 * Teks waktu butir di zona skenario, dengan jenis waktunya dan `catatanWaktu` di sampingnya
 * (Prinsip I dan III), mis. "kejadian 4 Des 2021, 14.50 WIB · terbit 4 Des 2021, 15.20 WIB (perkiraan: …)".
 * Satu sumber untuk layar fasilitator dan ponsel peserta. Waktu terbit (`diketahuiPada`) selalu tampil
 * untuk butir `terbit` dan `terbit_kemudian` (US1 #5); untuk `kejadian`/`periode` tampil bila berbeda.
 */
export function teksWaktuButir(b: Butir, zona: string): string {
  const f = (iso: string) => formatWaktu(iso, zona);
  const terbit = `terbit ${f(b.diketahuiPada)}`;
  let teks: string;
  if (b.jenisWaktu === "periode") {
    const rentang = b.periode ? ` ${f(b.periode.mulai)} – ${f(b.periode.selesai)}` : "";
    const sama = b.periode !== undefined && b.periode.selesai === b.diketahuiPada;
    teks = `${labelJenisWaktu("periode")}${rentang}${sama ? "" : ` · ${terbit}`}`;
  } else if (b.jenisWaktu === "kejadian") {
    const kejadian = b.waktuKejadian ?? b.diketahuiPada;
    teks = `${labelJenisWaktu("kejadian")} ${f(kejadian)}${kejadian === b.diketahuiPada ? "" : ` · ${terbit}`}`;
  } else {
    teks = terbit;
  }
  return b.catatanWaktu ? `${teks} (${b.catatanWaktu})` : teks;
}
