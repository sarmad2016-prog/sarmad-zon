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
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      external: ["@napi-rs/canvas"],
      output: {
        entryFileNames: "open-file-viewer.js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: (asset) => asset.name?.endsWith(".css")
          ? "open-file-viewer.css"
          : "assets/[name]-[hash][extname]"
      }
    }
  }
});