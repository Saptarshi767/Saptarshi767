// Progress lives in localStorage only. Nothing leaves the browser.
const KEY = 'sm-001:v1';

export const ACHIEVEMENTS = [
  { id: 'coin', name: 'Insert coin', hint: 'Start the arcade.' },
  { id: 'first-bug', name: 'First blood', hint: 'Squash one bug in Bug Hunter.' },
  { id: 'exterminator', name: 'Exterminator', hint: 'Reach wave 3 in Bug Hunter.' },
  { id: 'ship-it', name: 'Ship it', hint: 'Collect 25 commits in Commit Snake.' },
  { id: 'defused', name: 'Defused', hint: 'Clear a Landmines board.' },
  { id: 'root', name: 'Root access', hint: 'Hack the terminal.' },
  { id: 'curious', name: 'Curious', hint: 'Open the terminal.' },
  { id: 'collector', name: 'Collector', hint: 'Find all five hidden ® marks.' },
  { id: 'konami', name: 'Old school', hint: 'An old code. Arrows first, then two letters.' },
  { id: 'source', name: 'View source', hint: 'Answer the message in the browser console.' },
];

export const RELICS = ['hero', 'hello', 'tools', 'works', 'fin'];

const blank = () => ({ ach: {}, scores: {}, relics: [], secret: false });

function read() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return blank();
  }
}

let state = read();

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or storage full: progress just won't persist.
  }
  window.dispatchEvent(new CustomEvent('sm:change', { detail: state }));
}

export const store = {
  get state() {
    return state;
  },
  has: (id) => Boolean(state.ach[id]),
  unlock(id) {
    if (state.ach[id]) return false;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return false;
    state.ach[id] = Date.now();
    write();
    window.dispatchEvent(new CustomEvent('sm:achievement', { detail: a }));
    return true;
  },
  // Returns true when `value` is a new best.
  score(game, value, lowerIsBetter = false) {
    const prev = state.scores[game];
    const better = prev == null || (lowerIsBetter ? value < prev : value > prev);
    if (better) {
      state.scores[game] = value;
      write();
    }
    return better;
  },
  best: (game) => state.scores[game],
  relic(id) {
    if (state.relics.includes(id)) return false;
    state.relics.push(id);
    write();
    return true;
  },
  openSecret() {
    if (state.secret) return false;
    state.secret = true;
    write();
    return true;
  },
  reset() {
    state = blank();
    write();
  },
};
