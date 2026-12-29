import { defineConfig } from "vite";
import wasm from "vite-plugin-wasm";
// Compila src/kam.js (Kamino Liquidity: vaults automáticos) en ../sdk/kz-kam.js; la web solo lo descarga al abrir uno.
export default defineConfig({
  plugins: [wasm()],
  define: { global: "globalThis", "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    target: "esnext",
    outDir: "../sdk",
    emptyOutDir: false,
    lib: { entry: "src/kam.js", formats: ["es"], fileName: () => "kz-kam.js" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
