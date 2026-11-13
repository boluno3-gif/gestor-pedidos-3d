import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy: lo que empiece por /api se reenvía a la API (quitando el /api).
    // Así el navegador cree que todo viene del mismo sitio y no hay problemas de CORS.
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        rewrite: (ruta) => ruta.replace(/^\/api/, ""),
      },
    },
  },
});
