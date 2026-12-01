import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: resolve(here, "../viewer-assets"),
    emptyOutDir: true,
    target: "es2022",
    manifest: true,
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      external: ["@napi-rs/canvas"],
      output: {
        inlineDynamicImports: true,
        entryFileNames: "open-file-viewer.js",
        assetFileNames: (asset) => {
          if (asset.name?.endsWith(".css")) return "open-file-viewer.css";
          if (asset.name?.endsWith(".mjs")) return "pdf.worker.mjs";
          return "assets/[name][extname]";
        }
      }
    }
  }
});