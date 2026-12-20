import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const ttsMapPath = process.argv[2] || path.resolve(root, "../../tts-map.tsv");
const labMapPath = process.argv[3] || path.resolve(root, "../../lab-map.tsv");

function readMap(file) {
  const rows = new Map();
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [num, value] = line.split("\t");
    if (!num || !value) continue;
    rows.set(num.trim(), value.trim());
  }
  return rows;
}

const tts = readMap(ttsMapPath);
const lab = readMap(labMapPath);

const clips = {};
const missingAudio = [];
for (const [num, key] of tts) {
  if (!lab.has(num)) { missingAudio.push(num); continue; }
  clips[key] = `${num}.mp3`;
}
const extraNumbers = [...lab.keys()].filter((n) => !tts.has(n));

const outDir = path.resolve(root, "public/assets/audio/clips");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify({ voice: "Gacrux", speed: 1, clips }, null, 0));

console.log("sentences:", tts.size, "clips mapped:", Object.keys(clips).length);
if (missingAudio.length) console.log("numbers with no audio:", missingAudio.length);
if (extraNumbers.length) console.log("audio numbers with no text:", extraNumbers.length);
console.log("manifest KB:", (fs.statSync(path.join(outDir, "manifest.json")).size / 1024).toFixed(0));
