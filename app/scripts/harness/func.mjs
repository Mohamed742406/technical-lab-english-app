import fs from "node:fs";
import { launch, makePage, openTab, clickText, BASE, OUT, sleep } from "./lib.mjs";

const log = { console: [], errors: [], http404: [], audio: [] };
const res = {};
const browser = await launch();
const page = await makePage(browser, { width: 390, height: 844, isMobile: true, log });
await page.goto(BASE, { waitUntil: "networkidle2" });
await sleep(1200);

const ls = () => page.evaluate(() => ({
  xp: JSON.parse(localStorage.getItem("lab-english-gamification") || "{}").xp ?? null,
  mastered: (JSON.parse(localStorage.getItem("lab-english-progress") || "{}").masteredWords || []).length,
  review: Object.keys(JSON.parse(localStorage.getItem("lab-english-review") || "{}")).length,
  quiz: (JSON.parse(localStorage.getItem("lab-english-progress") || "{}").quizHistory || []).length,
  phonics: Object.keys(JSON.parse(localStorage.getItem("lab-english-phonics-progress") || "{}")).length,
}));

res.start = await ls();

// 1) Learning path: start the first lesson and advance
await openTab(page, "مسار التعلم");
await sleep(400);
res.pathStart = await clickText(page, "ابدأ الآن");
await sleep(1200);
res.pathOpened = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 250));
// try to advance a few steps
for (let i = 0; i < 6; i++) {
  const advanced = await clickText(page, "التالي") || await clickText(page, "تحقق") || await clickText(page, "متابعة") || await clickText(page, "إظهار الإجابة");
  if (!advanced) break;
  await sleep(700);
}
await page.screenshot({ path: `${OUT}/func-path-lesson.png` });
res.afterPath = await ls();

// 2) Phonics: open lesson, play a sound
await openTab(page, "الأصوات");
await sleep(400);
await clickText(page, "الأصوات الأولى");
await sleep(700);
const before = await page.evaluate(() => window.__voice?.().spoken ?? -1);
await page.evaluate(() => {
  const b = [...document.querySelectorAll("main button")].find((x) => x.querySelector("svg.lucide-volume2"));
  b?.click();
});
await sleep(1200);
res.voice = { before, after: await page.evaluate(() => window.__voice?.()) };
await page.screenshot({ path: `${OUT}/func-phonics.png` });

// 3) Quiz: start and answer
await openTab(page, "اختبار");
await sleep(400);
res.quizStart = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 300));
await clickText(page, "اختبارات التربة");
await sleep(900);
const quizText = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 200));
res.quizOpened = quizText;
// answer: click first option button a few times
for (let i = 0; i < 4; i++) {
  const clicked = await page.evaluate(() => {
    const btns = [...document.querySelectorAll("main button")].filter((b) => b.className.includes("justify-start") || b.className.includes("text-right") || b.className.includes("w-full"));
    const target = btns.find((b) => b.offsetParent !== null);
    if (target) { target.click(); return (target.textContent || "").slice(0, 40); }
    return null;
  });
  if (!clicked) break;
  await sleep(500);
  await clickText(page, "التالي") || await clickText(page, "السؤال التالي");
  await sleep(500);
}
await page.screenshot({ path: `${OUT}/func-quiz.png` });
res.afterQuiz = await ls();

// 4) Flashcards
await openTab(page, "فلاش كارد");
await sleep(500);
await page.evaluate(() => document.querySelector("main .cursor-pointer, main [class*=card]")?.click());
await sleep(500);
await clickText(page, "أعرفها") || await clickText(page, "بعرفها") || await clickText(page, "أعرف");
await sleep(600);
await page.screenshot({ path: `${OUT}/func-flashcards.png` });
res.afterFlashcards = await ls();

// 5) Writing practice
await openTab(page, "كتابة");
await sleep(400);
await clickText(page, "سهل") || await clickText(page, "مبتدئ") || await clickText(page, "ابدأ");
await sleep(800);
res.writing = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 200));
await page.screenshot({ path: `${OUT}/func-writing.png` });

// 6) Games
await openTab(page, "ألعاب");
await sleep(400);
await page.evaluate(() => document.querySelector("main button")?.click());
await sleep(900);
res.games = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 200));
await page.screenshot({ path: `${OUT}/func-games.png` });

// 7) Numbers
await openTab(page, "أرقام");
await sleep(400);
await page.evaluate(() => {
  const b = [...document.querySelectorAll("main button")].find((x) => x.querySelector("svg.lucide-volume2"));
  b?.click();
});
await sleep(800);
res.numbers = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 160));
await page.screenshot({ path: `${OUT}/func-numbers.png` });

// 8) Daily challenge
await openTab(page, "تحدي يومي");
await sleep(600);
res.daily = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 300));
await page.screenshot({ path: `${OUT}/func-daily.png` });

// 9) Progress dashboard after activity
await openTab(page, "تقدمي");
await sleep(800);
res.progress = await page.evaluate(() => document.querySelector("main")?.innerText.slice(0, 500));
await page.screenshot({ path: `${OUT}/func-progress.png` });

// 10) Persistence across reload
await page.reload({ waitUntil: "networkidle2" });
await sleep(1000);
res.afterReload = await ls();
res.voiceAfterReload = await page.evaluate(() => window.__voice?.());

fs.writeFileSync(`${OUT}/report-func.json`, JSON.stringify({ res, log }, null, 2));
console.log(JSON.stringify({ res, log }, null, 2).slice(0, 5000));
await browser.close();
