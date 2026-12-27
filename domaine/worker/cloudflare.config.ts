import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "domaine-ai-render",
    entrypoint,
    compatibilityDate: "2026-12-27",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      AI: bindings.ai({
        dev: { remote: true },
      }),
    },
  },
});
