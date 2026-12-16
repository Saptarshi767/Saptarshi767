// Draws the last 12 months of GitHub contributions as a signal: assets/transmission.svg.
// Run locally with `npm run transmission`; .github/workflows/transmission.yml runs it daily.
// Data source: the public contributions calendar (same numbers the profile shows).
// Falls back to the GraphQL API when GITHUB_TOKEN is set and the calendar can't be read.
import { loadFonts, line, svg, save, C } from './lib/type.mjs';

const USER = process.env.GH_USER || 'Saptarshi767';
const W = 1200;
const H = 540;
const M = 48;
const INNER = W - 2 * M;

async function fromCalendar(user) {
  const res = await fetch(`https://github.com/users/${user}/contributions`, {
    headers: { 'User-Agent': 'sm-profile-build' },
  });
  if (!res.ok) throw new Error(`calendar HTTP ${res.status}`);
  const html = await res.text();
  const idToDate = new Map();
  for (const m of html.matchAll(/<td\b[^>]*>/g)) {
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(m[0])?.[1];
    const id = /\bid="([^"]+)"/.exec(m[0])?.[1];
    if (date && id) idToDate.set(id, date);
  }
  const counts = new Map([...idToDate.values()].map((d) => [d, 0]));
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = idToDate.get(m[1]);
    if (!date) continue;
    const n = /^(\d[\d,]*) contributions?/.exec(m[2].trim());
    counts.set(date, n ? Number(n[1].replace(/,/g, '')) : 0);
  }
  if (counts.size < 300) throw new Error(`calendar parse found only ${counts.size} days`);
  return [...counts].map(([date, count]) => ({ date, count }));
}

async function fromGraphQL(user, token) {
  const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}';
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'sm-profile-build' },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL: ${JSON.stringify(json.errors || res.status)}`);
  return json.data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })),
  );
}

async function getDays() {
  try {
    return await fromCalendar(USER);
  } catch (err) {
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (!token) throw err;
    console.warn(`Calendar unavailable (${err.message}); using GraphQL.`);
    return fromGraphQL(USER, token);
  }
}

function stats(days) {
  const total = days.reduce((a, d) => a + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  const busiest = days.reduce((a, d) => (d.count > a.count ? d : a), days[0]);
  return { total, active, longest, busiest };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-');
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};

function render(f, days, s) {
  const today = new Date().toISOString().slice(0, 10);
  const num = line(f.anton, s.total.toLocaleString('en-US'), { x: M, top: 112, size: 140 / f.anton.capRatio });
  const lab = ['CONTRIBUTIONS', 'SENT IN THE LAST', '12 MONTHS'].map((t, i) =>
    line(f.monoBold, t, { x: num.x + num.width + 28, top: 116 + i * 30, size: 17, tracking: 60 }),
  );

  const rows = [
    ['ACTIVE DAYS', `${s.active} / ${days.length}`],
    ['LONGEST STREAK', `${s.longest} DAYS`],
    ['BUSIEST DAY', `${s.busiest.count} · ${fmtDate(s.busiest.date)}`],
  ];
  const colX = 780;
  let statD = '';
  let valD = '';
  rows.forEach(([k, v], i) => {
    const y = 118 + i * 44;
    statD += line(f.mono, k, { x: colX, top: y + 2, size: 13, tracking: 60 }).d;
    valD += line(f.monoBold, v, { x: W - M, top: y, size: 17, tracking: 40, align: 'right' }).d;
  });

  // One vertical line per day, mirrored around a baseline like an audio waveform.
  const base = 380;
  const half = 82;
  const col = INNER / days.length;
  const bw = Math.max(1, col - 1);
  const max = Math.max(1, ...days.map((d) => d.count));
  let wave = '';
  let zero = '';
  let months = '';
  let ticks = '';
  days.forEach((d, i) => {
    const x = (M + i * col).toFixed(2);
    if (d.count > 0) {
      const h = Math.max(3, half * Math.sqrt(d.count / max));
      wave += `M${x} ${(base - h).toFixed(1)}h${bw.toFixed(2)}v${(2 * h).toFixed(1)}h-${bw.toFixed(2)}z`;
    } else {
      zero += `M${x} ${base - 1}h${bw.toFixed(2)}v2h-${bw.toFixed(2)}z`;
    }
    if (d.date.endsWith('-01')) {
      ticks += `M${x} ${base + half + 14}h1v10h-1z`;
      months += line(f.mono, MONTHS[Number(d.date.slice(5, 7)) - 1], { x: Number(x) + 6, top: base + half + 16, size: 11, tracking: 60 }).d;
    }
  });

  const cap = line(f.mono, 'EACH LINE IS ONE DAY. HEIGHT = CONTRIBUTIONS THAT DAY (SQUARE-ROOT SCALE). REFRESHED DAILY.', {
    x: M,
    top: H - 44,
    size: 12,
    tracking: 40,
  });

  // The playhead lights up the part of the signal it passes over. The static frame
  // (no animation, or paused off-screen) still shows the full cyan signal.
  const css = `
.head{animation:head 9s linear infinite}
@keyframes head{from{transform:translateX(0)}to{transform:translateX(${INNER}px)}}
`;
  const lit = `<clipPath id="lit"><rect x="${M - 60}" y="0" width="60" height="${H}"><animate attributeName="x" from="${M - 60}" to="${W - M - 60}" dur="9s" repeatCount="indefinite"/></rect></clipPath>`;
  const body = `
<rect width="${W}" height="${H}" fill="${C.ink}"/>
<path d="${line(f.monoBold, 'PLATE 04 — TRANSMISSION LOG', { x: M, top: 40, size: 14, tracking: 60 }).d}" fill="${C.white}"/>
<path d="${line(f.mono, 'GITHUB CONTRIBUTIONS, LAST 12 MONTHS', { x: W / 2, top: 40, size: 14, tracking: 60, align: 'center' }).d}${line(f.mono, `SYNCED ${today}`, { x: W - M, top: 40, size: 14, tracking: 60, align: 'right' }).d}" fill="#8A8A8A"/>
<rect x="${M}" y="70" width="${INNER}" height="1" fill="${C.white}"/>
<path d="${num.d}" fill="${C.cyan}"/>
<path d="${lab.map((l) => l.d).join('')}" fill="${C.white}"/>
<path d="${statD}" fill="#8A8A8A"/><path d="${valD}" fill="${C.white}"/>
<path d="${zero}" fill="#3A3A3A"/>
<defs><path id="wave" d="${wave}"/>${lit}</defs>
<use href="#wave" fill="${C.cyan}"/>
<use href="#wave" fill="${C.white}" clip-path="url(#lit)"/>
<rect class="head" x="${M}" y="${base - half - 12}" width="2" height="${2 * half + 24}" fill="${C.white}" opacity=".75"/>
<path d="${ticks}${months}" fill="#8A8A8A"/>
<path d="${cap.d}" fill="#6B6B6B"/>
`;
  return svg({
    w: W,
    h: H,
    title: 'Transmission log: GitHub contributions over the last 12 months',
    desc: `${s.total} contributions, ${s.active} active days, longest streak ${s.longest} days, busiest day ${s.busiest.date} with ${s.busiest.count}.`,
    css,
    body,
  });
}

const days = (await getDays()).sort((a, b) => a.date.localeCompare(b.date));
const s = stats(days);
const f = await loadFonts();
await save('assets/transmission.svg', render(f, days, s));
console.log(`transmission.svg: ${days.length} days, ${s.total} contributions, longest streak ${s.longest}.`);
