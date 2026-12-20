import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.argv[2] || "/tmp/tle/dist";
const BASE = process.argv[3] || "/technical-lab-english-app/";
const PORT = Number(process.argv[4] || 8099);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".webmanifest": "application/manifest+json" };

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (!p.startsWith(BASE)) { res.writeHead(404); return res.end("out of base"); }
  let rel = p.slice(BASE.length);
  let file = path.join(ROOT, rel);
  if (!rel || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, "index.html");
  const ext = path.extname(file);
  res.writeHead(200, { "content-type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log("serving", ROOT, "at", `http://127.0.0.1:${PORT}${BASE}`));
