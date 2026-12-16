// Shared bits for the canvas games.
export const COL = { ink: '#050505', cyan: '#00E5FF', white: '#FFFFFF', dim: '#8A8A8A', rule: '#1E1E1E' };

// Crisp canvas: the backing store follows the displayed size × device pixel ratio,
// while games keep drawing in fixed logical units (w × h).
export function setupCanvas(canvas, w, h) {
  const g = canvas.getContext('2d');
  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = ((canvas.clientWidth || w) / w) * dpr;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingEnabled = false;
  };
  fit();
  new ResizeObserver(fit).observe(canvas);
  return g;
}

export function text(g, str, x, y, { size = 12, color = COL.white, align = 'left', font = 'Space Mono', weight = 700, alpha = 1 } = {}) {
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.font = `${weight} ${size}px "${font}", monospace`;
  g.fillText(str, x, y);
  g.restore();
}

export function sprite(g, rows, x, y, s, color) {
  g.fillStyle = color;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) if (row[c] === 'X') g.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
  }
}

// Keyboard + on-screen pad. `map` turns KeyboardEvent.code into an action name.
export function bindInput(el, map, onPress) {
  const held = new Set();
  const down = (e) => {
    const a = map[e.code];
    if (!a || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!held.has(a)) {
      held.add(a);
      onPress(a);
    }
  };
  const up = (e) => {
    const a = map[e.code];
    if (a) held.delete(a);
  };
  const out = (e) => {
    if (!el.contains(e.relatedTarget)) held.clear();
  };
  el.addEventListener('keydown', down);
  el.addEventListener('keyup', up);
  el.addEventListener('focusout', out);

  el.querySelectorAll('[data-k]').forEach((b) => {
    const a = b.dataset.k;
    const off = () => held.delete(a);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      held.add(a);
      onPress(a);
    });
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  return {
    held,
    destroy() {
      el.removeEventListener('keydown', down);
      el.removeEventListener('keyup', up);
      el.removeEventListener('focusout', out);
    },
  };
}

// requestAnimationFrame loop with a capped delta, paused while the tab is hidden.
export function loop(update, draw) {
  let raf = 0;
  let last = performance.now();
  const tick = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    update(dt);
    draw();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

export const pad = (n, len) => String(n).padStart(len, '0');
