import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves the app from /<repo>/ — set VITE_BASE to that path.
// Locally (and on Vercel) it stays "/".
const base = process.env.VITE_BASE || "/";

/** GitHub Pages: serve index.html for unknown paths + skip Jekyll */
function ghPagesFallback() {
  return {
    name: "gh-pages-fallback",
    closeBundle() {
      const dist = path.resolve(__dirname, "dist");
      const index = path.join(dist, "index.html");
      if (fs.existsSync(index)) {
        fs.copyFileSync(index, path.join(dist, "404.html"));
        fs.writeFileSync(path.join(dist, ".nojekyll"), "");
      }
    },
  };
}

export default defineConfig({
  base,
  server: {
    host: "::",
    port: 8080,
    hmr: { overlay: false },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Audio clips are fetched on demand, never precached.
        globIgnores: ["audio/**"],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      manifest: {
        name: "Lab English - تعلم إنجليزي المختبر",
        short_name: "Lab English",
        theme_color: "#1a1a1a",
        display: "standalone",
        lang: "ar",
        start_url: base,
        scope: base,
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
    ghPagesFallback(),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
