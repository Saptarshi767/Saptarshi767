// Cartridge 02 — Commit Snake. Collect commits, avoid bugs. Edges wrap around.
import { COL, setupCanvas, text, bindInput, loop, pad } from './kit.js';

const COLS = 24;
const ROWS = 16;
const CELL = 20;
const TOP = 28;
const W = COLS * CELL;
const H = ROWS * CELL + TOP;

const MESSAGES = ['fix: typo', 'feat: add ®', 'chore: coffee', 'wip', 'refactor: everything', 'revert: revert', 'docs: explain the joke', 'fix: works on my machine', 'feat: more cyan', 'test: pray', 'perf: go faster', 'style: brutalism', 'fix: the fix', 'feat: ship it'];
const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export function mount(el, { store }) {
  el.innerHTML = `<canvas width="${W}" height="${H}" role="img" aria-label="Commit Snake. Steer with the arrow keys or swipe. Collect commits, avoid bugs."></canvas>
<p class="game-help">Arrows or W A S D to steer · swipe on touch · P to pause · edges wrap</p>
<div class="pad-grid"><button type="button" data-k="up" aria-label="Up">▲</button><button type="button" data-k="left" aria-label="Left">◀</button><button type="button" data-k="down" aria-label="Down">▼</button><button type="button" data-k="right" aria-label="Right">▶</button></div>`;
  const canvas = el.querySelector('canvas');
  const g = setupCanvas(canvas, W, H);

  let state = 'ready';
  let snake;
  let dir;
  let queue;
  let food;
  let bugs;
  let commits;
  let acc;
  let msg;
  let newBest = false;

  const key = (p) => p.x + p.y * COLS;
  const occupied = () => new Set([...snake.map(key), ...bugs.map(key), food ? key(food) : -1]);
  function empty(avoid = null) {
    const taken = occupied();
    for (let i = 0; i < 500; i++) {
      const p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
      if (taken.has(key(p))) continue;
      if (avoid && Math.abs(p.x - avoid.x) + Math.abs(p.y - avoid.y) < 4) continue;
      return p;
    }
    return null;
  }

  function reset() {
    snake = [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }, { x: 3, y: 8 }];
    dir = DIRS.right;
    queue = [];
    bugs = [];
    food = null;
    food = empty();
    commits = 0;
    acc = 0;
    msg = 'init: curiosity';
    newBest = false;
  }
  reset();

  function steer(name) {
    const d = DIRS[name];
    const last = queue.length ? queue[queue.length - 1] : dir;
    if ((d.x === -last.x && d.y === -last.y) || (d.x === last.x && d.y === last.y)) return;
    if (queue.length < 3) queue.push(d);
  }

  function onPress(a) {
    if (a === 'pause') {
      if (state === 'play') state = 'paused';
      else if (state === 'paused') state = 'play';
      return;
    }
    if (DIRS[a]) {
      if (state === 'ready' || state === 'over') {
        reset();
        state = 'play';
      }
      if (state === 'paused') state = 'play';
      steer(a);
      return;
    }
    if (a === 'start') {
      if (state === 'ready' || state === 'over') {
        reset();
        state = 'play';
      } else if (state === 'paused') state = 'play';
    }
  }

  const input = bindInput(
    el,
    { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'start', Enter: 'start', KeyP: 'pause' },
    onPress,
  );

  // Swipe to steer, tap to start.
  let touch = null;
  canvas.addEventListener('pointerdown', (e) => {
    el.focus({ preventScroll: true });
    touch = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    touch = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return onPress('start');
    onPress(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  const onFocusOut = (e) => {
    if (!el.contains(e.relatedTarget) && state === 'play') state = 'paused';
  };
  el.addEventListener('focusout', onFocusOut);
  const onHide = () => {
    if (document.hidden && state === 'play') state = 'paused';
  };
  document.addEventListener('visibilitychange', onHide);

  function step() {
    if (queue.length) dir = queue.shift();
    const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
    const grow = food && head.x === food.x && head.y === food.y;
    const body = grow ? snake : snake.slice(0, -1);
    if (body.some((p) => p.x === head.x && p.y === head.y) || bugs.some((b) => b.x === head.x && b.y === head.y)) {
      state = 'over';
      newBest = store.score('commit-snake', commits) && commits > 0;
      return;
    }
    snake.unshift(head);
    if (grow) {
      commits += 1;
      msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
      if (commits >= 25) store.unlock('ship-it');
      food = null;
      if (commits % 3 === 0 && bugs.length < 14) {
        const b = empty(head);
        if (b) bugs.push(b);
      }
      food = empty();
    } else {
      snake.pop();
    }
  }

  function update(dt) {
    if (state !== 'play') return;
    acc += dt;
    const interval = Math.max(0.055, 0.125 - commits * 0.0025);
    while (acc >= interval && state === 'play') {
      acc -= interval;
      step();
    }
  }

  function cellRect(p, inset) {
    return [p.x * CELL + inset, TOP + p.y * CELL + inset, CELL - inset * 2, CELL - inset * 2];
  }

  function draw() {
    g.fillStyle = COL.ink;
    g.fillRect(0, 0, W, H);
    text(g, `COMMITS ${pad(commits, 3)}`, 10, 18, { size: 12 });
    text(g, `BUGS ${bugs.length}`, 150, 18, { size: 12, color: COL.dim });
    text(g, `LAST: ${msg}`, W - 10, 18, { size: 11, align: 'right', color: COL.cyan });
    g.fillStyle = COL.rule;
    g.fillRect(0, TOP - 2, W, 1);

    g.fillStyle = '#1A1A1A';
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) g.fillRect(x * CELL + 9, TOP + y * CELL + 9, 2, 2);

    if (food) {
      // A commit node: cyan ring.
      g.fillStyle = COL.cyan;
      g.fillRect(...cellRect(food, 3));
      g.fillStyle = COL.ink;
      g.fillRect(...cellRect(food, 7));
    }
    g.strokeStyle = COL.white;
    g.lineWidth = 3;
    for (const b of bugs) {
      const [x, y, w, h] = cellRect(b, 4);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y + h);
      g.moveTo(x + w, y);
      g.lineTo(x, y + h);
      g.stroke();
    }
    snake.forEach((p, i) => {
      g.fillStyle = i === 0 ? COL.white : COL.cyan;
      g.fillRect(...cellRect(p, 1));
    });
    const h = snake[0];
    g.fillStyle = COL.ink;
    const cx = h.x * CELL + CELL / 2 + dir.x * 4;
    const cy = TOP + h.y * CELL + CELL / 2 + dir.y * 4;
    g.fillRect(cx - 1 - dir.y * 4, cy - 1 - dir.x * 4, 3, 3);
    g.fillRect(cx - 1 + dir.y * 4, cy - 1 + dir.x * 4, 3, 3);

    const best = store.best('commit-snake') ?? 0;
    if (state !== 'play') {
      g.fillStyle = 'rgba(5,5,5,.8)';
      g.fillRect(0, TOP - 1, W, H - TOP + 1);
    }
    if (state === 'ready') {
      text(g, 'COMMIT SNAKE', W / 2, 140, { size: 32, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, 'COLLECT COMMITS. AVOID BUGS.', W / 2, 172, { size: 12, align: 'center', color: COL.dim });
      text(g, 'ARROW KEY, SPACE OR TAP TO START', W / 2, 230, { size: 12, align: 'center', color: COL.cyan, alpha: Math.floor(performance.now() / 500) % 2 ? 1 : 0.35 });
      text(g, `BEST ${pad(best, 3)} COMMITS`, W / 2, 258, { size: 11, align: 'center', color: COL.dim });
    } else if (state === 'paused') {
      text(g, 'PAUSED', W / 2, 170, { size: 28, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, 'P, SPACE OR TAP TO RESUME', W / 2, 200, { size: 12, align: 'center', color: COL.cyan });
    } else if (state === 'over') {
      text(g, 'BUILD FAILED', W / 2, 140, { size: 32, align: 'center', font: 'Silkscreen', weight: 400 });
      text(g, `AT COMMIT ${commits} · BEST ${best}`, W / 2, 174, { size: 13, align: 'center' });
      if (newBest) text(g, 'NEW BEST', W / 2, 200, { size: 12, align: 'center', color: COL.cyan });
      text(g, 'SPACE OR TAP TO RETRY', W / 2, 240, { size: 12, align: 'center', color: COL.cyan });
    }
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
