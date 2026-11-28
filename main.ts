// THE WORLD IN ONE DAY — Saturday 28 November 2026.
// A newspaper front page drawn from scratch in Node (standard library only).
// Writes entry.png (1024x1024, deterministic, no network, no clock, no random).
// 38 stories, all happened or first reported on 28 Nov 2026 (Reuters / BBC /
// AP / CNN / AAP / ABC / MSF / UKMTO). Region counts are COMPUTED from the
// story list, so the pills always add up to the story total. Every text block
// is registered in a claim table; overlapping blocks throw instead of drawing.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const W = 1024;
export const H = 1024;

type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [17, 17, 17];
const RED: RGB = [178, 34, 34];
const NAVY: RGB = [18, 38, 66];
const BLUE: RGB = [36, 84, 158];
const GOLD: RGB = [176, 132, 30];
const GREY: RGB = [96, 96, 92];
const WHITE: RGB = [255, 255, 255];
const SKY: RGB = [198, 220, 238];
const GREEN: RGB = [46, 110, 62];
const SAND: RGB = [190, 178, 140];
const SEA: RGB = [208, 226, 238];

// ---------- pixel buffer ----------
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) { px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; }
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x)); const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)); const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
    const i = (yy * W + xx) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
  }
}
function hRule(x: number, y: number, w: number, c: RGB, t = 1): void { fillRect(x, y, w, t, c); }
function outline(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  hRule(x, y, w, c, t); hRule(x, y + h - t, w, c, t);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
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

// ---------- 5x7 bitmap font, one 5-bit row per number (bit 4 = left column) ----------
const GLYPH: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01111, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b01111],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01111, 0b10000, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b11001, 0b10101, 0b10011, 0b10011, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  '0': [0b01110, 0b10011, 0b10101, 0b11001, 0b10001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
  '3': [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  '4': [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b01110, 0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00010, 0b00100, 0b00100, 0b00100],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ',': [0, 0, 0, 0, 0, 0b01100, 0b01000],
  ':': [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ';': [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0b01000],
  "'": [0b00100, 0b00100, 0b00100, 0, 0, 0, 0],
  '-': [0, 0, 0, 0b01110, 0, 0, 0],
  '(': [0b00010, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00010],
  ')': [0b01000, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01000],
  '/': [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  '&': [0b01100, 0b10010, 0b10010, 0b01000, 0b10101, 0b10010, 0b01101],
  '%': [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  '$': [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
  '!': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  '?': [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0, 0b00100],
  '+': [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  '=': [0, 0, 0b11111, 0, 0b11111, 0, 0],
  '"': [0b01010, 0b01010, 0b01010, 0, 0, 0, 0],
  '[': [0b01111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01111],
  ']': [0b11110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b11110],
  _: [0, 0, 0, 0, 0, 0, 0b11111],
  '<': [0b00010, 0b00100, 0b01000, 0b10000, 0b01000, 0b00100, 0b00010],
  '>': [0b01000, 0b00100, 0b00010, 0b00001, 0b00010, 0b00100, 0b01000],
  '*': [0, 0b01010, 0b01110, 0b11111, 0b01110, 0b01010, 0],
  '@': [0b01110, 0b10001, 0b10111, 0b10101, 0b10111, 0b10000, 0b01110],
  '#': [0b01010, 0b01010, 0b11111, 0b01010, 0b11111, 0b01010, 0b01010],
};
function glyphRows(ch: string): number[] {
  return GLYPH[ch.toUpperCase()] ?? GLYPH['?'];
}
const stepX = (s: number): number => 6 * s;
function measure(t: string, s: number): number {
  return t.length === 0 ? 0 : t.length * stepX(s) - s;
}
function drawStr(x: number, y: number, t: string, s: number, c: RGB): void {
  let cx = Math.round(x);
  const yy = Math.round(y);
  for (const ch of t) {
    const rows = glyphRows(ch);
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if ((rows[r] >> (4 - col)) & 1) fillRect(cx + col * s, yy + r * s, s, s, c);
    }
    cx += stepX(s);
  }
}
function drawStrC(x: number, y: number, w: number, t: string, s: number, c: RGB): void {
  drawStr(x + Math.max(0, (w - measure(t, s)) / 2), y, t, s, c);
}

// ---------- overlap guard: every text block claims its box ----------
type Box = { x: number; y: number; w: number; h: number; tag: string };
const claims: Box[] = [];
function claim(x: number, y: number, w: number, h: number, tag: string): void {
  for (const b of claims) {
    const overlap = x < b.x + b.w && b.x < x + w && y < b.y + b.h && b.y < y + h;
    if (overlap) throw new Error(`text overlap: "${tag}" at ${x},${y} hits "${b.tag}" at ${b.x},${b.y}`);
  }
  claims.push({ x, y, w, h, tag });
}
// Greedy wrap; throws when a line budget is exceeded.
function wrapLines(t: string, s: number, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of t.split(' ')) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (measure(trial, s) <= maxW) { cur = trial; continue; }
    if (cur === '') throw new Error(`word too wide: ${w} at scale ${s}`);
    lines.push(cur);
    cur = w;
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function para(x: number, y: number, t: string, s: number, maxW: number, maxLines: number, c: RGB, lineH: number, tag: string): number {
  const lines = wrapLines(t, s, maxW);
  if (lines.length > maxLines) throw new Error(`overflow: "${t.slice(0, 42)}" needs ${lines.length} lines, max ${maxLines}`);
  const h = lines.length * lineH;
  claim(x, y, maxW, h, tag);
  lines.forEach((ln, i) => drawStr(x, y + i * lineH, ln, s, c));
  return y + h;
}
function singleLine(x: number, y: number, t: string, s: number, maxW: number, c: RGB, tag: string): void {
  if (measure(t, s) > maxW) throw new Error(`line too wide: "${t.slice(0, 42)}"`);
  claim(x, y, measure(t, s), 7 * s, tag);
  drawStr(x, y, t, s, c);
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
function pngChunk(type: string, data: Buffer): Buffer {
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
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// ---------- drawn scenes (geometric, no photos) ----------
// Schoolhouse: stepped gable roof, white walls, three windows, dark door.
function sceneSchool(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [214, 196, 168]);
  fillRect(x, y + h - 18, w, 18, [120, 96, 66]);
  const bw = Math.floor(w * 0.56); const bx = x + Math.floor((w - bw) / 2);
  const wallTop = y + 22; const wallBot = y + h - 18;
  fillRect(bx, wallTop, bw, wallBot - wallTop, WHITE);
  fillRect(bx - 8, wallTop - 4, bw + 16, 5, RED); // eaves
  fillRect(bx + 14, wallTop - 12, bw - 28, 8, RED); // gable step 1
  fillRect(bx + 34, wallTop - 20, bw - 68, 8, RED); // gable step 2
  for (let i = 0; i < 3; i++) fillRect(bx + 10 + i * Math.floor((bw - 20) / 3), wallTop + 8, 12, 12, NAVY);
  fillRect(bx + Math.floor(bw / 2) - 7, wallBot - 20, 14, 20, INK);
  disc(x + w - 24, y + 18, 10, RED);
  drawStr(x + w - 28, y + 12, '!', 2, WHITE);
  hRule(x, y + h - 18, w, INK, 2);
}
// Ballot box: navy box on green ground, slot lid, white ballot, gold dots.
function sceneBallot(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  fillRect(x, y + h - 18, w, 18, [150, 190, 150]);
  const bw = Math.floor(w * 0.44); const bh = Math.floor(h * 0.6);
  const bx = x + Math.floor((w - bw) / 2); const by = y + h - 18 - bh;
  fillRect(bx - 6, by - 7, bw + 12, 7, INK); // slot lid
  fillRect(bx + Math.floor(bw / 2) - 12, by - 7, 24, 3, WHITE); // slot
  fillRect(bx, by, bw, bh, NAVY);
  fillRect(bx + 10, by + 6, 30, 18, WHITE); // ballot paper
  fillRect(bx + 14, by + 10, 22, 3, RED);
  fillRect(bx + 14, by + 16, 14, 3, RED);
  disc(x + 22, y + 20, 11, WHITE);
  drawStr(x + 16, y + 14, '/', 2, GREEN);
  for (let i = 0; i < 3; i++) disc(x + w - 58 + i * 22, y + 16, 6, GOLD);
  hRule(x, y + h - 18, w, INK, 2);
}
// Clinic: white building, red roof band, big red cross, two windows.
function sceneClinic(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [226, 226, 220]);
  fillRect(x, y + h - 18, w, 18, [150, 150, 148]);
  const bw = Math.floor(w * 0.5); const bh = Math.floor(h * 0.58);
  const bx = x + Math.floor((w - bw) / 2); const by = y + h - 18 - bh;
  fillRect(bx, by, bw, bh, WHITE);
  fillRect(bx, by, bw, 7, RED);
  const cx = bx + Math.floor(bw / 2);
  fillRect(cx - 4, by + 12, 8, 20, RED);
  fillRect(cx - 11, by + 19, 22, 8, RED);
  fillRect(bx + 8, by + bh - 13, 11, 13, NAVY);
  fillRect(bx + bw - 19, by + bh - 13, 11, 13, NAVY);
  disc(x + w - 22, y + 18, 10, NAVY);
  drawStr(x + w - 27, y + 12, '+', 2, WHITE);
  hRule(x, y + h - 18, w, INK, 2);
}

// ---------- schematic world map: land blocks + plain dots (no numbers) ----------
const LAND: [number, number, number, number][] = [
  [30, 14, 88, 30], [54, 6, 42, 12], // North America
  [130, 42, 32, 26], // South America
  [240, 10, 42, 20], [254, 26, 28, 15], // Europe
  [242, 32, 50, 38], // Africa
  [302, 8, 116, 26], [332, 34, 80, 24], // Asia
  [454, 52, 50, 16], // Oceania
];
// One dot per lead/main story location (12 dots), x/y inside the 600x76 panel.
const DOTS: [number, number][] = [
  [52, 22], [146, 52], // N America / S America
  [252, 16], [258, 40], [266, 50], // Europe / Africa
  [330, 16], [352, 22], [372, 42], [398, 26], // Asia
  [470, 58], // Oceania
  [340, 48], [280, 36], // S Asia / Middle East
];
function drawMap(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SEA);
  outline(x, y, w, h, INK, 1);
  for (const [lx, ly, lw, lh] of LAND) fillRect(x + lx, y + ly, lw, lh, SAND);
  for (const [dx, dy] of DOTS) {
    disc(x + dx, y + dy, 7, RED);
    disc(x + dx, y + dy, 3, WHITE);
  }
}

// ---------- the day's news ----------
// Every story happened or was first reported on Sat 28 Nov 2026.
// Region codes: EU Europe, AS Asia, NA N. America, ME Middle East,
// LA Latin America, OC Oceania, AF Africa. Pills are computed from these.
type Region = 'EU' | 'AS' | 'NA' | 'ME' | 'LA' | 'OC' | 'AF';
type Lead = { n: string; place: string; topic: string; conf: string; head: string; deck: string; src: string; scene: 'school' | 'ballot' | 'clinic'; r: Region };
const LEADS: Lead[] = [
  { n: '1', place: 'MAGWAY, MYANMAR', topic: 'WAR', conf: 'REPORTED', head: 'MYANMAR JETS KILL DOZENS AT SCHOOL', deck: 'REPORTED SAT: THURSDAY STRIKE ON SCHOOL; 30 DEAD.', src: 'REUTERS - BBC', scene: 'school', r: 'AS' },
  { n: '2', place: 'MELBOURNE', topic: 'ELECTION', conf: 'OFFICIAL', head: 'VICTORIA TURNS BLUE IN LANDSLIDE', deck: 'COALITION WINS; WILSON FIRST WOMAN PREMIER.', src: 'AAP - ABC', scene: 'ballot', r: 'OC' },
  { n: '3', place: 'GAZA CITY', topic: 'WAR', conf: 'REPORTED', head: 'TWO MSF STAFF KILLED IN GAZA', deck: 'DRONE STRIKE KILLS TWO CLINIC WATCHMEN.', src: 'BBC - MSF', scene: 'clinic', r: 'ME' },
];
type Main = { n: string; place: string; topic: string; conf: string; head: string; deck: string; src: string; r: Region };
const MAINS: Main[] = [
  { n: '4', place: 'KYIV', topic: 'WAR', conf: 'REPORTED', head: 'RUSSIA SAYS 1,246 DRONES DOWNED', deck: 'MOSCOW CLAIMS NEAR-RECORD NIGHT; 10 DIE IN UKRAINE.', src: 'REUTERS - AP', r: 'EU' },
  { n: '5', place: 'KUNAR, AFGHANISTAN', topic: 'BLAST', conf: 'OFFICIAL', head: 'SCHOOL BLAST KILLS 10, WOUNDS 100+', deck: 'DEPOT BLAST BESIDE SCHOOL; CARELESSNESS BLAMED.', src: 'BBC - CNN', r: 'AS' },
  { n: '6', place: 'JERUSALEM', topic: 'POLITICS', conf: 'ON RECORD', head: 'NETANYAHU OFFERS UNITY DEAL, WOULD GO SECOND', deck: 'HE OFFERS RIVAL EISENKOT FIRST TURN AS PREMIER.', src: 'REUTERS', r: 'ME' },
  { n: '7', place: 'KYIV', topic: 'WAR', conf: 'ON RECORD', head: 'ZELENSKY: LIBYA SHIP STRIKE NOT COORDINATED', deck: 'KYIV SAYS SINKING OF RUSSIAN WARSHIP WAS ITS OWN.', src: 'REUTERS', r: 'EU' },
  { n: '8', place: 'KYIV', topic: 'DIPLOMACY', conf: 'ON RECORD', head: "ZELENSKY HITS 'STRANGE' TRUMP-PUTIN TIES", deck: 'HE URGES US TO PRESS PUTIN, NOT BEFRIEND HIM.', src: 'BBC', r: 'EU' },
  { n: '9', place: 'TAIPEI', topic: 'ELECTION', conf: 'OFFICIAL', head: 'TAIWAN: KMT HOLDS ON, NUCLEAR VOTE PASSES', deck: 'KMT TAKES 11 OF 22 RACES; CHINA SENDS JETS.', src: 'AP - CNA', r: 'AS' },
  { n: '10', place: 'RIYADH', topic: 'WAR', conf: 'REPORTED', head: 'SAUDI SAYS HOUTHI MISSILE INTERCEPTED', deck: 'MISSILE SHOT DOWN; SANAA REPORTS 15 HURT.', src: 'ANADOLU - ARAB NEWS', r: 'ME' },
  { n: '11', place: 'CANARY ISLANDS', topic: 'MIGRATION', conf: 'OFFICIAL', head: '14 DEAD ON MIGRANT BOAT OFF SPAIN', deck: 'BODIES FOUND OFF CANARIES ON EVE OF SPAIN VOTE.', src: 'REUTERS', r: 'EU' },
  { n: '12', place: 'SAN JOSE', topic: 'TECH', conf: 'ON RECORD', head: 'OPENAI COUNTER-SUES APPLE', deck: 'CHATGPT-MAKER ALLEGES APPLE STOLE TRADE SECRETS.', src: 'BBC - CNN', r: 'NA' },
  { n: '13', place: 'PARIS', topic: 'PROTEST', conf: 'OFFICIAL', head: 'FRANCE MARCHES DRAW 44,500 AS TURNOUT FALLS', deck: "PROTESTS OVER WOMEN'S SAFETY AND COSTS SHRINK.", src: 'REUTERS', r: 'EU' },
  { n: '14', place: 'TIRANA', topic: 'PROTEST', conf: 'REPORTED', head: 'ALBANIA STUDENT PROTEST TURNS VIOLENT', deck: 'CLASHES ON INDEPENDENCE DAY AS THOUSANDS MARCH.', src: 'REUTERS - AP', r: 'EU' },
  { n: '15', place: 'STANLEY', topic: 'ENERGY', conf: 'OFFICIAL', head: 'COURT REJECTS ARGENTINA FALKLANDS BID', deck: 'JUDGES REFUSE TO HALT UK-BACKED OIL DRILLING.', src: 'REUTERS - BBC', r: 'LA' },
];
type Brief = { n: string; place: string; head: string; r: Region };
const BRIEFS: Brief[] = [
  { n: '16', place: 'CRETE', head: '2 DEAD, 41 RESCUED OFF GAVDOS', r: 'EU' },
  { n: '17', place: 'TEHRAN', head: 'RIAL HITS RECORD LOW VS DOLLAR', r: 'ME' },
  { n: '18', place: 'BANGKOK', head: 'THAI BAN ON MINING CHEMICAL EXPORTS', r: 'AS' },
  { n: '19', place: 'MEXICO CITY', head: 'ALBANESE LANDS IN MEXICO', r: 'LA' },
  { n: '20', place: 'VRAEM, PERU', head: 'EIGHT DIE IN PERU HELICOPTER CRASH', r: 'LA' },
  { n: '21', place: 'ANKARA', head: 'TURKEY "DESTROYS" OPPOSITION TV', r: 'ME' },
  { n: '22', place: 'MOMBASA', head: 'CULT CHIEF GUILTY OVER 123 DEATHS', r: 'AF' },
  { n: '23', place: 'OTTAWA', head: 'TOP COURT UPHOLDS QUEBEC SYMBOLS BAN', r: 'NA' },
  { n: '24', place: 'NEW YORK', head: 'BLACK FRIDAY SHOPPERS TURN TO AI', r: 'NA' },
  { n: '25', place: 'NEW YORK', head: 'STOCKS NOTCH BEST WEEK IN OVER A YEAR', r: 'NA' },
  { n: '26', place: 'ISLAMABAD', head: "PM CALLS PAKISTAN'S FIRST ASTRONAUT", r: 'AS' },
  { n: '27', place: 'BEIRUT', head: 'PLAN TO KEEP UN PEACEKEEPERS ON', r: 'ME' },
  { n: '28', place: 'ISLAMABAD', head: 'PAKISTAN, TURKEY BACK SAUDI', r: 'AS' },
  { n: '29', place: 'LONDON', head: 'PENSIONS HIT BY CYBER INCIDENT', r: 'EU' },
  { n: '30', place: 'NEWMARKET', head: "'POISON SELLER' SAYS SORRY", r: 'NA' },
  { n: '31', place: 'CARDIFF', head: 'WALES BEAT JAPAN IN NATIONS FINALE', r: 'EU' },
  { n: '32', place: 'MUNICH', head: 'BAYERN UNBEATEN DESPITE RED CARD', r: 'EU' },
  { n: '33', place: 'WASHINGTON', head: 'TWO JETS CLIP WINGS AT REAGAN', r: 'NA' },
  { n: '34', place: 'IBIZA', head: 'CAPSIZED TANKER TO BE TOWED AWAY', r: 'EU' },
  { n: '35', place: 'SYDNEY', head: '20 CHARGED IN RAIL SWOOP', r: 'OC' },
  { n: '36', place: 'ADEN', head: 'ARMED MEN SEIZE SHIP OFF YEMEN', r: 'ME' },
  { n: '37', place: 'STOCKHOLM', head: 'CLINIC REASSESSES ADHD DIAGNOSES', r: 'EU' },
  { n: '38', place: 'NEW YORK', head: "MACY'S 100TH PARADE RETURNS", r: 'NA' },
];
const NUMBERS: [string, string][] = [
  ['1,246', 'DRONES RUSSIA SAYS DOWNED'],
  ['30+', 'KILLED IN MYANMAR STRIKE'],
  ['44,500', 'MARCHERS ACROSS FRANCE'],
  ['14', 'DEAD OFF THE CANARIES'],
  ['1,000+', 'MIGRANTS REACH CRETE'],
  ['123', 'DRONES DOWNED NEAR MOSCOW'],
];
const REGION_META: [Region, string, RGB][] = [
  ['EU', 'EUROPE', BLUE], ['AS', 'ASIA', RED], ['NA', 'N. AMERICA', NAVY],
  ['ME', 'MIDDLE EAST', GOLD], ['LA', 'LATIN AMERICA', GREEN],
  ['OC', 'OCEANIA', [120, 60, 120]], ['AF', 'AFRICA', [150, 80, 20]],
];
function regionCounts(): [string, number, RGB][] {
  const all: (Lead | Main | Brief)[] = [...LEADS, ...MAINS, ...BRIEFS];
  return REGION_META.map(([code, name, col]) => [name, all.filter((s) => s.r === code).length, col]);
}

// ---------- layout ----------
// Vertical budget (1024): masthead 6-100, pills 106-121, leads 128-290,
// numbers 296-358, mains 364-620, map 626-718, briefs 724-1000, footer 1004-1020.
function confTag(x: number, y: number, conf: string): void {
  const w = measure(conf, 1) + 8;
  fillRect(x, y, w, 11, conf === 'OFFICIAL' ? NAVY : conf === 'ON RECORD' ? GREEN : RED);
  drawStr(x + 4, y + 2, conf, 1, WHITE);
}

function build(): void {
  fill(PAPER);
  const M = 24; const CW = W - 2 * M;
  const total = LEADS.length + MAINS.length + BRIEFS.length;
  if (total !== 38) throw new Error(`story count ${total}, expected 38`);
  const counts = regionCounts();
  if (counts.reduce((a, [, n]) => a + n, 0) !== total) throw new Error('region counts do not add up');

  hRule(0, 6, W, RED, 4);
  // masthead
  singleLine(M, 14, "THE DAY'S NEWS, WORLDWIDE", 1, CW, RED, 'masthead-left');
  const rightTop = '38 STORIES - 7 REGIONS - EVERY ONE FROM SATURDAY, 28 NOVEMBER 2026';
  drawStr(W - M - measure(rightTop, 1), 14, rightTop, 1, INK);
  drawStrC(0, 30, W, 'THE WORLD IN ONE DAY', 5, INK);
  drawStrC(0, 72, W, 'SATURDAY 28 NOVEMBER 2026', 2, RED);
  hRule(M, 94, CW, INK, 3);
  hRule(M, 99, CW, INK, 1);
  // region pills (computed counts)
  let pillW = 0;
  for (const [name, n] of counts) pillW += measure(`${name} ${n}`, 1) + 14 + 8;
  pillW -= 8;
  let px2 = Math.round((W - pillW) / 2);
  for (const [name, n, col] of counts) {
    const label = `${name} ${n}`;
    const w = measure(label, 1) + 14;
    fillRect(px2, 106, w, 15, col);
    drawStr(px2 + 7, 108, label, 1, WHITE);
    px2 += w + 8;
  }
  // leads: 3 columns, scene + kicker + head (scale 3, max 2) + deck (scale 2, max 2)
  const colW = Math.floor((CW - 2 * 20) / 3);
  const leadY = 128; const sceneH = 52;
  LEADS.forEach((L, i) => {
    const x = M + i * (colW + 20);
    if (L.scene === 'school') sceneSchool(x, leadY, colW, sceneH);
    else if (L.scene === 'ballot') sceneBallot(x, leadY, colW, sceneH);
    else sceneClinic(x, leadY, colW, sceneH);
    disc(x + 11, leadY + 11, 10, RED);
    drawStr(x + 11 - (L.n.length === 1 ? 3 : 6), leadY + 5, L.n, 1, WHITE);
    const ky = leadY + sceneH + 6;
    singleLine(x, ky, `${L.n} - ${L.place} - ${L.topic} - 28 NOV`, 1, colW, RED, `lead${L.n}-kicker`);
    confTag(x + colW - (measure(L.conf, 1) + 8), ky, L.conf);
    let y = para(x, ky + 10, L.head, 3, colW, 2, INK, 24, `lead${L.n}-head`);
    y = para(x, y + 3, L.deck, 2, colW, 2, INK, 16, `lead${L.n}-deck`);
    singleLine(x, y + 2, L.src, 1, colW, GREY, `lead${L.n}-src`);
  });
  // BY THE NUMBERS
  const numY = 296;
  hRule(M, numY, CW, INK, 2);
  drawStr(M, numY + 6, 'BY THE NUMBERS', 2, RED);
  const numColW = Math.floor(CW / 6);
  NUMBERS.forEach(([num, label], i) => {
    const x = M + i * numColW;
    drawStr(x, numY + 26, num, 3, NAVY);
    para(x, numY + 50, label, 1, numColW - 8, 1, INK, 9, `num${i}`);
  });
  hRule(M, numY + 62, CW, INK, 1);
  // mains: 3 cols x 4 rows, rowH 64; head scale 2 max 2, deck scale 1 max 1
  const mainY = 364; const rowH = 64;
  MAINS.forEach((S, i) => {
    const col = i % 3; const row = Math.floor(i / 3);
    const x = M + col * (colW + 20);
    const y = mainY + row * rowH;
    singleLine(x, y, `${S.n} - ${S.place} - ${S.topic} - 28 NOV - ${S.src}`, 1, colW, RED, `main${S.n}-kicker`);
    para(x, y + 10, S.head, 2, colW, 2, INK, 16, `main${S.n}-head`);
    para(x, y + 44, S.deck, 1, colW, 1, GREY, 9, `main${S.n}-deck`);
  });
  // map + date check
  const mapY = 626;
  drawStr(M, mapY, 'WHERE IT HAPPENED - EACH DOT IS A STORY', 2, INK);
  drawMap(M, mapY + 16, 600, 76);
  const dcX = M + 600 + 16; const dcW = CW - 600 - 16;
  drawStr(dcX, mapY, 'DATE CHECK', 2, RED);
  fillRect(dcX, mapY + 16, dcW, 76, WHITE);
  outline(dcX, mapY + 16, dcW, 76, INK, 1);
  singleLine(dcX + 8, mapY + 18, 'LEFT OUT - FROM AN EARLIER DAY:', 1, dcW - 16, RED, 'dc-label1');
  para(dcX + 8, mapY + 28, 'BRONSON REED DIES FRI 27 - QUEBEC BILL 21 RULING FRI 27 - MACKENZIE VERDICT FRI 27', 1, dcW - 16, 2, INK, 9, 'dc-out');
  singleLine(dcX + 8, mapY + 50, 'NOT YET HAPPENED:', 1, dcW - 16, RED, 'dc-label2');
  para(dcX + 8, mapY + 60, 'SPAIN VOTES SUN 29', 1, dcW - 16, 1, INK, 9, 'dc-next');
  // briefs: 4 cols x 6 rows, rowH 42; head scale 2 max 2 lines
  const brY = 724;
  hRule(M, brY, CW, INK, 2);
  drawStr(M, brY + 6, 'ALSO ON SATURDAY 28 NOVEMBER: 23 MORE STORIES', 2, INK);
  const brTop = brY + 24;
  const brRowH = 42; const brCols = 4;
  const brColW = Math.floor((CW - (brCols - 1) * 14) / brCols);
  const perCol = Math.ceil(BRIEFS.length / brCols);
  BRIEFS.forEach((B, i) => {
    const col = Math.floor(i / perCol); const row = i % perCol;
    const x = M + col * (brColW + 14);
    const y = brTop + row * brRowH;
    singleLine(x, y, `${B.n} ${B.place} - 28 NOV`, 1, brColW, RED, `brief${B.n}-kicker`);
    para(x, y + 10, B.head, 2, brColW, 2, INK, 14, `brief${B.n}-head`);
  });
  const footY = brTop + perCol * brRowH + 4;
  if (footY + 16 > H) throw new Error(`layout overflow: footer at ${footY}`);
  singleLine(M, footY, 'HOW SURE: OFFICIAL = NAMED AUTHORITY - ON RECORD = SAID ON THE RECORD - REPORTED = AS REPORTED, UNVERIFIED', 1, CW, GREY, 'foot1');
  singleLine(M, footY + 9, 'SOURCES: REUTERS, BBC, AP, CNN, AAP, ABC, ANADOLU, ARAB NEWS, MSF, UKMTO. DRAWN SCENES, NOT PHOTOS. ALL 38 STORIES: SAT 28 NOV 2026.', 1, CW, GREY, 'foot2');
}

// ---------- main ----------
function main(): void {
  build();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), encodePNG());
}
main();
