// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Just enough Web Audio to see what would be heard. */
class Param {
  value = 1;
  ramps: number[] = [];
  setValueAtTime() {}
  exponentialRampToValueAtTime(value: number) { this.ramps.push(value); }
  setTargetAtTime(value: number) { this.value = value; }
}
class Node {
  connect<T>(next: T) { return next; }
  disconnect() {}
}
class Source extends Node {
  started = false;
  at = 0;
  onended: (() => void) | null = null;
  start(at: number) { this.started = true; this.at = at; }
  stop() {}
}
class FakeAudio {
  static made: FakeAudio[] = [];
  static startAs: AudioContextState = "running";
  state: AudioContextState = FakeAudio.startAs;
  currentTime = 0;
  sampleRate = 48_000;
  destination = new Node();
  sources: Source[] = [];
  gains: (Node & { gain: Param })[] = [];
  wake: Promise<void> = Promise.resolve();
  constructor() { FakeAudio.made.push(this); }
  resume() { return this.wake.then(() => { this.state = "running"; }); }
  createGain() { const g = Object.assign(new Node(), { gain: new Param() }); this.gains.push(g); return g; }
  createOscillator() { const o = Object.assign(new Source(), { type: "sine", frequency: new Param() }); this.sources.push(o); return o; }
  createBufferSource() { const b = Object.assign(new Source(), { buffer: null }); this.sources.push(b); return b; }
  createBiquadFilter() { return Object.assign(new Node(), { type: "lowpass", Q: new Param(), frequency: new Param() }); }
  createBuffer(_channels: number, length: number, sampleRate: number) { return { sampleRate, getChannelData: () => new Float32Array(length) }; }
}
const voicesStarted = () => FakeAudio.made.flatMap((c) => c.sources).filter((s) => s.started).length;
const load = () => import("../web/sound.ts");
const KEY = "railway-express:sound";

// Each test loads the module afresh; whatever it listened for must not reach the next test.
const listeners: [string, EventListenerOrEventListenerObject, unknown][] = [];
beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  FakeAudio.made = [];
  FakeAudio.startAs = "running";
  vi.stubGlobal("AudioContext", FakeAudio);
  const add = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: unknown) => {
    listeners.push([type, listener, options]);
    add(type, listener, options as AddEventListenerOptions);
  });
});
afterEach(() => {
  for (const [type, listener, options] of listeners.splice(0)) window.removeEventListener(type, listener, options as EventListenerOptions);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the sound switch", () => {
  it("is on at first, and the browser remembers it off and on again", async () => {
    let sound = await load();
    expect(sound.soundOn()).toBe(true);
    sound.setSoundOn(false);
    expect(localStorage.getItem(KEY)).toBe("off");
    vi.resetModules();
    sound = await load();
    expect(sound.soundOn()).toBe(false);
    sound.setSoundOn(true);
    vi.resetModules();
    expect((await load()).soundOn()).toBe(true);
  });

  it("tells whoever watches, also when another tab changes it", async () => {
    const sound = await load();
    const watcher = vi.fn();
    const stop = sound.onSoundChange(watcher);
    sound.setSoundOn(false);
    expect(watcher).toHaveBeenCalledTimes(1);
    localStorage.setItem(KEY, "on");
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    expect(sound.soundOn()).toBe(true);
    expect(watcher).toHaveBeenCalledTimes(2);
    stop();
    sound.setSoundOn(false);
    expect(watcher).toHaveBeenCalledTimes(2);
  });

  it("works without storage, for as long as the page is open", async () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    const sound = await load();
    expect(sound.soundOn()).toBe(true);
    expect(() => sound.setSoundOn(false)).not.toThrow();
    expect(sound.soundOn()).toBe(false);
  });
});

describe("playing", () => {
  it("plays every voice of a sound, and nothing once sound is off", async () => {
    const sound = await load();
    sound.play("claim");
    expect(voicesStarted()).toBe(sound.SOUNDS.claim.length);
    sound.setSoundOn(false);
    sound.play("draw");
    sound.playInTurn(["yourTurn", "end"]);
    sound.play([{ wave: "sine", freq: 440, length: 0.2, level: 0.2 }]);
    expect(voicesStarted()).toBe(sound.SOUNDS.claim.length);
    // What was still sounding fades out.
    expect(FakeAudio.made[0]!.gains[0]!.gain.value).toBe(0);
  });

  it("plays sounds made elsewhere, such as an emoji's, through the same switch", async () => {
    const sound = await load();
    const emoji = [{ wave: "triangle", freq: 660, length: 0.3, level: 0.3 }, { wave: "noise", freq: 2000, length: 0.1, level: 0.2 }] as const;
    sound.play(emoji, { volume: 0.5 });
    expect(voicesStarted()).toBe(2);
    const loudest = FakeAudio.made[0]!.gains.slice(1).map((g) => g.gain.ramps[0]);
    expect(loudest).toEqual([0.15, 0.1]);
  });

  it("waits for the first click or key press before starting the audio", async () => {
    const activation = { hasBeenActive: false };
    vi.stubGlobal("navigator", { userActivation: activation });
    const sound = await load();
    sound.prepareSound();
    sound.play("yourTurn");
    expect(FakeAudio.made).toHaveLength(0);
    activation.hasBeenActive = true;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(FakeAudio.made).toHaveLength(1);
    // The sound asked for before is not played late.
    expect(voicesStarted()).toBe(0);
    sound.play("draw");
    expect(voicesStarted()).toBe(sound.SOUNDS.draw.length);
  });

  it("plays a sound while the audio wakes only if it wakes at once", async () => {
    FakeAudio.startAs = "suspended";
    const sound = await load();
    sound.play("take");
    await vi.waitFor(() => expect(voicesStarted()).toBe(sound.SOUNDS.take.length));

    const late = FakeAudio.made[0]!;
    late.state = "suspended";
    let woken = () => {};
    late.wake = new Promise((resolve) => { woken = resolve; });
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    sound.play("claim");
    now.mockReturnValue(2000);
    woken();
    await late.wake;
    await Promise.resolve();
    expect(late.state).toBe("running");
    expect(voicesStarted()).toBe(sound.SOUNDS.take.length);
  });

  it("never throws without audio", async () => {
    vi.stubGlobal("AudioContext", undefined);
    let sound = await load();
    expect(() => { sound.prepareSound(); sound.play("end"); sound.playInTurn(["claim", "yourTurn"]); }).not.toThrow();

    vi.resetModules();
    vi.stubGlobal("AudioContext", class { constructor() { throw new Error("no device"); } });
    sound = await load();
    expect(() => sound.play("end")).not.toThrow();
  });

  it("plays one after another, each as the one before fades", async () => {
    const sound = await load();
    sound.playInTurn(["draw", "yourTurn"]);
    const starts = FakeAudio.made[0]!.sources.map((v) => v.at);
    expect(starts).toHaveLength(sound.SOUNDS.draw.length + sound.SOUNDS.yourTurn.length);
    expect(Math.min(...starts.slice(sound.SOUNDS.draw.length))).toBeCloseTo(0.01 + 0.25);
  });
});

describe("the sounds", () => {
  it("are short and soft, and softer for what others do", async () => {
    const { SOUNDS, lengthOf } = await load();
    const loudest = (name: keyof typeof SOUNDS) => Math.max(...SOUNDS[name].map((v) => v.level));
    for (const [name, sound] of Object.entries(SOUNDS)) {
      expect(lengthOf(sound), name).toBeLessThanOrEqual(1.5);
      expect(sound.reduce((sum, v) => sum + v.level, 0), name).toBeLessThanOrEqual(1);
    }
    expect(loudest("othersDraw")).toBeLessThan(loudest("draw"));
    expect(loudest("othersClaim")).toBeLessThan(loudest("claim"));
    expect(loudest("othersTickets")).toBeLessThan(loudest("tickets"));
  });
});
