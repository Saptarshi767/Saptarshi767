// Cartridge 01 — Bug Hunter. Space Invaders, except the invaders are my bugs.
import { COL, setupCanvas, text, sprite, bindInput, loop, pad } from './kit.js';

const W = 480;
const H = 360;
const S = 2;

const SQUID = [
  ['...XX...', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '..X..X..', '.X.XX.X.', 'X.X..X.X'],
  ['...XX...', '..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '.X.XX.X.', 'X......X', '.X....X.'],
];
const CRAB = [
  ['..X.....X..', '...X...X...', '..XXXXXXX..', '.XX.XXX.XX.', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X.X.....X.X', '...XX.XX...'],
  ['..X.....X..', 'X..X...X..X', 'X.XXXXXXX.X', 'XXX.XXX.XXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..X.....X..', '.X.......X.'],
];
const OCTO = [
  ['....XXXX....', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXX..XX..XXX', 'XXXXXXXXXXXX', '...XX..XX...', '..XX.XX.XX..', 'XX........XX'],
  ['....XXXX....', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'XXX..XX..XXX', 'XXXXXXXXXXXX', '..XXX..XXX..', '.XX..XX..XX.', '..XX....XX..'],
];
const SHIP = ['......X......', '.....XXX.....', '.XXXXXXXXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX'];
const ROWS = [
  [SQUID, 30],
  [CRAB, 20],
  [CRAB, 20],
  [OCTO, 10],
  [OCTO, 10],
];
const NAMES = ['NaN', 'null', 'undefined', '404', 'CORS', 'off-by-one', 'race condition', 'memory leak', 'segfault', 'typo', 'flaky test', 'merge conflict', 'timezone', 'cache miss'];

export function mount(el, { store }) {
  el.innerHTML = `<canvas width="${W}" height="${H}" role="img" aria-label="Bug Hunter. Move with the left and right arrow keys, fire with Space."></canvas>
<p class="game-help">← → or A / D to move · Space to fire · P to pause</p>
<div class="pad"><button type="button" data-k="left" aria-label="Move left">◀</button><button type="button" data-k="fire" aria-label="Fire">Fire</button><button type="button" data-k="right" aria-label="Move right">▶</button></div>`;
  const canvas = el.querySelector('canvas');
  const g = setupCanvas(canvas, W, H);

  let state = 'ready';
  let score = 0;
  let wave = 1;
  let lives = 3;
  let bugs = [];
  let ox = 0;
  let oy = 0;
  let dir = 1;
  let frame = 0;
  let frameT = 0;
  let shot = null;
  let shots = [];
  let fx = [];
  let invuln = 0;
  let fireCd = 1;
  let banner = 0;
  let newBest = false;
  const player = { x: W / 2 - 13, y: H - 36, w: 26 };

  function newWave() {
    bugs = [];
    ROWS.forEach(([type, pts], r) => {
      const w = type[0][0].length * S;
      for (let c = 0; c < 8; c++) {
        bugs.push({ x: c * 40 + (40 - w) / 2, y: r * 28, w, h: 8 * S, type, pts, alive: true, name: NAMES[(r * 8 + c + wave) % NAMES.length] });
      }
    });
    ox = 64;
    oy = 48 + Math.min(wave - 1, 4) * 8;
    dir = 1;
    shot = null;
    shots = [];
    banner = 1.2;
  }

  function reset() {
    score = 0;
    wave = 1;
    lives = 3;
    invuln = 0;
    fx = [];
    newBest = false;
    player.x = W / 2 - 13;
    newWave();
  }

  function over() {
    state = 'over';
    newBest = store.score('bug-hunter', score) && score > 0;
  }

  function onPress(a) {
    if (a === 'pause') {
      if (state === 'play') state = 'paused';
      else if (state === 'paused') state = 'play';
      return;
    }
    if (a === 'fire' || a === 'start') {
      if (state === 'ready' || state === 'over') {
        reset();
        state = 'play';
      } else if (state === 'paused') state = 'play';
    }
  }

  const input = bindInput(el, { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', KeyP: 'pause', Enter: 'start' }, onPress);
  canvas.addEventListener('pointerdown', () => {
    el.focus({ preventScroll: true });
    onPress('start');
  });
  const onFocusOut = (e) => {
    if (!el.contains(e.relatedTarget) && state === 'play') state = 'paused';
  };
  el.addEventListener('focusout', onFocusOut);
  const onHide = () => {
    if (document.hidden && state === 'play') state = 'paused';
  };
  document.addEventListener('visibilitychange', onHide);

  function update(dt) {
    fx = fx.filter((f) => (f.t -= dt) > 0);
    if (state !== 'play') return;
    banner -= dt;
    invuln -= dt;
    const held = input.held;

    if (held.has('left')) player.x -= 230 * dt;
    if (held.has('right')) player.x += 230 * dt;
    player.x = Math.max(6, Math.min(W - player.w - 6, player.x));
    if (held.has('fire') && !shot) shot = { x: player.x + 12, y: player.y - 8 };
    if (shot && (shot.y -= 460 * dt) < 28) shot = null;

    const alive = bugs.filter((b) => b.alive);
    if (!alive.length) {
      wave += 1;
      if (wave >= 3) store.unlock('exterminator');
      newWave();
      return;
    }
    const left = 1 - alive.length / bugs.length;
    ox += dir * (16 + wave * 6) * (1 + left * 3.2) * dt;
    let minX = Infinity;
    let maxX = -Infinity;
    let maxY = 0;
    for (const b of alive) {
      minX = Math.min(minX, ox + b.x);
      maxX = Math.max(maxX, ox + b.x + b.w);
      maxY = Math.max(maxY, oy + b.y + b.h);
    }
    if ((dir > 0 && maxX > W - 8) || (dir < 0 && minX < 8)) {
      dir *= -1;
      oy += 12;
    }
    if (maxY >= player.y - 2) return over();

    frameT += dt;
    if (frameT > Math.max(0.1, 0.55 - left * 0.42)) {
      frame ^= 1;
      frameT = 0;
    }

    if (shot) {
      for (const b of alive) {
        const bx = ox + b.x;
        const by = oy + b.y;
        if (shot.x + 2 >= bx && shot.x <= bx + b.w && shot.y <= by + b.h && shot.y + 10 >= by) {
          b.alive = false;
          score += b.pts;
          fx.push({ x: bx + b.w / 2, y: by + 8, t: 0.9, text: b.name });
          shot = null;
          store.unlock('first-bug');
          break;
        }
      }
    }

    fireCd -= dt;
    if (fireCd <= 0 && shots.length < 2 + Math.min(wave, 3)) {
      const cols = new Map();
      for (const b of alive) {
        const k = Math.round(b.x);
        if (!cols.has(k) || cols.get(k).y < b.y) cols.set(k, b);
      }
      const shooters = [...cols.values()];
      const b = shooters[Math.floor(Math.random() * shooters.length)];
      shots.push({ x: ox + b.x + b.w / 2 - 1, y: oy + b.y + b.h });
      fireCd = Math.max(0.3, 1.15 - wave * 0.12) * (0.6 + Math.random() * 0.8);
    }
    const sv = 150 + wave * 15;
    shots = shots.filter((s) => {
      s.y += sv * dt;
      if (invuln <= 0 && s.x + 2 >= player.x && s.x <= player.x + player.w && s.y + 8 >= player.y && s.y <= player.y + 10) {
        lives -= 1;
        invuln = 1.4;
        if (lives <= 0) over();
        return false;
      }
      return s.y < H - 12;
    });
  }

  function draw() {
    g.fillStyle = COL.ink;
    g.fillRect(0, 0, W, H);
    text(g, `SCORE ${pad(score, 5)}`, 12, 18, { size: 12 });
    text(g, `WAVE ${wave}`, W / 2, 18, { size: 12, align: 'center', color: COL.cyan });
    for (let i = 0; i < lives; i++) sprite(g, SHIP, W - 18 - i * 18, 8, 1, COL.cyan);
    g.fillStyle = COL.rule;
    g.fillRect(0, 26, W, 1);
    g.fillStyle = COL.cyan;
    g.fillRect(0, H - 12, W, 1);

    if (state !== 'ready') {
      for (const b of bugs) if (b.alive) sprite(g, b.type[frame], ox + b.x, oy + b.y, S, COL.white);
      if (invuln <= 0 || Math.floor(invuln * 12) % 2) sprite(g, SHIP, player.x, player.y, S, COL.cyan);
      if (shot) {
        g.fillStyle = COL.cyan;
        g.fillRect(shot.x, shot.y, 2, 10);
      }
      g.fillStyle = COL.white;
      for (const s of shots) {
        g.fillRect(s.x, s.y, 2, 4);
        g.fillRect(s.x + 2, s.y + 4, 2, 4);
      }
      for (const f of fx) text(g, f.text, f.x, f.y - (0.9 - f.t) * 30, { size: 10, align: 'center', color: COL.cyan, alpha: Math.min(1, f.t * 2) });
    }

    const best = store.best('bug-hunter') ?? 0;
    if (state === 'ready') {
      text(g, 'BUG HUNTER', W / 2, 150, { size: 34, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, 'DESTROY THE BUGS IN MY CODE.', W / 2, 182, { size: 12, align: 'center', color: COL.dim });
      text(g, 'PRESS SPACE OR TAP TO START', W / 2, 240, { size: 12, align: 'center', color: COL.cyan, alpha: Math.floor(performance.now() / 500) % 2 ? 1 : 0.35 });
      text(g, `BEST ${pad(best, 5)}`, W / 2, 268, { size: 11, align: 'center', color: COL.dim });
    } else if (state === 'paused') {
      veil();
      text(g, 'PAUSED', W / 2, 170, { size: 28, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, 'P, SPACE OR TAP TO RESUME', W / 2, 200, { size: 12, align: 'center', color: COL.cyan });
    } else if (state === 'over') {
      veil();
      text(g, 'BUILD FAILED', W / 2, 150, { size: 32, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, `SCORE ${pad(score, 5)} · BEST ${pad(best, 5)}`, W / 2, 184, { size: 13, align: 'center' });
      if (newBest) text(g, 'NEW BEST', W / 2, 210, { size: 12, align: 'center', color: COL.cyan });
      text(g, 'SPACE OR TAP TO RETRY', W / 2, 250, { size: 12, align: 'center', color: COL.cyan });
    } else if (banner > 0) {
      text(g, `WAVE ${wave}`, W / 2, 200, { size: 26, align: 'center', font: 'Silkscreen', weight: 400, color: COL.cyan, alpha: Math.min(1, banner * 2) });
    }
  }

  function veil() {
    g.fillStyle = 'rgba(5,5,5,.78)';
    g.fillRect(0, 27, W, H - 40);
  }

  const stop = loop(update, draw);
  return {
    destroy() {
      stop();
      input.destroy();
      el.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onHide);
    },
  };
}
