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
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      external: ["@napi-rs/canvas"],
      output: {
        entryFileNames: "open-file-viewer.js",
        chunkFileNames: "[name].js",
        assetFileNames: (asset) => {
          if (asset.name?.endsWith(".css")) return "open-file-viewer.css";
          if (asset.name?.endsWith(".mjs")) return "[name].mjs";
          return "assets/[name][extname]";
        },
        manualChunks(id) {
          if (id.includes("node_modules/@open-file-viewer/core/dist/index")) return "viewer-office";
          if (id.includes("node_modules/docx-preview")) return "viewer-office";
          if (id.includes("node_modules/pdfjs-dist")) return "viewer-pdf";
        }
      }
    }
  }
});
