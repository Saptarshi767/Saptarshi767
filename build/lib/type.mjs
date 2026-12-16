// Shared typesetting helpers for the README posters.
// Text is converted to SVG paths so the posters look identical everywhere:
// GitHub renders README SVGs as <img>, which cannot load web fonts.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..', '..');
const CACHE = path.resolve(HERE, '..', '.fonts');

// google/fonts, pinned to one commit. Every family below is SIL OFL 1.1.
const REV = '99c71a05dd6b9e1224bd42d3ecef52ad91f72f65';
const SOURCES = {
  anton: 'ofl/anton/Anton-Regular.ttf',
  archivo: 'ofl/archivoblack/ArchivoBlack-Regular.ttf',
  serif: 'ofl/instrumentserif/InstrumentSerif-Italic.ttf',
  mono: 'ofl/spacemono/SpaceMono-Regular.ttf',
  monoBold: 'ofl/spacemono/SpaceMono-Bold.ttf',
  pixel: 'ofl/silkscreen/Silkscreen-Regular.ttf',
};

// Design tokens shared with docs/css/style.css
export const C = {
  ink: '#050505',
  paper: '#EDEDE8',
  cyan: '#00E5FF',
  white: '#FFFFFF',
  dim: '#6B6B6B',
  rule: '#2A2A2A',
};

export async function loadFonts() {
  await mkdir(CACHE, { recursive: true });
  const fonts = {};
  for (const [key, rel] of Object.entries(SOURCES)) {
    const file = path.join(CACHE, path.basename(rel));
    if (!existsSync(file)) {
      const res = await fetch(`https://raw.githubusercontent.com/google/fonts/${REV}/${rel}`);
      if (!res.ok) throw new Error(`Font download failed for ${rel}: HTTP ${res.status}`);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
    }
    const buf = await readFile(file);
    const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    // Cap height as a share of the font size, measured from the "H" outline.
    const h = font.getPath('H', 0, 1000, 1000).getBoundingBox();
    font.capRatio = (1000 - h.y1) / 1000;
    font.key = key;
    fonts[key] = font;
  }
  return fonts;
}

function checkGlyphs(font, str) {
  for (const ch of str) {
    if (ch === ' ') continue;
    if (font.charToGlyph(ch).index === 0) {
      throw new Error(`Font "${font.key}" has no glyph for "${ch}" (in "${str}")`);
    }
  }
}

// Width of a string. `tracking` is in 1/1000 em, like CSS letter-spacing in em * 1000.
export function measure(font, str, size, tracking = 0) {
  const raw = font.getAdvanceWidth(str, size, { kerning: true, tracking });
  const chars = [...str].length;
  return chars > 0 ? raw - (tracking / 1000) * size : 0;
}

/**
 * Set a line of text as a path.
 * `y` is the baseline unless `top` is given, in which case the cap height sits on `top`.
 * Returns { d, x, y, width, height } where height is the cap height.
 */
export function line(font, str, { x = 0, y, top, size = 16, tracking = 0, align = 'left', dp = 1 } = {}) {
  checkGlyphs(font, str);
  const width = measure(font, str, size, tracking);
  const capH = font.capRatio * size;
  const baseline = top !== undefined ? top + capH : y;
  const start = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const d = font.getPath(str, start, baseline, size, { kerning: true, tracking }).toPathData(dp);
  return { d, x: start, y: baseline, width, height: capH, top: baseline - capH };
}

// Font size that makes `str` exactly `width` wide.
export function fit(font, str, width, tracking = 0) {
  return (width / measure(font, str, 1000, tracking)) * 1000;
}

// Greedy word wrap.
export function wrap(font, str, size, maxWidth, tracking = 0) {
  const words = str.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measure(font, next, size, tracking) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Several wrapped lines as one path. Returns { d, lines, bottom }.
export function block(font, str, { x = 0, top, size, leading = 1.4, maxWidth, tracking = 0 }) {
  const lines = wrap(font, str, size, maxWidth, tracking);
  let d = '';
  lines.forEach((l, i) => {
    d += line(font, l, { x, top: top + i * size * leading, size, tracking }).d;
  });
  const bottom = top + (lines.length - 1) * size * leading + font.capRatio * size;
  return { d, lines, bottom };
}

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Wrap a poster body in an accessible SVG document.
export function svg({ w, h, title, desc = '', css = '', body }) {
  const reduce = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>${css}${reduce}</style>
${body}
</svg>
`;
}

export async function save(rel, content) {
  const file = path.join(ROOT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content, 'utf8');
  return file;
}
