# Lab English — منصة تعلم الإنجليزية لفني المختبرات

النسخة الكاملة (٢٢ قسم) من منصة Lab English، مبنية بـ React + TypeScript + Vite، ومنشورة على GitHub Pages من جذر الريبو.

- الموقع: https://mohamed742406.github.io/technical-lab-english-app/
- المصدر: مجلد app/
- الصوت: مقاطع Gacrux في assets/audio/clips/0001.mp3 … 1596.mp3، والمانيفست assets/audio/clips/manifest.json بيربط كل جملة برقم مقطعها. مفيش صوت من الجهاز خالص.

## البناء

cd app && npm install && VITE_BASE=/technical-lab-english-app/ npx vite build && cp -r dist/. ..

## الأصوات

- tts-map.tsv — رقم الجملة إلى مفتاح الجملة
- lab-map.tsv — رقم الجملة إلى ملف الصوت
- node app/scripts/audio-manifest.mjs tts-map.tsv lab-map.tsv
