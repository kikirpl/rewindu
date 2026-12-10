import { pathToFileURL } from "node:url";
import { perintahSkenario, type Perintah } from "./skenario.js";

// Dispatcher tipis: tiap modul (skenario, magma, kode akses) menyumbang tabelnya ke sini.
export const tabelPerintah: Record<string, Perintah> = {
  ...perintahSkenario,
};

export async function jalankan(argv: string[], tulis: (s: string) => void = console.log): Promise<number> {
  const [nama, ...sisa] = argv;
  const p = nama ? tabelPerintah[nama] : undefined;
  if (!p) {
    tulis(`Perintah tidak dikenal. Tersedia: ${Object.keys(tabelPerintah).join(", ")}`);
    return 1;
  }
  return p(sisa, tulis);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  jalankan(process.argv.slice(2)).then(
    (kode) => process.exit(kode),
    (e) => {
      console.error(e instanceof Error ? e.message : e);
      process.exit(1);
    },
  );
}
