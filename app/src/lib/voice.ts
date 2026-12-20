/**
 * Gacrux voice player.
 *
 * Every spoken English line has a pre-generated clip under
 * `assets/audio/clips/<NNNN>.mp3` (voice: Gacrux, Gemini TTS).
 * `manifest.json` maps a stable text key to its clip number, produced by
 * `scripts/audio-manifest.mjs`. There is no device speech: if a text has no
 * clip the button simply stays silent (and `hasClip()` lets a screen hide it).
 */

const BASE = import.meta.env.BASE_URL;
export const AUDIO_DIR = `${BASE}assets/audio/clips/`;

export type VoiceManifest = {
  voice: string;
  speed?: number;
  clips: Record<string, string>;
};

let manifest: Record<string, string> | null = null;
let state: "idle" | "loading" | "ready" | "missing" = "idle";
const waiters: Array<() => void> = [];

/** Text actually spoken at runtime — used by the automated coverage check. */
export const spokenLog: string[] = [];
let missingLog: string[] = [];

export function normalizeForClip(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[{}]/g, "") // cloze markers: "Marshall {specimens}" -> "Marshall specimens"
    .replace(/\s+/g, " ")
    .trim();
}

/** djb2 — must match scripts/audio-inventory.mjs */
function hash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function clipKey(text: string): string {
  const norm = normalizeForClip(text).toLowerCase();
  const slug = norm
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${slug || "clip"}-${hash(norm)}`;
}

const listeners = new Set<() => void>();

/** Screens that hide a sound button when there is no clip subscribe here. */
export function subscribeVoice(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function finish() {
  while (waiters.length) waiters.pop()!();
  listeners.forEach((l) => l());
}

export function preloadVoice(): Promise<void> {
  if (state === "ready" || state === "missing") return Promise.resolve();
  if (state === "loading") return new Promise((r) => waiters.push(r));
  state = "loading";
  return fetch(`${AUDIO_DIR}manifest.json`, { cache: "force-cache" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data: VoiceManifest) => {
      manifest = data.clips || {};
      state = Object.keys(manifest).length ? "ready" : "missing";
    })
    .catch(() => {
      manifest = null;
      state = "missing";
    })
    .finally(() => finish());
}

export function hasClip(text: string): boolean {
  return !!manifest && !!manifest[clipKey(text)];
}

let audio: HTMLAudioElement | null = null;
/** Last clip played — used by the automated checks to confirm text to file. */
let lastPlayed: { text: string; file: string } | null = null;

/** App buttons use 0.5–1.0 for "slow → normal"; clips are generated at 1.0. */
function toPlaybackRate(rate: number): number {
  const r = rate / 0.8;
  return Math.min(1.6, Math.max(0.55, Number(r.toFixed(2))));
}

export function stopVoice() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}

export function speakText(text: string, rate = 0.8) {
  const clean = (text || "").trim();
  if (!clean) return;
  spokenLog.push(clean);
  if (spokenLog.length > 4000) spokenLog.shift();

  if (state === "idle") void preloadVoice();

  const file = manifest?.[clipKey(clean)];
  if (!file) {
    if (state === "ready" || state === "missing") {
      missingLog.push(clean);
      if (missingLog.length > 2000) missingLog = [];
    }
    return; // no clip, no sound — nothing falls back to the device voice
  }

  if (!audio) audio = new Audio();
  audio.pause();
  audio.src = `${AUDIO_DIR}${file}`;
  lastPlayed = { text: clean, file };
  audio.preservesPitch = true;
  audio.playbackRate = toPlaybackRate(rate);
  void audio.play().catch(() => {});
}

/** Diagnostic hook for the automated checks (no UI impact). */
export function voiceDebug() {
  return {
    state,
    clips: manifest ? Object.keys(manifest).length : 0,
    spoken: spokenLog.length,
    missing: Array.from(new Set(missingLog)),
    last: lastPlayed,
  };
}

if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__voice = voiceDebug;
  void preloadVoice();
}
