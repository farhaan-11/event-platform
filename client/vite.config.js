import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// We add the /api proxy to the server in C1.4.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
