import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cardsDir = path.join(__dirname, 'cards');
const config = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));

// Load JetBrains Mono woff2 buffers once
const fontDir = path.join(rootDir, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');
const font400Buf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-400-normal.woff2'));
const font700Buf = await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-700-normal.woff2'));

// 5x7 pixel font for Header name
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const FALLBACK_LINE_ICONS = {
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="8.5" r="1.2" fill="currentColor"/><path d="M8 11.5v5.5M12 17v-5.5m0 2c0-1.4 1.1-2.2 2.3-2.2 1.3 0 2.2.8 2.2 2.4V17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  mail: `<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 6l8.5 6.5L20.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  globe: `<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.8 9h18.4M2.8 15h18.4" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  sqlserver: `<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 10c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8M4.5 14.5c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  default: `<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 12h6M12 9v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
};

function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function getIconSvg(slug, size, color) {
  if (slug) {
    const key = 'si' + slug[0].toUpperCase() + slug.slice(1);
    const hit = Object.keys(simpleIcons).find((k) => k.toLowerCase() === key.toLowerCase());
    if (hit && simpleIcons[hit]?.path) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="${simpleIcons[hit].path}"/></svg>`;
    }
  }
  const inner = FALLBACK_LINE_ICONS[slug] || FALLBACK_LINE_ICONS.default;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" color="${color}">${inner}</svg>`;
}

async function fontFaceCss(text) {
  const uniqueChars = [...new Set((text + ' 0123456789').split(''))].join('');
  const [sub400, sub700] = await Promise.all([
    subsetFont(font400Buf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(font700Buf, uniqueChars, { targetFormat: 'woff2' }),
  ]);
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${sub400.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${sub700.toString('base64')}) format('woff2');
    }`;
}

function wrapCard(width, height, theme, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${css}
    text { font-family: 'JetBrains Mono', monospace; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>`;
}

function sampleBadge(x, y, theme) {
  return `<g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
    <text x="48" y="15" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.muted}">Sample data</text>
  </g>`;
}

// Load real GitHub data or build deterministic sample data
async function loadGithubData() {
  const dataPath = path.join(__dirname, 'data', 'github.json');
  try {
    return JSON.parse(await fs.readFile(dataPath, 'utf8'));
  } catch {
    const rand = seededRand(202604);
    const weeks = [];
    const start = new Date('2025-12-21T00:00:00Z');
    let total = 0;
    for (let w = 0; w < 53; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
        const isStreak = w >= 24 && w <= 26 && (w < 26 || d < 5);
        const r = rand();
        const level = isStreak
          ? 2 + Math.floor(r * 3)
          : r < 0.38
            ? 0
            : r < 0.65
              ? 1
              : r < 0.84
                ? 2
                : r < 0.94
                  ? 3
                  : 4;
        const count = level === 0 ? 0 : level * 2 + Math.floor(r * 3);
        total += count;
        days.push({ date: dt.toISOString().slice(0, 10), count, level });
      }
      weeks.push(days);
    }
    return {
      isSample: true,
      stats: { commits: 428, prs: 24, issues: 18, stars: 12, repos: 12, followers: 1 },
      languages: [
        { name: 'Java', pct: 34 },
        { name: 'TypeScript', pct: 28 },
        { name: 'JavaScript', pct: 18 },
        { name: 'Rust', pct: 12 },
        { name: 'SQL', pct: 8 },
      ],
      streak: {
        total,
        current: { count: 6, start: '2026-12-23', end: '2026-12-28' },
        longest: { count: 19, start: '2026-06-14', end: '2026-07-02' },
        weeks,
      },
    };
  }
}

// Load original avatar image as an inline JPEG data URI for SVG embedding
async function loadAvatarDataUri() {
  const avatarPath = path.join(rootDir, config.avatar);
  const buf = await sharp(avatarPath)
    .resize(680, 680, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(mode, theme, avatarDataUri) {
  const names = (
    Array.isArray(config.headerNames) && config.headerNames.length
      ? config.headerNames
      : [config.headerName]
  ).map((s) => String(s).toUpperCase().trim());
  const textContent = `${names.join(' ')} ${config.role} ${config.location} @${config.username}`;
  const fontCss = await fontFaceCss(textContent);

  // Left: Original avatar image in a rounded square frame
  const ox = 42;
  const oy = 40;
  const avSize = 338;

  // Right: Cycling 5x7 pixel-font phrases on LED dot-matrix grid
  const cols = 62;
  const rows = 13;
  const nCell = 10.5;
  const nStep = 13;
  const nx = 426;
  const ny = 82;
  const charW = 5;
  const spaceW = 2;
  const charGap = 1;
  const startRow = 3;

  const rand = seededRand(1337);
  let bgGrid = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bgLvl = rand() < 0.62 ? 0 : rand() < 0.86 ? 1 : 2;
      const x = (nx + c * nStep).toFixed(1);
      const y = (ny + r * nStep).toFixed(1);
      const delay = ((c * 0.02 + r * 0.04) % 0.8).toFixed(2);
      bgGrid += `<rect class="px-bg" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.2" fill="${theme.squares[bgLvl]}" style="animation-delay:${delay}s"/>`;
    }
  }

  const slotSec = 4.2;
  const totalSec = names.length * slotSec;
  const typeStep = 0.11;
  const delStep = 0.065;
  const leadPause = 0.25;
  const tailPause = 0.35;
  const pct = (t) => ((t / totalSec) * 100).toFixed(3);

  let phraseGroups = '';
  let charKeyframes = '';
  const cursorFrames = [];

  for (let pi = 0; pi < names.length; pi++) {
    const phrase = names[pi];
    let totalCols = 0;
    for (let ci = 0; ci < phrase.length; ci++) {
      totalCols += (phrase[ci] === ' ' ? spaceW : charW) + (ci < phrase.length - 1 ? charGap : 0);
    }
    const startCol = Math.max(1, Math.floor((cols - totalCols) / 2));
    const slotStart = pi * slotSec;
    const typeStart = slotStart + leadPause;
    const delStart = slotStart + slotSec - tailPause - phrase.length * delStep;

    cursorFrames.push({ t: slotStart, col: startCol });

    let cursor = startCol;
    const charCols = [];
    let charsHtml = '';

    for (let ci = 0; ci < phrase.length; ci++) {
      const ch = phrase[ci];
      const chW = ch === ' ' ? spaceW : charW;
      const colStart = cursor;
      const nextCol = Math.min(cols - 2, cursor + chW + charGap);
      charCols.push(colStart);

      const tOn = typeStart + ci * typeStep;
      const tOff = delStart + (phrase.length - 1 - ci) * delStep;
      cursorFrames.push({ t: tOn, col: nextCol });

      if (ch !== ' ') {
        const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
        let rects = '';
        for (let gy = 0; gy < 7; gy++) {
          for (let gx = 0; gx < 5; gx++) {
            if (glyph[gy][gx] === '1') {
              const c = colStart + gx;
              const r = startRow + gy;
              if (c >= 0 && c < cols && r >= 0 && r < rows) {
                const x = (nx + c * nStep).toFixed(1);
                const y = (ny + r * nStep).toFixed(1);
                rects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.2" fill="${theme.squares[4]}"/>`;
              }
            }
          }
        }
        const cls = `c-${pi}-${ci}`;
        charKeyframes += `@keyframes k-${cls}{0%,100%{opacity:0}${pct(tOn)}%{opacity:1}${pct(tOff)}%{opacity:0}}.${cls}{opacity:0;animation:k-${cls} ${totalSec}s step-end infinite;}`;
        charsHtml += `<g class="ch ${cls}">${rects}</g>`;
      }
      cursor += chW + charGap;
    }

    for (let ci = phrase.length - 1; ci >= 0; ci--) {
      const tOff = delStart + (phrase.length - 1 - ci) * delStep;
      cursorFrames.push({ t: tOff, col: charCols[ci] });
    }

    phraseGroups += `<g class="phrase">${charsHtml}</g>`;
  }

  cursorFrames.sort((a, b) => a.t - b.t);
  const cursorKfBody = cursorFrames
    .map((f) => `${pct(f.t)}%{transform:translateX(${(f.col * nStep).toFixed(1)}px)}`)
    .join('');

  let cursorRects = '';
  for (let gy = 0; gy < 7; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const x = (nx + gx * nStep).toFixed(1);
      const y = (ny + (startRow + gy) * nStep).toFixed(1);
      cursorRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.2" fill="${mode === 'dark' ? '#FFFFFF' : theme.squares[4]}"/>`;
    }
  }

  const css = `
    ${fontCss}
    @keyframes pxBg {
      0%, 78% { opacity: 0.6; }
      85%, 90% { opacity: 0.22; }
      95% { opacity: 0.85; }
      100% { opacity: 0.6; }
    }
    @keyframes cursorMove { ${cursorKfBody} 100%{transform:translateX(${(cursorFrames[0].col * nStep).toFixed(1)}px)} }
    @keyframes cursorBlink {
      0%, 52% { opacity: 0.95; }
      52.01%, 100% { opacity: 0.12; }
    }
    .px-bg { animation: pxBg 12s ease-in-out infinite; }
    ${charKeyframes}
    .led-cursor { animation: cursorMove ${totalSec}s step-end infinite; }
    .led-cursor-blink { animation: cursorBlink 0.72s step-end infinite; }
    @media (prefers-reduced-motion: reduce) {
      .phrase ~ .phrase, .led-cursor { display: none; }
      .phrase:first-of-type .ch { opacity: 1 !important; }
    }
  `;

  const body = `
    <clipPath id="avatarClip"><rect x="${ox}" y="${oy}" width="${avSize}" height="${avSize}" rx="12"/></clipPath>
    <g clip-path="url(#avatarClip)">
      <rect x="${ox}" y="${oy}" width="${avSize}" height="${avSize}" fill="#000000"/>
      <image href="${avatarDataUri}" x="${ox}" y="${oy}" width="${avSize}" height="${avSize}" preserveAspectRatio="xMidYMid meet"/>
    </g>
    <rect x="${ox}" y="${oy}" width="${avSize}" height="${avSize}" rx="12" fill="none" stroke="${theme.border}" stroke-width="1.5"/>
    <clipPath id="nameClip"><rect x="${nx}" y="${ny}" width="${cols * nStep}" height="${rows * nStep}" rx="6"/></clipPath>
    <g clip-path="url(#nameClip)">
      ${bgGrid}
      ${phraseGroups}
      <g class="led-cursor"><g class="led-cursor-blink">${cursorRects}</g></g>
    </g>
    <text x="${nx}" y="314" font-size="20" font-weight="700" fill="${theme.text}">${esc(config.role)}</text>
    <text x="${nx}" y="346" font-size="15" font-weight="400" fill="${theme.muted}">${esc(config.location)}  ·  @${esc(config.username)}</text>
    <rect x="${nx}" y="366" width="12" height="12" rx="2.5" fill="${theme.squares[1]}"/>
    <rect x="${nx + 18}" y="366" width="12" height="12" rx="2.5" fill="${theme.squares[2]}"/>
    <rect x="${nx + 36}" y="366" width="12" height="12" rx="2.5" fill="${theme.squares[3]}"/>
    <rect x="${nx + 54}" y="366" width="12" height="12" rx="2.5" fill="${theme.squares[4]}"/>
  `;
  return wrapCard(1280, 420, theme, css, body);
}

// 2. ABOUT CARD (1280 x 260)
async function renderAbout(theme) {
  const rows = config.about.slice(0, 4);
  const allText =
    '$ git log --graph --oneline -n 4 (HEAD -> main) ' +
    rows.map((r) => `${shortHash(r.message)} ${r.message} ${r.date}`).join(' ');
  const fontCss = await fontFaceCss(allText);

  const startY = 92;
  const rowGap = 42;
  const lineLen = rowGap * (rows.length - 1);

  let items = '';
  rows.forEach((r, i) => {
    const y = startY + i * rowGap;
    const hash = shortHash(r.message);
    const delay = (i * 0.28).toFixed(2);
    const isHead = i === 0;
    items += `<g class="c-row" style="animation-delay:${delay}s">
      <rect x="44" y="${y - 10}" width="14" height="14" rx="3" fill="${isHead ? theme.squares[4] : theme.squares[3]}"/>
      <text x="76" y="${y + 2}" font-size="15" font-weight="700" fill="${theme.squares[3]}">${hash}</text>
      ${isHead ? `<text x="152" y="${y + 2}" font-size="14" font-weight="700" fill="${theme.squares[4]}">(HEAD -&gt; main)</text>` : ''}
      <text x="${isHead ? 292 : 152}" y="${y + 2}" font-size="15" font-weight="400" fill="${theme.text}">${esc(r.message)}</text>
      <text x="1236" y="${y + 2}" text-anchor="end" font-size="13.5" font-weight="400" fill="${theme.muted}">${esc(r.date)}</text>
    </g>`;
  });

  const css = `
    ${fontCss}
    @keyframes drawLine {
      0%, 82% { stroke-dashoffset: 0; }
      88%, 92% { stroke-dashoffset: ${lineLen}; }
      100% { stroke-dashoffset: 0; }
    }
    @keyframes rowIn {
      0%, 80% { opacity: 1; transform: translateY(0); }
      87%, 92% { opacity: 0; transform: translateY(-6px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    .branch-line { stroke-dasharray: ${lineLen}; animation: drawLine 11s ease-in-out infinite; }
    .c-row { animation: rowIn 11s ease-in-out infinite; }
  `;

  const body = `
    <text x="42" y="44" font-size="14" font-weight="700" fill="${theme.muted}">$ git log --graph --oneline -n ${rows.length}</text>
    <line x1="42" y1="60" x2="1238" y2="60" stroke="${theme.border}" stroke-width="1"/>
    <line class="branch-line" x1="51" y1="${startY}" x2="51" y2="${startY + lineLen}" stroke="${theme.squares[2]}" stroke-width="2.5"/>
    ${items}
  `;
  return wrapCard(1280, 260, theme, css, body);
}

// 3. STACK CARD (1280 x dynamic height, 9 square tiles per row, last row centered)
async function renderStack(theme) {
  const tools = config.stack;
  const allText = `STACK ${tools.length} tools ` + tools.map((t) => t.name).join(' ');
  const fontCss = await fontFaceCss(allText);

  const cols = 9;
  const tileSize = 118;
  const gapX = 16;
  const gapY = 16;
  const oy = 74;
  const rows = Math.ceil(tools.length / cols);
  const cardH = oy + rows * tileSize + (rows - 1) * gapY + 34;

  let tiles = '';
  tools.forEach((tool, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const rowCount = Math.min(cols, tools.length - row * cols);
    const rowOx = (1280 - (rowCount * tileSize + (rowCount - 1) * gapX)) / 2;
    const x = (rowOx + col * (tileSize + gapX)).toFixed(1);
    const y = (oy + row * (tileSize + gapY)).toFixed(1);
    const delay = (i * 0.06).toFixed(2);
    const icon = getIconSvg(tool.icon, 34, theme.squares[4]);
    const fontSize = tool.name.length > 12 ? 10.5 : 12;
    tiles += `<g transform="translate(${x}, ${y})">
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="0" y="0" width="${tileSize}" height="${tileSize}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>
        <g transform="translate(${(tileSize - 34) / 2}, 26)">${icon}</g>
        <text x="${tileSize / 2}" y="92" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="${theme.text}">${esc(tool.name)}</text>
      </g>
    </g>`;
  });

  const css = `
    ${fontCss}
    @keyframes tileFlip {
      0%, 78% { opacity: 1; transform: scaleX(1); }
      85%, 90% { opacity: 0.08; transform: scaleX(0); }
      100% { opacity: 1; transform: scaleX(1); }
    }
    .tile { transform-box: fill-box; transform-origin: center; animation: tileFlip 12s ease-in-out infinite; }
  `;

  const body = `
    <text x="42" y="46" font-size="15" font-weight="700" fill="${theme.text}">STACK</text>
    <text x="1238" y="46" text-anchor="end" font-size="13" fill="${theme.muted}">${tools.length} tools</text>
    ${tiles}
  `;
  return wrapCard(1280, cardH, theme, css, body);
}

// 4. STATS CARD (630 x 340, half width)
async function renderStats(theme, gh) {
  const items = [
    { label: 'Commits', val: gh.stats.commits },
    { label: 'PRs', val: gh.stats.prs },
    { label: 'Issues', val: gh.stats.issues },
    { label: 'Stars', val: gh.stats.stars },
    { label: 'Repos', val: gh.stats.repos },
  ];
  const allText = 'STATS Sample data ' + items.map((i) => `${i.label} ${i.val}`).join(' ');
  const fontCss = await fontFaceCss(allText);

  const maxLog = Math.max(...items.map((i) => Math.log10(i.val + 1)), 1);
  const maxBlocks = 10;
  const baseY = 278;
  const blockH = 14;
  const blockGap = 4;
  const colW = 104;
  const startX = 56;

  let towers = '';
  items.forEach((item, ci) => {
    const cx = startX + ci * colW + 26;
    const blocks = item.val === 0 ? 1 : Math.max(1, Math.round((Math.log10(item.val + 1) / maxLog) * maxBlocks));
    for (let b = 0; b < blocks; b++) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 3.9));
      const delay = (ci * 0.14 + b * 0.06).toFixed(2);
      towers += `<rect class="blk" x="${cx - 22}" y="${by}" width="44" height="${blockH}" rx="3.5" fill="${theme.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`;
    }
    const topY = baseY - blocks * (blockH + blockGap) - 10;
    towers += `<text class="num" x="${cx}" y="${topY}" text-anchor="middle" font-size="15" font-weight="700" fill="${theme.text}" style="animation-delay:${(ci * 0.14 + 0.35).toFixed(2)}s">${item.val}</text>`;
    towers += `<text x="${cx}" y="304" text-anchor="middle" font-size="12.5" fill="${theme.muted}">${item.label}</text>`;
  });

  const css = `
    ${fontCss}
    @keyframes dropIn {
      0%, 80% { opacity: 1; transform: translateY(0); }
      87%, 92% { opacity: 0; transform: translateY(-18px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    .blk, .num { animation: dropIn 11s ease-in-out infinite; }
  `;

  const body = `
    <text x="32" y="42" font-size="15" font-weight="700" fill="${theme.text}">STATS</text>
    ${gh.isSample ? sampleBadge(502, 24, theme) : ''}
    ${towers}
  `;
  return wrapCard(630, 340, theme, css, body);
}

// 5. LANGUAGES CARD (630 x 340, half width)
async function renderLanguages(theme, gh) {
  const top = gh.languages.slice(0, 4);
  const usedPct = top.reduce((a, b) => a + Math.round(b.pct), 0);
  const langs = top.map((l) => ({ name: l.name, pct: Math.round(l.pct) }));
  if (usedPct < 100 && gh.languages.length > 4) {
    langs.push({ name: 'Other', pct: Math.max(0, 100 - usedPct) });
  } else if (langs.length > 0 && usedPct !== 100) {
    langs[0].pct += 100 - usedPct;
  }

  const allText = 'LANGUAGES Sample data % ' + langs.map((l) => `${l.name} ${l.pct}%`).join(' ');
  const fontCss = await fontFaceCss(allText);

  const palette = [theme.squares[4], theme.squares[3], theme.squares[2], theme.squares[1], theme.squares[0]];
  const cells = [];
  langs.forEach((l, li) => {
    for (let k = 0; k < l.pct && cells.length < 100; k++) {
      cells.push(palette[li % palette.length]);
    }
  });
  while (cells.length < 100) cells.push(theme.squares[0]);

  const ox = 36;
  const oy = 76;
  const cSize = 19;
  const cStep = 23;
  let grid = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (i * 0.018).toFixed(2);
    grid += `<rect class="sq" x="${ox + c * cStep}" y="${oy + r * cStep}" width="${cSize}" height="${cSize}" rx="3.5" fill="${cells[i]}" style="animation-delay:${delay}s"/>`;
  }

  let legend = '';
  langs.forEach((l, i) => {
    const ly = 96 + i * 40;
    legend += `<g transform="translate(300, ${ly})">
      <rect x="0" y="-12" width="16" height="16" rx="3.5" fill="${palette[i % palette.length]}" stroke="${theme.border}" stroke-width="0.8"/>
      <text x="28" y="1" font-size="14" font-weight="700" fill="${theme.text}">${esc(l.name)}</text>
      <text x="294" y="1" text-anchor="end" font-size="14" fill="${theme.muted}">${l.pct}%</text>
    </g>`;
  });

  const css = `
    ${fontCss}
    @keyframes sqFill {
      0%, 80% { opacity: 1; transform: scale(1); }
      87%, 92% { opacity: 0.12; transform: scale(0.7); }
      100% { opacity: 1; transform: scale(1); }
    }
    .sq { transform-box: fill-box; transform-origin: center; animation: sqFill 12s ease-in-out infinite; }
  `;

  const body = `
    <text x="32" y="42" font-size="15" font-weight="700" fill="${theme.text}">LANGUAGES</text>
    ${gh.isSample ? sampleBadge(502, 24, theme) : ''}
    ${grid}
    ${legend}
  `;
  return wrapCard(630, 340, theme, css, body);
}

// 6. STREAK CARD (1280 x 300)
async function renderStreak(theme, gh) {
  const s = gh.streak;
  const allText = `CONTRIBUTIONS & STREAK Sample data Total Current Longest days ${s.total} ${s.current.count} ${s.longest.count} ${s.current.start} ${s.current.end} ${s.longest.start} ${s.longest.end}`;
  const fontCss = await fontFaceCss(allText);

  const ox = 42;
  const oy = 84;
  const cell = 13;
  const step = 15.2;
  let graph = '';
  let streakStep = 0;

  s.weeks.slice(-53).forEach((week, wi) => {
    week.forEach((day, di) => {
      const inLongest =
        s.longest.count > 0 && day.date >= s.longest.start && day.date <= s.longest.end;
      const x = (ox + wi * step).toFixed(1);
      const y = (oy + di * step).toFixed(1);
      if (inLongest) {
        const delay = (0.4 + streakStep * 0.08).toFixed(2);
        streakStep += 1;
        graph += `<rect class="st-hit" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${theme.squares[4]}" style="animation-delay:${delay}s"/>`;
      } else {
        const delay = ((wi + di) * 0.015).toFixed(2);
        graph += `<rect class="st-day" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${theme.squares[day.level]}" style="animation-delay:${delay}s"/>`;
      }
    });
  });

  const statBox = (y, label, value, sub) => `
    <g transform="translate(892, ${y})">
      <rect x="0" y="0" width="346" height="60" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="16" y="25" font-size="12" fill="${theme.muted}">${label}</text>
      <text x="16" y="46" font-size="11.5" fill="${theme.muted}">${esc(sub)}</text>
      <text x="330" y="38" text-anchor="end" font-size="22" font-weight="700" fill="${theme.squares[4]}">${esc(value)}</text>
    </g>`;

  const css = `
    ${fontCss}
    @keyframes dayPop {
      0%, 82% { opacity: 1; }
      88%, 92% { opacity: 0.15; }
      100% { opacity: 1; }
    }
    @keyframes streakGlow {
      0%, 10% { fill: ${theme.squares[1]}; transform: scale(0.85); }
      20%, 78% { fill: ${theme.squares[4]}; transform: scale(1.08); }
      88%, 92% { fill: ${theme.squares[0]}; transform: scale(0.85); }
      100% { fill: ${theme.squares[4]}; transform: scale(1); }
    }
    .st-day { animation: dayPop 13s ease-in-out infinite; }
    .st-hit { transform-box: fill-box; transform-origin: center; animation: streakGlow 13s ease-in-out infinite; }
  `;

  const body = `
    <text x="42" y="46" font-size="15" font-weight="700" fill="${theme.text}">CONTRIBUTIONS &amp; STREAK</text>
    ${gh.isSample ? sampleBadge(1142, 26, theme) : ''}
    ${graph}
    <text x="42" y="226" font-size="12" fill="${theme.muted}">Highlighted squares show the longest consecutive contribution streak.</text>
    ${statBox(74, 'Total contributions', `${s.total}`, 'Last 52 weeks')}
    ${statBox(144, 'Current streak', `${s.current.count}d`, s.current.start ? `${s.current.start} -> ${s.current.end}` : '—')}
    ${statBox(214, 'Longest streak', `${s.longest.count}d`, s.longest.start ? `${s.longest.start} -> ${s.longest.end}` : '—')}
  `;
  return wrapCard(1280, 300, theme, css, body);
}

// 7a. PROJECTS HEADER (1280 x 72)
async function renderProjectsHeader(theme) {
  const fontCss = await fontFaceCss('PROJECTS $ ls ./featured-repos');
  const css = `
    ${fontCss}
    @keyframes pulseSq {
      0%, 80% { opacity: 1; }
      88%, 92% { opacity: 0.2; }
      100% { opacity: 1; }
    }
    .psq { animation: pulseSq 10s ease-in-out infinite; }
  `;
  const body = `
    <rect class="psq" x="36" y="27" width="16" height="16" rx="3.5" fill="${theme.squares[4]}"/>
    <text x="66" y="41" font-size="16" font-weight="700" fill="${theme.text}">PROJECTS</text>
    <text x="1240" y="41" text-anchor="end" font-size="13.5" fill="${theme.muted}">$ ls ./featured-repos</text>
  `;
  return wrapCard(1280, 72, theme, css, body);
}

// 7b. PROJECT CARD (630 x 210)
async function renderProjectCard(theme, proj, idx) {
  const allText = `${proj.name} ${proj.description} ${proj.language} ${proj.tags.join(' ')} ->`;
  const fontCss = await fontFaceCss(allText);

  // Simple word wrap at ~52 chars
  const words = proj.description.split(' ');
  const lines = [''];
  for (const w of words) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > 52 && lines.length < 2) {
      lines.push(w);
    } else {
      lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
    }
  }

  let tagsSvg = '';
  let tx = 32;
  proj.tags.slice(0, 3).forEach((tag, ti) => {
    const w = Math.max(58, tag.length * 8.5 + 22);
    tagsSvg += `<g class="ptag" style="animation-delay:${(0.15 + ti * 0.1).toFixed(2)}s">
      <rect x="${tx}" y="152" width="${w}" height="26" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${tx + w / 2}" y="169" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.muted}">${esc(tag)}</text>
    </g>`;
    tx += w + 10;
  });

  // Decorative 3x3 square motif in top right
  let motif = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const lvl = (r + c + idx) % 4 + 1;
      motif += `<rect class="pmot" x="${554 + c * 14}" y="${26 + r * 14}" width="10" height="10" rx="2" fill="${theme.squares[lvl]}" style="animation-delay:${((r + c) * 0.08).toFixed(2)}s"/>`;
    }
  }

  const css = `
    ${fontCss}
    @keyframes pPop {
      0%, 80% { opacity: 1; transform: translateY(0); }
      87%, 92% { opacity: 0.15; transform: translateY(4px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    .ptag, .pmot { animation: pPop 11s ease-in-out infinite; }
  `;

  const body = `
    ${motif}
    <text x="32" y="48" font-size="18" font-weight="700" fill="${theme.text}">${esc(proj.name)}</text>
    <text x="32" y="84" font-size="13.5" fill="${theme.muted}">${esc(lines[0] || '')}</text>
    ${lines[1] ? `<text x="32" y="106" font-size="13.5" fill="${theme.muted}">${esc(lines[1])}</text>` : ''}
    <rect x="32" y="124" width="10" height="10" rx="2.5" fill="${theme.squares[4]}"/>
    <text x="50" y="133" font-size="13" font-weight="700" fill="${theme.text}">${esc(proj.language)}</text>
    ${tagsSvg}
  `;
  return wrapCard(630, 210, theme, css, body);
}

// 8. LINK BUTTON (300 x 92)
async function renderLinkCard(theme, link, idx) {
  const fontCss = await fontFaceCss(`${link.name} ${link.handle}`);
  const icon = getIconSvg(link.icon, 28, theme.squares[4]);

  const css = `
    ${fontCss}
    @keyframes lPulse {
      0%, 80% { opacity: 1; }
      87%, 92% { opacity: 0.2; }
      100% { opacity: 1; }
    }
    .lsq { animation: lPulse 10s ease-in-out infinite; }
  `;

  const body = `
    <rect class="lsq" x="18" y="22" width="48" height="48" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" style="animation-delay:${(idx * 0.15).toFixed(2)}s"/>
    <g transform="translate(28, 32)">${icon}</g>
    <text x="82" y="42" font-size="15.5" font-weight="700" fill="${theme.text}">${esc(link.name)}</text>
    <text x="82" y="64" font-size="12.5" fill="${theme.muted}">${esc(link.handle)}</text>
  `;
  return wrapCard(300, 92, theme, css, body);
}

// 9. FOOTER CARD (1280 x 106)
async function renderFooter(theme) {
  const fontCss = await fontFaceCss('$ git push origin main Everything up-to-date');
  const bars = 28;
  const ox = 376;
  let sqs = '';
  for (let i = 0; i < bars; i++) {
    const shade = theme.squares[Math.min(4, 1 + Math.floor((i / bars) * 4))];
    const delay = (i * 0.05).toFixed(2);
    sqs += `<rect class="fsq" x="${ox + i * 19}" y="44" width="14" height="18" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`;
  }

  const css = `
    ${fontCss}
    @keyframes barFill {
      0%, 76% { opacity: 1; transform: scaleY(1); }
      83%, 88% { opacity: 0.12; transform: scaleY(0.35); }
      100% { opacity: 1; transform: scaleY(1); }
    }
    @keyframes doneText {
      0%, 76% { opacity: 1; transform: translateX(0); }
      83%, 95% { opacity: 0; transform: translateX(6px); }
      100% { opacity: 1; transform: translateX(0); }
    }
    .fsq { transform-box: fill-box; transform-origin: bottom; animation: barFill 12s ease-in-out infinite; }
    .fdone { animation: doneText 12s ease-in-out infinite; }
  `;

  const body = `
    <text x="42" y="59" font-size="15.5" font-weight="700" fill="${theme.text}">$ git push origin main</text>
    ${sqs}
    <text class="fdone" x="1238" y="59" text-anchor="end" font-size="15" font-weight="700" fill="${theme.squares[4]}">Everything up-to-date</text>
  `;
  return wrapCard(1280, 106, theme, css, body);
}

function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img src="profile/cards/${name}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
}

function buildReadme() {
  const p = config.projects.slice(0, 4);
  const l = config.links.slice(0, 4);
  const linkWidth = `${Math.floor(96 / Math.max(1, l.length))}%`;
  return `<p align="center">
  ${pictureTag('header', `${config.headerName} - ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', 'About me as git log', '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Tech stack', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'GitHub statistics', '49%')}
  ${pictureTag('languages', 'Top languages', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'Contribution calendar and streak', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-header', 'Featured projects', '100%')}
</p>

<p align="center">
  <a href="${esc(p[0].url)}">${pictureTag('project-0', `${p[0].name}: ${p[0].description}`, '49%')}</a>
  <a href="${esc(p[1].url)}">${pictureTag('project-1', `${p[1].name}: ${p[1].description}`, '49%')}</a>
</p>

<p align="center">
  <a href="${esc(p[2].url)}">${pictureTag('project-2', `${p[2].name}: ${p[2].description}`, '49%')}</a>
  <a href="${esc(p[3].url)}">${pictureTag('project-3', `${p[3].name}: ${p[3].description}`, '49%')}</a>
</p>

<p align="center">
  ${l.map((item, i) => `<a href="${esc(item.url)}">${pictureTag(`link-${i}`, `${item.name} (${item.handle})`, linkWidth)}</a>`).join('\n  ')}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main - Everything up-to-date', '100%')}
</p>
`;
}

// Main execution
await fs.mkdir(cardsDir, { recursive: true });
const [gh, avatarDataUri] = await Promise.all([loadGithubData(), loadAvatarDataUri()]);

for (const mode of ['light', 'dark']) {
  const theme = config.theme[mode];
  const outputs = [
    ['header', await renderHeader(mode, theme, avatarDataUri)],
    ['about', await renderAbout(theme)],
    ['stack', await renderStack(theme)],
    ['stats', await renderStats(theme, gh)],
    ['languages', await renderLanguages(theme, gh)],
    ['streak', await renderStreak(theme, gh)],
    ['projects-header', await renderProjectsHeader(theme)],
    ...await Promise.all(
      config.projects.slice(0, 4).map(async (proj, i) => [`project-${i}`, await renderProjectCard(theme, proj, i)])
    ),
    ...await Promise.all(
      config.links.slice(0, 4).map(async (link, i) => [`link-${i}`, await renderLinkCard(theme, link, i)])
    ),
    ['footer', await renderFooter(theme)],
  ];

  await Promise.all(
    outputs.map(([name, svg]) => fs.writeFile(path.join(cardsDir, `${name}-${mode}.svg`), svg, 'utf8'))
  );
}

await fs.writeFile(path.join(rootDir, 'README.md'), buildReadme(), 'utf8');
console.log(`Rendered ${16 * 2} SVG cards to profile/cards/ and updated README.md (sample=${gh.isSample})`);
