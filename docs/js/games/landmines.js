// Cartridge 03 — Landmines. Minesweeper on real buttons, so it works with a keyboard and screen readers.
const N = 9;
const MINES = 10;
const NAMES = ['scope creep', 'a merge conflict', 'a prod hotfix', 'a missing semicolon', 'a timezone bug', 'a flaky test', 'a CORS error', 'an off-by-one', 'a memory leak', '“works on my machine”', 'a null pointer', 'cache invalidation'];

export function mount(el, { store }) {
  el.innerHTML = `<div class="mines-bar">
  <span>Bugs left <b data-left>${MINES}</b></span>
  <span>Time <b data-time>000</b></span>
  <button type="button" data-flag aria-pressed="false">Flag mode</button>
  <button type="button" data-new>New board</button>
</div>
<div class="mines-grid" role="grid" aria-label="Landmines board, 9 by 9, ${MINES} bugs hidden" data-grid></div>
<p class="mines-msg" data-msg aria-live="polite">Open every safe cell. A number counts the bugs touching it.</p>
<p class="game-help">Click or Enter to open · right-click, long-press or F to flag · arrow keys to move</p>`;

  const grid = el.querySelector('[data-grid]');
  const msgEl = el.querySelector('[data-msg]');
  const leftEl = el.querySelector('[data-left]');
  const timeEl = el.querySelector('[data-time]');
  const flagBtn = el.querySelector('[data-flag]');

  let mine;
  let open;
  let flag;
  let count;
  let started;
  let done;
  let t0;
  let timer = 0;
  let focusIdx = 40;
  let flagMode = false;
  let suppressClick = false;
  const cells = [];

  const nb = (i) => {
    const r = Math.floor(i / N);
    const c = i % N;
    const out = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc);
      }
    return out;
  };

  function build() {
    grid.innerHTML = '';
    cells.length = 0;
    for (let r = 0; r < N; r++) {
      const row = document.createElement('div');
      row.setAttribute('role', 'row');
      for (let c = 0; c < N; c++) {
        const i = r * N + c;
        const wrap = document.createElement('div');
        wrap.setAttribute('role', 'gridcell');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        b.dataset.i = i;
        b.tabIndex = i === focusIdx ? 0 : -1;
        wrap.append(b);
        row.append(wrap);
        cells.push(b);
      }
      grid.append(row);
    }
  }

  function reset() {
    mine = new Array(N * N).fill(false);
    open = new Array(N * N).fill(false);
    flag = new Array(N * N).fill(false);
    count = new Array(N * N).fill(0);
    started = false;
    done = false;
    clearInterval(timer);
    timeEl.textContent = '000';
    msgEl.textContent = 'Open every safe cell. A number counts the bugs touching it.';
    cells.forEach((_, i) => paint(i));
    updateLeft();
  }

  function place(safe) {
    const banned = new Set([safe, ...nb(safe)]);
    let placed = 0;
    while (placed < MINES) {
      const i = Math.floor(Math.random() * N * N);
      if (mine[i] || banned.has(i)) continue;
      mine[i] = true;
      placed += 1;
    }
    for (let i = 0; i < N * N; i++) count[i] = nb(i).filter((j) => mine[j]).length;
  }

  function paint(i, boom = false) {
    const b = cells[i];
    const r = Math.floor(i / N) + 1;
    const c = (i % N) + 1;
    b.className = 'cell';
    b.removeAttribute('data-n');
    let label;
    if (open[i]) {
      b.classList.add('open');
      b.dataset.n = count[i];
      b.textContent = count[i] || '';
      label = count[i] ? `${count[i]} bug${count[i] > 1 ? 's' : ''} touching` : 'clear';
    } else if (done && mine[i]) {
      b.classList.add(boom ? 'boom' : 'mine');
      b.textContent = '✱';
      label = 'bug';
    } else if (flag[i]) {
      b.classList.add('flag');
      b.textContent = '⚑';
      label = 'flagged';
    } else {
      b.textContent = '';
      label = 'hidden';
    }
    b.setAttribute('aria-label', `Row ${r}, column ${c}: ${label}`);
  }

  function updateLeft() {
    leftEl.textContent = MINES - flag.filter(Boolean).length;
  }

  function reveal(i) {
    if (done || open[i] || flag[i]) return;
    if (!started) {
      place(i);
      started = true;
      t0 = performance.now();
      timer = setInterval(() => {
        timeEl.textContent = String(Math.min(999, Math.floor((performance.now() - t0) / 1000))).padStart(3, '0');
      }, 250);
    }
    if (mine[i]) return lose(i);
    const stack = [i];
    while (stack.length) {
      const j = stack.pop();
      if (open[j] || flag[j]) continue;
      open[j] = true;
      paint(j);
      if (count[j] === 0) for (const k of nb(j)) if (!open[k] && !mine[k]) stack.push(k);
    }
    if (open.filter(Boolean).length === N * N - MINES) win();
  }

  function toggleFlag(i) {
    if (done || open[i]) return;
    flag[i] = !flag[i];
    paint(i);
    updateLeft();
  }

  function lose(i) {
    done = true;
    clearInterval(timer);
    for (let j = 0; j < N * N; j++) paint(j, j === i);
    msgEl.textContent = `You stepped on ${NAMES[i % NAMES.length]}. Build failed. Press New board.`;
  }

  function win() {
    done = true;
    clearInterval(timer);
    const secs = Math.max(1, Math.round((performance.now() - t0) / 1000));
    for (let j = 0; j < N * N; j++) paint(j);
    const best = store.score('landmines', secs, true);
    store.unlock('defused');
    msgEl.textContent = `Defused in ${secs}s.${best ? ' New best time.' : ` Best: ${store.best('landmines')}s.`}`;
  }

  function moveFocus(i) {
    cells[focusIdx].tabIndex = -1;
    focusIdx = i;
    cells[i].tabIndex = 0;
    cells[i].focus();
  }

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.cell');
    if (!b) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const i = Number(b.dataset.i);
    if (focusIdx !== i) moveFocus(i);
    if (flagMode) toggleFlag(i);
    else reveal(i);
  });
  grid.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('.cell');
    if (!b) return;
    e.preventDefault();
    toggleFlag(Number(b.dataset.i));
  });
  let press = 0;
  grid.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.cell');
    if (!b || e.pointerType === 'mouse') return;
    press = setTimeout(() => {
      suppressClick = true;
      toggleFlag(Number(b.dataset.i));
      navigator.vibrate?.(15);
    }, 450);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => grid.addEventListener(t, () => clearTimeout(press)));
  grid.addEventListener('keydown', (e) => {
    const r = Math.floor(focusIdx / N);
    const c = focusIdx % N;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dr, dc] = moves[e.key];
      const rr = Math.max(0, Math.min(N - 1, r + dr));
      const cc = Math.max(0, Math.min(N - 1, c + dc));
      moveFocus(rr * N + cc);
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleFlag(focusIdx);
    }
  });
  flagBtn.addEventListener('click', () => {
    flagMode = !flagMode;
    flagBtn.setAttribute('aria-pressed', String(flagMode));
    flagBtn.textContent = flagMode ? 'Flag mode: on' : 'Flag mode';
  });
  el.querySelector('[data-new]').addEventListener('click', () => {
    reset();
    moveFocus(focusIdx);
  });

  build();
  reset();
  return {
    focus: () => cells[focusIdx].focus({ preventScroll: true }),
    destroy() {
      clearInterval(timer);
      clearTimeout(press);
    },
  };
}
