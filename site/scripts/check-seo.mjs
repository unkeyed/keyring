// Crawl the production build without client JavaScript. Map canonical URLs
// back to this server so the test never relies on the currently deployed site.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { chromium } from "playwright";
import { origin, sections } from "../src/lib/site.ts";

process.env.ASTRO_NODE_AUTOSTART = "disabled";
const { handler } = await import("../dist/server/entry.mjs");
const server = createServer(handler).listen(0, "127.0.0.1");
await once(server, "listening");
const local = `http://127.0.0.1:${server.address().port}`;
let browser;

async function get(path, type, agent = "Googlebot", encoding = "gzip") {
  const headers = { "User-Agent": agent, "Accept-Encoding": encoding };
  const response = await fetch(local + path, { redirect: "manual", headers });
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get("content-type")?.split(";")[0], type, path);
  assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex|nofollow|none/i, path);
  return response;
}

try {
  const robots = await (await get("/robots.txt", "text/plain")).text();
  assert.match(robots, /User-agent: \*\s+Allow: \/\s/);
  assert.doesNotMatch(robots, /^Disallow:[ \t]*\S/im);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
  const google = await get("/", "text/html");
  assert.equal(google.headers.get("content-encoding"), "gzip");
  assert.match(google.headers.get("vary"), /Accept-Encoding/i);
  const html = await google.text();
  assert.match(html, /<main\b[\s\S]*?<h1\b[^>]*>[^<]+/);
  assert.match(html, /<a [^>]*href="\/docs\/"/);
  for (const [bot, encoding] of [["OAI-SearchBot", "identity"], ["Twitterbot", "gzip;q=0"]]) {
    const plain = await get("/", "text/html", bot, encoding);
    assert.equal(plain.headers.get("content-encoding"), null);
    assert.equal(await plain.text(), html);
  }
  assert.equal((await fetch(local + "/healthz")).headers.get("x-robots-tag"), "noindex");
  for (const [from, to] of [["/docs", "/docs/"], ["/docs/agents/", "/docs/agents"]]) {
    const redirect = await fetch(local + from + "?ref=test", { redirect: "manual" });
    assert.equal(redirect.status, 301);
    assert.equal(redirect.headers.get("location"), to + "?ref=test");
  }

  browser = await chromium.launch({ channel: "chrome" });
  const tab = await browser.newPage({ javaScriptEnabled: false, userAgent: "Googlebot" });
  tab.setDefaultTimeout(5000);
  const xml = await (await get("/sitemap.xml", "application/xml")).text();
  const urls = await tab.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    return Array.from(doc.querySelectorAll("urlset > url > loc"), (loc) => loc.textContent);
  }, xml);
  const paths = ["/", "/docs/", ...sections.flatMap((s) => s.pages.map((id) => "/docs/" + id))];
  assert.deepEqual(urls.sort(), paths.map((path) => origin + path).sort());
  const index = await (await get("/llms.txt", "text/plain", "OAI-SearchBot")).text();
  const full = await (await get("/llms-full.txt", "text/plain")).text();
  const cards = new Set();
  const titles = new Set();
  const descriptions = new Set();
  const anchors = new Map();
  const links = new Set();

  for (const path of paths) {
    const url = origin + path;
    const response = await tab.goto(local + path);
    assert.equal(response.status(), 200, path);
    assert.equal(tab.url(), local + path);
    assert.doesNotMatch(response.headers()["x-robots-tag"] ?? "", /noindex|nofollow|none/i, path);
    assert.equal(await tab.locator("h1").count(), 1, path);
    anchors.set(path, new Set(await tab.locator("[id]").evaluateAll((els) => els.map((el) => el.id))));
    for (const href of await tab.locator("a[href]").evaluateAll((els) => els.map((el) => el.href))) {
      const link = new URL(href);
      if (link.origin === local || link.origin === origin) links.add(link.pathname + link.hash);
    }
    const meta = (name) => tab.locator(`head meta:is([name="${name}"],[property="${name}"])`).getAttribute("content");
    assert.equal(await tab.locator('link[rel="canonical"]').getAttribute("href"), url);
    assert.equal(await meta("og:url"), url);
    assert.match(await meta("robots"), /^index, follow, max-image-preview:large$/);
    const title = await tab.title();
    const description = await meta("description");
    assert.ok(title && description && !description.endsWith("…"), path);
    titles.add(title);
    descriptions.add(description);
    assert.equal(await meta("twitter:card"), "summary_large_image");
    for (const prefix of ["og", "twitter"]) {
      assert.equal(await meta(prefix + ":title"), title);
      assert.equal(await meta(prefix + ":description"), description);
    }

    const image = new URL(await meta("og:image"));
    assert.equal(image.origin, origin);
    assert.equal(await meta("twitter:image"), image.href);
    const alt = await meta("og:image:alt");
    assert.ok(alt, path);
    assert.equal(await meta("twitter:image:alt"), alt);
    const asset = await get(image.pathname + image.search, await meta("og:image:type"), "Twitterbot");
    const hash = createHash("sha256").update(new Uint8Array(await asset.arrayBuffer())).digest("hex");
    assert.equal(image.searchParams.get("v"), hash.slice(0, 12));
    cards.add(hash);
    const size = await tab.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, image.pathname + image.search);
    assert.deepEqual(size, [1200, 630], path);
    assert.deepEqual(size.map(String), [await meta("og:image:width"), await meta("og:image:height")]);

    const data = JSON.parse(await tab.locator('script[type="application/ld+json"]').textContent());
    assert.equal(data.url, url);
    assert.equal(data.image, image.href);
    assert.equal(data.mainEntity["@type"], path === "/" ? "SoftwareApplication" : path === "/docs/" ? "ItemList" : "TechArticle");
    if (path !== "/") assert.equal(data.breadcrumb.itemListElement.at(-1).item, url);
    const markdown = tab.locator('link[rel="alternate"][type="text/markdown"]');
    if (path.endsWith("/")) {
      assert.equal(await markdown.count(), 0);
    } else {
      assert.equal(await markdown.getAttribute("href"), url + ".md");
      assert.ok(index.includes(`(${url}.md)`), path);
      const doc = await get(path + ".md", "text/markdown", "OAI-SearchBot");
      assert.equal(doc.headers.get("link"), `<${url}>; rel="canonical"`);
      assert.ok(full.includes((await doc.text()).trim()), path);
    }
  }
  for (const set of [titles, descriptions, cards]) assert.equal(set.size, paths.length);
  for (const href of links) {
    const [path, hash] = href.split("#");
    if (anchors.has(path)) {
      if (hash) assert.ok(anchors.get(path).has(decodeURIComponent(hash)), href);
    } else {
      assert.equal((await fetch(local + path, { method: "HEAD", redirect: "manual" })).status, 200, href);
    }
  }
  for (const path of ["/missing", "/docs/missing", "/docs/missing.md"]) {
    assert.equal((await tab.goto(local + path)).status(), 404);
    assert.equal(await tab.locator('meta[name="robots"]').getAttribute("content"), "noindex");
    assert.equal(await tab.locator('link[rel="canonical"], meta[property="og:image"]').count(), 0);
  }
  console.log(`check-seo: ${paths.length} indexable pages, ${cards.size} unique cards, Markdown and error routes verified`);
} finally {
  await browser?.close();
  server.close();
}
