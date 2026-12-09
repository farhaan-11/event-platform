import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development we send every /api request to the Express server.
    // So the browser sees one address, just like in production (D23).
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
