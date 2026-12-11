import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Multi-page: root = apps/web, keluaran ke apps/web/dist (dibaca server di akar dist).
// j.html (ponsel peserta, tanpa MapLibre) dan fasil.html (layar fasilitator + peta 3D) dibundel terpisah,
// jadi MapLibre hanya masuk bundle fasil.
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        j: fileURLToPath(new URL("./j.html", import.meta.url)),
        fasil: fileURLToPath(new URL("./fasil.html", import.meta.url)),
      },
    },
  },
});
