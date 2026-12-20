// Render the checked-in assets with local artwork, fonts and Chrome. The
// production build and the deployed server don't need a browser.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chromium } from "playwright";
import { origin, publicPages, socialImage } from "../src/lib/site.ts";

const artwork = {
  cards: "public/contact-cards.webp",
  tag: "../web/public/keyring.webp",
  lock: "public/padlock.webp",
  workspace: "../.github/images/contacts-mobile.png",
};
const browser = await chromium.launch({ channel: "chrome" });
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await tab.goto(new URL("../og-image.html", import.meta.url).href);
  for (const page of publicPages()) {
    const image = socialImage(page);
    const file = "public" + image.path;
    const address = new URL(origin).host + page.path.replace(/\/$/, "");
    await tab.evaluate(async ({ page, src, address }) => {
      document.body.className = page.artwork;
      document.querySelector(".category span").textContent = page.section;
      document.querySelector("footer").textContent = address;
      document.querySelector("aside img").src = src;
      const h1 = document.querySelector("h1");
      h1.textContent = page.headline.replaceAll("-", "‑");
      h1.style.fontSize = "";
      await Promise.all([...document.images].map((img) => img.decode()));
      await document.fonts.ready;
      if ([...document.fonts].some((font) => font.status !== "loaded")) throw Error("Missing card font");

      // Fit both single long words and two-line guide titles in the left column.
      let size = parseFloat(getComputedStyle(h1).fontSize);
      while (h1.scrollWidth > h1.clientWidth || h1.offsetHeight > size * 2) {
        size -= 1;
        if (size < 56) throw Error("Headline too long: " + page.headline);
        h1.style.fontSize = size + "px";
      }
    }, { page, src: artwork[page.artwork], address });
    await mkdir(dirname(file), { recursive: true });
    await tab.screenshot({ path: file, quality: image.type === "image/jpeg" ? 94 : undefined });
    console.log(file);
  }

  // Use the same mark as the site header for bookmarks and home screens.
  await tab.setViewportSize({ width: 180, height: 180 });
  await tab.evaluate(async () => {
    const mark = document.querySelector(".brand img");
    document.body.className = "";
    document.body.replaceChildren(mark);
    mark.style.cssText = "width: 156px; height: 156px; margin: 12px";
    await mark.decode();
  });
  await tab.screenshot({ path: "public/apple-touch-icon.png" });
  await tab.setViewportSize({ width: 48, height: 48 });
  await tab.evaluate(() => {
    document.body.style.background = "transparent";
    document.querySelector("img").style.cssText = "width: 48px; height: 48px";
  });
  const png = await tab.screenshot({ omitBackground: true });
  // ICO directory with one 48px, 32-bit PNG starting at byte 22.
  const header = Buffer.from([0, 0, 1, 0, 1, 0, 48, 48, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
  header.writeUInt32LE(png.length, 14);
  await writeFile("public/favicon.ico", Buffer.concat([header, png]));
} finally {
  await browser.close();
}
