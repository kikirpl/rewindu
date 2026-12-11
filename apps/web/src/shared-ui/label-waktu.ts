import type { Butir } from "@rewindu/shared";

/** Label jenis waktu untuk pembaca (Konstitusi Prinsip I): jangan menampilkan nilai teknis. */
export function labelJenisWaktu(jenis: Butir["jenisWaktu"]): string {
  switch (jenis) {
    case "terbit": return "terbit";
    case "kejadian": return "kejadian";
    case "periode": return "periode laporan";
  }
}
