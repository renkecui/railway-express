import { useSyncExternalStore } from "react";
import { onSoundChange, setSoundOn, soundOn } from "./sound.ts";
import "./sound.css";

export const useSoundOn = () => useSyncExternalStore(onSoundChange, soundOn, () => true);

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" } as const;

/** Turns every sound on or off, the emojis' too. */
export function SoundSwitch() {
  const on = useSoundOn();
  return (
    <button type="button" className="btn btn-quiet sound-switch" aria-pressed={on} aria-label={on ? "Turn the sound off" : "Turn the sound on"}
      onClick={() => setSoundOn(!on)}>
      <svg className="shape" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M2.5 9H7l5.5-5v16L7 15H2.5Z" />
        {on ? <path {...line} d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.2 9.2 0 0 1 0 13" /> : <path {...line} d="m16 9 6 6m0-6-6 6" />}
      </svg>
      <span className="sr">Sound</span>
    </button>
  );
}
