// SAPTARSHI MAHAPATRA® — Vol. 001. Page behaviour: type, marks, arcade, terminal, secrets.
import { store, ACHIEVEMENTS, RELICS } from './store.js';
import { TOOLS, WORKS, GAMES } from './data.js';
import { Terminal } from './terminal.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad2 = (n) => String(n).padStart(2, '0');

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionQuery.matches;
motionQuery.addEventListener('change', (e) => (reduced = e.matches));
const behavior = () => (reduced ? 'auto' : 'smooth');

// ------------------------------------------------------------------ content lists
$('[data-tools]').innerHTML = TOOLS.map(
  ([name, items], i) =>
    `<li class="tool"><span class="tool-no">${pad2(i + 1)}</span><span class="tool-name">${esc(name)}</span><span class="tool-items">${items.map((t) => `<span>${esc(t)}</span>`).join('')}</span></li>`,
).join('');

$('[data-works]').innerHTML = WORKS.map(
  (w) => `<li class="work">
  <span class="work-no">Nº ${esc(w.n)}</span>
  <h3 class="work-title">${esc(w.title)}</h3>
  <p class="work-desc">${esc(w.desc)}</p>
  <p class="work-meta"><span>${esc(w.medium)} · ${esc(w.year)}</span><a href="${esc(w.repo)}" target="_blank" rel="noopener">Repo ↗<span class="sr-only"> for ${esc(w.title)}</span></a>${w.live ? `<a href="${esc(w.live)}" target="_blank" rel="noopener">Live ↗<span class="sr-only"> ${esc(w.title)}</span></a>` : ''}</p>
</li>`,
).join('');

// ------------------------------------------------------------------ scramble text
const GLYPHS = '!<>-_\\/[]{}—=+*^?#01®×';
function scramble(el, to, dur = 520) {
  const from = el.textContent;
  const len = Math.max(from.length, to.length);
  const start = performance.now();
  return new Promise((done) => {
    const frame = (t) => {
      const p = Math.min(1, (t - start) / dur);
      let out = '';
      for (let i = 0; i < len; i++) {
        if (i / len < p) out += to[i] ?? '';
        else if (to[i] === ' ') out += ' ';
        else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
      else {
        el.textContent = to;
        done();
      }
    };
    requestAnimationFrame(frame);
  });
}

$$('[data-scramble]').forEach((el) => {
  const original = el.textContent;
  let busy = false;
  const run = () => {
    if (reduced || busy) return;
    busy = true;
    scramble(el, original, 380).then(() => (busy = false));
  };
  el.addEventListener('mouseenter', run);
  el.addEventListener('focus', run);
});

// Rotating word in the claim.
const rot = $('.rotator');
if (rot) {
  const words = rot.dataset.words.split('|');
  let i = 0;
  setInterval(() => {
    if (reduced || document.hidden) return;
    i = (i + 1) % words.length;
    scramble(rot, words[i], 640);
  }, 2600);
}

// ------------------------------------------------------------------ distorted name
const hero = $('.hero');
const nameEl = $('.name');
$$('[data-distort]').forEach((el) => {
  const t = el.textContent;
  el.textContent = '';
  for (const ch of t) {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = ch;
    el.append(s);
  }
});
const chars = $$('.name .ch');
const cur = chars.map(() => ({ w: 62, g: 800, s: 1 }));

function applyChar(i) {
  const c = cur[i];
  chars[i].style.setProperty('--w', c.w.toFixed(1));
  chars[i].style.setProperty('--g', c.g.toFixed(0));
  chars[i].style.setProperty('--sy', c.s.toFixed(3));
}

// Size the name so its resting width fills most of the line, leaving room to stretch.
function fitName() {
  cur.forEach((c, i) => {
    Object.assign(c, { w: 62, g: 800, s: 1 });
    applyChar(i);
  });
  nameEl.style.fontSize = '';
  const range = document.createRange();
  range.selectNodeContents($('.name-line'));
  const width = range.getBoundingClientRect().width;
  const size = parseFloat(getComputedStyle(nameEl).fontSize);
  // Phones only get the gentle idle wave, so they can fill more of the line.
  const share = innerWidth < 720 ? 0.84 : 0.74;
  if (width > 0) nameEl.style.fontSize = `${(size * (nameEl.clientWidth * share)) / width}px`;
}

let pointer = null;
let lastMove = 0;
addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    lastMove = performance.now();
  },
  { passive: true },
);
document.addEventListener('pointerleave', () => (pointer = null));

let heroVisible = true;
new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(hero);

function distort(t) {
  if (!reduced && heroVisible) {
    const idle = !pointer || t - lastMove > 4000;
    const rects = idle ? null : chars.map((c) => c.getBoundingClientRect());
    const R = Math.max(200, innerWidth * 0.26);
    chars.forEach((_, i) => {
      let k;
      if (idle) {
        k = 0.5 + 0.5 * Math.sin(t / 650 - i * 0.55);
        k = k * k * 0.75;
      } else {
        const r = rects[i];
        const d = Math.hypot(r.left + r.width / 2 - pointer.x, r.top + r.height / 2 - pointer.y);
        k = Math.max(0, 1 - d / R);
        k = k * k * (3 - 2 * k);
      }
      const target = idle ? { w: 62 + 36 * k, g: 800 + 100 * k, s: 1 + 0.1 * k } : { w: 62 + 63 * k, g: 260 + 640 * k, s: 1 + 0.2 * k };
      const c = cur[i];
      c.w += (target.w - c.w) * 0.16;
      c.g += (target.g - c.g) * 0.16;
      c.s += (target.s - c.s) * 0.16;
      applyChar(i);
    });
  }
  requestAnimationFrame(distort);
}

document.fonts.ready.then(() => {
  fitName();
  requestAnimationFrame(distort);
});
let resizeT = 0;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(fitName, 150);
});

// ------------------------------------------------------------------ portrait (plate 01-B)
const frame = $('.portrait-frame');
if (frame) {
  const readout = $('.pf-readout', frame);
  const track = (e) => {
    const r = frame.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    frame.style.setProperty('--mx', `${(x * 100).toFixed(2)}%`);
    frame.style.setProperty('--my', `${(y * 100).toFixed(2)}%`);
    readout.textContent = frame.getAttribute('aria-pressed') === 'true' ? 'INVERTED' : `X ${x.toFixed(2)} · Y ${y.toFixed(2)}`;
  };
  frame.addEventListener('pointermove', (e) => e.pointerType !== 'touch' && track(e));
  frame.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    track(e);
    if (reduced) return;
    frame.classList.remove('glitch');
    void frame.offsetWidth; // restart the one-shot animation
    frame.classList.add('glitch');
  });
  frame.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('b')) frame.classList.remove('glitch');
  });
  frame.addEventListener('click', () => {
    const on = frame.getAttribute('aria-pressed') !== 'true';
    frame.setAttribute('aria-pressed', String(on));
    readout.textContent = on ? 'INVERTED' : 'X 0.50 · Y 0.50';
  });
}

// ------------------------------------------------------------------ toast
const toastEl = $('[data-toast]');
const toastQueue = [];
let toastBusy = false;
function toast(title, sub = '') {
  toastQueue.push([title, sub]);
  if (!toastBusy) nextToast();
}
function nextToast() {
  const item = toastQueue.shift();
  if (!item) {
    toastBusy = false;
    return;
  }
  toastBusy = true;
  toastEl.replaceChildren();
  const t = document.createElement('span');
  t.textContent = item[0];
  toastEl.append(t);
  if (item[1]) {
    const s = document.createElement('small');
    s.textContent = item[1];
    toastEl.append(s);
  }
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
    setTimeout(nextToast, 350);
  }, 3200);
}

// ------------------------------------------------------------------ progress UI
const SCORE_FORMAT = {
  'bug-hunter': (v) => `${v} pts`,
  'commit-snake': (v) => `${v} commits`,
  landmines: (v) => `${v}s`,
};

function renderProgress() {
  const s = store.state;
  const got = ACHIEVEMENTS.filter((a) => s.ach[a.id]).length;
  $$('[data-ach]').forEach((e) => (e.textContent = `${got}/${ACHIEVEMENTS.length}`));
  const items = ACHIEVEMENTS.map(
    (a) => `<li class="ach${s.ach[a.id] ? ' on' : ''}"><b>${esc(a.name)}</b><span class="state">${s.ach[a.id] ? 'Unlocked' : esc(a.hint)}</span></li>`,
  ).join('');
  $$('[data-ach-list]').forEach((e) => (e.innerHTML = items));
  $('[data-scores]').innerHTML = Object.entries(SCORE_FORMAT)
    .map(([id, fmt]) => `<dt>${esc(GAMES[id])}</dt><dd>${s.scores[id] == null ? '—' : esc(fmt(s.scores[id]))}</dd>`)
    .join('');
  $$('[data-relics]').forEach((e) => (e.textContent = `${s.relics.length}/${RELICS.length}`));
  $$('.relic').forEach((b) => {
    const found = s.relics.includes(b.dataset.relic);
    b.classList.toggle('found', found);
    b.setAttribute('aria-label', found ? 'Hidden mark, found' : 'Hidden mark');
  });
}
addEventListener('sm:change', renderProgress);
addEventListener('sm:achievement', (e) => toast(`Achievement: ${e.detail.name}`, e.detail.hint));
renderProgress();

$$('.relic').forEach((b) =>
  b.addEventListener('click', () => {
    if (!store.relic(b.dataset.relic)) return toast('Already found', 'This ® is in your collection.');
    const n = store.state.relics.length;
    if (n === RELICS.length) {
      toast(`® ${n}/${RELICS.length}`, 'All marks found. The secret room is open.');
      store.unlock('collector');
      openSecret();
    } else toast(`® ${n}/${RELICS.length} found`, 'Keep looking. They hide in plain sight.');
  }),
);

const trophies = $('#trophies');
$('[data-open-trophies]').addEventListener('click', () => trophies.showModal());

// ------------------------------------------------------------------ secret room
const secret = $('#secret');
if (store.state.secret) secret.hidden = false;
function openSecret() {
  store.openSecret();
  secret.hidden = false;
  secret.scrollIntoView({ behavior: behavior() });
  setTimeout(() => $('#secret-title').focus({ preventScroll: true }), reduced ? 0 : 700);
}

// ------------------------------------------------------------------ terminal overlay
const termEl = $('#terminal');
const termBtn = $('[data-open-terminal]');
let overlayTerm = null;

function termApi(isOverlay) {
  return {
    reduced,
    close: isOverlay ? closeTerminal : null,
    play: (id) => {
      if (isOverlay) closeTerminal(false);
      play(id, { scroll: true });
    },
    openSecret: () => {
      if (isOverlay) closeTerminal(false);
      openSecret();
    },
    invert: () => document.body.classList.toggle('inverted'),
  };
}

function openTerminal() {
  if (termEl.hidden) {
    termEl.hidden = false;
    termBtn.setAttribute('aria-expanded', 'true');
    overlayTerm ??= new Terminal($('[data-terminal]'), termApi(true), { id: 'overlay-term' });
    store.unlock('curious');
  }
  overlayTerm.focus();
}
function closeTerminal(returnFocus = true) {
  if (termEl.hidden) return;
  termEl.hidden = true;
  termBtn.setAttribute('aria-expanded', 'false');
  if (returnFocus) termBtn.focus();
}
termBtn.addEventListener('click', () => (termEl.hidden ? openTerminal() : closeTerminal()));
$('[data-close-terminal]').addEventListener('click', () => closeTerminal());

// ------------------------------------------------------------------ arcade
const cabinet = $('#cabinet');
const coinBtn = $('[data-coin]');
const screen = $('[data-screen]');
const screenTitle = $('[data-screen-title]');
const ejectBtn = $('[data-eject]');
const idleScreen = screen.innerHTML;
let current = null;
let playToken = 0;

function insertCoin({ focus = true } = {}) {
  if (!cabinet.hidden) return;
  cabinet.hidden = false;
  coinBtn.hidden = true;
  store.unlock('coin');
  if (focus) $('.cart').focus();
}
coinBtn.addEventListener('click', () => insertCoin());

function eject() {
  playToken += 1;
  current?.inst.destroy?.();
  current = null;
  screen.innerHTML = idleScreen;
  screenTitle.textContent = 'No cartridge';
  ejectBtn.hidden = true;
  $$('.cart').forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
ejectBtn.addEventListener('click', () => {
  const id = current?.id;
  eject();
  history.replaceState(null, '', '#arcade');
  $(`.cart[data-game="${id}"]`)?.focus();
});

async function play(id, { scroll = false } = {}) {
  if (!GAMES[id]) return;
  insertCoin({ focus: false });
  eject();
  const token = playToken;
  const no = Object.keys(GAMES).indexOf(id) + 1;
  screenTitle.textContent = `Cartridge ${pad2(no)} — ${GAMES[id]}`;
  $$('.cart').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === id)));
  ejectBtn.hidden = false;
  screen.innerHTML = '';
  history.replaceState(null, '', `#play/${id}`);
  if (scroll) $('.screen-wrap').scrollIntoView({ behavior: behavior(), block: 'center' });

  if (id === 'hack-the-terminal') {
    const box = document.createElement('div');
    screen.append(box);
    const term = new Terminal(box, termApi(false), {
      id: 'cart-term',
      intro: 'CARTRIDGE 04 — HACK THE TERMINAL. Find the passphrase. Type help for commands.',
      autorun: 'hack',
    });
    current = { id, inst: term };
    term.focus();
    return;
  }

  const box = document.createElement('div');
  box.className = 'game';
  box.tabIndex = 0;
  box.setAttribute('aria-label', `${GAMES[id]}. Keyboard controls work while this area has focus.`);
  screen.append(box);
  try {
    const mod = await import(`./games/${id}.js`);
    if (token !== playToken) return; // ejected or swapped while loading
    const inst = mod.mount(box, { store, toast });
    current = { id, inst };
    (inst.focus ?? (() => box.focus({ preventScroll: true })))();
  } catch (err) {
    box.textContent = 'This cartridge failed to load. Check your connection and try again.';
    console.error(err);
  }
}
$$('.cart').forEach((b) => b.addEventListener('click', () => play(b.dataset.game)));

function route() {
  const m = /^#play\/([\w-]+)$/.exec(location.hash);
  if (m && GAMES[m[1]]) play(m[1], { scroll: true });
}
addEventListener('hashchange', route);
route();

let arcadeVisible = false;
new IntersectionObserver(([e]) => (arcadeVisible = e.isIntersecting), { threshold: 0.3 }).observe($('#arcade'));

// ------------------------------------------------------------------ global keys + Konami
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let kIndex = 0;

addEventListener('keydown', (e) => {
  const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  const inGame = e.target.closest?.('.game, .mines-grid');

  const k = e.key.toLowerCase();
  if (!typing) {
    kIndex = k === KONAMI[kIndex] ? kIndex + 1 : k === KONAMI[0] ? 1 : 0;
    if (kIndex === KONAMI.length) {
      kIndex = 0;
      konami();
    }
  }
  if (typing || inGame || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '~' || e.key === '`') {
    e.preventDefault();
    termEl.hidden ? openTerminal() : closeTerminal();
  } else if (e.key === 'Escape') {
    closeTerminal();
  } else if (k === 'c' && arcadeVisible && cabinet.hidden) {
    insertCoin();
  }
});

function konami() {
  const fresh = store.unlock('konami');
  if (!fresh) toast('↑↑↓↓←→←→BA', 'Old habits.');
  const cls = reduced ? 'inverted' : 'chaos';
  document.body.classList.add(cls);
  setTimeout(() => document.body.classList.remove(cls), reduced ? 1500 : 4400);
}

// ------------------------------------------------------------------ console
console.log('%cTHERE IS MORE THAN WHAT YOU SEE.', 'background:#00E5FF;color:#050505;font:700 14px monospace;padding:6px 10px');
console.log('You opened the console. Good instinct. Knock to be let in:  sm.knock()');
window.sm = {
  knock() {
    return store.unlock('source') ? 'Come in. Achievement unlocked: View source.' : 'You are already in.';
  },
};
