import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import path from "node:path";

function horizonsStubPlugin() {
  const virtualId = "virtual:horizons-ai-readiness";
  const resolvedId = "\0" + virtualId;
  return {
    name: "horizons-stub",
    resolveId(id: string) {
      if (id === virtualId) return resolvedId;
    },
    load(id: string) {
      if (id === resolvedId) return "export const aiReadinessEnabled = false; export const publishedAt = new Date().toISOString();";
    },
  };
}

export default defineConfig({
  plugins: [horizonsStubPlugin(), reactRouter()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
