import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves the site at https://<owner>.github.io/<repo>/, so assets live under /<repo>/.
const base = process.env.BASE_PATH ?? "/cc_tobidasu/";

export default defineConfig({
  base,
  worker: { format: "es" },
  optimizeDeps: { exclude: ["chibi-runtime"] },
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.png", "icons/*.svg"],
      manifest: {
        name: "なりきりとびだすえほん",
        short_name: "とびだすえほん",
        description: "じぶんでかいたキャラクターが しゅじんこうになる とびだすえほん",
        lang: "ja",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#fff8f5",
        theme_color: "#eb6101",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // The app shell and the speech runtimes are kept for offline use. The model files are not precached:
        // chibi-runtime keeps them in Cache Storage itself the first time they are read.
        globPatterns: ["**/*.{js,css,html,png,svg,webp,wasm,webmanifest}"],
        globIgnores: ["models/**"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ],
});
