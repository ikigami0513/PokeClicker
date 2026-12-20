import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Relative addresses, so that the game also works from a subfolder
  base: "./",
  server: {
    // Bind to all network interfaces (0.0.0.0) for remote SSH/LAN access
    host: true,
    port: 5173,
    // Fail instead of silently switching ports so port forwarding stays predictable
    strictPort: true,
  },
  preview: {
    // IPv4, as expected by "adb reverse" when the game is installed on a phone over USB
    host: "127.0.0.1",
    // The save and the installed game are tied to this port: never change it silently
    port: 4173,
    strictPort: true,
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      // Enable the service worker in dev mode to test PWA behavior early
      devOptions: {
        enabled: true,
      },
      // Already matched by globPatterns below
      includeManifestIcons: false,
      workbox: {
        // Sprites and descriptions included: the installed game has no server to download
        // them from later
        // The font too, so that the installed game does not fall back to the system font offline
        globPatterns: ["**/*.{js,css,html,svg,png,webp,json,woff2}"],
      },
      manifest: {
        lang: "fr",
        name: "Poke Clicker",
        short_name: "PokeClicker",
        description: "Petit jeu de clic et de collection de Pokémon",
        theme_color: "#1d2540",
        background_color: "#1d2540",
        display: "standalone",
        orientation: "portrait",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            // Same image: its margins allow Android to crop it to any shape
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});
