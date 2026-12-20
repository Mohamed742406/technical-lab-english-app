/**
 * Builds the Gacrux audio inventory for the app.
 *
 *   node scripts/audio-inventory.mjs
 *
 * 1. Scans the app for every English text that can be spoken.
 * 2. Writes  audio-order.json  — the generation order (key, file, text).
 * 3. Writes  public/audio/manifest.json — only the clips that exist on disk,
 *    so the player falls back to the device voice until a clip is added.
 *
 * Clip keys must stay identical to src/lib/voice.ts (normalize + djb2).
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function normalizeForClip(text) {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[{}]/g, "")   // cloze markers: "Marshall {specimens}" -> "Marshall specimens"
    .replace(/\s+/g, " ")
    .trim();
}

function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function clipKey(text) {
  const norm = normalizeForClip(text).toLowerCase();
  const slug = norm.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return `${slug || "clip"}-${hash(norm)}`;
}

const files = [
  ...fs.readdirSync(path.join(root, "src/data")).map((f) => path.join(root, "src/data", f)),
  ...fs
    .readdirSync(path.join(root, "src/components"))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => path.join(root, "src/components", f)),
];

// Field names whose string value is spoken (see speakText call sites).
const KEYS = ["english", "word", "text", "en", "read", "reading", "example", "letter", "content"];

const arabic = /[\u0600-\u06FF]/;
const latin = /[A-Za-z]/;
const found = new Map(); // key -> { text, sources:Set }

function add(text, source) {
  const clean = normalizeForClip(text);
  if (!clean || clean.length > 600) return;
  if (arabic.test(clean) || !latin.test(clean)) return;
  const k = clipKey(clean);
  if (!found.has(k)) found.set(k, { text: clean, sources: new Set() });
  found.get(k).sources.add(path.relative(root, source));
}

const keyRe = new RegExp(`\\b(${KEYS.join("|")})\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`, "g");
const syllablesRe = /\bsyllables\s*:\s*\[([^\]]*)\]/g;

for (const file of files) {
  const src = fs.readFileSync(file, "utf8");
  let m;
  while ((m = keyRe.exec(src))) {
    const value = m[2].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    add(value, file);
  }
  while ((m = syllablesRe.exec(src))) {
    for (const part of m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(part[1], file);
  }
}

// Alphabet letters are spoken one by one on the foundation screen.
for (const l of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") add(l, path.join(root, "src/components/FoundationLearning.tsx"));

const audioDir = path.join(root, "public/audio");
fs.mkdirSync(audioDir, { recursive: true });

const existing = new Set(
  fs.existsSync(audioDir)
    ? fs.readdirSync(audioDir).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f))
    : []
);

const items = [...found.entries()]
  .map(([key, v]) => {
    const file = existing.has(`${key}.mp3`)
      ? `${key}.mp3`
      : existing.has(`${key}.wav`)
        ? `${key}.wav`
        : existing.has(`${key}.m4a`)
          ? `${key}.m4a`
          : null;
    return { key, file, text: v.text, sources: [...v.sources] };
  })
  .sort((a, b) => a.key.localeCompare(b.key));

const clips = {};
for (const it of items) if (it.file) clips[it.key] = it.file;

fs.writeFileSync(
  path.join(root, "audio-order.json"),
  JSON.stringify({ voice: "Gacrux", language: "en-US", pace: "natural (1.0)", count: items.length, items }, null, 2)
);
fs.writeFileSync(
  path.join(audioDir, "manifest.json"),
  JSON.stringify({ voice: "Gacrux", speed: 1, clips }, null, 2)
);

const missing = items.filter((i) => !i.file).length;
console.log(`texts: ${items.length}  clips present: ${items.length - missing}  still missing: ${missing}`);
console.log(`order written: audio-order.json (${(fs.statSync(path.join(root, "audio-order.json")).size / 1024).toFixed(0)} KB)`);
