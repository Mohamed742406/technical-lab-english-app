# Lab English — منصة تعلم الإنجليزية لفني المختبرات

النسخة الكاملة (٢٢ قسم) من منصة Lab English، مبنية بـ React + TypeScript + Vite، ومنشورة على GitHub Pages من جذر الريبو.

- **الموقع:** https://mohamed742406.github.io/technical-lab-english-app/
- **المصدر:** مجلد `app/`
- **البناء:** من داخل `app/`

```bash
cd app
npm install
VITE_BASE=/technical-lab-english-app/ npx vite build
cp -r dist/. ..
```

- **الصوت (Gacrux):** الكليبات في `audio/` والمانيفست `audio/manifest.json`. أي جملة ليها كليب بتتقرأ بصوت Gacrux، ولو الكليب لسه ماوصلش بترجع لصوت الجهاز.
- **قائمة الأصوات:** `audio-order.json` (كل الجمل + الـkey) — يتولّد بـ `node app/scripts/audio-inventory.mjs`.
