/** What this browser remembers. Storage can be blocked, so every access may quietly do nothing. */
const read = (key: string) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* private mode: play on without memory */ }
};

const keys = () => {
  try { return Object.keys(localStorage); } catch { return []; }
};

const seatKey = (code: string) => `railway-express:seat:${code}`;

export const rememberedName = () => read("railway-express:name") ?? "";
export const rememberName = (name: string) => write("railway-express:name", name);
export const seatToken = (code: string) => read(seatKey(code));
export const saveSeatToken = (code: string, token: string) => write(seatKey(code), token);
export const forgetSeat = (code: string) => write(seatKey(code), null);

/** A game in progress that this browser has a seat in, as last seen. */
export interface ActiveGame { code: string; others: string[]; seenAt: number }

const GAME_PREFIX = "railway-express:game:";
/** The server deletes a room after this long without activity. */
const ROOM_LIFETIME = 14 * 24 * 60 * 60 * 1000;

export const rememberGame = (code: string, others: string[]) =>
  write(GAME_PREFIX + code, JSON.stringify({ code, others, seenAt: Date.now() } satisfies ActiveGame));
export const forgetGame = (code: string) => write(GAME_PREFIX + code, null);

/** Most recently played first. */
export function activeGames(): ActiveGame[] {
  return keys()
    .filter((key) => key.startsWith(GAME_PREFIX))
    .flatMap((key) => {
      try { return [JSON.parse(read(key) ?? "") as ActiveGame]; } catch { return []; }
    })
    .filter((game) => Date.now() - game.seenAt < ROOM_LIFETIME)
    .sort((a, b) => b.seenAt - a.seenAt);
}
