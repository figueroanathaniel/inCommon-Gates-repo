import { academyRelease } from "./tools/release"
import { academyRpc } from "./server/almanac-http"
import path from "path"
const __dirname = import.meta.dirname
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// The Academy is a branch of inCommon's own site: a static build served at
// incommonspace.com/bazi/, beside inCommon on the same origin, so it reads
// the same sign in. It has no server. Every asset and route carries the base.
export default defineConfig({
  base: "/bazi/",
  plugins: [react(), academyRpc(), academyRelease()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@contracts": path.resolve(__dirname, "./contracts"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: { index: path.resolve(__dirname, "index.html"), current: path.resolve(__dirname, "src/lib/current-bridge.ts") },
      preserveEntrySignatures: "exports-only",
      output: {
        entryFileNames: chunk => chunk.name === "current" ? "current-signals.js" : "assets/[name]-[hash].js",
        // Third-party code that carries text no reader sees (Supabase's debug
        // messages hold em dashes) gets its own vendor- chunk, so inCommon's
        // bundle can hold every chunk of ours to the no-dash rule and pass
        // these by name.
        manualChunks: (id: string) => {
          if (id.includes("/node_modules/@supabase/")) return "vendor-supabase";
          // iztro's unused Markdown formatter and i18next's diagnostics are
          // third-party strings, not Academy reading copy.
          if (id.includes("/node_modules/iztro/") || id.includes("/node_modules/i18next/")) return "vendor-ziwei";
          return undefined;
        },
      },
    },
  },
});
