import { bindings, defineConfig } from "cf/config";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  worker: {
    name: "planecatcher",
    entrypoint: "worker/index.ts",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    assets: {
      notFoundHandling: "single-page-application",
      // Ohne diese Zeile bekäme der Google-Rücksprung auf /api/auth/callback die index.html.
      runWorkerFirst: ["/api/*"],
    },
    env: {
      // Die ID steht in package.json, weil auch die Migrations-Skripte sie brauchen.
      DB: bindings.d1({ name: "planecatcher", id: pkg.config.d1 }),
      BETTER_AUTH_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GOOGLE_CLIENT_SECRET: bindings.secret(),
    },
  },
});
