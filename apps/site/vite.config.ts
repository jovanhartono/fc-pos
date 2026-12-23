import { existsSync } from "node:fs";
import path from "node:path";

import { withPayload } from "@payloadcms/tanstack-start";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import rsc from "@vitejs/plugin-rsc";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

// Vercel sets these itself; a laptop keeps them in apps/site/.env.
const envFile = path.resolve(import.meta.dirname, ".env");
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

// A laptop without apps/site/.env still starts with the rest of `bun run dev`.
const posApiUrl =
  process.env.POS_API_URL ??
  (process.env.VERCEL ? undefined : "http://localhost:8000");
if (!posApiUrl) {
  throw new Error("POS_API_URL is required");
}
const noindex = { headers: { "X-Robots-Tag": "noindex, nofollow" } };
const beforeAndAfterSection = { redirect: "/#work" };

export default defineConfig(
  withPayload(
    ({ pluginOptions }) => ({
      resolve: {
        alias: { "@": path.resolve(import.meta.dirname, "src") },
      },
      plugins: [
        tailwindcss(),
        rsc(pluginOptions.rsc),
        tanstackStart(pluginOptions.tanstackStart),
        viteReact(pluginOptions.react),
        nitro({
          ...pluginOptions.nitro,
          // On Vercel this becomes an edge rewrite, so a visitor's browser only talks to this address.
          routeRules: {
            "/api/**": { proxy: `${posApiUrl}/api/**` },
            "/admin/**": noindex,
            "/cms-api/**": noindex,
            // The old site's Service links on Google, and menu buttons saved in Payload.
            "/before-and-after": beforeAndAfterSection,
            "/services/**": beforeAndAfterSection,
          },
        }),
      ],
      server: { port: 3000 },
    }),
    {
      payloadConfigPath: path.resolve(
        import.meta.dirname,
        "src/payload.config.ts"
      ),
    }
  )
);
