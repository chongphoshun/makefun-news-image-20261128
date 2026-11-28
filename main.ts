// THE WORLD IN ONE DAY — Saturday 28 November 2026.
// A newspaper front page drawn from scratch in Node 22, standard library only.
// Writes /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png): 1024x1024 PNG,
// deterministic: no network, no clock, no randomness — two runs, same bytes.
// 38 verified stories (3 leads + 12 mains + 23 briefs), 7 regions, world map,
// BY THE NUMBERS strip, DATE CHECK strip. Every story happened or was first
// reported on 28 Nov 2026; sources are Reuters / BBC / AP / AAP / ABC unless noted.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const W = 1024;
export const H = 1024;

// ---------- palette ----------
const PAPER = [247, 243, 232];
const INK = [17, 17, 17];
const RED = [178, 34, 34];
const NAVY = [18, 38, 66];
const BLUE = [36, 84, 158];
const GOLD = [176, 132, 30];
const GREY = [96, 96, 92];
const LIGHT = [232, 226, 210];
const WHITE = [255, 255, 255];
const SKY = [198, 220, 238];
const GREEN = [46, 110, 62];

type RGB = [number, number, number];

// ---------- canvas ----------
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) { px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; }
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x)); const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)); const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
    const i = (yy * W + xx) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
  }
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void { rect(x, y, w, t, c); }
function vline(x: number, y: number, h: number, c: RGB, t = 1): void { rect(x, y, t, h, c); }
function box(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  hline(x, y, w, c, t); hline(x, y + h - t, w, c, t); vline(x, y, h, c, t); vline(x + w - t, y, h, c, t);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = Math.floor(cy - r); yy <= Math.ceil(cy + r); yy++)
    for (let xx = Math.floor(cx - r); xx <= Math.ceil(cx + r); xx++) {
      const dx = xx - cx; const dy = yy - cy;
      if (dx * dx + dy * dy <= r * r && xx >= 0 && xx < W && yy >= 0 && yy < H) {
        const i = (yy * W + xx) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
      }
    }
}

// ---------- 5x7 bitmap font (hand-drawn, all caps; lowercase maps to caps) ----------
// Each glyph: 7 rows of 5 cells, '#' = ink. Stored row-major for readability.
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '...#.', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.....', '.##..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '..#..', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '..#..', '..#..', '..#..', '..#..', '...#.'],
  ')': ['.#...', '..#..', '..#..', '..#..', '..#..', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '&': ['.##..', '#..#.', '#..#.', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  '[': ['.####', '..#..', '..#..', '..#..', '..#..', '..#..', '.####'],
  ']': ['####.', '..#..', '..#..', '..#..', '..#..', '..#..', '####.'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  '*': ['.....', '.#.#.', '.###.', '#####', '.###.', '.#.#.', '.....'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.###.'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
};

function glyph(ch: string): string[] {
  const up = ch.toUpperCase();
  return FONT[up] ?? FONT['?'];
}
// advance width of one char at scale s (5 cells + 1 gap)
const adv = (s: number): number => 6 * s;
function textW(t: string, s: number): number {
  let w = 0;
  for (const ch of t) w += adv(s);
  return w > 0 ? w - s : 0; // no trailing gap
}
function drawText(x: number, y: number, t: string, s: number, c: RGB): void {
  let cx = Math.round(x);
  const yy = Math.round(y);
  for (const ch of t) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r][col] === '#') rect(cx + col * s, yy + r * s, s, s, c);
    }
    cx += adv(s);
  }
}
function drawTextC(x: number, y: number, w: number, t: string, s: number, c: RGB): void {
  drawText(x + Math.max(0, (w - textW(t, s)) / 2), y, t, s, c);
}
// Greedy word wrap. Returns lines; throws if a single word is wider than maxW.
function wrap(t: string, s: number, maxW: number): string[] {
  const words = t.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textW(trial, s) <= maxW) { cur = trial; continue; }
    if (cur === '') throw new Error(`word too wide: ${w} at scale ${s} maxW ${maxW}`);
    lines.push(cur);
    cur = w;
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function para(x: number, y: number, t: string, s: number, maxW: number, maxLines: number, c: RGB, lh?: number): number {
  const lines = wrap(t, s, maxW);
  if (lines.length > maxLines) throw new Error(`overflow: "${t.slice(0, 40)}..." needs ${lines.length} lines, max ${maxLines}`);
  const step = lh ?? Math.round(7 * s + 3 * (s > 1 ? 1 : 0) + (s === 1 ? 2 : 2));
  lines.forEach((ln, i) => drawText(x, y + i * step, ln, s, c));
  return y + lines.length * step;
}

// ---------- PNG encoder (deterministic: filter 0, fixed zlib level) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- drawn scenes (geometric, no photos) ----------
function sceneSchool(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 196, 168]); // dusty sky
  rect(x, y + h - 26, w, 26, [120, 96, 66]); // ground
  const bw = Math.floor(w * 0.52); const bh = Math.floor(h * 0.52);
  const bx = x + Math.floor((w - bw) / 2); const by = y + h - 26 - bh;
  rect(bx, by + 14, bw, bh - 14, WHITE); // schoolhouse
  rect(bx - 6, by + 14, bw + 12, 6, RED); // roof band
  for (let i = 0; i < 3; i++) rect(bx + 8 + i * Math.floor(bw / 3), by + 24, 10, 12, NAVY); // windows
  rect(bx + Math.floor(bw / 2) - 6, by + bh - 22, 12, 22, INK); // door
  disc(x + w - 26, y + 22, 13, RED); // alarm sun
  drawText(x + w - 31, y + 16, '!', 2, WHITE);
  hline(x, y + h - 26, w, INK, 2);
}
function sceneBallot(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  rect(x, y + h - 22, w, 22, [150, 190, 150]);
  const bw = Math.floor(w * 0.46); const bh = Math.floor(h * 0.58);
  const bx = x + Math.floor((w - bw) / 2); const by = y + h - 22 - bh;
  rect(bx, by, bw, bh, NAVY); // ballot box
  rect(bx - 5, by - 8, bw + 10, 8, INK); // slot lid
  rect(bx + 8, by + 5, 26, 16, WHITE); // ballot paper inside the box
  rect(bx + 12, by + 9, 18, 3, RED); rect(bx + 12, by + 14, 12, 3, RED);
  disc(x + 24, y + 24, 12, WHITE); // tick badge
  drawText(x + 17, y + 18, '/', 2, GREEN);
  for (let i = 0; i < 3; i++) disc(x + w - 60 + i * 22, y + 18, 6, GOLD);
  hline(x, y + h - 22, w, INK, 2);
}
function sceneClinic(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [226, 226, 220]);
  rect(x, y + h - 22, w, 22, [150, 150, 148]);
  const bw = Math.floor(w * 0.5); const bh = Math.floor(h * 0.55);
  const bx = x + Math.floor((w - bw) / 2); const by = y + h - 22 - bh;
  rect(bx, by, bw, bh, WHITE);
  rect(bx, by, bw, 8, RED);
  rect(bx + Math.floor(bw / 2) - 4, by + 14, 8, 22, RED); // cross
  rect(bx + Math.floor(bw / 2) - 11, by + 21, 22, 8, RED);
  for (let i = 0; i < 2; i++) rect(bx + 8 + i * Math.floor(bw / 2), by + bh - 14, 10, 14, NAVY);
  disc(x + w - 24, y + 20, 11, NAVY);
  drawText(x + w - 29, y + 14, '+', 2, WHITE);
  hline(x, y + h - 22, w, INK, 2);
}

// ---------- schematic world map with numbered pins ----------
// Continents as coarse blocks on a 620x110 equirectangular panel.
const LAND: [number, number, number, number][] = [
  [28, 12, 92, 34], [52, 5, 44, 14], // N America (Alaska/Canada + USA/Mexico)
  [128, 40, 34, 29], // S America
  [238, 8, 44, 22], [252, 26, 30, 17], // Europe + Britain
  [240, 31, 52, 40], // Africa
  [300, 7, 120, 29], [330, 34, 84, 26], // N Asia + S/SE Asia
  [452, 51, 52, 17], // Oceania
];
const PINS: [number, number, string][] = [
  [40, 20, '9'], [76, 38, '23'], [134, 48, '12'], [150, 62, '5'], // NAm / LatAm
  [250, 14, '1'], [268, 30, '10'], [256, 44, '7'], // Europe / Africa
  [316, 17, '2'], [350, 40, '3'], [390, 29, '6'], [468, 57, '4'], // Asia / Oceania
];
function drawMap(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [208, 226, 238]);
  box(x, y, w, h, INK, 1);
  for (const [lx, ly, lw, lh] of LAND) rect(x + lx, y + ly, lw, lh, [190, 178, 140]);
  for (const [pxx, pyy, n] of PINS) {
    disc(x + pxx, y + pyy, 8, RED);
    drawText(x + pxx - (n.length === 1 ? 3 : 6), y + pyy - 3, n, 1, WHITE);
  }
}

// ---------- the day's news (verified 28 Nov 2026; Reuters/BBC/AP/AAP/ABC) ----------
type Lead = { n: string; kicker: string; conf: string; head: string; deck: string; src: string; scene: 'school' | 'ballot' | 'clinic' };
const LEADS: Lead[] = [
  {
    n: '1', kicker: 'MAGWAY, MYANMAR - WAR', conf: 'REPORTED',
    head: 'MYANMAR JETS KILL DOZENS AT SCHOOL',
    deck: 'Jets hit a school and a wedding in Myanmar; 30 die, children among them.',
    src: 'REUTERS - BBC', scene: 'school',
  },
  {
    n: '2', kicker: 'MELBOURNE - ELECTION', conf: 'OFFICIAL',
    head: 'VICTORIA TURNS BLUE IN LANDSLIDE',
    deck: 'Liberals end 12 years of Labor rule; Jess Wilson first woman premier.',
    src: 'AAP - ABC', scene: 'ballot',
  },
  {
    n: '3', kicker: 'GAZA CITY - WAR', conf: 'REPORTED',
    head: 'TWO MSF STAFF KILLED IN GAZA',
    deck: "An Israeli strike kills two clinic watchmen; MSF's 17th staff death in Gaza.",
    src: 'BBC - MSF', scene: 'clinic',
  },
];

type Main = { n: string; kicker: string; conf: string; head: string; deck: string; src: string };
const MAINS: Main[] = [
  { n: '4', kicker: 'KYIV - WAR', conf: 'REPORTED', head: 'RUSSIA DOWNS RECORD 1,246 DRONES', deck: 'Moscow claims a record night of intercepts; 10 die in Russian strikes on Ukraine.', src: 'REUTERS - AP' },
  { n: '5', kicker: 'KUNAR, AFGHANISTAN - BLAST', conf: 'OFFICIAL', head: 'SCHOOL BLAST KILLS 10, WOUNDS 100+', deck: 'An explosives depot beside a school blows up; officials blame carelessness.', src: 'BBC' },
  { n: '6', kicker: 'JERUSALEM - POLITICS', conf: 'ON RECORD', head: 'NETANYAHU OFFERS UNITY DEAL, WOULD GO SECOND', deck: 'Fighting to stay in power, he offers rival Eisenkot the first turn as premier.', src: 'REUTERS' },
  { n: '7', kicker: 'KYIV - WAR', conf: 'ON RECORD', head: 'ZELENSKY: LIBYA SHIP STRIKE NOT COORDINATED', deck: 'Kyiv says its sinking of a Russian warship off Libya was its own operation.', src: 'REUTERS' },
  { n: '8', kicker: 'KYIV - DIPLOMACY', conf: 'ON RECORD', head: "ZELENSKY QUESTIONS 'STRANGE' TRUMP-PUTIN TIES", deck: 'In a BBC interview he urges Washington to press Putin, not befriend him.', src: 'BBC' },
  { n: '9', kicker: 'TAIPEI - ELECTION', conf: 'OFFICIAL', head: 'TAIWAN VOTES AS CHINA SENDS WARPLANES', deck: 'Local polls across 22 cities, plus a nuclear referendum, under 33 jets and 8 ships.', src: 'AP' },
  { n: '10', kicker: 'RIYADH - WAR', conf: 'REPORTED', head: 'SAUDI SAYS HOUTHI MISSILE INTERCEPTED', deck: 'Coalition says a cruise missile aimed at Riyadh was shot down; Sanaa reports 15 hurt.', src: 'ANADOLU - ARAB NEWS' },
  { n: '11', kicker: 'CANARY ISLANDS - MIGRATION', conf: 'OFFICIAL', head: '14 DEAD ON MIGRANT BOAT OFF SPAIN', deck: 'Bodies found on a boat off the Canaries on the eve of a snap general election.', src: 'REUTERS' },
  { n: '12', kicker: 'SAN FRANCISCO - TECH', conf: 'ON RECORD', head: 'OPENAI COUNTER-SUES APPLE', deck: 'ChatGPT-maker alleges Apple stole trade secrets through a former employee.', src: 'BBC' },
  { n: '13', kicker: 'PARIS - PROTEST', conf: 'OFFICIAL', head: 'FRANCE MARCHES DRAW 44,500 AS TURNOUT FALLS', deck: 'Protests over violence against women and living costs shrink sharply on last week.', src: 'REUTERS' },
  { n: '14', kicker: 'TIRANA - PROTEST', conf: 'REPORTED', head: 'ALBANIA STUDENT PROTEST TURNS VIOLENT', deck: 'Clashes on Independence Day as thousands demand PM Edi Rama resign.', src: 'REUTERS - AP' },
  { n: '15', kicker: 'STANLEY - ENERGY', conf: 'OFFICIAL', head: 'COURT REJECTS ARGENTINA FALKLANDS BID', deck: 'Judges refuse to halt UK-backed oil drilling off the disputed islands.', src: 'REUTERS - BBC - AP' },
];

type Brief = { n: string; kicker: string; head: string };
const BRIEFS: Brief[] = [
  { n: '16', kicker: 'CRETE', head: '2 dead, 41 rescued off Gavdos' },
  { n: '17', kicker: 'TEHRAN', head: 'Rial hits record low vs dollar' },
  { n: '18', kicker: 'BANGKOK', head: 'Bangkok to ban mining chemicals' },
  { n: '19', kicker: 'MEXICO CITY', head: 'Albanese lands in Mexico' },
  { n: '20', kicker: 'LIMA', head: 'Eight die in Peru helicopter crash' },
  { n: '21', kicker: 'ANKARA', head: 'Turkey "destroys" opposition TV' },
  { n: '22', kicker: 'MOMBASA', head: 'Cult chief guilty over 123 deaths' },
  { n: '23', kicker: 'OTTAWA', head: 'Top court upholds Quebec symbols ban' },
  { n: '24', kicker: 'NEW YORK', head: 'Black Friday shoppers turn to AI' },
  { n: '25', kicker: 'NEW YORK', head: 'Stocks notch best week in over a year' },
  { n: '26', kicker: 'ISLAMABAD', head: 'First Pakistani astronaut in orbit' },
  { n: '27', kicker: 'BEIRUT', head: 'Plan to keep UN peacekeepers on' },
  { n: '28', kicker: 'ISLAMABAD', head: 'Pakistan, Turkey back Saudi' },
  { n: '29', kicker: 'LONDON', head: 'Pensions hit by cyber incident' },
  { n: '30', kicker: 'TORONTO', head: "'Poison seller' says sorry" },
  { n: '31', kicker: 'CARDIFF', head: 'Wales beat Japan in Nations finale' },
  { n: '32', kicker: 'MUNICH', head: 'Bayern unbeaten despite red card' },
  { n: '33', kicker: 'WASHINGTON', head: 'Two jets clip wings at Reagan' },
  { n: '34', kicker: 'IBIZA', head: 'Capsized tanker to be towed away' },
  { n: '35', kicker: 'SYDNEY', head: 'Wrestler Bronson Reed dies at 38' },
  { n: '36', kicker: 'ADEN', head: 'Armed men seize ship off Yemen' },
  { n: '37', kicker: 'STOCKHOLM', head: 'ADHD diagnoses to be reassessed' },
  { n: '38', kicker: 'NEW YORK', head: "Macy's 100th parade returns" },
];

const NUMBERS: [string, string][] = [
  ['1,246', 'DRONES RUSSIA SAYS DOWNED'],
  ['30+', 'KILLED IN MYANMAR STRIKE'],
  ['44,500', 'MARCHERS ACROSS FRANCE'],
  ['14', 'DEAD OFF THE CANARIES'],
  ['1,100', 'MIGRANTS REACH CRETE'],
  ['3M', 'RIALS TO THE DOLLAR'],
];
const REGIONS: [string, number, RGB][] = [
  ['EUROPE', 13, BLUE], ['ASIA', 8, RED], ['N. AMERICA', 6, NAVY],
  ['MIDDLE EAST', 6, GOLD], ['LATIN AMERICA', 3, GREEN], ['OCEANIA', 2, [120, 60, 120]], ['AFRICA', 1, [150, 80, 20]],
];

// ---------- layout ----------
function badge(x: number, y: number, n: string): void {
  disc(x + 11, y + 11, 11, RED);
  drawText(x + 11 - (n.length === 1 ? 3 : 6), y + 5, n, 1, WHITE);
}
function confTag(x: number, y: number, conf: string): void {
  const w = textW(conf, 1) + 8;
  rect(x, y, w, 11, conf === 'OFFICIAL' ? NAVY : conf === 'ON RECORD' ? GREEN : RED);
  drawText(x + 4, y + 2, conf, 1, WHITE);
}

function build(): void {
  fill(PAPER);
  const M = 24; const CW = W - 2 * M;
  hline(0, 6, W, RED, 4);
  // masthead
  drawText(M, 16, "THE DAY'S NEWS, WORLDWIDE", 1, RED);
  const rightTop = '38 STORIES - 7 REGIONS - EVERY ONE FROM SATURDAY, 28 NOVEMBER 2026';
  drawText(W - M - textW(rightTop, 1), 16, rightTop, 1, INK);
  drawTextC(0, 32, W, 'THE WORLD IN ONE DAY', 5, INK);
  drawTextC(0, 76, W, 'SATURDAY 28 NOVEMBER 2026', 2, RED);
  hline(M, 98, CW, INK, 3);
  hline(M, 103, CW, INK, 1);
  // region pills
  let px2 = M;
  const pillGap = 8;
  let totalW = 0;
  for (const [name, n] of REGIONS) totalW += textW(`${name} ${n}`, 1) + 14 + pillGap;
  totalW -= pillGap;
  px2 = Math.round((W - totalW) / 2);
  for (const [name, n, col] of REGIONS) {
    const label = `${name} ${n}`;
    const w = textW(label, 1) + 14;
    rect(px2, 110, w, 15, col);
    drawText(px2 + 7, 112, label, 1, WHITE);
    px2 += w + pillGap;
  }
  // leads: 3 columns
  const colW = Math.floor((CW - 2 * 20) / 3);
  const leadY = 130;
  LEADS.forEach((L, i) => {
    const x = M + i * (colW + 20);
    const sceneH = 56;
    if (L.scene === 'school') sceneSchool(x, leadY, colW, sceneH);
    else if (L.scene === 'ballot') sceneBallot(x, leadY, colW, sceneH);
    else sceneClinic(x, leadY, colW, sceneH);
    badge(x + 4, leadY + 4, L.n);
    let y = leadY + sceneH + 8;
    drawText(x, y, L.kicker, 1, RED); y += 12;
    confTag(x + colW - (textW(L.conf, 1) + 8), y - 12, L.conf);
    y = para(x, y, L.head, 3, colW, 2, INK, 24);
    y = para(x, y + 3, L.deck, 2, colW, 3, INK, 16);
    drawText(x, y + 2, L.src, 1, GREY);
  });
  // BY THE NUMBERS
  const numY = 317;
  hline(M, numY, CW, INK, 2);
  drawText(M, numY + 6, 'BY THE NUMBERS', 2, RED);
  const numColW = Math.floor(CW / 6);
  NUMBERS.forEach(([num, label], i) => {
    const x = M + i * numColW;
    drawText(x, numY + 24, num, 3, NAVY);
    para(x, numY + 48, label, 1, numColW - 8, 1, INK, 9);
  });
  hline(M, numY + 61, CW, INK, 1);
  // mains: 3 cols x 4 rows
  const mainY = 386;
  const mainColW = colW;
  const rowH = 62;
  MAINS.forEach((S, i) => {
    const col = i % 3; const row = Math.floor(i / 3);
    const x = M + col * (mainColW + 20);
    const y = mainY + row * rowH;
    drawText(x, y, `${S.n}  ${S.kicker} - ${S.src}`, 1, RED);
    para(x, y + 10, S.head, 2, mainColW, 2, INK, 16);
    para(x, y + 44, S.deck, 1, mainColW, 2, GREY, 9);
  });
  // map + date check
  const mapY = mainY + 4 * rowH + 6;
  const mapW = 600; const dcW = CW - mapW - 16;
  drawText(M, mapY, 'WHERE IT HAPPENED', 2, INK);
  drawMap(M, mapY + 18, mapW, 72);
  const dcX = M + mapW + 16;
  drawText(dcX, mapY, 'DATE CHECK', 2, RED);
  rect(dcX, mapY + 18, dcW, 72, WHITE);
  box(dcX, mapY + 18, dcW, 72, INK, 1);
  drawText(dcX + 8, mapY + 20, 'LEFT OUT, FROM AN EARLIER DAY:', 1, RED);
  para(dcX + 8, mapY + 30, 'GERMANY BUDGET FRI 27 - NZ FINAL COUNT FRI 27 - US BLOCKADE SHIP FRI 27', 1, dcW - 16, 2, INK, 9);
  drawText(dcX + 8, mapY + 50, 'NOT YET HAPPENED:', 1, RED);
  para(dcX + 8, mapY + 60, 'SPAIN VOTES SUN 29 - TAIWAN RESULTS DUE SAT NIGHT', 1, dcW - 16, 2, INK, 9);
  // briefs: 4 cols x 6 rows
  const brY = mapY + 100;
  hline(M, brY, CW, INK, 2);
  drawText(M, brY + 6, 'ALSO ON SATURDAY 28 NOVEMBER: 23 MORE STORIES', 2, INK);
  const brTop = brY + 22;
  const brRowH = 40;
  const brCols = 4;
  const brColW = Math.floor((CW - (brCols - 1) * 16) / brCols);
  const perCol = Math.ceil(BRIEFS.length / brCols);
  BRIEFS.forEach((B, i) => {
    const col = Math.floor(i / perCol); const row = i % perCol;
    const x = M + col * (brColW + 16);
    const y = brTop + row * brRowH;
    drawText(x, y, `${B.n} ${B.kicker}`, 1, RED);
    para(x, y + 10, B.head, 2, brColW, 2, INK, 14);
  });
  const footY = brTop + perCol * brRowH + 4;
  if (footY + 8 > H) throw new Error(`layout overflow: footer at ${footY}`);
  drawText(M, footY, 'HOW SURE: OFFICIAL = NAMED AUTHORITY - ON RECORD = SAID ON THE RECORD - REPORTED = AS REPORTED, UNVERIFIED', 1, GREY);
  drawText(M, footY + 9, 'SOURCES: REUTERS, BBC, AP, AAP, ABC, ANADOLU, ARAB NEWS, MSF, UKMTO. DRAWN SCENES, NOT PHOTOS. ALL 38 STORIES: SAT 28 NOV 2026, UTC.', 1, GREY);
}

// ---------- main ----------
function main(): void {
  build();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), encodePNG());
}
main();
