import puppeteer from "puppeteer-core";
import fs from "node:fs";

const OUT = "/downloads/tle";
const TABS = [
  ["01-foundation", "التعلم من الأساس"],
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

const pages = TABS.map(([slug, label], i) => {
  const d = fs.readFileSync(`${OUT}/desktop-${slug}.png`).toString("base64");
  const m = fs.readFileSync(`${OUT}/mobile-${slug}.png`).toString("base64");
  return `<section class="page">
    <h2>${i + 1}. ${label}</h2>
    <div class="row">
      <figure><figcaption>كمبيوتر 1280</figcaption><img src="data:image/png;base64,${d}"></figure>
      <figure><figcaption>موبايل 390</figcaption><img src="data:image/png;base64,${m}"></figure>
    </div>
  </section>`;
});

const extra = [
  ["mobile-00-onboarding", "أول مرة يفتح: اختبار تحديد المستوى"],
  ["func-path-lesson", "داخل درس في مسار التعلم"],
  ["func-phonics", "درس أصوات مفتوح"],
  ["func-quiz", "اختبار شغال — سؤال 1 من 27"],
  ["func-games", "لعبة الذاكرة"],
  ["func-progress", "لوحة التقدم بعد النشاط"],
].map(([slug, label]) => {
  const f = `${OUT}/${slug}.png`;
  if (!fs.existsSync(f)) return "";
  const m = fs.readFileSync(f).toString("base64");
  return `<section class="page"><h2>${label}</h2><div class="row"><figure><figcaption>موبايل 390</figcaption><img src="data:image/png;base64,${m}"></figure></div></section>`;
}).join("\n");

const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family: system-ui, sans-serif; margin: 0; }
  .page { page-break-after: always; }
  h2 { font-size: 15pt; margin: 0 0 6mm; color: #1a1a1a; }
  .row { display: flex; gap: 8mm; align-items: flex-start; }
  figure { margin: 0; flex: 1; }
  figcaption { font-size: 9pt; color: #666; margin-bottom: 2mm; }
  .row { height: 150mm; }
  figure { display: flex; flex-direction: column; height: 150mm; }
  img { max-height: 143mm; max-width: 100%; width: auto; object-fit: contain; border: 1px solid #ddd; border-radius: 3mm; }
</style></head><body>
<section class="page" style="display:flex;flex-direction:column;justify-content:center;align-items:center;height:170mm">
  <h1 style="font-size:28pt;margin:0">Lab English — النسخة الجديدة على جيت هوب</h1>
  <p style="font-size:14pt;color:#555">٢٢ قسم كاملة — مراجعة الشكل على الكمبيوتر والموبايل</p>
  <p style="font-size:11pt;color:#888">technical-lab-english.vercel.app ← نسخة جيت هوب</p>
</section>
${pages.join("\n")}
${extra}
</body></html>`;

fs.writeFileSync("/tmp/harness/sheet.html", html);
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"] });
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.pdf({ path: `${OUT}/Lab-English-all-sections.pdf`, format: "A4", landscape: true, printBackground: true, margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" } });
await browser.close();
const st = fs.statSync(`${OUT}/Lab-English-all-sections.pdf`);
console.log("pdf", (st.size / 1024 / 1024).toFixed(2), "MB");
