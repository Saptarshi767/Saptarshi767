// Builds every static poster in /assets. Run: npm run posters (from /build).
import { readFile } from 'node:fs/promises';
import { loadFonts, line, fit, block, measure, svg, save, C } from './lib/type.mjs';

const W = 1200;
const M = 48;
const INNER = W - 2 * M;

// ---------------------------------------------------------------- helpers

// Plate header: three labels and a hairline, the same on every poster.
function meta(f, { left, center = '', right, fg = C.white, dim = '#8A8A8A', y = 40, w = W }) {
  const a = line(f.monoBold, left, { x: M, top: y, size: 14, tracking: 60 }).d;
  const b = center ? line(f.mono, center, { x: w / 2, top: y, size: 14, tracking: 60, align: 'center' }).d : '';
  const c = line(f.mono, right, { x: w - M, top: y, size: 14, tracking: 60, align: 'right' }).d;
  return `<path d="${a}" fill="${fg}"/><path d="${b}${c}" fill="${dim}"/><rect x="${M}" y="${y + 30}" width="${w - 2 * M}" height="1" fill="${fg}"/>`;
}

// Pixel sprite from strings of "X" and "." as one path.
function pixels(rows, x, y, s) {
  let d = '';
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === 'X') d += `M${x + c * s} ${y + r * s}h${s}v${s}h-${s}z`;
    });
  });
  return d;
}

// Swiss asterisk: `arms` bars rotated around a centre.
function asterisk(cx, cy, r, w, arms = 6) {
  let d = '';
  for (let i = 0; i < arms; i++) {
    const a = (Math.PI / arms) * i;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const pts = [[-r, -w / 2], [r, -w / 2], [r, w / 2], [-r, w / 2]].map(([px, py]) => [cx + px * c - py * s, cy + px * s + py * c]);
    d += `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
  }
  return d;
}

// A play triangle (Space Mono has no ▶ glyph).
const tri = (x, y, s) => `M${x} ${y}l${s} ${s / 2}l-${s} ${s / 2}z`;

const BUG_A = ['..X.....X..', '...X...X...', '..XXXXXXX..', '.XX.XXX.XX.', 'XXXXXXXXXXX', 'X.XXXXXXX.X', 'X.X.....X.X', '...XX.XX...'];
const BUG_B = ['..X.....X..', 'X..X...X..X', 'X.XXXXXXX.X', 'XXX.XXX.XXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..X.....X..', '.X.......X.'];
const SHIP = ['......X......', '.....XXX.....', '.XXXXXXXXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX'];
const COIN = ['...XXXX...', '.XXXXXXXX.', '.XXX..XXX.', 'XXX.XXX.XX', 'XXX.XXXXXX', 'XXX.XXXXXX', 'XXX.XXX.XX', '.XXX..XXX.', '.XXXXXXXX.', '...XXXX...'];

const PAGES = 'https://saptarshi767.github.io/Saptarshi767/';

// ---------------------------------------------------------------- 01 hero

function hero(f) {
  const H = 1380;
  const n1s = fit(f.anton, 'SAPTARSHI', INNER);
  const n1 = line(f.anton, 'SAPTARSHI', { x: M, top: 112, size: n1s });
  const n2s = fit(f.archivo, 'MAHAPATRA', INNER - 96);
  const n2 = line(f.archivo, 'MAHAPATRA', { x: M + 4, top: n1.y - n1.height * 0.2, size: n2s });
  const reg = line(f.archivo, '®', { x: W - M, top: n2.top - 4, size: n2s * 0.62, align: 'right' });

  // Glitch bands across the first name line.
  const bands = [
    [0.12, 0.14],
    [0.5, 0.07],
    [0.78, 0.1],
  ].map(([at, h]) => [n1.top + n1.height * at, n1.height * h]);

  const sub = n2.y + 74;
  const subL = line(f.mono, 'Nº 001 — A SELF-PORTRAIT SET IN TYPE', { x: M, top: sub, size: 15, tracking: 60 });
  const subR = line(f.mono, 'BASED IN INDIA', { x: W - M, top: sub, size: 15, tracking: 60, align: 'right' });

  // "NOT JUST / ANOTHER / [rotating word]"
  const cs = 92;
  const step = 98;
  const ct = sub + 74;
  const c1 = line(f.archivo, 'NOT JUST', { x: M, top: ct, size: cs });
  const c2 = line(f.archivo, 'ANOTHER', { x: M, top: ct + step, size: cs });
  const words = ['DEVELOPER.', 'ENGINEER.', 'DESIGNER.', 'AUTOMATOR.', 'DEVELOPER.'];
  const rt = ct + step * 2;
  const rot = words.map((w, i) => line(f.archivo, w, { x: M, top: rt + i * step, size: cs }).d).join('');
  const capH = f.archivo.capRatio * cs;

  // "a creative / error." in the italic serif, right aligned.
  const st = rt + step - 4;
  const s1 = line(f.serif, 'a creative', { x: W - M, top: st, size: 150, align: 'right' });
  const s2 = line(f.serif, 'error.', { x: W - M + 6, top: s1.y + 36, size: 250, align: 'right' });

  // Left stack under the claim.
  const axisTop = st + 70;
  const axis = ['ENGINEERING ×', 'DESIGN ×', 'AI'].map((t, i) => line(f.monoBold, t, { x: M, top: axisTop + i * 40, size: 26, tracking: 40 }));
  const cursorX = axis[2].x + axis[2].width + 10;

  // Marquee band.
  const bandY = 1196;
  const T = 'ENGINEERING × DESIGN × AI — BUILDING THINGS — BREAKING THINGS — AUTOMATING THINGS — ';
  const ms = 22;
  const one = measure(f.monoBold, T + T, ms, 40) - measure(f.monoBold, T, ms, 40);
  const mq = line(f.monoBold, T + T + T, { x: M, top: bandY + 22, size: ms, tracking: 40 });

  const foot = 1300;
  const fl = line(f.monoBold, 'SCROLL TO EXPLORE', { x: M, top: foot, size: 16, tracking: 80 });
  const arrow = line(f.monoBold, '↓', { x: fl.x + fl.width + 14, top: foot - 1, size: 18 });
  const fr = line(f.mono, 'CLICK TO ENTER THE EXHIBITION ↗', { x: W - M, top: foot, size: 16, tracking: 60, align: 'right' });

  const css = `
.gl{opacity:0;animation:gl 6.5s steps(1,end) infinite}
.gl.b{animation-duration:8.3s;animation-delay:1.2s}
.gl.c{animation-duration:5.1s;animation-delay:2.7s}
@keyframes gl{0%{opacity:0;transform:translateX(0)}86%{opacity:1;transform:translateX(-26px)}88%{transform:translateX(18px)}90%{transform:translateX(-8px)}92%{opacity:0;transform:translateX(0)}100%{opacity:0}}
.rot{animation:rot 11s cubic-bezier(.8,0,.15,1) infinite}
@keyframes rot{0%,20%{transform:translateY(0)}25%,45%{transform:translateY(-${step}px)}50%,70%{transform:translateY(-${step * 2}px)}75%,95%{transform:translateY(-${step * 3}px)}100%{transform:translateY(-${step * 4}px)}}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 18s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.mq{animation:mq 22s linear infinite}
@keyframes mq{to{transform:translateX(-${one.toFixed(2)}px)}}
.blink{animation:blink 1.1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}
.bob{animation:bob 1.6s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(6px)}}
`;

  const body = `
<rect width="${W}" height="${H}" fill="${C.ink}"/>
<defs>
  <path id="n1" d="${n1.d}"/>
  ${bands.map(([y, h], i) => `<clipPath id="b${i}"><rect x="0" y="${y.toFixed(1)}" width="${W}" height="${h.toFixed(1)}"/></clipPath>`).join('')}
  <clipPath id="win"><rect x="0" y="${rt - 16}" width="${W}" height="${(capH + 30).toFixed(1)}"/></clipPath>
  <clipPath id="band"><rect x="0" y="${bandY}" width="${W}" height="64"/></clipPath>
</defs>
${meta(f, { left: 'SAPTARSHI MAHAPATRA®', center: 'INDEX SM-001 — EXPERIMENTAL TYPOGRAPHY', right: 'VOL. 001 / 2026' })}
<use href="#n1" fill="${C.cyan}"/>
<g clip-path="url(#b0)"><g class="gl a"><rect x="-100" y="0" width="${W + 200}" height="${H}" fill="${C.ink}"/><use href="#n1" fill="${C.white}"/></g></g>
<g clip-path="url(#b1)"><g class="gl b"><rect x="-100" y="0" width="${W + 200}" height="${H}" fill="${C.ink}"/><use href="#n1" fill="${C.cyan}"/></g></g>
<g clip-path="url(#b2)"><g class="gl c"><rect x="-100" y="0" width="${W + 200}" height="${H}" fill="${C.cyan}"/><use href="#n1" fill="${C.ink}"/></g></g>
<path d="${n2.d}" fill="none" stroke="${C.white}" stroke-width="2.5"/>
<path d="${reg.d}" fill="${C.white}" stroke="${C.ink}" stroke-width="10" paint-order="stroke"/>
<path d="${subL.d}${subR.d}" fill="#8A8A8A"/>
<rect x="${M}" y="${sub + 30}" width="${INNER}" height="1" fill="${C.rule}"/>
<path d="${c1.d}${c2.d}" fill="${C.white}"/>
<g clip-path="url(#win)"><path class="rot" d="${rot}" fill="${C.cyan}"/></g>
<path class="spin" d="${asterisk(1040, ct + 120, 96, 26)}" fill="${C.cyan}"/>
<path d="${s1.d}" fill="${C.white}"/>
<path d="${s2.d}" fill="${C.cyan}"/>
<path d="${axis.map((a) => a.d).join('')}" fill="${C.white}"/>
<rect class="blink" x="${cursorX.toFixed(1)}" y="${(axis[2].top - 2).toFixed(1)}" width="16" height="${(axis[2].height + 4).toFixed(1)}" fill="${C.cyan}"/>
<rect x="0" y="${bandY}" width="${W}" height="64" fill="${C.cyan}"/>
<g clip-path="url(#band)"><path class="mq" d="${mq.d}" fill="${C.ink}"/></g>
<path d="${fl.d}" fill="${C.white}"/>
<path class="bob" d="${arrow.d}" fill="${C.cyan}"/>
<path d="${fr.d}" fill="${C.cyan}"/>
`;
  return svg({
    w: W,
    h: H,
    title: 'SAPTARSHI MAHAPATRA® — Vol. 001 / 2026',
    desc: 'Not just another developer. A creative error. Engineering × design × AI. Scroll to explore.',
    css,
    body,
  });
}

// ---------------------------------------------------------------- 02 statement

function hello(f) {
  const H = 820;
  const hs = fit(f.archivo, 'INTERNET.', INNER + 8);
  const h1 = line(f.archivo, 'HELLO,', { x: M - 4, top: 128, size: hs });
  const h2 = line(f.archivo, 'INTERNET.', { x: M - 4, top: h1.y + 58, size: hs });
  const pad = 16;

  const s = line(f.serif, 'My brain runs on curiosity.', { x: M, top: h2.y + 92, size: 64 });

  const ms = 22;
  const l1a = 'Building things, ';
  const l1b = 'breaking things,';
  const bt = s.y + 70;
  const b1 = line(f.mono, l1a + l1b, { x: M, top: bt, size: ms });
  const b2 = line(f.mono, 'automating things, and occasionally', { x: M, top: bt + 38, size: ms });
  const b3 = line(f.mono, 'making them look beautiful.', { x: M, top: bt + 76, size: ms });
  const strikeX = M + measure(f.mono, l1a, ms);
  const strikeW = measure(f.mono, l1b, ms);

  const big = line(f.anton, '02', { x: W - 52, top: H - 330, size: 420, align: 'right' });
  const vert = line(f.monoBold, 'MY BRAIN RUNS ON CURIOSITY', { x: 0, y: 0, size: 14, tracking: 120 });

  const css = `
.hl{transform-box:fill-box;transform-origin:left center;animation:hl 1.2s cubic-bezier(.8,0,.2,1) .3s both}
@keyframes hl{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.st{transform-box:fill-box;transform-origin:left center;animation:st 6s cubic-bezier(.8,0,.2,1) infinite}
@keyframes st{0%,10%{transform:scaleX(0)}25%,70%{transform:scaleX(1)}85%,100%{transform:scaleX(0)}}
`;
  const body = `
<rect width="${W}" height="${H}" fill="${C.paper}"/>
${meta(f, { left: 'PLATE 02 — STATEMENT', center: 'HELLO, INTERNET.', right: 'SM-002', fg: C.ink, dim: '#555555' })}
<rect class="hl" x="${M - 4 - pad}" y="${(h2.top - pad).toFixed(1)}" width="${(h2.width + pad * 2).toFixed(1)}" height="${(h2.height + pad * 2).toFixed(1)}" fill="${C.cyan}"/>
<path d="${h1.d}${h2.d}" fill="${C.ink}"/>
<path d="${big.d}" fill="none" stroke="${C.ink}" stroke-width="2"/>
<path d="${s.d}" fill="${C.ink}"/>
<path d="${b1.d}${b2.d}${b3.d}" fill="${C.ink}"/>
<rect class="st" x="${strikeX.toFixed(1)}" y="${(b1.top + b1.height / 2 - 2).toFixed(1)}" width="${strikeW.toFixed(1)}" height="4" fill="${C.ink}"/>
<g transform="translate(${W - 20} ${H - 44}) rotate(-90)"><path d="${vert.d}" fill="${C.ink}"/></g>
`;
  return svg({
    w: W,
    h: H,
    title: 'Hello, internet.',
    desc: 'My brain runs on curiosity. Building things, breaking things, automating things, and occasionally making them look beautiful.',
    css,
    body,
  });
}

// ---------------------------------------------------------------- 03 index of tools

const TOOLS = [
  ['LANGUAGES', 'JavaScript · TypeScript · Python · Solidity · Java · C++'],
  ['FRONT END', 'React · Next.js · Vue.js · Angular · HTML · CSS'],
  ['BACK END', 'Node.js · Express · Django · FastAPI · Flask'],
  ['CHAIN', 'Ethereum · Solidity · Web3.js · MetaMask · Chainlink'],
  ['DATA / AI', 'TensorFlow · PyTorch · Pandas · NumPy · scikit-learn'],
  ['STORAGE', 'MongoDB · PostgreSQL · MySQL · Redis'],
  ['CLOUD', 'AWS · Google Cloud · Azure · Docker · Kubernetes'],
];

function tools(f) {
  // One word, five typefaces, one cap height.
  const cap = 170;
  const letters = [
    ['I', f.anton, 'fill'],
    ['N', f.serif, 'white'],
    ['D', f.archivo, 'fill'],
    ['E', f.pixel, 'white'],
    ['X', f.anton, 'outline'],
  ];
  let x = M;
  const top = 116;
  const parts = letters.map(([ch, font, style]) => {
    const size = cap / font.capRatio;
    const l = line(font, ch, { x, top, size });
    x += l.width + 20;
    return { ...l, style };
  });
  const note = ['OF TOOLS —', 'USED, BROKEN', 'AND FIXED AGAIN.'].map((t, i) => line(f.monoBold, t, { x: x + 36, top: top + 6 + i * 34, size: 20, tracking: 40 }));
  const noteR = line(f.mono, '07 DISCIPLINES', { x: W - M, top: top + cap - 14, size: 14, tracking: 60, align: 'right' });

  const y0 = 352;
  const rh = 96;
  const rows = TOOLS.map(([name, list], i) => {
    const y = y0 + i * rh;
    const no = line(f.monoBold, String(i + 1).padStart(2, '0'), { x: M + 26, top: y + 34, size: 14, tracking: 60 });
    const nm = line(f.anton, name, { x: M + 90, top: y + 26, size: 48 / f.anton.capRatio });
    // Wrap between items so no line ends on a dangling separator.
    const items = list.split(' · ');
    const lines = [];
    let cur = '';
    for (const it of items) {
      const next = cur ? `${cur} · ${it}` : it;
      if (cur && measure(f.mono, next, 19) > W - M - 600) {
        lines.push(cur);
        cur = it;
      } else cur = next;
    }
    lines.push(cur);
    const tl = { d: lines.map((t, k) => line(f.mono, t, { x: 600, top: y + 30 + k * 29, size: 19 }).d).join('') };
    return { y, no, nm, tl };
  });
  const H = y0 + TOOLS.length * rh + 72;

  const css = `
.scan{animation:scan 8.4s steps(7,end) infinite}
@keyframes scan{to{transform:translateY(${TOOLS.length * rh}px)}}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 14s linear infinite reverse}
@keyframes spin{to{transform:rotate(360deg)}}
`;
  const body = `
<rect width="${W}" height="${H}" fill="${C.ink}"/>
${meta(f, { left: 'PLATE 03 — INDEX OF TOOLS', center: 'FIVE TYPEFACES, ONE WORD', right: 'SM-003' })}
${parts
  .map((p) =>
    p.style === 'outline'
      ? `<path d="${p.d}" fill="none" stroke="${C.cyan}" stroke-width="2.5"/>`
      : `<path d="${p.d}" fill="${p.style === 'fill' ? C.cyan : C.white}"/>`,
  )
  .join('')}
<path d="${note.map((n) => n.d).join('')}" fill="${C.white}"/>
<path d="${noteR.d}" fill="#8A8A8A"/>
<path class="spin" d="${asterisk(W - M - 56, top + 56, 56, 16, 4)}" fill="${C.cyan}"/>
${rows
  .map(
    (r) => `<rect x="${M}" y="${r.y}" width="${INNER}" height="1" fill="#3A3A3A"/>
<path d="${r.no.d}" fill="#8A8A8A"/><path d="${r.nm.d}" fill="${C.cyan}"/><path d="${r.tl.d}" fill="${C.white}"/>`,
  )
  .join('\n')}
<rect x="${M}" y="${y0 + TOOLS.length * rh}" width="${INNER}" height="1" fill="#3A3A3A"/>
<rect class="scan" x="${M}" y="${y0 + 34}" width="12" height="12" fill="${C.cyan}"/>
`;
  return svg({
    w: W,
    h: H,
    title: 'Index of tools',
    desc: TOOLS.map(([a, b]) => `${a}: ${b}`).join('. '),
    css,
    body,
  });
}

// ---------------------------------------------------------------- 05 arcade

function arcade(f) {
  const H = 600;
  const ts = fit(f.pixel, 'THE ARCADE', INNER);
  const t = line(f.pixel, 'THE ARCADE', { x: M, top: 124, size: ts });
  const ic = line(f.pixel, 'INSERT COIN', { x: M, top: t.y + 64, size: 52 });
  const l1 = line(f.mono, 'FOUR ORIGINAL MINI-GAMES. PLAYABLE IN THE BROWSER.', { x: M, top: ic.y + 60, size: 19, tracking: 30 });
  const l2 = line(f.mono, 'PICK A CARTRIDGE BELOW ↓', { x: M, top: ic.y + 96, size: 19, tracking: 30 });
  const credits = line(f.pixel, 'CREDIT 00', { x: W - M, top: H - 70, size: 26, align: 'right' });
  const coinX = W - M - 110;
  const coinY = ic.top - 14;

  const css = `
.blink{animation:blink 1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}
.coin{transform-box:fill-box;transform-origin:center;animation:coin 1.4s steps(6,end) infinite}
@keyframes coin{25%{transform:scaleX(.15)}50%{transform:scaleX(1)}75%{transform:scaleX(.15)}}
`;
  const body = `
<defs><pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#FFFFFF" opacity=".06"/></pattern></defs>
<rect width="${W}" height="${H}" fill="${C.ink}"/>
${meta(f, { left: 'PLATE 05 — THE ARCADE', center: 'HIDDEN FLOOR', right: 'SM-005' })}
<path d="${t.d}" fill="${C.white}"/>
<path class="blink" d="${ic.d}" fill="${C.cyan}"/>
<path class="coin" d="${pixels(COIN, coinX, coinY, 11)}" fill="${C.cyan}"/>
<path d="${l1.d}${l2.d}" fill="${C.white}"/>
<path d="${credits.d}" fill="#8A8A8A"/>
<rect width="${W}" height="${H}" fill="url(#scan)"/>
`;
  return svg({ w: W, h: H, title: 'The arcade — insert coin', desc: 'Four original mini-games, playable in the browser. Pick a cartridge below.', css, body });
}

const GAMES = [
  { id: 'bug-hunter', no: '01', title: ['BUG', 'HUNTER'], line: 'Destroy the bugs in my code.', bg: C.cyan, fg: C.ink },
  { id: 'commit-snake', no: '02', title: ['COMMIT', 'SNAKE'], line: 'Collect commits. Avoid bugs.', bg: C.ink, fg: C.cyan },
  { id: 'landmines', no: '03', title: ['LAND', 'MINES'], line: 'Navigate my project landmines.', bg: C.paper, fg: C.ink },
  { id: 'hack-the-terminal', no: '04', title: ['HACK THE', 'TERMINAL'], line: 'Solve the secret password puzzle.', bg: C.ink, fg: C.white },
];

function cartridge(f, g) {
  const w = 600;
  const h = 400;
  const fg = g.fg;
  const no = line(f.pixel, g.no, { x: 32, top: 34, size: 26 });
  const lab = line(f.mono, 'CARTRIDGE', { x: 32 + no.width + 14, top: 38, size: 13, tracking: 80 });
  const tsize = Math.min(64, ...g.title.map((t) => fit(f.pixel, t, 264)));
  const t1 = line(f.pixel, g.title[0], { x: 32, top: 104, size: tsize });
  const t2 = line(f.pixel, g.title[1], { x: 32, top: t1.y + 20, size: tsize });
  const sub = block(f.mono, g.line, { x: 32, top: t2.y + 34, size: 17, leading: 1.5, maxWidth: 270 });
  const ps = line(f.monoBold, 'PRESS START', { x: 56, top: h - 54, size: 15, tracking: 80 });

  let art = '';
  let css = `.blink{animation:blink 1s steps(1,end) infinite}@keyframes blink{50%{opacity:0}}`;
  if (g.id === 'bug-hunter') {
    art = `<g class="fa"><path d="${pixels(BUG_A, 380, 64, 12)}" fill="${fg}"/></g><g class="fb"><path d="${pixels(BUG_B, 380, 64, 12)}" fill="${fg}"/></g>
<g class="fb"><path d="${pixels(BUG_A, 486, 196, 6)}" fill="${fg}"/></g><g class="fa"><path d="${pixels(BUG_B, 486, 196, 6)}" fill="${fg}"/></g>
<path d="${pixels(SHIP, 410, 322, 6)}" fill="${fg}"/>
<rect class="shot" x="446" y="300" width="6" height="22" fill="${fg}"/>`;
    css += `.fa{animation:fa 1s steps(1,end) infinite}.fb{animation:fa 1s steps(1,end) infinite reverse}@keyframes fa{50%{opacity:0}}
.shot{animation:shot 1.1s linear infinite}@keyframes shot{from{transform:translateY(0);opacity:1}80%{opacity:1}to{transform:translateY(-200px);opacity:0}}`;
  } else if (g.id === 'commit-snake') {
    let dots = '';
    for (let gx = 340; gx <= 560; gx += 24) for (let gy = 60; gy <= 340; gy += 24) dots += `M${gx} ${gy}h2v2h-2z`;
    const bugX = (cx, cy) => `M${cx - 10} ${cy - 6}l4-4 6 6 6-6 4 4-6 6 6 6-4 4-6-6-6 6-4-4 6-6z`;
    art = `<path d="${dots}" fill="#FFFFFF" opacity=".25"/>
<path class="snake" d="M340 316H460V220H364V124H556V292" pathLength="1000" fill="none" stroke="${fg}" stroke-width="20" stroke-dasharray="190 810" stroke-linecap="square"/>
<rect x="508" y="268" width="20" height="20" fill="${fg}"/><rect x="412" y="172" width="20" height="20" fill="${fg}"/>
<path d="${bugX(530, 132)}${bugX(386, 268)}" fill="${C.white}"/>`;
    css += `.snake{animation:snake 6s linear infinite}@keyframes snake{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}`;
  } else if (g.id === 'landmines') {
    const grid = ['1#2#1.', '12##1.', '.1?21.', '.12#21', '..1##1'];
    let hid = '';
    let num = '';
    let cells = '';
    const cs = 40;
    const gx = 336;
    const gy = 66;
    grid.forEach((row, r) =>
      [...row].forEach((ch, c) => {
        const x = gx + c * cs;
        const y = gy + r * cs;
        if (ch === '#') hid += `M${x + 2} ${y + 2}h${cs - 4}v${cs - 4}h-${cs - 4}z`;
        else {
          cells += `M${x + 2} ${y + 2}h${cs - 4}v${cs - 4}h-${cs - 4}z`;
          if (/[0-9]/.test(ch)) num += line(f.monoBold, ch, { x: x + cs / 2, top: y + 12, size: 22, align: 'center' }).d;
        }
      }),
    );
    const mx = gx + 2 * cs + cs / 2;
    const my = gy + 2 * cs + cs / 2;
    art = `<path d="${cells}" fill="none" stroke="${fg}" stroke-width="1.5"/><path d="${hid}" fill="${fg}"/><path d="${num}" fill="${fg}"/>
<rect class="boom" x="${gx + 2 * cs + 2}" y="${gy + 2 * cs + 2}" width="${cs - 4}" height="${cs - 4}" fill="${C.cyan}"/>
<path d="${asterisk(mx, my, 13, 5, 4)}" fill="${fg}"/>
<path d="M${gx + 3 * cs + 14} ${gy + 10}v22M${gx + 3 * cs + 14} ${gy + 10}l14 6-14 6" fill="${C.cyan}" stroke="${C.cyan}" stroke-width="3"/>`;
    css += `.boom{animation:blink 1.4s steps(1,end) infinite}`;
  } else {
    const lines = ['$ ls -a', '.  ..  .secret  notes.log', '$ cat .secret', 'XXXXXXXX  (rot13)', '$ unlock ********'];
    const tx = 330;
    const tl = lines.map((t, i) => line(f.mono, t, { x: tx, top: 104 + i * 32, size: 14 }).d).join('');
    const denied = line(f.monoBold, 'ACCESS DENIED', { x: tx, top: 104 + 5 * 32, size: 14, tracking: 60 });
    const prompt = line(f.mono, '$', { x: tx, top: 104 + 6 * 32, size: 14 });
    const tt = line(f.mono, 'sm-001:~', { x: tx, top: 66, size: 12, tracking: 60 });
    art = `<rect x="314" y="52" width="262" height="304" fill="none" stroke="${C.cyan}" stroke-width="2"/><rect x="314" y="52" width="262" height="30" fill="${C.cyan}"/>
<path d="${tt.d}" fill="${C.ink}"/><path d="${tl}" fill="${fg}"/><path class="deny" d="${denied.d}" fill="${C.cyan}"/>
<path d="${prompt.d}" fill="${fg}"/><rect class="blink" x="${prompt.x + prompt.width + 10}" y="${prompt.top - 2}" width="10" height="${prompt.height + 4}" fill="${C.cyan}"/>`;
    css += `.deny{animation:deny 2.4s steps(1,end) infinite}@keyframes deny{0%,40%{opacity:1}45%{opacity:0}50%{opacity:1}55%,100%{opacity:0}}`;
  }

  const body = `
<rect width="${w}" height="${h}" fill="${g.bg}"/>
<path d="${no.d}${t1.d}${t2.d}" fill="${fg}"/>
<path d="${lab.d}${sub.d}" fill="${fg}" opacity=".85"/>
<path class="blink" d="${tri(32, h - 55, 14)}" fill="${fg}"/>
<path d="${ps.d}" fill="${fg}"/>
${art}
`;
  return svg({ w, h, title: `Cartridge ${g.no}: ${g.title.join(' ')}`, desc: `${g.line} Opens the game on the exhibition site.`, css, body });
}

// ---------------------------------------------------------------- 06 archive

const WORKS = [
  { n: '01', title: ['FLOWBIT', 'ORCHESTRATOR'], desc: 'AI workflow orchestrator. LangFlow builds the LLM flows, a Next.js front end runs them with real-time execution, monitoring and logs.', medium: 'TYPESCRIPT · AI', year: '2026', repo: 'Flowbit_orchestrator', live: true },
  { n: '02', title: ['TRUSTMARK'], desc: 'Reputation tags for Ethereum wallets. Reads transactions, classifies addresses and flags suspicious activity. Flask app plus a Chrome extension.', medium: 'PYTHON · WEB3', year: '2025', repo: 'TrustMark', live: true },
  { n: '03', title: ['AI DOC', 'MAKER'], desc: 'Generate, refine and export business documents with AI assistance, as Word files or PowerPoint decks.', medium: 'TYPESCRIPT · AI', year: '2025', repo: 'Ai_Doc_maker' },
  { n: '04', title: ['END-TO-END', 'OCR'], desc: 'Image in, text out. An optical character recognition pipeline shipped as a Streamlit app.', medium: 'PYTHON · VISION', year: '2025', repo: 'End_to_End_Ocr', live: true },
  { n: '05', title: ['CODE REVIEW', 'ASSISTANT'], desc: 'An assistant for reviewing code, written in Python and deployed on Vercel.', medium: 'PYTHON · AI', year: '2025', repo: 'code-review-assistant', live: true },
  { n: '06', title: ['RODENT', 'DETECTOR'], desc: 'An Arduino and a light-dependent resistor that count rodents entering and leaving an area, with live feedback on the serial monitor.', medium: 'C++ · HARDWARE', year: '2025', repo: 'rodent-detector' },
  { n: '07', title: ['TRIPPOOL'], desc: 'Split trip expenses with friends. A JavaScript app on Vercel with a Postgres database on Neon.', medium: 'JAVASCRIPT', year: '2026', repo: 'TripPool', live: true },
  { n: '08', title: ['DATA', 'ANALYTICS'], desc: 'A portfolio of scrapers, automation scripts and Power BI dashboards built on real business datasets.', medium: 'PYTHON · POWER BI', year: '2025', repo: 'data-analytics-portfolio' },
];

function archiveHead(f) {
  const H = 440;
  const s = fit(f.anton, 'THE ARCHIVE', INNER);
  const t = line(f.anton, 'THE ARCHIVE', { x: M, top: 108, size: s });
  const sub = line(f.serif, 'Selected works, 2024 — 2026', { x: M, top: t.y + 36, size: 46 });
  const r = line(f.mono, '08 ENTRIES · EACH CARD OPENS ITS REPOSITORY', { x: W - M, top: t.y + 50, size: 14, tracking: 60, align: 'right' });
  const body = `
<rect width="${W}" height="${H}" fill="${C.paper}"/>
${meta(f, { left: 'PLATE 06 — THE ARCHIVE', center: 'SELECTED WORKS', right: 'SM-006', fg: C.ink, dim: '#555555' })}
<path d="${t.d}" fill="${C.ink}"/>
<rect x="${M}" y="${(t.top + t.height * 0.56).toFixed(1)}" width="${INNER}" height="10" fill="${C.cyan}"/>
<path d="${sub.d}" fill="${C.ink}"/><path d="${r.d}" fill="#555555"/>
`;
  return svg({ w: W, h: H, title: 'The archive — selected works, 2024 to 2026', desc: 'Eight entries. Each card opens its repository.', body });
}

// Four layouts, arranged so neighbours never match.
const LAYOUT = ['A', 'B', 'C', 'D', 'B', 'A', 'D', 'C'];

function card(f, wk, i) {
  const w = 600;
  const h = 380;
  const v = LAYOUT[i];
  const pal = { A: [C.ink, C.white, C.cyan], B: [C.cyan, C.ink, C.ink], C: [C.paper, C.ink, C.ink], D: [C.ink, C.white, C.cyan] }[v];
  const [bg, fg, acc] = pal;
  const longest = wk.title.reduce((a, b) => (a.length > b.length ? a : b));
  let out = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  let descTop;
  let descX = 32;
  let descW = w - 64;

  if (v === 'A') {
    const num = line(f.anton, wk.n, { x: 24, top: 32, size: 190 / f.anton.capRatio });
    const x = 24 + num.width + 28;
    const size = Math.min(54, fit(f.archivo, longest, w - x - 32));
    const tl = wk.title.map((t, k) => line(f.archivo, t, { x, top: 40 + k * (size * f.archivo.capRatio + 14), size }).d).join('');
    out += `<path d="${num.d}" fill="${acc}"/><path d="${tl}" fill="${fg}"/>`;
    descTop = 248;
  } else if (v === 'B') {
    const size = Math.min(130, fit(f.anton, longest, w - 64));
    let y = 32;
    let tl = '';
    wk.title.forEach((t) => {
      const l = line(f.anton, t, { x: 32, top: y, size });
      tl += l.d;
      y = l.y + 12;
    });
    const num = line(f.serif, wk.n, { x: w - 28, top: h - 150, size: 120, align: 'right' });
    out += `<path d="${tl}" fill="${fg}"/><path d="${num.d}" fill="${fg}" opacity=".9"/>`;
    descTop = y + 22;
    descW = w - 64 - num.width - 20;
  } else if (v === 'C') {
    const size = Math.min(84, fit(f.serif, longest.toLowerCase(), w - 220));
    const tl = wk.title.map((t, k) => line(f.serif, t.charAt(0) + t.slice(1).toLowerCase(), { x: 48, top: 40 + k * (size * 0.92), size }).d).join('');
    const num = line(f.anton, wk.n, { x: w - 28, top: 30, size: 130 / f.anton.capRatio, align: 'right' });
    out += `<rect x="0" y="0" width="16" height="${h}" fill="${C.cyan}"/><path d="${tl}" fill="${fg}"/><path d="${num.d}" fill="none" stroke="${fg}" stroke-width="2"/>`;
    descX = 48;
    descW = w - 80;
    descTop = 40 + (wk.title.length - 1) * size * 0.92 + size * f.serif.capRatio + 40;
  } else {
    const size = Math.min(70, fit(f.archivo, longest, w - 64));
    const sy = 1.7;
    let y = 30;
    let tl = '';
    wk.title.forEach((t) => {
      const capH = size * f.archivo.capRatio;
      const l = line(f.archivo, t, { x: 32, y: capH, size });
      tl += `<path transform="translate(0 ${y.toFixed(1)}) scale(1 ${sy})" d="${l.d}" fill="none" stroke="${acc}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
      y += capH * sy + 12;
    });
    const num = line(f.monoBold, `Nº ${wk.n}`, { x: w - 32, top: 34, size: 14, tracking: 80, align: 'right' });
    out += `${tl}<path d="${num.d}" fill="${fg}"/>`;
    descTop = y + 18;
  }

  const desc = block(f.mono, wk.desc, { x: descX, top: descTop, size: 15, leading: 1.55, maxWidth: descW });
  const footY = h - 40;
  const left = line(f.monoBold, `${wk.medium} · ${wk.year}`, { x: descX, top: footY, size: 13, tracking: 60 });
  const right = line(f.monoBold, wk.live ? 'REPO + LIVE ↗' : 'REPO ↗', { x: w - 32, top: footY, size: 13, tracking: 60, align: 'right' });
  out += `<path d="${desc.d}" fill="${fg}" opacity=".88"/>
<rect x="${descX}" y="${footY - 16}" width="${w - descX - 32}" height="1" fill="${fg}" opacity=".35"/>
<path d="${left.d}" fill="${fg}"/><path d="${right.d}" fill="${v === 'A' || v === 'D' ? C.cyan : fg}"/>`;

  return svg({ w, h, title: `Work ${wk.n}: ${wk.title.join(' ')}`, desc: `${wk.desc} ${wk.medium}, ${wk.year}.`, body: out });
}

// ---------------------------------------------------------------- 08 end

function end(f) {
  const H = 760;
  const e1 = line(f.serif, 'end of', { x: M, top: 128, size: 150 });
  const ts = fit(f.archivo, 'TRANSMISSION.', INNER);
  const capH = ts * f.archivo.capRatio;
  const sy = 1.9;
  const t = line(f.archivo, 'TRANSMISSION.', { x: M, y: capH, size: ts });
  const tTop = e1.y + 10;
  const more = line(f.monoBold, 'THERE IS MORE THAN WHAT YOU SEE.', { x: M, top: tTop + capH * sy + 64, size: 24, tracking: 60 });
  const hidden = line(f.mono, 'psst. the exhibition has a terminal. press ~ and type: hack', { x: W - M, top: more.y + 70, size: 15, align: 'right' });
  const fin = line(f.mono, 'SM® — VOL. 001 / 2026 — FIN', { x: W / 2, top: H - 56, size: 13, tracking: 120, align: 'center' });

  const css = `
.fl{animation:fl 5s steps(1,end) infinite}
@keyframes fl{0%,90%{transform:translateX(0);opacity:1}91%{transform:translateX(-10px);opacity:.4}93%{transform:translateX(6px);opacity:1}95%{transform:translateX(0)}}
.ghost{animation:ghost 11s steps(1,end) infinite}
@keyframes ghost{0%,93%{fill:#141414}94%,97%{fill:${C.cyan}}98%,100%{fill:#141414}}
.off{transform-box:fill-box;transform-origin:center;animation:off 5s cubic-bezier(.8,0,.2,1) infinite}
@keyframes off{0%,40%{transform:scaleX(1);opacity:1}70%{transform:scaleX(.004);opacity:1}85%,100%{transform:scaleX(.004);opacity:0}}
`;
  const body = `
<rect width="${W}" height="${H}" fill="${C.ink}"/>
${meta(f, { left: 'PLATE 08 — END OF TRANSMISSION', center: 'THANK YOU FOR VISITING', right: 'SM-008' })}
<path d="${e1.d}" fill="${C.cyan}"/>
<path transform="translate(0 ${tTop.toFixed(1)}) scale(1 ${sy})" d="${t.d}" fill="${C.white}"/>
<path class="fl" d="${more.d}" fill="${C.cyan}"/>
<path class="ghost" d="${hidden.d}" fill="#141414"/>
<rect class="off" x="${M}" y="${H - 120}" width="${INNER}" height="3" fill="${C.white}"/>
<path d="${fin.d}" fill="#8A8A8A"/>
`;
  return svg({ w: W, h: H, title: 'End of transmission.', desc: 'There is more than what you see.', css, body });
}

// ---------------------------------------------------------------- 01-B portrait

// Geometry from build/portrait.py (vtracer), coloured here.
async function readTrace() {
  const src = await readFile(new URL('./src/portrait-trace.svg', import.meta.url), 'utf8');
  const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(src);
  const ds = [...src.matchAll(/\sd="([^"]+)"/g)].map((m) => m[1]);
  return { w: Number(w), h: Number(h), d: ds.join(' '), count: ds.length };
}

function portrait(f, tr) {
  const boxW = 600;
  const boxH = Math.round((boxW * tr.h) / tr.w);
  const bx = W - M - boxW;
  const by = 118;
  const s = boxW / tr.w;
  const H = by + boxH + 74;

  const colW = bx - M - 56;
  const ts = fit(f.anton, 'PORTRAIT', colW);
  const t1 = line(f.anton, 'SELF-', { x: M, top: by, size: ts });
  const t2 = line(f.anton, 'PORTRAIT', { x: M, top: t1.y + 16, size: ts });

  const spec = [
    ['SUBJECT', 'SAPTARSHI MAHAPATRA'],
    ['MEDIUM', `${tr.count} VECTOR PATHS`],
    ['PALETTE', '#00E5FF ON #050505'],
    ['STATUS', 'A CREATIVE ERROR'],
  ];
  const specTop = t2.y + 56;
  let rules = '';
  let labels = '';
  let values = '';
  spec.forEach(([k, v], i) => {
    const y = specTop + i * 48;
    rules += `<rect x="${M}" y="${y}" width="${colW}" height="1" fill="#3A3A3A"/>`;
    labels += line(f.mono, k, { x: M, top: y + 18, size: 12, tracking: 80 }).d;
    values += line(f.monoBold, v, { x: M + 118, top: y + 17, size: 15, tracking: 40 }).d;
  });
  rules += `<rect x="${M}" y="${specTop + spec.length * 48}" width="${colW}" height="1" fill="#3A3A3A"/>`;
  const hint = line(f.monoBold, 'HOVER IT ON THE EXHIBITION SITE ↗', { x: M, top: by + boxH - 14, size: 14, tracking: 60 });
  const fig = line(f.mono, 'FIG. 01 — SUBJECT, MID-SELFIE, TRACED IN ONE COLOUR', { x: W - M, top: by + boxH + 26, size: 12, tracking: 60, align: 'right' });

  // Registration marks just outside the frame.
  const mark = (x, y, dx, dy) => `M${x} ${y}h${dx * 18}v1h${-dx * 18}zM${x} ${y}v${dy * 18}h1v${-dy * 18}z`;
  const o = 12;
  const marks =
    mark(bx - o, by - o, 1, 1) + mark(bx + boxW + o, by - o, -1, 1) + mark(bx - o, by + boxH + o, 1, -1) + mark(bx + boxW + o, by + boxH + o, -1, -1);

  const band = 96;
  const face = `<g transform="translate(${bx} ${by}) scale(${s.toFixed(5)})"><use href="#face"/></g>`;
  const slices = [
    [0.3, 0.07],
    [0.63, 0.05],
  ]
    .map(([at, hh], i) => `<clipPath id="ps${i}"><rect x="${bx}" y="${(by + boxH * at).toFixed(1)}" width="${boxW}" height="${(boxH * hh).toFixed(1)}"/></clipPath>`)
    .join('');

  const css = `
.gl{opacity:0;animation:gl 7s steps(1,end) infinite}
.gl.b{animation-duration:9.4s;animation-delay:2.1s}
@keyframes gl{0%{opacity:0;transform:translateX(0)}88%{opacity:1;transform:translateX(-22px)}90%{transform:translateX(14px)}92%{opacity:0;transform:translateX(0)}100%{opacity:0}}
.blink{animation:blink 1.1s steps(1,end) infinite}
@keyframes blink{50%{opacity:0}}
`;
  // The scan band starts above the frame, so the still frame (no animation) is the clean portrait.
  const scan = `<animate attributeName="y" values="${by - band - 4};${by + boxH + 4}" dur="6s" repeatCount="indefinite"/>`;
  const body = `
<rect width="${W}" height="${H}" fill="${C.ink}"/>
<defs>
  <path id="face" d="${tr.d}"/>
  <clipPath id="frame"><rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}"/></clipPath>
  <clipPath id="scan"><rect x="${bx}" y="${by - band - 4}" width="${boxW}" height="${band}">${scan}</rect></clipPath>
  ${slices}
</defs>
${meta(f, { left: 'PLATE 01 — SELF-PORTRAIT', center: 'VECTOR TRACE, ONE COLOUR', right: 'SM-001-B' })}
<path d="${t1.d}${t2.d}" fill="${C.cyan}"/>
${rules}<path d="${labels}" fill="#8A8A8A"/><path d="${values}" fill="${C.white}"/>
<path d="${hint.d}" fill="${C.cyan}"/>
<g clip-path="url(#frame)" fill="${C.cyan}">${face}</g>
<g clip-path="url(#ps0)"><g class="gl a"><rect x="${bx - 40}" y="${by}" width="${boxW + 80}" height="${boxH}" fill="${C.ink}"/><g fill="${C.white}">${face}</g></g></g>
<g clip-path="url(#ps1)"><g class="gl b"><rect x="${bx - 40}" y="${by}" width="${boxW + 80}" height="${boxH}" fill="${C.cyan}"/><g fill="${C.ink}">${face}</g></g></g>
<g clip-path="url(#scan)"><g clip-path="url(#frame)"><rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" fill="${C.cyan}"/><g fill="${C.ink}">${face}</g></g></g>
<g clip-path="url(#frame)"><rect x="${bx}" y="${by - band - 6}" width="${boxW}" height="2" fill="${C.white}" opacity=".85"><animate attributeName="y" values="${by - 6};${by + boxH + band + 2}" dur="6s" repeatCount="indefinite"/></rect></g>
<path d="${marks}" fill="${C.white}"/>
<path d="${fig.d}" fill="#8A8A8A"/>
`;
  return svg({
    w: W,
    h: H,
    title: 'Plate 01 — self-portrait',
    desc: 'Saptarshi Mahapatra holding a phone, traced as cyan vector paths on black. A scan line passes over it and inverts the colours.',
    css,
    body,
  });
}

// Same paths for the site, uncoloured so CSS can paint them (referenced with <use href="img/portrait.svg#face">).
function portraitAsset(tr) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tr.w} ${tr.h}">
<title>Self-portrait of Saptarshi Mahapatra</title>
<path id="face" d="${tr.d}"/>
</svg>
`;
}

// ---------------------------------------------------------------- run

const f = await loadFonts();
const tr = await readTrace();
const out = [];
out.push(await save('assets/01-hero.svg', hero(f)));
out.push(await save('assets/01b-portrait.svg', portrait(f, tr)));
out.push(await save('docs/img/portrait.svg', portraitAsset(tr)));
out.push(await save('assets/02-hello.svg', hello(f)));
out.push(await save('assets/03-index.svg', tools(f)));
out.push(await save('assets/05-arcade.svg', arcade(f)));
for (const g of GAMES) out.push(await save(`assets/cartridge-${g.no}-${g.id}.svg`, cartridge(f, g)));
out.push(await save('assets/06-archive.svg', archiveHead(f)));
for (const [i, wk] of WORKS.entries()) out.push(await save(`assets/work-${wk.n}.svg`, card(f, wk, i)));
out.push(await save('assets/08-end.svg', end(f)));
console.log(`Wrote ${out.length} posters. Site: ${PAGES}`);
