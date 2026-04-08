import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      "/v2": "http://localhost:4002",
      "/oauth": "http://localhost:4002",
      "/__scenario": "http://localhost:4002",
      "/__reset": "http://localhost:4002",
    },
  },
  build: {
    outDir: "dist",
  },
});
