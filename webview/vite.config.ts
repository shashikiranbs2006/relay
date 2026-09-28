import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const isWebDemo = mode === "demo" || process.env.BUILD_TARGET === "web";

  return {
    plugins: [react()],
    base: "./",
    build: isWebDemo
      ? {
          outDir: path.resolve(__dirname, "../dist-demo"),
          emptyOutDir: true,
        }
      : {
          outDir: path.resolve(__dirname, "../dist/webview"),
          emptyOutDir: true,
          rollupOptions: {
            output: {
              entryFileNames: "main.js",
              assetFileNames: "main.[ext]",
              chunkFileNames: "[name].js",
            },
          },
        },
  };
});
