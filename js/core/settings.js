const KEY = 'calligraphyTachometer';
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(KEY)) || {};
} catch {
  saved = {};
}

export const settings = {
  music: true,
  sfx: true,
  particles: true,
  highContrast: false,
  ...(saved.settings || {}),
};

export const cleared = new Set(saved.cleared || []);

export function save() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ settings, cleared: [...cleared] })
    );
  } catch {
    /* storage unavailable — ignore */
  }
}