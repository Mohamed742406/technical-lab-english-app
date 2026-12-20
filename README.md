# Lab English — منصة تعلم الإنجليزية لفني المختبرات

نسخة كاملة (٢٢ قسم) من منصة Lab English، مبنية بـ React + TypeScript + Vite، ومجهزة للنشر على GitHub Pages.

- **الموقع المنشور:** https://mohamed742406.github.io/technical-lab-english-app/
- **الصوت:** ملفات Gacrux في `public/audio/` مع مانيفست `public/audio/manifest.json`. أي جملة ليها كليب بتتقرأ بصوت Gacrux، ولو الكليب لسه ماوصلش بترجع لصوت الجهاز.
- **توليد الأصوات:** `node scripts/audio-inventory.mjs` بيبني `audio-order.json` (كل الجمل اللي محتاجة كليب + الـkey بتاع كل جملة) وبيحدّث المانيفست بالكليب الموجود فعلًا.

## التشغيل

```bash
npm install
npm run dev
```

## النشر (GitHub Pages)

الموقع المبني في مجلد `docs/`:

```bash
VITE_BASE=/technical-lab-english-app/ npx vite build
rm -rf docs && cp -r dist docs
```

Pages مضبوط على `main` / `docs`.
