// The World in One Day — Saturday 28 November 2026.
// A newspaper front page drawn from scratch in Node 22 (standard library
// only). 38 verified stories, 7 regions: 3 leads with drawn scenes, 12 main
// stories, 23 briefs, a BY THE NUMBERS strip, a schematic world map with one
// dot per story, and a DATE CHECK panel that names what was left out (events
// from an earlier day) and what had not happened yet.
//
// v3: fresh rewrite. Every story happened or was first reported on
// 28 Nov 2026 (Reuters, BBC, AP, CNN, AFP, AAP, ABC, Anadolu, Arab News,
// MSF, UKMTO, Yonhap, IANS, PIB and others). Fixes vs v2: seven stories
// that were Friday/Thursday events are out of the briefs and mains and live
// only in DATE CHECK — Mackenzie verdict (Fri 27), Quebec Bill 21 ruling
// (Fri 27), Macy's 100th parade (Thu 26), Zelensky BBC interview (Fri 27),
// OpenAI countersuit (filed Fri 27), stocks' best week (ended Fri 27),
// Reagan jets clip (Fri 27). Sanaa casualty figure corrected to 13 hurt.
// Region pills are computed from the story list; every text block is
// registered in a claim table and any overlap throws instead of drawing;
// every story carries its own "28 NOV" date.
//
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Writes out/entry.png (1024x1024, under 1 MiB). No network, no clock,
// no randomness — two runs write byte-identical files.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';

const W = 1024;
const H = 1024;
const MARGIN = 24;
const LEFT = MARGIN;
const RIGHT = W - MARGIN;
const CW = RIGHT - LEFT; // 976

// Palette: warm newsprint, ink, signal red, deep navy.
const PAPER = [245, 239, 224];
const INK = [26, 26, 26];
const RED = [176, 32, 32];
const NAVY = [31, 58, 110];
const TAN = [216, 196, 154];
const SEA = [201, 220, 232];
const GREY = [107, 107, 107];
const WHITE = [255, 255, 255];
const DOT = [176, 32, 32];

// Region pill colours (white text on each).
const REGION_COLORS = {
  Europe: [46, 90, 172],
  Asia: [192, 57, 43],
  'N. America': [125, 60, 152],
  'Middle East': [185, 119, 14],
  'Latin America': [30, 132, 73],
  Oceania: [93, 109, 126],
  Africa: [147, 81, 22],
};
const REGIONS = Object.keys(REGION_COLORS);

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits, '1' = ink. Hand-drawn
// for this entry: caps, digits and the punctuation the copy uses.
// Advance per character is 6 * scale (5 px glyph + 1 px gap).
// ---------------------------------------------------------------------------
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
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
};

Object.assign(GLYPHS, {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
  ',': ['00000', '00000', '00000', '00000', '00000', '00100', '01000'],
  ':': ['00000', '00100', '00000', '00000', '00100', '00000', '00000'],
  ';': ['00000', '00100', '00000', '00000', '00100', '00100', '01000'],
  "'": ['00100', '00100', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['10001', '00010', '00010', '00100', '01000', '01000', '10001'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
});

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with the drawing primitives the page needs.
// ---------------------------------------------------------------------------
class Page {
  buf: Buffer;
  // Every drawn text block registers here; any intersection throws.
  claims: { x: number; y: number; w: number; h: number; what: string }[] = [];

  constructor() {
    this.buf = Buffer.alloc(W * H * 3);
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = PAPER[0];
      this.buf[i * 3 + 1] = PAPER[1];
      this.buf[i * 3 + 2] = PAPER[2];
    }
  }

  px(x: number, y: number, c: number[]) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const o = (y * W + x) * 3;
    this.buf[o] = c[0];
    this.buf[o + 1] = c[1];
    this.buf[o + 2] = c[2];
  }

  fill(x: number, y: number, w: number, h: number, c: number[]) {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }

  hline(x: number, y: number, w: number, c: number[], t = 1) {
    this.fill(x, y, w, t, c);
  }

  vline(x: number, y: number, h: number, c: number[], t = 1) {
    this.fill(x, y, t, h, c);
  }

  box(x: number, y: number, w: number, h: number, c: number[], t = 1) {
    this.hline(x, y, w, c, t);
    this.hline(x, y + h - t, w, c, t);
    this.vline(x, y, h, c, t);
    this.vline(x + w - t, y, h, c, t);
  }

  disc(cx: number, cy: number, r: number, c: number[]) {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++)
        if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r)
          this.px(xx, yy, c);
  }

  ring(cx: number, cy: number, r: number, c: number[]) {
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      this.px(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    }
  }

  // -- text ---------------------------------------------------------------
  textW(s: string, scale: number): number {
    return s.length * 6 * scale - scale; // last char has no trailing gap
  }

  glyph(ch: string): string[] {
    const g = GLYPHS[ch];
    if (!g) throw new Error(`no glyph for ${JSON.stringify(ch)}`);
    return g;
  }

  drawText(x: number, y: number, s: string, scale: number, c: number[]) {
    let cx = x;
    for (const ch of s) {
      const g = this.glyph(ch);
      for (let r = 0; r < 7; r++)
        for (let col = 0; col < 5; col++)
          if (g[r][col] === '1') this.fill(cx + col * scale, y + r * scale, scale, scale, c);
      cx += 6 * scale;
    }
  }

  // Register a text block; throw if it touches any earlier block.
  claim(x: number, y: number, w: number, h: number, what: string) {
    if (x < 0 || y < 0 || x + w > W || y + h > H)
      throw new Error(`OUT OF BOUNDS: "${what}" at ${x},${y} ${w}x${h}`);
    for (const o of this.claims) {
      const hit = x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h;
      if (hit) throw new Error(`OVERLAP: "${what}" hits "${o.what}"`);
    }
    this.claims.push({ x, y, w, h, what });
  }

  // Draw one line of text, claiming its box. Returns the width drawn.
  line(x: number, y: number, s: string, scale: number, c: number[], what: string): number {
    const w = this.textW(s, scale);
    this.claim(x, y, w, 7 * scale, what);
    this.drawText(x, y, s, scale, c);
    return w;
  }

  // Greedy word wrap; throws if the text needs more than maxLines lines.
  wrap(s: string, maxChars: number, maxLines: number, what: string): string[] {
    const words = s.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? cur + ' ' + w : w;
      if (next.length <= maxChars) {
        cur = next;
      } else {
        if (!cur) throw new Error(`word too long in "${what}": ${w}`);
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines)
      throw new Error(`"${what}" wraps to ${lines.length} lines (max ${maxLines}): ${s}`);
    return lines;
  }

  // Draw a wrapped block, claiming the whole block. Returns lines used.
  block(
    x: number, y: number, s: string, scale: number, c: number[],
    maxChars: number, maxLines: number, what: string, leading = 0,
  ): number {
    const lines = this.wrap(s, maxChars, maxLines, what);
    const h = lines.length * 7 * scale + (lines.length - 1) * leading;
    const w = Math.max(...lines.map((l) => this.textW(l, scale)));
    this.claim(x, y, w, h, what);
    lines.forEach((l, i) => this.drawText(x, y + i * (7 * scale + leading), l, scale, c));
    return lines.length;
  }

  // -- PNG output -----------------------------------------------------------
  png(): Buffer {
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) {
      raw[y * (W * 3 + 1)] = 0; // filter: none
      this.buf.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
    }
    const idat = zlib.deflateSync(raw, { level: 9 });
    const crcTable = Page.crcTable();
    const chunk = (type: string, data: Buffer): Buffer => {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(data.length, 0);
      const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
      const crc = Buffer.alloc(4);
      crc.writeUInt32BE(Page.crc32(td, crcTable), 0);
      return Buffer.concat([len, td, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(W, 0);
    ihdr.writeUInt32BE(H, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 2; // colour type RGB
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', idat),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }

  static _crcTable: number[] | null = null;
  static crcTable(): number[] {
    if (Page._crcTable) return Page._crcTable;
    const t: number[] = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t.push(c >>> 0);
    }
    Page._crcTable = t;
    return t;
  }
  static crc32(buf: Buffer, table: number[]): number {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
}

// ---------------------------------------------------------------------------
// The day's news. Every story happened or was first reported on Saturday
// 28 November 2026. Region is the story's region; mx/my is its dot on the
// schematic map. Leads and mains carry a deck; briefs are head-only.
// ---------------------------------------------------------------------------
type Story = {
  n: number;
  place: string;
  beat: string;
  head: string;
  deck?: string;
  src: string;
  region: string;
  mx: number;
  my: number;
  tag?: string; // confidence tag (leads only)
  scene?: string; // drawn scene (leads only)
};

const LEADS: Story[] = [
  {
    n: 1, place: 'MAGWAY, MYANMAR', beat: 'WAR',
    head: 'MYANMAR JETS KILL DOZENS AT SCHOOL',
    deck: 'REPORTED SAT: THURSDAY STRIKE ON SCHOOL; 30 DEAD.',
    src: 'REUTERS - BBC', region: 'Asia', mx: 430, my: 690,
    tag: 'REPORTED', scene: 'school',
  },
  {
    n: 2, place: 'MELBOURNE', beat: 'ELECTION',
    head: 'VICTORIA TURNS BLUE IN LANDSLIDE',
    deck: 'COALITION WINS; WILSON FIRST WOMAN PREMIER.',
    src: 'AAP - ABC', region: 'Oceania', mx: 570, my: 714,
    tag: 'OFFICIAL', scene: 'ballot',
  },
  {
    n: 3, place: 'GAZA CITY', beat: 'WAR',
    head: 'TWO MSF STAFF KILLED IN GAZA',
    deck: 'DRONE STRIKE KILLS TWO CLINIC WATCHMEN.',
    src: 'BBC - MSF', region: 'Middle East', mx: 348, my: 680,
    tag: 'REPORTED', scene: 'clinic',
  },
];

const MAINS: Story[] = [
  {
    n: 4, place: 'KYIV', beat: 'WAR',
    head: 'RUSSIA SAYS 1,246 DRONES DOWNED',
    deck: 'MOSCOW CLAIMS NEAR-RECORD NIGHT; 10 DIE IN UKRAINE.',
    src: 'REUTERS - AP', region: 'Europe', mx: 330, my: 660,
  },
  {
    n: 5, place: 'KUNAR, AFGHANISTAN', beat: 'BLAST',
    head: 'SCHOOL BLAST KILLS 10, WOUNDS 100+',
    deck: 'DEPOT BLAST BESIDE SCHOOL; CARELESSNESS BLAMED.',
    src: 'BBC - CNN', region: 'Asia', mx: 420, my: 675,
  },
  {
    n: 6, place: 'JERUSALEM', beat: 'POLITICS',
    head: 'NETANYAHU OFFERS UNITY DEAL, WOULD GO SECOND',
    deck: 'HE OFFERS RIVAL EISENKOT FIRST TURN AS PREMIER.',
    src: 'REUTERS', region: 'Middle East', mx: 350, my: 682,
  },
  {
    n: 7, place: 'KYIV', beat: 'WAR',
    head: 'ZELENSKY: LIBYA SHIP STRIKE NOT COORDINATED',
    deck: 'KYIV SAYS SINKING OF RUSSIAN WARSHIP WAS ITS OWN.',
    src: 'REUTERS', region: 'Europe', mx: 338, my: 664,
  },
  {
    n: 8, place: 'MANCHESTER', beat: 'FOOTBALL',
    head: 'BRENTFORD ROUT UNITED 4-0',
    deck: 'FIRST WIN AT OLD TRAFFORD SINCE 1937; UNITED 19TH.',
    src: 'REUTERS - AP', region: 'Europe', mx: 306, my: 654,
  },
  {
    n: 9, place: 'TAIPEI', beat: 'ELECTION',
    head: 'TAIWAN: KMT HOLDS ON, NUCLEAR VOTE PASSES',
    deck: 'KMT TAKES 11 OF 22 RACES; CHINA SENDS JETS.',
    src: 'AP - CNA', region: 'Asia', mx: 480, my: 685,
  },
  {
    n: 10, place: 'RIYADH', beat: 'WAR',
    head: 'SAUDI SAYS HOUTHI MISSILE INTERCEPTED',
    deck: 'MISSILE SHOT DOWN; SANAA REPORTS 13 HURT.',
    src: 'ANADOLU - ARAB NEWS', region: 'Middle East', mx: 380, my: 688,
  },
  {
    n: 11, place: 'CANARY ISLANDS', beat: 'MIGRATION',
    head: '14 DEAD ON MIGRANT BOAT OFF SPAIN',
    deck: 'BODIES FOUND OFF CANARIES ON EVE OF SPAIN VOTE.',
    src: 'REUTERS', region: 'Europe', mx: 305, my: 690,
  },
  {
    n: 12, place: 'DONGHAE', beat: 'TECH',
    head: 'SEOUL VOWS TO LEAD AI RACE',
    deck: 'LEE BREAKS GROUND ON 2.4GW DATA CENTRE.',
    src: 'YONHAP - IANS', region: 'Asia', mx: 500, my: 668,
  },
  {
    n: 13, place: 'PARIS', beat: 'PROTEST',
    head: 'FRANCE MARCHES DRAW 44,500 AS TURNOUT FALLS',
    deck: "PROTESTS OVER WOMEN'S SAFETY AND COSTS SHRINK.",
    src: 'REUTERS', region: 'Europe', mx: 312, my: 662,
  },
  {
    n: 14, place: 'TIRANA', beat: 'PROTEST',
    head: 'ALBANIA STUDENT PROTEST TURNS VIOLENT',
    deck: 'CLASHES ON INDEPENDENCE DAY AS THOUSANDS MARCH.',
    src: 'REUTERS - AP', region: 'Europe', mx: 326, my: 668,
  },
  {
    n: 15, place: 'STANLEY', beat: 'ENERGY',
    head: 'COURT REJECTS ARGENTINA FALKLANDS BID',
    deck: 'JUDGES REFUSE TO HALT UK-BACKED OIL DRILLING.',
    src: 'REUTERS - BBC', region: 'Latin America', mx: 165, my: 705,
  },
];

const BRIEFS: Story[] = [
  { n: 16, place: 'CRETE', beat: '', head: '2 DEAD, 41 RESCUED OFF GAVDOS', src: '', region: 'Europe', mx: 322, my: 672 },
  { n: 17, place: 'TEHRAN', beat: '', head: 'RIAL HITS RECORD LOW VS DOLLAR', src: '', region: 'Middle East', mx: 395, my: 672 },
  { n: 18, place: 'BANGKOK', beat: '', head: 'THAI BAN ON MINING CHEMICAL EXPORTS', src: '', region: 'Asia', mx: 445, my: 692 },
  { n: 19, place: 'MEXICO CITY', beat: '', head: 'ALBANESE LANDS IN MEXICO', src: '', region: 'Latin America', mx: 100, my: 670 },
  { n: 20, place: 'VRAEM, PERU', beat: '', head: 'EIGHT DIE IN PERU HELICOPTER CRASH', src: '', region: 'Latin America', mx: 150, my: 700 },
  { n: 21, place: 'ANKARA', beat: '', head: "TURKEY 'DESTROYS' OPPOSITION TV", src: '', region: 'Middle East', mx: 340, my: 668 },
  { n: 22, place: 'MADRID', beat: '', head: 'SPAIN FALLS SILENT BEFORE VOTE', src: '', region: 'Europe', mx: 306, my: 670 },
  { n: 23, place: 'ABUJA', beat: '', head: 'NIGERIA RUNS MOCK ELECTION', src: '', region: 'Africa', mx: 315, my: 700 },
  { n: 24, place: 'NEW YORK', beat: '', head: 'BLACK FRIDAY SHOPPERS TURN TO AI', src: '', region: 'N. America', mx: 120, my: 665 },
  { n: 25, place: 'COLUMBUS', beat: '', head: 'OHIO STATE BLANKS MICHIGAN 45-0', src: '', region: 'N. America', mx: 105, my: 672 },
  { n: 26, place: 'ISLAMABAD', beat: '', head: "PM CALLS PAKISTAN'S FIRST ASTRONAUT", src: '', region: 'Asia', mx: 415, my: 682 },
  { n: 27, place: 'BEIRUT', beat: '', head: 'PLAN TO KEEP UN PEACEKEEPERS ON', src: '', region: 'Middle East', mx: 350, my: 678 },
  { n: 28, place: 'ISLAMABAD', beat: '', head: 'PAKISTAN, TURKEY BACK SAUDI', src: '', region: 'Asia', mx: 430, my: 684 },
  { n: 29, place: 'LONDON', beat: '', head: 'PENSIONS HIT BY CYBER INCIDENT', src: '', region: 'Europe', mx: 310, my: 658 },
  { n: 30, place: 'NEWMARKET', beat: '', head: "'POISON SELLER' SAYS SORRY", src: '', region: 'Europe', mx: 316, my: 656 },
  { n: 31, place: 'CARDIFF', beat: '', head: 'WALES BEAT JAPAN IN NATIONS FINALE', src: '', region: 'Europe', mx: 304, my: 662 },
  { n: 32, place: 'MUNICH', beat: '', head: 'BAYERN UNBEATEN AFTER RED CARD', src: '', region: 'Europe', mx: 320, my: 660 },
  { n: 33, place: 'LONDON', beat: '', head: 'ALL BLACKS AVENGE ENGLAND 26-8', src: '', region: 'Oceania', mx: 308, my: 664 },
  { n: 34, place: 'IBIZA', beat: '', head: 'CAPSIZED TANKER TO BE TOWED AWAY', src: '', region: 'Europe', mx: 308, my: 674 },
  { n: 35, place: 'SYDNEY', beat: '', head: '20 CHARGED IN RAIL SWOOP', src: '', region: 'Oceania', mx: 560, my: 714 },
  { n: 36, place: 'ADEN', beat: '', head: 'ARMED MEN SEIZE SHIP OFF YEMEN', src: '', region: 'Middle East', mx: 372, my: 694 },
  { n: 37, place: 'STOCKHOLM', beat: '', head: 'CLINIC REASSESSES ADHD DIAGNOSES', src: '', region: 'Europe', mx: 322, my: 654 },
  { n: 38, place: 'NEW DELHI', beat: '', head: "MODI VOWS WOMEN'S QUOTA WILL PASS", src: '', region: 'Asia', mx: 435, my: 682 },
];

const ALL: Story[] = [...LEADS, ...MAINS, ...BRIEFS];

// DATE CHECK: nothing listed here may also appear as a 28 Nov story above.
// Checked in code: every left-out item must name a story NOT in ALL.
const LEFT_OUT = [
  'BRONSON REED DIES FRI 27',
  'MACKENZIE VERDICT FRI 27',
  'QUEBEC BILL 21 RULING FRI 27',
  'OPENAI COUNTERSUIT FRI 27',
  'STOCKS BEST WEEK ENDS FRI 27',
  'REAGAN JETS CLIP FRI 27',
  'ZELENSKY INTERVIEW FRI 27',
  "MACY'S PARADE THU 26",
];
const NOT_YET = 'SPAIN VOTES SUN 29';

const NUMBERS: [string, string][] = [
  ['1,246', 'DRONES RUSSIA SAYS DOWNED'],
  ['30+', 'KILLED IN MYANMAR STRIKE'],
  ['44,500', 'MARCHERS ACROSS FRANCE'],
  ['14', 'DEAD OFF THE CANARIES'],
  ['1,000+', 'MIGRANTS REACH CRETE'],
  ['123', 'DRONES DOWNED NEAR MOSCOW'],
];

// ---------------------------------------------------------------------------
// Layout. Bands (y): masthead 24-143, leads 148-315, numbers 319-380,
// mains 386-634, map + date check 640-732, briefs 738-996, footer 1000-1016.
// ---------------------------------------------------------------------------
const LEAD_COLS = [LEFT, 352, 680];
const LEAD_W = 320;
const MAIN_COLS = LEAD_COLS;
const MAIN_W = 320;
const BRIEF_COLS = [LEFT, 269, 514, 759];
const BRIEF_W = 240;

function drawMasthead(p: Page) {
  p.fill(LEFT, 24, CW, 4, RED);
  p.line(LEFT, 34, "THE DAY'S NEWS, WORLDWIDE", 1, INK, 'masthead-left');
  const right = '38 STORIES · 7 REGIONS · EVERY ONE FROM SATURDAY, 28 NOVEMBER 2026';
  p.line(RIGHT - p.textW(right, 1), 34, right, 1, INK, 'masthead-right');
  const title = 'THE WORLD IN ONE DAY';
  p.line(LEFT + Math.floor((CW - p.textW(title, 6)) / 2), 46, title, 6, INK, 'title');
  const date = 'SATURDAY 28 NOVEMBER 2026';
  p.line(LEFT + Math.floor((CW - p.textW(date, 2)) / 2), 92, date, 2, RED, 'date');
  p.fill(LEFT, 110, CW, 3, INK);
}

function drawPills(p: Page, counts: Record<string, number>) {
  const labels = REGIONS.map((r) => `${r.toUpperCase()} ${counts[r]}`);
  const widths = labels.map((l) => p.textW(l, 2) + 16);
  const total = widths.reduce((a, b) => a + b, 0);
  const gap = Math.floor((CW - total) / (REGIONS.length - 1));
  let x = LEFT;
  REGIONS.forEach((r, i) => {
    p.fill(x, 117, widths[i], 20, REGION_COLORS[r as keyof typeof REGION_COLORS]);
    const tx = x + Math.floor((widths[i] - p.textW(labels[i], 2)) / 2);
    p.drawText(tx, 120, labels[i], 2, WHITE);
    p.claim(x, 117, widths[i], 20, `pill-${r}`);
    x += widths[i] + gap;
  });
  p.fill(LEFT, 141, CW, 2, INK);
}

function drawScene(p: Page, x: number, kind: string) {
  const y = 148;
  const w = LEAD_W;
  const h = 60;
  if (kind === 'school') {
    p.fill(x, y, w, h, [214, 228, 238]); // pale sky
    p.disc(x + 288, y + 12, 8, RED); // low sun
    p.fill(x, y + 48, w, h - 48, [190, 170, 120]); // dry ground
    // Stepped pyramid roof, then the school block.
    p.fill(x + 70, y + 16, 180, 4, RED);
    p.fill(x + 80, y + 12, 160, 4, RED);
    p.fill(x + 90, y + 8, 140, 4, RED);
    p.fill(x + 110, y + 4, 100, 4, RED);
    p.fill(x + 60, y + 20, 200, 28, [250, 248, 240]);
    p.box(x + 60, y + 20, 200, 28, INK, 1);
    p.fill(x + 76, y + 28, 16, 10, NAVY);
    p.fill(x + 106, y + 28, 16, 10, NAVY);
    p.fill(x + 198, y + 28, 16, 10, NAVY);
    p.fill(x + 228, y + 28, 16, 10, NAVY);
    p.fill(x + 152, y + 30, 16, 18, INK); // door
  } else if (kind === 'ballot') {
    p.fill(x, y, w, h, [220, 228, 235]); // pale sky
    // City skyline behind the box.
    p.fill(x + 16, y + 30, 30, 30, NAVY);
    p.fill(x + 52, y + 22, 24, 38, NAVY);
    p.fill(x + 82, y + 34, 20, 26, NAVY);
    p.fill(x + 238, y + 26, 26, 34, NAVY);
    p.fill(x + 270, y + 34, 22, 26, NAVY);
    // Ballot paper rising from the slot, then the box.
    p.fill(x + 148, y + 2, 24, 18, WHITE);
    p.box(x + 148, y + 2, 24, 18, INK, 1);
    p.fill(x + 154, y + 8, 3, 3, INK);
    p.fill(x + 157, y + 11, 3, 3, INK);
    p.fill(x + 160, y + 14, 3, 3, INK);
    p.fill(x + 163, y + 6, 3, 3, INK);
    p.fill(x + 166, y + 9, 3, 3, INK);
    p.fill(x + 120, y + 18, 90, 42, RED);
    p.box(x + 120, y + 18, 90, 42, INK, 1);
    p.fill(x + 140, y + 18, 50, 4, WHITE); // slot
    // Tick badge on the box.
    p.disc(x + 196, y + 40, 11, WHITE);
    p.fill(x + 190, y + 40, 3, 3, RED);
    p.fill(x + 193, y + 43, 3, 3, RED);
    p.fill(x + 196, y + 36, 3, 3, RED);
    p.fill(x + 199, y + 39, 3, 3, RED);
  } else {
    // clinic
    p.fill(x, y, w, h, [232, 226, 214]); // pale ground haze
    p.fill(x, y + 52, w, 8, [190, 170, 120]); // ground
    p.fill(x + 70, y + 20, 180, 32, WHITE);
    p.box(x + 70, y + 20, 180, 32, INK, 1);
    // Red cross sign above the door.
    p.fill(x + 140, y + 6, 40, 14, WHITE);
    p.box(x + 140, y + 6, 40, 14, INK, 1);
    p.fill(x + 157, y + 8, 6, 10, RED);
    p.fill(x + 152, y + 10, 16, 6, RED);
    // Cross on the facade, windows, arched door.
    p.fill(x + 100, y + 28, 5, 16, RED);
    p.fill(x + 94, y + 33, 17, 5, RED);
    p.fill(x + 210, y + 28, 5, 16, RED);
    p.fill(x + 204, y + 33, 17, 5, RED);
    p.fill(x + 82, y + 28, 12, 10, NAVY);
    p.fill(x + 226, y + 28, 12, 10, NAVY);
    p.fill(x + 152, y + 36, 16, 16, INK);
    p.disc(x + 160, y + 36, 8, INK);
  }
  p.box(x, y, w, h, INK, 1);
}

function drawLeads(p: Page) {
  LEADS.forEach((s, i) => {
    const x = LEAD_COLS[i];
    drawScene(p, x, s.scene || '');
    // Number badge, top-left inside the scene.
    p.disc(x + 14, 162, 9, RED);
    const nw = p.textW(String(s.n), 1);
    p.drawText(x + 14 - Math.floor(nw / 2), 159, String(s.n), 1, WHITE);
    const kick = `${s.n} · ${s.place} · ${s.beat} · 28 NOV`;
    p.line(x, 212, kick, 1, RED, `lead${s.n}-kicker`);
    if (s.tag) {
      const tw = p.textW(s.tag, 1);
      p.line(x + LEAD_W - tw, 212, s.tag, 1, RED, `lead${s.n}-tag`);
    }
    p.block(x, 223, s.head, 3, INK, 17, 2, `lead${s.n}-head`, 4);
    if (s.deck) p.block(x, 273, s.deck, 2, INK, 26, 2, `lead${s.n}-deck`, 3);
    p.line(x, 308, s.src, 1, GREY, `lead${s.n}-src`);
  });
}

function drawNumbers(p: Page) {
  p.fill(LEFT, 319, CW, 2, INK);
  p.line(LEFT, 325, 'BY THE NUMBERS', 2, RED, 'numbers-title');
  const xs = [LEFT, 187, 350, 512, 675, 838];
  NUMBERS.forEach(([num, label], i) => {
    p.line(xs[i], 343, num, 3, NAVY, `num${i}`);
    p.line(xs[i], 367, label, 1, INK, `numlabel${i}`);
  });
  p.fill(LEFT, 378, CW, 2, INK);
}

function drawMains(p: Page) {
  MAINS.forEach((s, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = MAIN_COLS[col];
    const y = 386 + row * 62;
    const kick = `${s.n} · ${s.place} · ${s.beat} · 28 NOV · ${s.src}`;
    if (p.textW(kick, 1) > MAIN_W)
      throw new Error(`main ${s.n} kicker too wide: ${kick}`);
    p.line(x, y, kick, 1, RED, `main${s.n}-kicker`);
    p.block(x, y + 11, s.head, 2, INK, 26, 2, `main${s.n}-head`, 3);
    if (s.deck) {
      if (s.deck.length > 52) throw new Error(`main ${s.n} deck too long`);
      p.line(x, y + 46, s.deck, 1, INK, `main${s.n}-deck`);
    }
  });
}

function drawMap(p: Page) {
  p.line(LEFT, 640, 'WHERE IT HAPPENED - EACH DOT IS A STORY', 1, INK, 'map-caption');
  const mx0 = LEFT;
  const my0 = 651;
  const mw = 640;
  const mh = 81;
  p.fill(mx0, my0, mw, mh, SEA);
  p.box(mx0, my0, mw, mh, INK, 1);
  // Schematic continents (tan blocks).
  p.fill(34, 652, 116, 26, TAN); // N. America
  p.fill(60, 678, 60, 10, TAN);
  p.fill(130, 686, 50, 14, TAN); // S. America
  p.fill(140, 700, 34, 22, TAN);
  p.fill(300, 652, 52, 16, TAN); // Europe
  p.fill(312, 668, 30, 8, TAN);
  p.fill(300, 676, 52, 20, TAN); // Africa
  p.fill(312, 696, 32, 26, TAN);
  p.fill(360, 652, 200, 26, TAN); // Asia
  p.fill(370, 678, 170, 24, TAN);
  p.fill(540, 706, 60, 12, TAN); // Oceania
  p.fill(560, 718, 30, 8, TAN);
  for (const s of ALL) {
    p.disc(s.mx, s.my, 4, DOT);
    p.disc(s.mx, s.my, 1, WHITE);
  }
}

function drawDateCheck(p: Page) {
  const x = 672;
  const y = 640;
  const w = 328;
  const h = 92;
  p.box(x, y, w, h, RED, 2);
  p.line(x + 8, 644, 'DATE CHECK', 2, RED, 'dc-title');
  p.line(x + 8, 662, 'LEFT OUT - FROM AN EARLIER DAY:', 1, INK, 'dc-leftout');
  const items = LEFT_OUT.join(' · ');
  p.block(x + 8, 673, items, 1, INK, 52, 5, 'dc-items', 2);
  p.line(x + 8, 720, `NOT YET HAPPENED: ${NOT_YET}`, 1, INK, 'dc-notyet');
}

function drawBriefs(p: Page) {
  p.line(LEFT, 738, 'ALSO ON SATURDAY 28 NOVEMBER: 23 MORE STORIES', 2, INK, 'briefs-title');
  BRIEFS.forEach((s, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = BRIEF_COLS[col];
    const y = 756 + row * 40;
    p.line(x, y, `${s.n} · ${s.place} · 28 NOV`, 1, RED, `brief${s.n}-kicker`);
    p.block(x, y + 9, s.head, 2, INK, 20, 2, `brief${s.n}-head`, 2);
  });
}

function drawFooter(p: Page) {
  p.line(
    LEFT, 1000,
    'HOW SURE: OFFICIAL = NAMED AUTHORITY - ON RECORD = SAID ON THE RECORD - REPORTED = AS REPORTED, UNVERIFIED.',
    1, GREY, 'footer-1',
  );
  p.line(
    LEFT, 1009,
    'SOURCES: REUTERS, BBC, AP, CNN, AFP, AAP, ABC, ANADOLU, ARAB NEWS, MSF, UKMTO, YONHAP, IANS, PIB. DRAWN SCENES, NOT PHOTOS. ALL 38 STORIES: SAT 28 NOV 2026.',
    1, GREY, 'footer-2',
  );
}

// ---------------------------------------------------------------------------
// Checks that run before any pixel is drawn.
// ---------------------------------------------------------------------------
function verifyData() {
  if (ALL.length !== 38) throw new Error(`story count ${ALL.length}, want 38`);
  const counts: Record<string, number> = {};
  for (const r of REGIONS) counts[r] = 0;
  for (const s of ALL) {
    if (!(s.region in counts)) throw new Error(`unknown region ${s.region} on #${s.n}`);
    counts[s.region]++;
  }
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  if (sum !== ALL.length) throw new Error(`region pills sum ${sum}, want ${ALL.length}`);
  for (const r of REGIONS)
    if (counts[r] === 0) throw new Error(`region ${r} has no story`);
  // DATE CHECK consistency: no dropped story may also be a 28 Nov story.
  const banned = ['MACKENZIE', 'QUEBEC', "MACY'S", 'OPENAI', 'REAGAN', 'BRONSON', 'INTERVIEW', 'STOCKS'];
  for (const s of ALL)
    for (const b of banned)
      if (s.head.includes(b))
        throw new Error(`DATE CHECK contradiction: #${s.n} head mentions ${b}`);
  if (ALL.some((s) => s.head === NOT_YET)) throw new Error('NOT YET item is a story');
  return counts;
}

function build(): Page {
  const counts = verifyData();
  const p = new Page();
  drawMasthead(p);
  drawPills(p, counts);
  drawLeads(p);
  drawNumbers(p);
  drawMains(p);
  drawMap(p);
  drawDateCheck(p);
  drawBriefs(p);
  drawFooter(p);
  return p;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || 'out';
const page = build();
const png = page.png();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'entry.png'), png);
