import puppeteer from "puppeteer-core";
import fs from "node:fs";

const URL = process.env.APP_URL || "http://127.0.0.1:8099/technical-lab-english-app/";
const OUT = process.env.OUT_DIR || "/downloads/tle";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { consoleErrors: [], pageErrors: [], http404: [], audioRequests: [], steps: [] };

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", "--font-render-hinting=none"],
});

async function makePage({ width, height, isMobile, skipOnboarding = true }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
  page.on("console", (m) => { if (m.type() === "error") report.consoleErrors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => report.pageErrors.push(String(e).slice(0, 200)));
  page.on("response", (r) => {
    if (r.status() === 404) report.http404.push(r.url().slice(0, 160));
    if (r.url().includes("/audio/")) report.audioRequests.push(`${r.status()} ${r.url().split("/audio/")[1]}`);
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

async function openTab(page, label) {
  for (let i = 0; i < 5; i++) {
    if (!(await menuOpen(page))) {
      await page.evaluate(() => {
        const b = [...document.querySelectorAll("button")].find((x) => x.querySelector("svg.lucide-chevron-down"));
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

async function clickText(page, text) {
  return await page.evaluate((text) => {
    const b = [...document.querySelectorAll("main button, main a")].find((x) => (x.textContent || "").includes(text));
    if (b) { b.click(); return true; }
    return false;
  }, text);
}

async function shot(page, name, full = false) {
  await page.screenshot({ path: `${OUT}/${name}.png` });
  if (full) await page.screenshot({ path: `/tmp/shots-full/${name}.png`, fullPage: true });
  report.steps.push(name);
}

// ── desktop + mobile: foundation tab (missed earlier) and deep pages ──
for (const mode of ["desktop", "mobile"]) {
  const vp = mode === "desktop" ? { width: 1280, height: 860 } : { width: 390, height: 844 };
  const page = await makePage({ ...vp, isMobile: mode === "mobile" });
  await page.goto(URL, { waitUntil: "networkidle2" });
  await sleep(1200);

  await openTab(page, "من الأساس");
  await shot(page, `${mode}-01-foundation`, true);
  report[`foundation_${mode}`] = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 200));

  await openTab(page, "الأصوات");
  await sleep(500);
  const openedLesson = await clickText(page, "الأصوات الأولى");
  await sleep(800);
  await shot(page, `${mode}-05b-phonics-lesson`, true);
  const before = await page.evaluate(() => window.__voice?.().spoken ?? -1);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("main button")].find((x) => x.querySelector("svg.lucide-volume2"));
    b?.click();
  });
  await sleep(1500);
  report[`voice_${mode}`] = { openedLesson, before, after: await page.evaluate(() => window.__voice?.()) };

  await openTab(page, "مسار التعلم");
  await sleep(500);
  const started = await clickText(page, "أبدأ الآن");
  await sleep(1000);
  await shot(page, `${mode}-02b-path-lesson`, true);
  report[`path_${mode}`] = { started, text: await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 200)) };

  await openTab(page, "قصص");
  await sleep(400);
  const storyOpen = await clickText(page, "Slump Test Procedure");
  await sleep(800);
  await shot(page, `${mode}-16b-story-open`, true);
  report[`story_${mode}`] = { storyOpen };

  await openTab(page, "محادثات");
  await sleep(400);
  const convOpen = await clickText(page, "Slump Test Discussion");
  await sleep(800);
  await shot(page, `${mode}-14b-conversation-open`, true);
  report[`conv_${mode}`] = { convOpen };

  // persistence: XP/progress survives reload
  await page.reload({ waitUntil: "networkidle2" });
  await sleep(900);
  report[`persist_${mode}`] = await page.evaluate(() => ({
    gamification: localStorage.getItem("lab-english-gamification")?.slice(0, 120),
    progress: localStorage.getItem("lab-english-progress")?.slice(0, 120),
    review: localStorage.getItem("lab-english-review")?.slice(0, 120),
  }));

  await page.close();
}

// ── fresh user onboarding ──
const fresh = await makePage({ width: 390, height: 844, isMobile: true, skipOnboarding: false });
await fresh.goto(URL, { waitUntil: "networkidle2" });
await sleep(1400);
await shot(fresh, "mobile-00-onboarding");
report.onboarding = await fresh.evaluate(() => document.body.innerText.slice(0, 500));
await fresh.close();

fs.writeFileSync(`${OUT}/report-deep.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2).slice(0, 4000));
await browser.close();
