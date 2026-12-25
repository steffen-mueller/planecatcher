import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Fester Port, weil er zur Redirect-URL im Google-OAuth-Client passen muss.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "Planecatcher",
        short_name: "Planecatcher",
        description: "Flugzeuge entdecken und sammeln",
        lang: "de",
        start_url: "/",
        display: "standalone",
        background_color: "#082f49",
        theme_color: "#082f49",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // API und Login müssen immer zum Server, nie in den App-Cache.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
});
