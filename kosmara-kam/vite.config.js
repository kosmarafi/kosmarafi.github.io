import { defineConfig } from "vite";
import wasm from "vite-plugin-wasm";
import { fileURLToPath } from "node:url";
// Compila src/kam.js (Kamino Liquidity: vaults automáticos) en ../sdk/kz-kam.js; la web solo lo descarga al abrir uno.
export default defineConfig({
  plugins: [wasm()],
  define: { global: "globalThis", "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: { alias: { assert: fileURLToPath(new URL("./src/assert-shim.js", import.meta.url)) } },
  build: {
    target: "esnext",
    outDir: "../sdk",
    emptyOutDir: false,
    lib: { entry: "src/kam.js", formats: ["es"], fileName: () => "kz-kam.js" },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
