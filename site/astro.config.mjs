import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import { origin, publicPages, socialImage } from "./src/lib/site.ts";

// Give social crawlers a fresh URL only when the image changes. The deployed
// server has no source tree, so compute these once at build time.
const versions = Object.fromEntries(publicPages().map((page) => {
  const { path } = socialImage(page);
  const bytes = readFileSync(new URL(`./public${path}`, import.meta.url));
  return [path, createHash("sha256").update(bytes).digest("hex").slice(0, 12)];
}));

// Astro renders every page on request, so the middleware can set headers and
// add the analytics tag from the runtime environment. The Node adapter's
// standalone server serves it all; Unkey sends traffic to PORT 8080.
export default defineConfig({
  site: origin,
  output: "server",
  adapter: node({ mode: "standalone" }),
  devToolbar: { enabled: false },
  markdown: { shikiConfig: { theme: "github-light-high-contrast" } },
  // Emit every asset, fonts included, as a file instead of a data: URL, so
  // the Content-Security-Policy can stay at font-src 'self'.
  vite: {
    build: { assetsInlineLimit: 0 },
    define: { "import.meta.env.CARD_VERSIONS": JSON.stringify(versions) },
  },
});
