import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  base: "/erase-bg/",
  plugins: [react(), tailwindcss()],
  // The library and its ONNX Runtime files live in the repository root.
  server: { fs: { allow: [".."] } },
});
