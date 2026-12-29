/**
 * Every sound in the game, and the one switch that silences them all. The sounds are made here with the
 * Web Audio API, so there are no files and nothing to license. Browsers only allow sound once the person
 * has clicked or pressed a key, and some have no sound at all: nothing here ever throws.
 */

/** One tone or brush of noise within a sound. */
export interface Voice {
  /** A wave shape, or "noise" for a brush of filtered noise, like paper or a card. */
  wave: "sine" | "triangle" | "square" | "sawtooth" | "noise";
  /** Hz. For noise, the middle of the band that is heard. */
  freq: number;
  /** Slides to this many Hz by the end. */
  to?: number;
  /** Seconds after the sound starts. */
  at?: number;
  /** Seconds, from the start to silence. */
  length: number;
  /** Loudest level, 0 to 1. Mind the others: everything is heard together. */
  level: number;
  /** Seconds to the loudest level. */
  attack?: number;
  /** For noise: how narrow the band is. */
  q?: number;
}
export type Sound = readonly Voice[];

const softer = (sound: Sound, by: number): Sound => sound.map((v) => ({ ...v, level: v.level * by }));

// Notes, in Hz.
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G4 = 392, G5 = 783.99, A5 = 880, B5 = 987.77, C6 = 1046.5;

const flick: Sound = [
  { wave: "noise", freq: 3200, to: 1400, length: 0.07, level: 0.5, attack: 0.003, q: 1.2 },
  { wave: "sine", freq: 230, to: 140, length: 0.06, level: 0.12, attack: 0.003 },
];
const rustle: Sound = [0, 0.065, 0.13].map((at, i): Voice => ({ wave: "noise", freq: 4200, to: 2600, at, length: 0.06, level: 0.32 - i * 0.04, attack: 0.004, q: 0.7 }));

/** What the game plays. The emojis add their own through `play`. */
export const SOUNDS = {
  /** You drew a card from the deck. */
  draw: flick,
  /** You took a face-up card: the same card, and a light note. */
  take: [...softer(flick, 0.8), { wave: "sine", freq: A5, at: 0.015, length: 0.16, level: 0.16 }, { wave: "sine", freq: A5 * 2, at: 0.015, length: 0.07, level: 0.04 }],
  /** You claimed a route: a quick rising chord. */
  claim: [
    { wave: "triangle", freq: C5, length: 0.22, level: 0.22 },
    { wave: "triangle", freq: E5, at: 0.07, length: 0.24, level: 0.22 },
    { wave: "triangle", freq: G5, at: 0.14, length: 0.42, level: 0.24 },
    { wave: "sine", freq: G5 * 2, at: 0.14, length: 0.22, level: 0.05 },
  ],
  /** You drew tickets: paper. */
  tickets: rustle,
  /** Someone else drew a card, face up or not. */
  othersDraw: softer(flick, 0.4),
  /** Someone else claimed a route: two low, soft notes. */
  othersClaim: [
    { wave: "sine", freq: G4, length: 0.3, level: 0.13, attack: 0.01 },
    { wave: "sine", freq: D5, at: 0.07, length: 0.32, level: 0.09, attack: 0.01 },
  ],
  /** Someone else kept tickets. */
  othersTickets: softer(rustle, 0.45),
  /** Your turn starts: a bell, twice. */
  yourTurn: [
    { wave: "sine", freq: E5, length: 0.6, level: 0.22, attack: 0.008 },
    { wave: "sine", freq: E5 * 2, length: 0.25, level: 0.05, attack: 0.008 },
    { wave: "sine", freq: B5, at: 0.16, length: 0.8, level: 0.2, attack: 0.008 },
    { wave: "sine", freq: B5 * 2, at: 0.16, length: 0.3, level: 0.04, attack: 0.008 },
  ],
  /** Someone is nearly out of trains: a station chime, falling. */
  lastTurns: [G5, E5, C5].flatMap((freq, i): Voice[] => [
    { wave: "sine", freq, at: i * 0.22, length: 0.55, level: 0.2, attack: 0.01 },
    { wave: "triangle", freq: freq / 2, at: i * 0.22, length: 0.4, level: 0.06, attack: 0.01 },
  ]),
  /** The game is over: rising to a held chord. */
  end: [
    ...[C5, E5, G5].map((freq, i): Voice => ({ wave: "triangle", freq, at: i * 0.13, length: 0.3, level: 0.2 })),
    { wave: "triangle", freq: C6, at: 0.39, length: 1, level: 0.22, attack: 0.01 },
    { wave: "sine", freq: E5, at: 0.39, length: 1, level: 0.08, attack: 0.02 },
    { wave: "sine", freq: G5, at: 0.39, length: 1, level: 0.08, attack: 0.02 },
  ],
} satisfies Record<string, Sound>;
export type SoundName = keyof typeof SOUNDS;

/** Seconds from the start of a sound to its end. */
export const lengthOf = (sound: Sound) => Math.max(0, ...sound.map((v) => (v.at ?? 0) + v.length));

// ---- The switch ----

const KEY = "railway-express:sound";
const remembered = () => {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
};
let on = remembered();
const watchers = new Set<() => void>();

/** Sound is on until the person turns it off; the browser remembers. */
export const soundOn = () => on;

export function setSoundOn(next: boolean) {
  try { localStorage.setItem(KEY, next ? "on" : "off"); } catch { /* private mode: it lasts until the page closes */ }
  change(next);
}

function change(next: boolean) {
  if (next === on) return;
  on = next;
  if (on) wake();
  else hush();
  for (const watcher of watchers) watcher();
}

/** Another tab turned it on or off. */
function fromOtherTab(event: StorageEvent) {
  if (event.key === KEY || event.key === null) change(remembered());
}

/** For React's useSyncExternalStore. */
export function onSoundChange(watcher: () => void) {
  if (watchers.size === 0) window.addEventListener("storage", fromOtherTab);
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
    if (watchers.size === 0) window.removeEventListener("storage", fromOtherTab);
  };
}

// ---- Playing ----

const LOUDNESS = 0.6;
/** A sound asked for while the browser was still waking its audio is dropped if it would come this late. */
const STALE_MS = 250;
const GESTURES = ["pointerdown", "pointerup", "keydown", "touchend"] as const;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let listening = false;

const audioClass = () => globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

function audio(): AudioContext | null {
  if (context) return context;
  const Context = audioClass();
  if (!Context) return null;
  // Before the first click or key press it would only be refused, with a warning.
  if (globalThis.navigator?.userActivation?.hasBeenActive === false) return null;
  try { context = new Context(); } catch { return null; }
  return context;
}

/** Starts the browser's audio, if it is allowed now. Called on every click and key press until it runs. */
function wake() {
  try {
    if (!on) return;
    const c = audio();
    if (!c) return listen();
    if (c.state === "running") return quiet();
    listen();
    c.resume().then(() => { if (c.state === "running") quiet(); }, () => {});
  } catch { /* no sound, then */ }
}

function listen() {
  if (listening || typeof window === "undefined" || !audioClass()) return;
  listening = true;
  for (const type of GESTURES) window.addEventListener(type, wake, { capture: true, passive: true });
}

function quiet() {
  if (!listening) return;
  listening = false;
  for (const type of GESTURES) window.removeEventListener(type, wake, { capture: true });
}

/** Lets the next click or key press start the audio, so that the first sound is not lost. */
export const prepareSound = wake;

function hush() {
  const old = master;
  master = null;
  quiet();
  if (!old || !context) return;
  try {
    old.gain.setTargetAtTime(0, context.currentTime, 0.015);
    setTimeout(() => old.disconnect(), 200);
  } catch { /* already gone */ }
}

/** Plays a sound now, or after `delay` seconds, unless sound is off. */
export function play(sound: SoundName | Sound, { volume = 1, delay = 0 }: { volume?: number; delay?: number } = {}) {
  try {
    if (!on) return;
    const voices = typeof sound === "string" ? SOUNDS[sound] : sound;
    const c = audio();
    if (!c) return listen();
    if (c.state === "running") return schedule(c, voices, volume, delay);
    // Waking can take a moment, or never happen without a click.
    listen();
    const asked = performance.now();
    c.resume().then(() => {
      if (on && c.state === "running" && performance.now() - asked < STALE_MS) schedule(c, voices, volume, delay);
    }, () => {});
  } catch { /* a sound must never stop the game */ }
}

/** Plays sounds one after another, each starting as the one before fades. */
export function playInTurn(sounds: readonly (SoundName | Sound)[]) {
  let delay = 0;
  for (const sound of sounds) {
    play(sound, { delay });
    delay += Math.max(0.25, lengthOf(typeof sound === "string" ? SOUNDS[sound] : sound) - 0.1);
  }
}

function schedule(c: AudioContext, voices: Sound, volume: number, delay: number) {
  if (!master) {
    master = c.createGain();
    master.gain.value = LOUDNESS;
    master.connect(c.destination);
  }
  const start = c.currentTime + 0.01 + delay;
  for (const v of voices) {
    const begin = start + (v.at ?? 0);
    const end = begin + v.length;
    const level = Math.max(0.0002, Math.min(1, v.level * volume));
    const envelope = c.createGain();
    envelope.gain.setValueAtTime(0.0001, begin);
    envelope.gain.exponentialRampToValueAtTime(level, begin + Math.min(v.attack ?? 0.005, v.length / 2));
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    envelope.connect(master);

    let source: AudioScheduledSourceNode;
    if (v.wave === "noise") {
      const brush = c.createBufferSource();
      brush.buffer = noiseOn(c);
      brush.loop = true;
      const band = c.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = v.q ?? 1;
      band.frequency.setValueAtTime(v.freq, begin);
      if (v.to) band.frequency.exponentialRampToValueAtTime(v.to, end);
      brush.connect(band).connect(envelope);
      source = brush;
    } else {
      const tone = c.createOscillator();
      tone.type = v.wave;
      tone.frequency.setValueAtTime(v.freq, begin);
      if (v.to) tone.frequency.exponentialRampToValueAtTime(v.to, end);
      tone.connect(envelope);
      source = tone;
    }
    source.onended = () => envelope.disconnect();
    source.start(begin);
    source.stop(end + 0.02);
  }
}

/** Half a second of white noise, made once. */
function noiseOn(c: AudioContext): AudioBuffer {
  if (noise?.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, Math.ceil(c.sampleRate / 2), c.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noise;
}
