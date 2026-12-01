import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: resolve(__dirname, "../viewer-assets"),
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