import puppeteer from "puppeteer-core";
import fs from "node:fs";

export const BASE = process.env.APP_URL || "http://127.0.0.1:8099/technical-lab-english-app/";
export const OUT = process.env.OUT_DIR || "/downloads/tle";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
  return puppeteer.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--font-render-hinting=none", "--lang=ar"],
  });
}

export async function makePage(browser, { width, height, isMobile, skipOnboarding = true, log }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
  page.on("console", (m) => { if (m.type() === "error") log?.console.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => log?.errors.push(String(e).slice(0, 200)));
  page.on("response", (r) => {
    if (r.status() === 404) log?.http404.push(r.url().slice(0, 160));
    if (r.url().includes("/audio/")) log?.audio.push(`${r.status()} ${r.url().split("/audio/")[1]}`);
  });
  if (skipOnboarding) {
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem("lab-english-placement", "true");
      localStorage.setItem("lab-english-tour", "true");
      localStorage.setItem("lab-english-level", "beginner");
    });
  }
  return page;
}

const menuOpen = (page) => page.evaluate(() => !!document.querySelector('div[class*="max-h-[70vh]"]'));

/** Opens the section dropdown (never the trophy toggle) and picks a section. */
export async function openTab(page, label) {
  for (let i = 0; i < 5; i++) {
    if (!(await menuOpen(page))) {
      await page.evaluate(() => {
        const b = [...document.querySelectorAll("header button")].find((x) => x.className.includes("justify-between") && x.className.includes("w-full"));
        b?.click();
      });
      await sleep(400);
    }
    const ok = await page.evaluate((label) => {
      const menu = document.querySelector('div[class*="max-h-[70vh]"]');
      if (!menu) return false;
      const b = [...menu.querySelectorAll("button")].find((x) => (x.textContent || "").includes(label));
      if (b) { b.click(); return true; }
      return false;
    }, label);
    if (ok) { await sleep(900); return true; }
    await sleep(400);
  }
  throw new Error("tab not found: " + label);
}

export async function clickText(page, text) {
  return await page.evaluate((text) => {
    const norm = (s) => s.replace(/[أإآ]/g, "ا").replace(/\s+/g, " ").trim();
    const b = [...document.querySelectorAll("main button, main a, main [role=button]")].find((x) => norm(x.textContent || "").includes(norm(text)));
    if (b) { b.click(); return true; }
    return false;
  }, text);
}

export const TABS = [
  ["01-foundation", "من الأساس"],
  ["02-path", "مسار التعلم"],
  ["03-daily", "تحدي يومي"],
  ["04-grammar", "قواعد"],
  ["05-phonics", "الأصوات"],
  ["06-pronunciation", "تدريب النطق"],
  ["07-games", "ألعاب"],
  ["08-practice", "تمرين"],
  ["09-quiz", "اختبار"],
  ["10-writing", "كتابة"],
  ["11-repetition", "تكرار للحفظ"],
  ["12-vocab", "المفردات"],
  ["13-flashcards", "فلاش كارد"],
  ["14-conversations", "محادثات"],
  ["15-interactive", "تفاعلي"],
  ["16-stories", "قصص"],
  ["17-illustrated", "قصص مصورة"],
  ["18-numbers", "أرقام"],
  ["19-procedures", "إجراءات"],
  ["20-fillreport", "تقارير"],
  ["21-specs", "مواصفات"],
  ["22-progress", "تقدمي"],
];
