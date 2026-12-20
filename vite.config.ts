import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: {
    // Bind to all network interfaces (0.0.0.0) for remote SSH/LAN access
    host: true,
    port: 5173,
    // Fail instead of silently switching ports so port forwarding stays predictable
    strictPort: true,
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      // Enable the service worker in dev mode to test PWA behavior early
      devOptions: {
        enabled: true,
      },
      manifest: {
        name: "Poke Clicker",
        short_name: "PokeClicker",
        description: "Minimalist Pokemon collection clicker game",
        theme_color: "#1a1c24",
        background_color: "#1a1c24",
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
        ],
      },
    }),
  ],
});
