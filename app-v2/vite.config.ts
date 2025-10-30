import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// Vite config for app-v2 (Desktop app)
// This is completely separate from the root vite.config.ts
export default defineConfig(async () => ({
  root: path.resolve(__dirname),
  plugins: [react()],

  // Vite options tailored for Tauri development
  clearScreen: false,
  server: {
    port: 1422, // Different port from web app (1420)
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "../src"),
      "@shared/types": path.resolve(__dirname, "../src/types"),
      "@shared/services": path.resolve(__dirname, "../src/services"),
      "@shared/utils": path.resolve(__dirname, "../src/utils"),
      "@shared/hooks": path.resolve(__dirname, "../src/hooks"),
      "@shared/stores": path.resolve(__dirname, "../src/stores"),
    },
  },
}));

