import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// Builds the eight portfolio artworks. Standalone masters use the fixed dark
// palette from DESIGN.md; the inline copies use CSS tokens so they follow the
// active theme. Run from the repository root.
const out = 'public/projects_thumbnails';
const inlineOut = 'src/assets/project-art';
mkdirSync(`${out}/source`, { recursive: true });
mkdirSync(`${out}/theme`, { recursive: true });
mkdirSync(inlineOut, { recursive: true });

const HEX = { bg: '#0a0a0a', fg: '#f2f2f0', mu: '#8a8a86', ln: '#222222' };
const TOK = { bg: 'var(--bg)', fg: 'var(--fg)', mu: 'var(--mu)', ln: 'var(--ln)' };

const titles = {
  webserv: 'Non-blocking HTTP server event loop',
  minishell: 'Shell process pipeline',
  cub3d: 'Raycasting maze corridor',
  inception: 'Containerized service stack',
  'lib-arena': 'Arena allocation checkpoints',
  trpjson: 'JSON tokens becoming a syntax tree',
  trpschema: 'Schema rules validating a data tree',
  nook: 'Community feed, conversation and channels',
};

const attr = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const attrs = object => Object.entries(object)
  .filter(([, value]) => value !== undefined && value !== null && value !== '')
  .map(([key, value]) => ` ${key}="${attr(value)}"`).join('');
const tag = (name, a = {}, children = '') => `<${name}${attrs(a)}>${children}</${name}>`;
const line = (x1, y1, x2, y2, a = {}) => tag('line', { x1, y1, x2, y2, ...a });
const rect = (x, y, width, height, a = {}) => tag('rect', { x, y, width, height, ...a });
const circle = (cx, cy, r, a = {}) => tag('circle', { cx, cy, r, ...a });
const path = (d, a = {}) => tag('path', { d, ...a });
const poly = (points, a = {}) => tag('polygon', { points, ...a });
const ellipse = (cx, cy, rx, ry, a = {}) => tag('ellipse', { cx, cy, rx, ry, ...a });
const group = (id, content, a = {}) => tag('g', { id, ...a }, content);
const anim = (id, kind, delay, content) => `<g id="${id}" data-anim="${kind}" data-delay="${delay}">${content}</g>`;
const stroke = (c, width = 2, extra = {}) => ({ fill: 'none', stroke: c.fg, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
const faint = (c, width = 1, extra = {}) => ({ fill: 'none', stroke: c.mu, 'stroke-width': width, ...extra });
const hair = (c, extra = {}) => ({ fill: 'none', stroke: c.ln, 'stroke-width': 1, ...extra });
const fill = (c, value, extra = {}) => ({ fill: value, stroke: 'none', ...extra });

function defsFor(slug, c) {
  return `
  <pattern id="${slug}-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
    <line x1="0" y1="0" x2="0" y2="9" stroke="${c.mu}" stroke-width="1" opacity=".45"/>
  </pattern>
  <radialGradient id="${slug}-vignette" cx="50%" cy="48%" r="74%">
    <stop offset=".32" stop-color="${c.bg}" stop-opacity="0"/>
    <stop offset=".74" stop-color="${c.bg}" stop-opacity=".28"/>
    <stop offset="1" stop-color="${c.bg}" stop-opacity=".96"/>
  </radialGradient>
  <radialGradient id="${slug}-glow" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="${c.fg}" stop-opacity=".18"/>
    <stop offset=".55" stop-color="${c.fg}" stop-opacity=".05"/>
    <stop offset="1" stop-color="${c.fg}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="${slug}-wash" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c.fg}" stop-opacity=".05"/>
    <stop offset=".45" stop-color="${c.fg}" stop-opacity="0"/>
    <stop offset="1" stop-color="${c.bg}" stop-opacity=".62"/>
  </linearGradient>`;
}

// Oversized algebraic glyphs sit behind each motif as a compositional ghost.
function ghost(slug, c) {
  const marks = {
    webserv: path('M520 240L300 500L520 760') + path('M1080 240L1300 500L1080 760'),
    minishell: path('M520 260L820 500L520 740') + path('M540 820H1060'),
    cub3d: poly(hexPoints(800, 500, 430), {}) +
      path('M800 500L800 70M800 500L373 715M800 500L1227 715'),
    inception: poly(hexPoints(800, 500, 430), {}) + poly(hexPoints(800, 500, 292), {}),
    'lib-arena': path('M560 240H400V760H560') + path('M1040 240H1200V760H1040'),
    trpjson: path('M604 200C484 200 524 380 444 440C404 470 404 530 444 560C524 620 484 800 604 800') +
      path('M996 200C1116 200 1076 380 1156 440C1196 470 1196 530 1156 560C1076 620 1116 800 996 800'),
    trpschema: path('M600 200C480 200 520 380 440 440C400 470 400 530 440 560C520 620 480 800 600 800') +
      path('M1000 200C1120 200 1080 380 1160 440C1200 470 1200 530 1160 560C1080 620 1120 800 1000 800') +
      line(800, 170, 800, 830, {}),
    nook: rect(400, 210, 800, 560, { rx: 92 }) + path('M560 770V870L700 770'),
  };
  return `<g fill="none" stroke="${c.mu}" stroke-width="34" stroke-linejoin="round" stroke-linecap="round" opacity=".07">${marks[slug]}</g>`;
}

// Plate rules and registration crosses tie the set to the site's mono metadata.
function plate(c) {
  const ticks = [];
  for (let x = 160; x <= 1440; x += 64) {
    ticks.push(line(x, 84, x, x % 320 === 0 ? 108 : 96, { stroke: c.ln, 'stroke-width': 3 }));
    ticks.push(line(x, 916, x, x % 320 === 0 ? 892 : 904, { stroke: c.ln, 'stroke-width': 3 }));
  }
  const crosses = [[420, 150], [1180, 150], [420, 850], [1180, 850]].map(([x, y]) =>
    circle(x, y, 3.5, { fill: c.mu, stroke: 'none' }) +
    line(x - 14, y, x + 14, y, { stroke: c.ln, 'stroke-width': 2 }) +
    line(x, y - 14, x, y + 14, { stroke: c.ln, 'stroke-width': 2 })).join('');
  return `<g>${line(140, 84, 1460, 84, { stroke: c.ln, 'stroke-width': 2 })}${line(140, 916, 1460, 916, { stroke: c.ln, 'stroke-width': 2 })}${ticks.join('')}${crosses}</g>`;
}

// The artwork is shown as half a viewport on desktop but as a ~400px card on
// mobile, so thin hairlines vanish. Enlarge the motif and strengthen its marks.
function strengthen(body) {
  const tuned = body
    .replace(/stroke-width="([\d.]+)"/g, (_, value) => `stroke-width="${(Number(value) * 3.8).toFixed(2)}"`)
    .replace(/opacity="([\d.]+)"/g, (_, value) => `opacity="${Math.max(.68, Math.min(1, Number(value) * 1.3)).toFixed(2)}"`)
    .replace(/font-size="([\d.]+)"/g, (_, value) => `font-size="${(Number(value) * 1.8).toFixed(2)}"`)
    .replace(/ r="([\d.]+)"/g, (_, value) => Number(value) <= 8 ? ` r="${(Number(value) * 2.2).toFixed(2)}"` : ` r="${value}"`);
  return `<g transform="translate(800 500) scale(1.3) translate(-800 -500)">${tuned}</g>`;
}

function shell(slug, c, body, inline = false) {
  const root = inline
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
    : `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" role="img" aria-labelledby="${slug}-title">`;
  const title = inline ? '' : `<title id="${slug}-title">${titles[slug]}</title>`;
  return `${root}${title}
  <defs>${defsFor(slug, c)}</defs>
  <rect width="1600" height="1000" fill="${c.bg}"/>
  <ellipse cx="800" cy="500" rx="620" ry="420" fill="url(#${slug}-glow)"/>
  ${ghost(slug, c)}
  ${plate(c)}
  ${strengthen(body)}
  <rect width="1600" height="1000" fill="url(#${slug}-wash)" opacity=".6"/>
  <rect width="1600" height="1000" fill="url(#${slug}-vignette)" opacity=".5"/>
</svg>
`;
}

function hexPoints(cx, cy, r, rotation = -30) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i + rotation);
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
}

function arrowHead(x, y, angle, c, size = 8) {
  const a = (angle * Math.PI) / 180;
  const p1 = `${x},${y}`;
  const p2 = `${x - Math.cos(a - 0.5) * size},${y - Math.sin(a - 0.5) * size}`;
  const p3 = `${x - Math.cos(a + 0.5) * size},${y - Math.sin(a + 0.5) * size}`;
  return poly(`${p1} ${p2} ${p3}`, { fill: c.fg, stroke: 'none' });
}

/* 01. webserv: one event loop multiplexing many sockets. */
function webserv(c) {
  const cx = 800, cy = 500;
  const parts = [];
  [150, 232, 314, 396].forEach((r, i) => parts.push(circle(cx, cy, r, {
    ...hair(c), 'stroke-dasharray': i % 2 ? '2 12' : '1 7', opacity: i === 3 ? .55 : .9,
  })));
  for (let a = 0; a < 360; a += 10) {
    const r = (a * Math.PI) / 180;
    const inner = a % 30 === 0 ? 378 : 388;
    parts.push(line(cx + Math.cos(r) * inner, cy + Math.sin(r) * inner, cx + Math.cos(r) * 398, cy + Math.sin(r) * 398, {
      stroke: c.mu, 'stroke-width': a % 30 === 0 ? 1.6 : .7, opacity: .65,
    }));
  }
  parts.push(poly(hexPoints(cx, cy, 112), { fill: c.bg, stroke: c.fg, 'stroke-width': 3 }));
  parts.push(poly(hexPoints(cx, cy, 82), { ...faint(c, 1.3), 'stroke-dasharray': '3 7' }));
  parts.push(poly(hexPoints(cx, cy, 46), { fill: c.fg, stroke: 'none', opacity: .94 }));
  [0, 1, 2].forEach(i => parts.push(rect(cx - 21, cy - 15 + i * 12, 42 - i * 10, 4, { fill: c.bg })));

  const nodes = [
    { a: 150, side: 'in' }, { a: 180, side: 'in' }, { a: 210, side: 'in' },
    { a: 30, side: 'out' }, { a: 0, side: 'out' }, { a: -30, side: 'out' },
  ];
  nodes.forEach(({ a, side }, i) => {
    const rad = (a * Math.PI) / 180;
    const x = cx + Math.cos(rad) * 300, y = cy + Math.sin(rad) * 300;
    const x1 = cx + Math.cos(rad) * 122, y1 = cy + Math.sin(rad) * 122;
    const x2 = cx + Math.cos(rad) * 264, y2 = cy + Math.sin(rad) * 264;
    parts.push(line(x1, y1, x2, y2, { ...faint(c, 1.3), 'stroke-dasharray': side === 'in' ? '' : '5 6' }));
    parts.push(anim(`webserv-socket-${i}`, 'fade', .1 + i * .05,
      rect(x - 30, y - 30, 60, 60, { fill: c.bg, stroke: c.fg, 'stroke-width': 2, rx: 3 }) +
      rect(x - 10, y - 10, 20, 20, { fill: side === 'in' ? 'none' : c.fg, stroke: c.fg, 'stroke-width': 1.5 })));
    const t = .58;
    const px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
    const vertical = Math.abs(Math.sin(rad)) > Math.abs(Math.cos(rad));
    const kind = vertical ? (y < cy ? 'drift-y' : 'drift-y-back') : 'drift-x';
    parts.push(anim(`webserv-packet-${i}`, kind, .22 + i * .05,
      rect(px - 5, py - 5, 10, 10, { fill: c.fg, stroke: 'none' })));
  });

  parts.push(anim('webserv-orbit', 'settle', .05,
    circle(cx, cy, 191, hair(c, { 'stroke-dasharray': '1 9' })) +
    [20, 140, 260].map(a => {
      const r = (a * Math.PI) / 180;
      return circle(cx + Math.cos(r) * 191, cy + Math.sin(r) * 191, 4, { fill: c.fg, stroke: 'none' });
    }).join('')));
  parts.push(anim('webserv-core', 'settle', .12,
    path('M735 405H865M735 595H865', hair(c)) +
    line(800, 388, 800, 412, { stroke: c.fg, 'stroke-width': 2 }) +
    line(800, 588, 800, 612, { stroke: c.fg, 'stroke-width': 2 })));
  return parts.join('');
}

/* 02. minishell: a prompt feeding a three-stage process pipeline. */
function minishell(c) {
  const parts = [];
  const box = (x, y, w, h, i) => group(`minishell-block-${i}`, `
    ${rect(x, y, w, h, { fill: c.bg, stroke: c.fg, 'stroke-width': 2.4, rx: 4 })}
    ${rect(x + 12, y + 12, w - 24, 18, { fill: c.fg, stroke: 'none', opacity: .9 })}
    ${rect(x + 12, y + 40, w - 46, 7, { fill: c.mu, stroke: 'none' })}
    ${rect(x + 12, y + 55, w - 70, 7, { fill: c.mu, stroke: 'none', opacity: .6 })}
    ${circle(x + w - 20, y + h - 18, 8, hair(c))}
    ${path(`M${x + w - 26} ${y + h - 18}H${x + w - 14}`, hair(c))}`, { 'data-anim': 'rise', 'data-delay': String(.1 + i * .08) });
  parts.push(path('M560 250H1040V760H560Z', { ...hair(c), 'stroke-dasharray': '2 8', opacity: .8 }));
  [[560, 250, 1, 1], [1040, 250, -1, 1], [560, 760, 1, -1], [1040, 760, -1, -1]].forEach(([x, y, sx, sy]) => {
    parts.push(path(`M${x} ${y + sy * 26}V${y}H${x + sx * 26}`, stroke(c, 2)));
  });
  parts.push(path('M590 330L616 352L590 374', stroke(c, 3.4)));
  [0, 1, 2].forEach(i => parts.push(rect(634 + i * 54, 342, [104, 72, 140][i], 9, { fill: c.fg, stroke: 'none', opacity: .9 - i * .2 })));
  parts.push(rect(634, 364, 11, 8, { fill: c.fg, stroke: 'none' }));

  const xs = [570, 742, 914];
  parts.push(box(xs[0], 440, 144, 112, 0));
  parts.push(box(xs[1], 440, 144, 112, 1));
  parts.push(box(xs[2], 440, 144, 112, 2));
  [[570 + 144, 742], [742 + 144, 914]].forEach(([from, to], i) => {
    parts.push(line(from + 5, 480, to - 5, 480, stroke(c, 7)));
    parts.push(line(from + 5, 480, to - 5, 480, { stroke: c.bg, 'stroke-width': 2.4 }));
    parts.push(anim(`minishell-flow-${i}`, 'drift-x', .25 + i * .1,
      circle((from + to) / 2, 480, 4, { fill: c.fg, stroke: 'none' })));
  });
  const branch = Math.min(560 - 6, 936);
  parts.push(path(`M${branch} 552V646H820`, stroke(c, 2.2)));
  parts.push(path(`M${branch} 646V712H700`, { ...stroke(c, 2.2), 'stroke-dasharray': '6 7' }));
  parts.push(rect(700, 686, 120, 52, { fill: c.bg, stroke: c.fg, 'stroke-width': 2, rx: 3 }));
  parts.push(rect(716, 700, 58, 7, { fill: c.mu, stroke: 'none' }));
  parts.push(rect(716, 714, 38, 7, { fill: c.mu, stroke: 'none', opacity: .6 }));
  parts.push(rect(820, 620, 120, 52, { fill: c.bg, stroke: c.fg, 'stroke-width': 2, rx: 3 }));
  parts.push(path('M842 634H918M842 648H900M842 662H878', hair(c)));
  parts.push(path('M996 440V386H1040', stroke(c, 1.8)));
  parts.push(poly('1032,374 1052,386 1032,398', { fill: c.fg, stroke: 'none' }));
  parts.push(anim('minishell-cursor', 'fade', .5, rect(634, 392, 9, 20, { fill: c.fg, stroke: 'none' })));
  return parts.join('');
}

/* 03. cub3D: perspective corridor plus the map and ray fan that produce it. */
function cub3d(c) {
  const parts = [];
  const cx = 800, cy = 500, rings = 16;
  const ringAt = t => {
    const k = Math.pow(t, 1.8);
    const w = 52 + 860 * k, h = 34 + 600 * k;
    const yc = cy + 26 * k;
    return { x0: cx - w, x1: cx + w, y0: yc - h, y1: yc + h };
  };
  for (let i = rings; i >= 0; i--) {
    const a = ringAt(i / rings), b = ringAt(Math.min(1, (i + 1) / rings));
    const shade = i % 2 ? .22 : .1;
    parts.push(poly(`${a.x0},${a.y0} ${b.x0},${b.y0} ${b.x0},${b.y1} ${a.x0},${a.y1}`, { fill: c.mu, stroke: 'none', opacity: shade }));
    parts.push(poly(`${a.x1},${a.y0} ${b.x1},${b.y0} ${b.x1},${b.y1} ${a.x1},${a.y1}`, { fill: c.mu, stroke: 'none', opacity: shade * .8 }));
    parts.push(poly(`${a.x0},${a.y1} ${b.x0},${b.y1} ${b.x1},${b.y1} ${a.x1},${a.y1}`, { fill: c.mu, stroke: 'none', opacity: shade * .55 }));
    parts.push(poly(`${a.x0},${a.y0} ${b.x0},${b.y0} ${b.x1},${b.y0} ${a.x1},${a.y0}`, { fill: c.mu, stroke: 'none', opacity: shade * .35 }));
  }
  for (let i = rings; i >= 0; i--) {
    const r = ringAt(i / rings);
    parts.push(rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, {
      fill: 'none', stroke: i % 2 ? c.fg : c.mu, 'stroke-width': i > 12 ? 1.8 : 1, opacity: i % 3 === 0 ? .8 : .4,
    }));
    if (i < rings) {
      const m = ringAt((i + .5) / rings);
      parts.push(line(m.x0, m.y0, m.x0, m.y1, hair(c, { opacity: .5 })));
      parts.push(line(m.x1, m.y0, m.x1, m.y1, hair(c, { opacity: .5 })));
    }
  }
  for (let i = 1; i <= 7; i++) {
    const x = 800 + (i - 4) * 95;
    parts.push(line(x, 1000, cx, cy + 20, hair(c, { opacity: .32 })));
    parts.push(line(x, 0, cx, cy - 20, hair(c, { opacity: .2 })));
  }
  const open = rect(748, 436, 104, 128, { fill: c.fg, stroke: 'none', opacity: .9 });
  parts.push(anim('cub3d-end-glow', 'fade', .3,
    rect(560, 260, 480, 480, { fill: `url(#cub3d-glow)`, stroke: 'none' }) + open +
    rect(742, 430, 116, 140, { ...faint(c, 1.2), 'stroke-dasharray': '3 6' })));

  // Map inset: walls, player and a ray fan.
  const mx = 536, my = 704, cell = 24, cols = 7, rows = 5;
  const walls = new Set(['0,0','1,0','2,0','3,0','4,0','5,0','6,0','0,1','3,1','6,1','0,2','3,2','6,2','0,3','6,3','0,4','1,4','2,4','3,4','4,4','5,4','6,4']);
  let mapBody = rect(mx - 12, my - 12, cols * cell + 24, rows * cell + 24, { fill: c.bg, stroke: c.fg, 'stroke-width': 2 });
  for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) {
    mapBody += rect(mx + xx * cell, my + yy * cell, cell, cell, { fill: walls.has(`${xx},${yy}`) ? c.fg : 'none', stroke: c.ln, 'stroke-width': 1 });
  }
  const px = mx + 2.5 * cell, py = my + 2.5 * cell;
  parts.push(anim('cub3d-map', 'fade', .45, mapBody +
    [ -70, -35, 0, 35, 70 ].map(a => line(px, py, px + Math.cos(a * Math.PI / 180) * 96, py + Math.sin(a * Math.PI / 180) * 96, { stroke: c.fg, 'stroke-width': 1.2, opacity: .65 })).join('') +
    circle(px, py, 5, { fill: c.fg, stroke: 'none' })));
  return parts.join('');
}

/* 04. Inception: independent services as layers of one stack. */
function inception(c) {
  const parts = [];
  const slab = (x, y, hw, hd, depth, color, width = 2) => {
    const left = `${x - hw},${y} ${x},${y + hd} ${x},${y + hd + depth} ${x - hw},${y + depth}`;
    const right = `${x},${y + hd} ${x + hw},${y} ${x + hw},${y + depth} ${x},${y + hd + depth}`;
    const top = `${x},${y - hd} ${x + hw},${y} ${x},${y + hd} ${x - hw},${y}`;
    return poly(left, { fill: `url(#inception-hatch)`, stroke: color, 'stroke-width': width }) +
      poly(right, { fill: c.bg, stroke: color, 'stroke-width': width }) +
      poly(top, { fill: c.bg, stroke: color, 'stroke-width': width });
  };
  parts.push(ellipse(800, 900, 250, 34, { fill: c.ln, stroke: 'none', opacity: .5 }));
  parts.push(anim('inception-gateway', 'rise', .05, slab(800, 300, 168, 54, 30, c.fg, 2.4)));
  parts.push(anim('inception-app', 'rise', .18, slab(800, 470, 168, 54, 30, c.fg, 2.4)));
  parts.push(anim('inception-data', 'rise', .31, slab(800, 640, 168, 54, 30, c.fg, 2.4)));
  parts.push(anim('inception-storage', 'rise', .44,
    ellipse(800, 752, 96, 24, { fill: c.bg, stroke: c.fg, 'stroke-width': 2.2 }) +
    path('M704 752V826A96 24 0 0 0 896 826V752', { fill: `url(#inception-hatch)`, stroke: c.fg, 'stroke-width': 2.2 }) +
    path('M704 790A96 24 0 0 0 896 790', hair(c, { opacity: .8 }))));
  parts.push(anim('inception-routes', 'fade', .3,
    line(800, 330, 800, 416, stroke(c, 1.8)) + arrowHead(800, 416, 90, c) +
    line(800, 500, 800, 586, stroke(c, 1.8)) + arrowHead(800, 586, 90, c) +
    line(800, 670, 800, 728, stroke(c, 1.8)) + arrowHead(800, 728, 90, c)));
  parts.push(ellipse(800, 520, 332, 92, { ...hair(c), 'stroke-dasharray': '4 10', opacity: .75 }));
  const aux = (x, y, w = 54, h = 40) => rect(x - w / 2, y - h / 2, w, h, { fill: c.bg, stroke: c.mu, 'stroke-width': 1.6, rx: 2 });
  [[556, 470], [1044, 470], [590, 690], [1010, 690]].forEach(([x, y], i) => {
    parts.push(anim(`inception-aux-${i}`, 'fade', .5 + i * .05,
      path(`M${x < 800 ? x + 27 : x - 27} ${y}${x < 800 ? 'H710' : 'H890'}${y < 520 ? `V${y + 40}` : `V${y - 40}`}`, hair(c)) +
      aux(x, y) + circle(x, y, 7, hair(c)) + line(x - 12, y, x + 12, y, hair(c))));
  });
  parts.push(rect(794, 414, 12, 52, { fill: c.fg, stroke: 'none', rx: 2 }));
  return parts.join('');
}

/* 05. lib-arena: tracked allocations before and after a checkpoint. */
function libarena(c) {
  const parts = [];
  parts.push(poly(hexPoints(800, 272, 84), { fill: c.bg, stroke: c.fg, 'stroke-width': 2.6 }));
  parts.push(poly(hexPoints(800, 272, 56), { ...faint(c, 1.2), 'stroke-dasharray': '3 6' }));
  parts.push(circle(800, 272, 20, { fill: c.fg, stroke: 'none' }));
  for (let a = 0; a < 360; a += 45) {
    const r = (a * Math.PI) / 180;
    parts.push(line(800 + Math.cos(r) * 86, 272 + Math.sin(r) * 86, 800 + Math.cos(r) * 100, 272 + Math.sin(r) * 100, stroke(c, 1.4)));
  }
  parts.push(anim('lib-arena-collector', 'settle', .05,
    path('M742 300L700 352M858 300L900 352M800 356V404', hair(c))));
  const cols = 6, rows = 4, cw = 62, ch = 54, gapX = 16, gapY = 16;
  const x0 = 800 - (cols * cw + (cols - 1) * gapX) / 2;
  const y0 = 430;
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = x0 + col * (cw + gapX), y = y0 + row * (ch + gapY);
    const above = row < 2;
    const id = `lib-arena-cell-${row}-${col}`;
    if (above) {
      const filled = (row + col) % 3 !== 2;
      const body = rect(x, y, cw, ch, { fill: filled ? c.fg : 'none', stroke: c.fg, 'stroke-width': 1.6 }) +
        (filled ? rect(x + 10, y + 10, cw - 20, 5, { fill: c.bg, opacity: .65 }) : rect(x + 10, y + 10, cw - 30, 5, { fill: c.mu })) +
        circle(x + cw - 12, y + ch - 12, 4, { fill: filled ? c.bg : c.fg, stroke: 'none' });
      parts.push(anim(id, 'rise', .1 + (row * cols + col) * .015, body));
    } else {
      parts.push(anim(id, 'release', .3 + (row - 2) * cols * .03 + col * .02,
        rect(x, y, cw, ch, { fill: 'none', stroke: c.mu, 'stroke-width': 1.3, 'stroke-dasharray': '5 6', opacity: .7 }) +
        rect(x + 10, y + 10, cw - 30, 5, { fill: c.mu, opacity: .6 })));
    }
  }
  parts.push(anim('lib-arena-checkpoint', 'fade', .2,
    line(548, 620, 1052, 620, { stroke: c.fg, 'stroke-width': 2, 'stroke-dasharray': '10 7' }) +
    rect(788, 608, 24, 24, { fill: c.bg, stroke: c.fg, 'stroke-width': 2, transform: 'rotate(45 800 620)' }) +
    line(548, 612, 548, 628, stroke(c, 2)) + line(1052, 612, 1052, 628, stroke(c, 2))));
  parts.push(anim('lib-arena-restore', 'drift-x', .55,
    path('M1040 760H1080V620H1058', { ...stroke(c, 1.8), 'stroke-dasharray': '7 7' }) +
    arrowHead(1058, 620, 180, c)));
  return parts.join('');
}

/* 06. TrpJSON: source text, token stream, syntax tree. */
function trpjson(c) {
  const parts = [];
  parts.push(anim('trpjson-source', 'drift-x', .05,
    path('M600 300C560 300 560 360 540 380V450C540 470 530 485 512 500C530 515 540 530 540 550V620C560 640 560 700 600 700', { ...stroke(c, 2.4), opacity: .9 }) +
    path('M680 300C720 300 720 360 740 380V450C740 470 750 485 768 500C750 515 740 530 740 550V620C720 640 720 700 680 700', { ...stroke(c, 2.4), opacity: .9 }) +
    [0, 1, 2, 3, 4].map(i => rect(590, 360 + i * 64, [64, 42, 74, 50, 60][i], 8, { fill: i === 1 ? c.fg : c.mu, stroke: 'none', opacity: i === 1 ? .95 : .7 })).join('')));
  const tokens = [
    { y: 322, shape: 'circle' }, { y: 382, shape: 'diamond' }, { y: 442, shape: 'square' },
    { y: 522, shape: 'circle' }, { y: 582, shape: 'diamond' }, { y: 642, shape: 'square' },
  ];
  tokens.forEach(({ y, shape }, i) => {
    const x = 700;
    const body = shape === 'circle' ? circle(x, y, 11, { fill: 'none', stroke: c.fg, 'stroke-width': 2 })
      : shape === 'diamond' ? poly(`${x},${y - 12} ${x + 12},${y} ${x},${y + 12} ${x - 12},${y}`, { fill: 'none', stroke: c.fg, 'stroke-width': 2 })
      : rect(x - 10, y - 10, 20, 20, { fill: 'none', stroke: c.fg, 'stroke-width': 2 });
    parts.push(anim(`trpjson-token-${i}`, 'drift-x', .12 + i * .035, body));
  });
  parts.push(path('M724 482H762', { ...hair(c), 'stroke-dasharray': '3 5' }));
  const edge = (d, delay) => anim(`trpjson-edge-${delay}`, 'fade', delay, path(d, { ...stroke(c, 1.5), opacity: .85 }));
  parts.push(edge('M800 380V410H700V470H722', .2));
  parts.push(edge('M800 380V410H900V470H878', .24));
  parts.push(edge('M700 520V560H660V600H682', .3));
  parts.push(edge('M700 520V560H740V600H762', .33));
  parts.push(edge('M900 520V560H860V600H882', .36));
  parts.push(edge('M900 520V560H940V600H962', .39));
  const node = (x, y, shape, filled, delay) => {
    const body = shape === 'square' ? rect(x - 22, y - 22, 44, 44, { fill: filled ? c.fg : c.bg, stroke: c.fg, 'stroke-width': 2 })
      : shape === 'circle' ? circle(x, y, 22, { fill: filled ? c.fg : c.bg, stroke: c.fg, 'stroke-width': 2 })
      : poly(`${x},${y - 24} ${x + 24},${y} ${x},${y + 24} ${x - 24},${y}`, { fill: filled ? c.fg : c.bg, stroke: c.fg, 'stroke-width': 2 });
    return anim(`trpjson-node-${x}-${y}`, 'settle', delay, body);
  };
  parts.push(node(800, 358, 'square', true, .15));
  parts.push(node(700, 496, 'diamond', false, .22));
  parts.push(node(900, 496, 'circle', true, .25));
  parts.push(node(660, 626, 'circle', true, .3));
  parts.push(node(740, 626, 'square', false, .33));
  parts.push(node(860, 626, 'diamond', false, .36));
  parts.push(node(940, 626, 'circle', true, .39));
  parts.push(rect(560, 800, 480, 1, hair(c)));
  [['square', 0], ['diamond', 1], ['circle', 2], ['square', 3]].forEach(([shape, i]) => {
    const x = 660 + i * 64;
    parts.push(shape === 'circle' ? circle(x, 830, 9, { fill: 'none', stroke: c.mu, 'stroke-width': 1.5 })
      : shape === 'diamond' ? poly(`${x},${821} ${x + 9},${830} ${x},${839} ${x - 9},${830}`, { fill: 'none', stroke: c.mu, 'stroke-width': 1.5 })
      : rect(x - 9, 821, 18, 18, { fill: 'none', stroke: c.mu, 'stroke-width': 1.5 }));
    parts.push(line(x + 18, 830, x + 42, 830, hair(c, { opacity: .6 })));
  });
  return parts.join('');
}

/* 07. TrpSchema: the data tree checked against a rule lattice. */
function trpschema(c) {
  const parts = [];
  const node = (x, y, kind, delay) => {
    const body = kind === 'square' ? rect(x - 18, y - 18, 36, 36, { fill: c.bg, stroke: c.fg, 'stroke-width': 2 })
      : kind === 'circle' ? circle(x, y, 18, { fill: c.bg, stroke: c.fg, 'stroke-width': 2 })
      : poly(`${x},${y - 20} ${x + 20},${y} ${x},${y + 20} ${x - 20},${y}`, { fill: c.bg, stroke: c.fg, 'stroke-width': 2 });
    return anim(`trpschema-node-${x}-${y}`, 'drift-x', delay, body);
  };
  parts.push(node(560, 420, 'square'));
  parts.push(node(520, 500, 'circle'));
  parts.push(node(600, 500, 'diamond'));
  parts.push(node(520, 570, 'square'));
  parts.push(node(600, 570, 'circle'));
  parts.push(path('M560 438V482H520M560 438V482H600M560 438V500', hair(c)));
  parts.push(path('M520 518V552M600 518V552', { ...hair(c), 'stroke-dasharray': '3 4' }));

  // Rule lattice: five constraint rows, each with a different mark.
  const gx = 760, gy = 330, gw = 104, gh = 340;
  let gate = rect(gx, gy, gw, gh, { fill: c.bg, stroke: c.fg, 'stroke-width': 2.2 });
  for (let row = 0; row < 5; row++) {
    const y = gy + 34 + row * 64;
    gate += line(gx + 16, y, gx + gw - 16, y, { stroke: c.ln, 'stroke-width': 1 });
    gate += row % 2 === 0 ? rect(gx + 20, y - 12, 18, 18, { fill: 'none', stroke: c.mu, 'stroke-width': 1.4 })
      : poly(`${gx + 28},${y - 15} ${gx + 44},${y} ${gx + 28},${y + 15} ${gx + 12},${y}`, { fill: 'none', stroke: c.mu, 'stroke-width': 1.4 });
    gate += line(gx + 56, y - 5, gx + 84, y - 5, hair(c));
    gate += line(gx + 56, y + 6, gx + 72, y + 6, hair(c, { opacity: .6 }));
  }
  parts.push(anim('trpschema-gate', 'settle', .18, gate));

  // Passing branch and validated shell.
  parts.push(path('M620 570H700V400H742', { ...stroke(c, 1.5), opacity: .9 }));
  parts.push(anim('trpschema-pass', 'drift-x', .3,
    circle(710, 400, 6, { fill: c.fg, stroke: 'none' }) +
    path('M868 400H960', { ...stroke(c, 1.5), opacity: .9 })));
  parts.push(anim('trpschema-seal', 'settle', .4,
    poly(hexPoints(976, 400, 56), { fill: c.bg, stroke: c.fg, 'stroke-width': 2.2 }) +
    poly(hexPoints(976, 400, 34), { ...faint(c, 1.3), 'stroke-dasharray': '3 5' }) +
    circle(976, 400, 9, { fill: c.fg, stroke: 'none' })));

  // One rejected leaf is diverted into a dashed error pocket.
  parts.push(path('M600 588V660H742', { ...stroke(c, 1.5), 'stroke-dasharray': '6 7', opacity: .8 }));
  parts.push(anim('trpschema-reject', 'release', .5,
    poly(`${800},${700} ${826},${726} ${800},${752} ${774},${726}`, { fill: 'none', stroke: c.fg, 'stroke-width': 2, 'stroke-dasharray': '5 5' }) +
    path('M812 738H900', { ...hair(c), 'stroke-dasharray': '2 6' })));
  [0, 1, 2].forEach(i => parts.push(rect(910 + i * 30, 730, 18, 16, { fill: 'none', stroke: c.mu, 'stroke-width': 1.2 })));
  return parts.join('');
}

/* 08. Nook: layered community surfaces, one dominant feed. */
function nook(c) {
  const parts = [];
  const panel = (x, y, w, h, a = {}) => rect(x, y, w, h, { fill: c.bg, stroke: c.fg, 'stroke-width': 1.6, rx: 4, ...a });
  parts.push(anim('nook-channels', 'drift-in', .12, panel(500, 350, 190, 380) +
    [0, 1, 2, 3, 4].map(i => {
      const y = 400 + i * 62;
      const active = i === 1;
      return rect(516, y - 18, 158, 36, { fill: active ? c.fg : 'none', stroke: active ? 'none' : c.ln, rx: 2 }) +
        circle(532, y, 5, { fill: active ? c.bg : c.mu, stroke: 'none' }) +
        rect(548, y - 3, [82, 96, 66, 88, 74][i], 6, { fill: active ? c.bg : c.mu, stroke: 'none' });
    }).join('') + circle(684, 378, 12, { fill: c.fg, stroke: 'none' }) +
    path('M680 375L688 381', { stroke: c.bg, 'stroke-width': 2 })));

  parts.push(anim('nook-chat', 'drift-x', .2, panel(700, 430, 200, 330) +
    circle(726, 462, 14, { fill: 'none', stroke: c.fg, 'stroke-width': 1.6 }) +
    rect(750, 456, 88, 6, { fill: c.mu, stroke: 'none' }) +
    rect(750, 468, 54, 5, { fill: c.mu, stroke: 'none', opacity: .55 }) +
    [0, 1, 2].map(i => {
      const y = 520 + i * 68;
      const left = i % 2 === 0;
      return rect(left ? 720 : 800, y, left ? 128 : 84, 34, { fill: left ? 'none' : c.fg, stroke: c.fg, 'stroke-width': 1.3, rx: 6 }) +
        rect(left ? 734 : 812, y + 11, left ? 88 : 56, 5, { fill: left ? c.mu : c.bg, stroke: 'none' }) +
        rect(left ? 734 : 812, y + 21, left ? 56 : 34, 4, { fill: left ? c.mu : c.bg, stroke: 'none', opacity: .6 });
    }).join('') + path('M716 720H850', hair(c)) + circle(870, 720, 8, hair(c))));

  parts.push(anim('nook-feed', 'rise', .1, panel(760, 250, 320, 420, { 'stroke-width': 2 }) +
    circle(796, 284, 15, { fill: 'none', stroke: c.fg, 'stroke-width': 1.8 }) +
    rect(822, 276, 92, 7, { fill: c.fg, stroke: 'none' }) +
    rect(822, 289, 54, 5, { fill: c.mu, stroke: 'none', opacity: .6 }) +
    circle(1044, 284, 3, { fill: c.mu, stroke: 'none' }) + circle(1056, 284, 3, { fill: c.mu, stroke: 'none' }) +
    rect(782, 320, 276, 172, { fill: c.ln, stroke: 'none' }) +
    path('M800 470L866 404L910 444L946 410L1040 470', { ...stroke(c, 3), stroke: c.mu }) +
    circle(1016, 372, 14, { fill: c.mu, stroke: 'none' }) +
    [0, 1, 2].map(i => circle(796 + i * 30, 522, 7, { fill: 'none', stroke: c.fg, 'stroke-width': 1.4 })).join('') +
    rect(782, 552, 246, 6, { fill: c.mu, stroke: 'none' }) +
    rect(782, 566, 196, 6, { fill: c.mu, stroke: 'none', opacity: .7 }) +
    rect(782, 580, 220, 6, { fill: c.mu, stroke: 'none', opacity: .45 }) +
    line(782, 612, 1058, 612, hair(c)) +
    rect(782, 626, 84, 22, { fill: 'none', stroke: c.fg, 'stroke-width': 1.4, rx: 11 })));
  parts.push(anim('nook-presence', 'fade', .5,
    circle(1092, 268, 26, { fill: c.bg, stroke: c.fg, 'stroke-width': 1.6 }) +
    circle(1084, 268, 4, { fill: c.fg, stroke: 'none' }) +
    rect(1096, 264, 12, 6, { fill: c.fg, stroke: 'none' })));
  parts.push(path('M690 600H760M900 600H918', hair(c, { 'stroke-dasharray': '2 6' })));
  return parts.join('');
}

const scenes = { webserv, minishell, cub3d, inception, 'lib-arena': libarena, trpjson, trpschema, nook };

for (const [slug, scene] of Object.entries(scenes)) {
  const master = shell(slug, HEX, scene(HEX));
  const inline = shell(slug, TOK, scene(TOK), true);
  writeFileSync(`${out}/source/${slug}.svg`, master);
  // Compact whitespace for the inline copies; they ship in the main bundle.
  const compactInline = inline.replace(/>\s+</g, '><').replace(/\n\s*/g, '').trim();
  writeFileSync(`${inlineOut}/${slug}.svg`, compactInline);
  writeFileSync(`${out}/theme/${slug}.svg`, compactInline);
  // ImageMagick's internal SVG renderer drops much of this artwork, so rasterize
  // with Chrome (the same engine the site uses) before compressing to WebP.
  const png = `/tmp/opencode/${slug}-project-art.png`;
  execFileSync('google-chrome', [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox',
    `--screenshot=${png}`, '--window-size=1600,1000',
    `file://${resolve(`${out}/source/${slug}.svg`)}`,
  ], { stdio: 'ignore' });
  execFileSync('convert', [png, '-strip', '-quality', '90', `${out}/${slug}.webp`]);
  console.log(`Exported ${slug}: master SVG, inline SVG, 1600×1000 WebP`);
}
