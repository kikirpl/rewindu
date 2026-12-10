import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Multi-page: root = apps/web, keluaran ke apps/web/dist (dibaca server di akar dist).
// Sekarang hanya j.html (peserta). TODO T11b: tambahkan `fasil: fileURLToPath(new URL("./fasil.html", import.meta.url))` ke input.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: { j: fileURLToPath(new URL("./j.html", import.meta.url)) },
    },
  },
});
