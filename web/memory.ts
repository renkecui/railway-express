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

const seatKey = (code: string) => `lantern-tide:seat:${code}`;

export const rememberedName = () => read("lantern-tide:name") ?? "";
export const rememberName = (name: string) => write("lantern-tide:name", name);
export const seatToken = (code: string) => read(seatKey(code));
export const saveSeatToken = (code: string, token: string) => write(seatKey(code), token);
export const forgetSeat = (code: string) => write(seatKey(code), null);
