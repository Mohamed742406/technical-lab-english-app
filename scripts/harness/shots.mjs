import fs from "node:fs";
import { launch, makePage, openTab, TABS, BASE, OUT, sleep } from "./lib.mjs";

const FULL = "/tmp/shots-full";
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(FULL, { recursive: true });

const mode = process.argv[2] || "desktop";
const log = { console: [], errors: [], http404: [], audio: [] };
const report = { mode, tabs: [] };

const browser = await launch();
const vp = mode === "desktop" ? { width: 1280, height: 860 } : { width: 390, height: 844 };
const page = await makePage(browser, { ...vp, isMobile: mode === "mobile", log });
await page.goto(BASE, { waitUntil: "networkidle2", timeout: 60000 });
await sleep(1500);

for (const [slug, label] of TABS) {
  try {
    await openTab(page, label);
    await sleep(700);
    const info = await page.evaluate(() => {
      const main = document.querySelector("main");
      const wide = [...document.querySelectorAll("main *")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > window.innerWidth + 2 && !["auto", "scroll"].includes(getComputedStyle(el).overflowX);
      }).length;
      return {
        heading: (main?.innerText || "").split("\n").filter(Boolean).slice(0, 2).join(" / "),
        textLen: (main?.innerText || "").length,
        buttons: document.querySelectorAll("main button").length,
        wide,
        pageOverflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        headerHeight: Math.round(document.querySelector("header")?.getBoundingClientRect().height || 0),
      };
    });
    await page.screenshot({ path: `${OUT}/${mode}-${slug}.png` });
    await page.screenshot({ path: `${FULL}/${mode}-${slug}.png`, fullPage: true });
    report.tabs.push({ label, slug, ...info });
  } catch (e) {
    report.tabs.push({ label, slug, error: String(e).slice(0, 160) });
  }
}

fs.writeFileSync(`${OUT}/report-${mode}.json`, JSON.stringify({ report, log }, null, 2));
console.log(JSON.stringify({ mode, tabs: report.tabs, log }, null, 2).slice(0, 6000));
await browser.close();
